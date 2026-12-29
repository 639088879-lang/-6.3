// Run from the repository root after extracting each ZIP into raw_assets/<stem>/.
import { readFileSync, writeFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { draco } from '@gltf-transform/functions';
import codec from 'draco3dgltf';
import meshopt from 'meshoptimizer';
import sharp from 'sharp';
import { ASSET_MANIFEST } from '../src/config.js';

const sources={
  poplar:'realistic_hd_black_poplar_89105',
  orchid:'realistic_hd_hong_kong_orchid_tree_840',
  fir:'staging_inspect/assets/cc0/models/trees/fir_tree_a_lod0.glb',
  litter:'realistic_hd_red_oak_leaf_litter_436',
  wheat:'wheat',
};
const out='world_2km/assets/models/';
const opt=meshopt.MeshoptSimplifier;
await opt.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'draco3d.encoder':await codec.createEncoderModule({})});

function partOf(key,name) {
  if (key==='wheat' || key==='litter') return key;
  if (/bark|trunk/i.test(name)) return 'wood';
  if (/leaf|leaves/i.test(name)) return 'leaf';
  if (/petal|organs/.test(name)) return 'flower';
  if (/twig|branches|_br_/.test(name)) return 'limb';
  return 'stalk';
}

// Bake the rigid source node axes, including the two cancelling rotations of
// Wheat. Keep its original UV orientation. Only translate the root and set units.
function extract(node,primitive,key) {
  const mat=primitive.getMaterial();
  const matrix=node.getWorldMatrix();
  function rotate(attr,translate) {
    const a=primitive.getAttribute(attr).getArray().slice();
    for (let i=0;i<a.length;i+=3) {
      const x=a[i],y=a[i+1],z=a[i+2];
      for (let k=0;k<3;k++) a[i+k]=matrix[k]*x+matrix[k+4]*y+matrix[k+8]*z+(translate?matrix[k+12]:0);
      if (key==='wheat' && translate) {
        a[i]*=.5; a[i+1]=(a[i+1]+1)*.5; a[i+2]*=.5;
      }
    }
    return a;
  }
  const uv=primitive.getAttribute('TEXCOORD_0').getArray();
  const normalUV=mat.getNormalTextureInfo()?.getTexCoord()===1 ? primitive.getAttribute('TEXCOORD_1').getArray() : null;
  return {mat,part:partOf(key,mat.getName()),p:rotate('POSITION',true),n:rotate('NORMAL',false),
    uv,normalUV,idx:Uint32Array.from(primitive.getIndices().getArray())};
}

function join(parts) {
  let count=0,faces=0;
  for (const a of parts) { count+=a.p.length/3; faces+=a.idx.length; }
  const p=new Float32Array(count*3),n=new Float32Array(count*3),uv=new Float32Array(count*2);
  const normalUV=parts.some(a=>a.normalUV)?new Float32Array(count*2):null;
  const idx=new Uint32Array(faces);
  let offset=0,j=0;
  for (const a of parts) {
    p.set(a.p,offset*3); n.set(a.n,offset*3); uv.set(a.uv,offset*2);
    normalUV?.set(a.normalUV||a.uv,offset*2);
    for (const i of a.idx) idx[j++]=i+offset;
    offset+=a.p.length/3;
  }
  return {...parts[0],p,n,uv,normalUV,idx};
}

// Preserve complete original leaves, petioles and blossoms. Never generate
// replacement faces. Compensate for reduced leaf density around each centroid.
function components(g) {
  const parent=Uint32Array.from({length:g.p.length/3},(_,i)=>i);
  function root(i) {
    while (parent[i]!==i) i=parent[i]=parent[parent[i]];
    return i;
  }
  for (let i=0;i<g.idx.length;i+=3) {
    const a=root(g.idx[i]);
    parent[root(g.idx[i+1])]=parent[root(g.idx[i+2])]=a;
  }
  const groups=new Map();
  for (const i of g.idx) {
    const r=root(i);
    if (!groups.has(r)) groups.set(r,[]);
    groups.get(r).push(i);
  }
  return [...groups.values()];
}

