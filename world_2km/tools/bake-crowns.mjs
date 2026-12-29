// Run with node world_2km/tools/bake-crowns.mjs. Only read the shipped GLBs.
// Orthographic samples of the actual branches and leaves, without scene lights.
import { readFile, writeFile } from 'node:fs/promises';
import { Document, NodeIO, VertexLayout } from '@gltf-transform/core';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import draco from 'draco3dgltf';
import sharp from 'sharp';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { LocalAssetStreamer } from '../src/model-loader.js';
import { ASSET_MANIFEST } from '../src/config.js';

// Project the existing low-forked island tree as a dense, spreading shrub.
const assets = new LocalAssetStreamer({
  read: async url => new Uint8Array(await readFile(url)).buffer,
  decoder: draco.createDecoderModule,
  image: async bytes => new T.aw(await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})),
});
const io = new NodeIO().registerExtensions([EXTTextureWebP]).setVertexLayout(VertexLayout.SEPARATE);
const samples=4, border=.04;
const linear = Array.from({length:256},(_,i)=>new T.C().setRGB(i/255,0,0).convertSRGBToLinear().r);
const srgb = v => Math.round(255*(v<=.0031308 ? 12.92*v : 1.055*v**(1/2.4)-.055));

function project(parts, view, width, height, size, fir, layer=0) {
  const side=size*samples;
  const top = view===3, angle = view*Math.PI/3;
  const c = Math.cos(angle), s = Math.sin(angle);
  const depth = new Float32Array(side*side).fill(-Infinity);
  const color = new Uint8Array(side*side*4), normal = new Uint8Array(color.length);
  const pixel = u => side*(border+u*(1-2*border))-.5;
  for (const {geometry,material,part} of parts) {
    if (!['leaf','wood','limb'].includes(part)) continue;
    const {data,info} = material.map.image;
    const {position:p,uv,normal:n} = geometry.attributes;
    const vertices = Array.from({length:p.count},(_,i)=>{
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      return {
        x:pixel(.5+(top?x:c*x+s*z)/width), y:pixel(top?.5-z/width:y/height),
        z:top?y:c*z-s*x, u:uv.getX(i), v:uv.getY(i),
        nx:top?n.getX(i):c*n.getX(i)+s*n.getZ(i), ny:top?-n.getZ(i):n.getY(i),
        nz:top?n.getY(i):c*n.getZ(i)-s*n.getX(i),
      };
    });
    const idx = geometry.index.array;
    for (let i=0;i<idx.length;i+=3) {
      const a=vertices[idx[i]], b=vertices[idx[i+1]], d=vertices[idx[i+2]];
      const bx=b.x-a.x, by=b.y-a.y, dx=d.x-a.x, dy=d.y-a.y;
      const det=bx*dy-by*dx;
      if (Math.abs(det)<1e-6) continue;
      const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,d.x))), x1=Math.min(side-1,Math.max(a.x,b.x,d.x));
      const y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,d.y))), y1=Math.min(side-1,Math.max(a.y,b.y,d.y));
      for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) {
        const u=((x-a.x)*dy-(y-a.y)*dx)/det, v=((y-a.y)*bx-(x-a.x)*by)/det;
        const w=1-u-v;
        if (u<0 || v<0 || w<0) continue;
        const at=y*side+x, z=w*a.z+u*b.z+v*d.z;
        if (depth[at]>=z) continue;
        if (fir && top && Math.floor(Math.max(0,z)*4/height)!==layer) continue;
        // Keep the camera-facing sprays. Including the entire back half of
        // the crown in each of three projections closes the gaps between tiers.
        if (fir && !top && part==='leaf' && z<-.10) continue;
        const tx=w*a.u+u*b.u+v*d.u, ty=w*a.v+u*b.v+v*d.v;
        const j=4*(Math.floor((ty-Math.floor(ty))*info.height)*info.width+Math.floor((tx-Math.floor(tx))*info.width));
        if (data[j+3]<255*material.alphaTest) continue;
        depth[at]=z;
        const k=at*4;
        color[k]=data[j]; color[k+1]=data[j+1]; color[k+2]=data[j+2]; color[k+3]=1;
        normal[k]=128+126*(w*a.nx+u*b.nx+v*d.nx);
        normal[k+1]=128+126*(w*a.ny+u*b.ny+v*d.ny);
        normal[k+2]=128+126*Math.abs(w*a.nz+u*b.nz+v*d.nz);
        normal[k+3]=Number(part==='leaf');
      }
    }
  }
  // Store premultiplied linear energy (encoded as sRGB) and coverage. The
  // GPU can then average transparent texels without blackening fine twigs.
  const albedo=Buffer.alloc(size*size*4), detail=Buffer.alloc(albedo.length);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const sums=[0,0,0], normals=[0,0,0];
    let count=0, leaf=0;
    for (let v=0;v<samples;v++) for (let u=0;u<samples;u++) {
      const j=((y*samples+v)*side+x*samples+u)*4;
      if (!color[j+3]) continue;
      count++;
      leaf+=normal[j+3];
      for (let k=0;k<3;k++) {
        sums[k]+=linear[color[j+k]];
        normals[k]+=normal[j+k];
      }
    }
    const i=(y*size+x)*4;
    for (let k=0;k<3;k++) {
      albedo[i+k]=srgb(sums[k]/samples**2);
      detail[i+k]=count?Math.round(normals[k]/count):[128,128,255][k];
    }
    albedo[i+3]=Math.round(255*count/samples**2);
    // Reserve half the range for stable RGB precision in premultiplied decoders.
    detail[i+3]=128+Math.round(127*leaf/samples**2);
  }
  return {albedo,detail};
}