function thin(g,ratio,scale) {
  const out=[],p=g.p.slice();
  const parts=g.parts??=components(g);
  // Spread survivors across the source ordering, including small materials.
  const take=Math.ceil(parts.length*ratio);
  for (let i=0;i<take;i++) {
    const indices=parts[Math.floor((i+.5)*parts.length/take)];
    for (const j of indices) out.push(j);
    if (scale===1) continue;
    const unique=new Set(indices);
    for (let k=0;k<3;k++) {
      let center=0;
      for (const j of unique) center+=p[3*j+k]/unique.size;
      for (const j of unique) p[3*j+k]=center+(p[3*j+k]-center)*scale;
    }
  }
  return {...g,p,idx:Uint32Array.from(out)};
}

function reduce(g,level,key) {
  if (key==='wheat') return {...g,idx:g.idx.slice(0,[24,18,12][level])};
  if (key==='litter') return thin(g,[1,.48,.19][level],1);
  const {part}=g;
  if (part==='leaf' || part==='flower') {
    const ratio=part==='flower' ? [1,.094,.013,0][level] :
      [1,.29,.06,.012][level];
    if (!ratio) return null;
    return thin(g,ratio,[1,1.5,2.7,4.7][level]);
  }
  if (part==='stalk') return level===0 ? thin(g,key==='poplar'?.27:.45,1) : null;
  if (part==='limb' && level>=2) return null;
  const ratio={wood:[.65,.115,.021,.004],limb:[.34,.048]}[part][level];
  const target=Math.max(24,Math.floor(g.idx.length/3*ratio))*3;
  const [idx]=opt.simplify(g.idx,g.p,3,target,[.002,.015,.065,.19][level],level?['Prune']:[]);
  // Meshoptimizer may prune an entire disconnected subpart below tolerance.
  if (!idx.length && part!=='wood' && level>0) return null;
  return {...g,idx};
}

function addPrimitive(doc,mesh,buffer,g) {
  if (!g.idx.length) throw Error('Empty primitive '+g.mat.getName());
  const ids=g.idx.slice();
  const [remap,size]=opt.compactMesh(ids);
  const attr=(type,data)=>doc.createAccessor().setType(type).setBuffer(buffer).setArray(data);
  const prim=doc.createPrimitive().setMaterial(g.material).setIndices(attr('SCALAR',size>65534?ids:Uint16Array.from(ids)));
  for (const [name,src,width] of [['POSITION',g.p,3],['NORMAL',g.n,3],['TEXCOORD_0',g.uv,2],['TEXCOORD_1',g.normalUV,2]]) {
    if (!src) continue;
    const data=new Float32Array(size*width);
    for (let i=0;i<remap.length;i++) {
      if (remap[i]===0xffffffff) continue;
      for (let k=0;k<width;k++) data[remap[i]*width+k]=src[i*width+k];
    }
    prim.setAttribute(name,attr('VEC'+width,data));
  }
  mesh.addPrimitive(prim);
}

async function pack(key,stem) {
  const input=key==='fir'?stem:'raw_assets/'+stem+'/scene.gltf';
  const src=await io.read(input);
  const doc=new Document(),buffer=doc.createBuffer();
  if (key!=='fir') doc.getRoot().setExtras({source:JSON.parse(readFileSync(input)).asset.extras,archive:stem+'.zip'});
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const groups=new Map(),textures=new Map();
  for (const node of src.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives()||[]) {
    const g=extract(node,prim,key);
    const group=g.part==='leaf'?'leaf':g.mat.getName();
    if (!groups.has(group)) groups.set(group,[]);
    groups.get(group).push(g);
  }

  const webp=(name,bytes)=>doc.createTexture(name).setMimeType('image/webp').setImage(bytes);
  async function map(texture,kind) {
    if (!texture) return null;
    if (!textures.has(texture)) {
      const max=(key==='litter'||key==='wheat'||texture.getURI().includes('br_cut')) ? 1024 : 2048;
      const bytes=await sharp(texture.getImage()).resize({width:max,height:max,fit:'inside',withoutEnlargement:true})
        .webp({quality:kind==='normal'?96:91,alphaQuality:100,lossless:kind==='roughness'}).toBuffer();
      textures.set(texture,webp(texture.getURI().split('/').pop(),bytes));
    }
    return textures.get(texture);
  }

  const meshes=[];
  for (const [name,pieces] of groups) {
    const {mat,part}=pieces[0];
    let albedo;
    if (part==='leaf' && key!=='fir') {
      // Leaf variants share one normal map but keep independent albedo cells.
      const cols=Math.ceil(Math.sqrt(pieces.length)),rows=Math.ceil(pieces.length/cols);
      const w=512,h=512;
      const cells=[];
      for (const [i,a] of pieces.entries()) {
        if (a.mat.getNormalTexture()!==mat.getNormalTexture()) throw Error('Distinct leaf normal '+name);
        const left=(i%cols)*w,top=Math.floor(i/cols)*h;
        const input=await sharp(a.mat.getBaseColorTexture().getImage()).resize(w-8,h-8).png().toBuffer();
        cells.push({input,left:left+4,top:top+4});
        a.normalUV=a.uv;
        a.uv=a.uv.map((u,j)=>j%2 ? (top+4+u*(h-8))/(rows*h) : (left+4+u*(w-8))/(cols*w));
      }
      albedo=webp(name,await sharp({create:{width:cols*w,height:rows*h,channels:4,background:'#00000000'}})
        .composite(cells).webp({quality:92,alphaQuality:100}).toBuffer());
    } else albedo=await map(mat.getBaseColorTexture(),'color');
    const g=join(pieces);
    const mask=mat.getAlphaMode()!=='OPAQUE';
    const material=doc.createMaterial(name).setDoubleSided(mat.getDoubleSided())
      .setExtras({part,originals:pieces.map(a=>a.mat.getName())})
      .setMetallicFactor(0).setRoughnessFactor(mat.getRoughnessFactor())
      .setAlphaMode(mask?'MASK':'OPAQUE').setAlphaCutoff(key==='wheat'?.21:.32)
      .setBaseColorTexture(albedo).setNormalTexture(await map(mat.getNormalTexture(),'normal'))
      .setMetallicRoughnessTexture(await map(mat.getMetallicRoughnessTexture(),'roughness'));
    if (g.normalUV) material.getNormalTextureInfo().setTexCoord(1);
    g.material=material;
    meshes.push(g);
  }
  // The original needle cards are complete branch sprays. Keep the author's
  // second set at mid range and preserve the continuous trunk at every level.
  let sprays;
  if (key==='fir') {
    const mid=await io.read(input.replace('lod0','lod1'));
    const node=mid.getRoot().listNodes().find(n=>n.getName()==='Leaves');
    sprays={...extract(node,node.getMesh().listPrimitives()[0],key),material:meshes.find(g=>g.part==='leaf').material};
    const wood=meshes.find(g=>g.part==='wood');
    // Widen only the slender central bole, without broadening the boughs.
    for (let i=0;i<wood.p.length;i+=3) {
      const r=Math.hypot(wood.p[i],wood.p[i+2]);
      const gain=1+2.3*Math.max(0,1-wood.p[i+1]/7)*Math.max(0,Math.min(1,(.25-r)/.18));
      wood.p[i]*=gain;
      wood.p[i+2]*=gain;
    }
  }
  const counts=[];
  const length=['wheat','litter','fir'].includes(key)?3:4;
  for (let i=0;i<length;i++) {
    const scene=doc.createScene('LOD'+i);
    if (!i) doc.getRoot().setDefaultScene(scene);
    const mesh=doc.createMesh('LOD'+i);
    scene.addChild(doc.createNode('LOD'+i).setMesh(mesh));
    const items=meshes.map(g=>{
      if (!sprays) return reduce(g,i,key);
      if (!i) return g;
      if (g.part==='leaf') return i===1 ? sprays : thin(sprays,.29,1.09);
      const [idx]=opt.simplify(g.idx,g.p,3,i===1?2700:630,.046,['Prune']);
      return {...g,idx};
    }).filter(Boolean);
    for (const item of items) addPrimitive(doc,mesh,buffer,item);
    counts.push(items.reduce((sum,g)=>sum+g.idx.length/3,0));
  }
  await doc.transform(draco({quantizePosition:16,quantizeNormal:11,quantizeTexcoord:15,encodeSpeed:4,decodeSpeed:6}));
  const bytes=await io.writeBinary(doc);
  const filename=out+ASSET_MANIFEST[key]+'.glb';
  if (counts.some((n,i)=>!n || (i && n>=counts[i-1])) || bytes.length>8*1024*1024)
    throw Error(filename+' invalid sizes '+counts+' '+bytes.length);
  writeFileSync(filename,bytes);
  console.log(filename,counts,bytes.length);
}
// Always select the source explicitly to avoid repacking completed models.
const selected=new Set(process.argv.slice(2));
if (!selected.size || [...selected].some(key=>!Object.hasOwn(sources,key))) {
  throw Error('Select one or more models from '+Object.keys(sources).join(', '));
}
for (const key of selected) await pack(key,sources[key]);