async function bake(key,width,height,base,cap) {
  assets.request(key,()=>{});
  const source=assets.entries.get(key);
  await source.promise;
  const fir=key==='fir', size=fir ? 512 : 256;
  const views=Array.from({length:fir?7:4},(_,i)=>{
    const tier=fir && i>=3, span=tier ? size/2 : size;
    const left=tier ? size+((i-3)%2)*span : i%2*size;
    const top=tier ? size+Math.floor((i-3)/2)*span : Math.floor(i/2)*size;
    return {...project(source.levels[0],Math.min(i,3),width,height,span,fir,i-3),span,left,top};
  });
  const doc=new Document(), buffer=doc.createBuffer();
  doc.createExtension(EXTTextureWebP).setRequired(true);
  async function atlas(name) {
    const data=Buffer.alloc(4*size*size*4);
    for (const view of views) for (let row=0;row<view.span;row++) {
      const stride=view.span*4, offset=((view.top+row)*size*2+view.left)*4;
      view[name].copy(data,offset,row*stride,(row+1)*stride);
    }
    const image=await sharp(data,{raw:{width:size*2,height:size*2,channels:4}})
      .webp({quality:96,alphaQuality:100}).toBuffer();
    return doc.createTexture(name).setMimeType('image/webp').setImage(image);
  }
  const material=doc.createMaterial('crown').setExtras({part:'crown'}).setDoubleSided(true)
    .setAlphaMode('MASK').setAlphaCutoff(.26).setMetallicFactor(0)
    .setBaseColorTexture(await atlas('albedo')).setNormalTexture(await atlas('detail'));
  const fill=material.clone().setName('crownFill').setExtras({part:'crownFill'});
  const attribute=(type,values,ArrayType=Float32Array)=>doc.createAccessor().setType(type)
    .setBuffer(buffer).setArray(ArrayType.from(values));
  // Crop the lower trunk where the mid-distance mesh still has solid wood.
  for (const lod of [2,3]) {
    const p=[], n=[], uv=[], idx=[];
    for (const [i,view] of views.entries()) {
      const c=Math.cos(i*Math.PI/3), s=Math.sin(i*Math.PI/3);
      const steps=!fir && i===3 ? 4 : 1;
      const rows=fir && i<3 ? 6 : steps;
      for (let y=0;y<=rows;y++) for (let x=0;x<=steps;x++) {
        const u=x/steps, v=i<3 && lod===2 && !y ? base/height : y/rows;
        const a=(u-.5)*width, b=(v-.5)*width;
        if (i<3) {
          const offset=fir ? .13*Math.sin(y*2.4+i)*Math.sin(Math.PI*v) : 0;
          p.push(a*c-offset*s,v*height,a*s+offset*c);
          n.push(-s,0,c);
        } else if (fir) {
          // Separate horizontal branch strata replace the old draped shell.
          p.push(a,(i-2.5)*height/4,-b);
          n.push(0,1,0);
        } else {
          // A curved upper envelope keeps the overhead silhouette in volume.
          p.push(a,height-.16-(height-cap)*Math.min(1,4*(a*a+b*b)/width**2),-b);
          n.push(0,1,0);
        }
        if (!fir) uv.push(((i%2)+border+u*(1-2*border))/2,(Math.floor(i/2)+border+v*(1-2*border))/2);
        else uv.push((view.left+(border+u*(1-2*border))*view.span)/(2*size),
          (view.top+(border+v*(1-2*border))*view.span)/(2*size));
        const j=p.length/3-1;
        if (x && y) idx.push(j-steps-2,j-steps-1,j,j-steps-2,j,j-1);
      }
    }
    const prim=doc.createPrimitive().setMaterial(lod===2 ? fill : material).setIndices(attribute('SCALAR',idx,Uint16Array))
      .setAttribute('POSITION',attribute('VEC3',p)).setAttribute('NORMAL',attribute('VEC3',n))
      .setAttribute('TEXCOORD_0',attribute('VEC2',uv));
    const scene=doc.createScene('LOD'+lod).addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(prim)));
    if (lod===2) doc.getRoot().setDefaultScene(scene);
  }
  const bytes=await io.writeBinary(doc);
  await writeFile(new URL('../assets/models/'+ASSET_MANIFEST[key+'Crown']+'.glb',import.meta.url),bytes);
  console.log(key,bytes.length);
  assets.collect(true);
}

await bake('poplar',13,24.7,8,15);
await bake('orchid',6.2,5.1,2,3);
await bake('fir',6.85,8.9,.72,2.3);
await bake('shrub',5.1,4.4,.65,2.4);
