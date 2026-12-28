import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { heightFog } from './atmosphere.js?v=20261228-8';

const base = new URL('../assets/grove/',import.meta.url);
const original = new URL('../../staging_inspect/assets/cc0/models/trees/',import.meta.url);

export function modelUrl(key) {
  return key.endsWith('-full')
    ? new URL('island_tree_0'+key.split('-')[0].at(-1)+'_lod0.glb',original)
    : new URL(key+'.glb',base);
}

// The two original meshes have embedded maps. Share the corresponding WebP
// conversions with their lighter levels to avoid duplicate GPU allocations.
export function surfaceName(type,part) {
  if (type==='bamboo') return 'bamboo';
  if (type==='elder') return 'jacaranda_tree_'+({wood:'trunk',limb:'branches',leaf:'leaves'})[part];
  if (part==='fruit') return 'food_apple_01';
  if (part==='limb') return 'twig';
  if (part==='leaf') return 'leaf';
  return type==='island1' ? 'island_tree_01' : type;
}

// Reader for the uncompressed triangle primitives shipped with this world.
// Every packed GLB scene is one LOD. No geometry is inferred from textures.
export function decodeTree(buffer) {
  const view = new DataView(buffer);
  const word = i => view.getUint32(i,true);
  if (word(0)!==0x46546c67 || word(4)!==2 || word(8)!==buffer.byteLength) throw Error('Invalid tree GLB');
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,word(12))));
  const bin = 28+word(12);
  const attribute = index => {
    const a=json.accessors[index], v=json.bufferViews[a.bufferView];
    const size={SCALAR:1,VEC2:2,VEC3:3}[a.type];
    const ArrayType={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    if (!size || !ArrayType || v.byteStride || a.sparse) throw Error('Unsupported tree accessor');
    return new T.w(new ArrayType(buffer,bin+(v.byteOffset||0)+(a.byteOffset||0),a.count*size),size);
  };
  return json.scenes.map(scene=>scene.nodes.flatMap(index=>{
    const node=json.nodes[index];
    if (node.matrix || node.translation || node.rotation || node.scale) throw Error('Expected world-space tree mesh');
    return json.meshes[node.mesh].primitives.map(primitive=>{
      const attrs=primitive.attributes;
      const geometry=new T.k();
      geometry.setAttribute('position',attribute(attrs.POSITION));
      geometry.setAttribute('normal',attribute(attrs.NORMAL));
      geometry.setAttribute('uv',attribute(attrs.TEXCOORD_0));
      geometry.setIndex(attribute(primitive.indices));
      geometry.computeBoundingSphere();
      const name=json.materials[primitive.material].name;
      const part=({Bark:'wood',BarkBranches:'limb',Leaves:'leaf'})[name] || name;
      return {geometry,part};
    });
  }));
}

// Multipliers are applied to scanned leaf luminance in linear colour space.
const autumn = [
  [ .38,.67,.29 ], [ .90,1.06,.37 ], [ 1.96,1.21,.31 ], [ 1.42,.56,.27 ], [ 1.29,.88,.53 ],
];
export function canopyTint(t,orchard=false) {
  if (orchard) return [.68+t*.65,1.05+t*.34,.49+t*.18];
  const u=t*(autumn.length-1), i=Math.min(autumn.length-2,Math.floor(u));
  return autumn[i].map((c,j)=>c+(autumn[i+1][j]-c)*(u-i));
}

// Far projections and living meshes share one palette and phenology.
export const seasonalLeaves = `
  uniform float seasonIndex, crownSnow;
  vec3 foliage(vec3 base, vec3 tint, float up) {
    float pigment = dot(base,vec3(.36,.54,.10));
    if (seasonIndex < 1.5) tint = mix(vec3(.64,1.32,.34),vec3(.37,.94,.39),seasonIndex);
    if (seasonIndex > 2.5) tint = vec3(.67,.66,.48);
    vec3 col = mix(base,tint*max(.026,pigment)*1.51,.87);
    return mix(col,vec3(.80,.86,.90),crownSnow*smoothstep(-.18,.82,up));
  }
  vec3 autumnTint(float t) {
    vec3 palette[5] = vec3[5](${autumn.map(c=>'vec3('+c.join(',')+')').join(',')});
    float u = clamp(t,0.,1.)*4.;
    int i = min(3,int(u));
    return mix(palette[i],palette[i+1],u-float(i));
  }
`;

function treeMaterial(part,albedo,normalMap,uniforms,bamboo) {
  const leaves=part==='leaf', fruit=part==='fruit';
  const m=new T.x({map:albedo,normalMap,roughness:fruit?.59:leaves?.82:.91,metalness:0,
    side:T.X,shadowSide:T.X,alphaTest:leaves?.29:0,toneMapped:true});
  m.normalScale.setScalar(leaves?.26:.68);
  m.customProgramCacheKey=()=> 'natural-'+part+'-'+bamboo;
  m.onBeforeCompile = shader=>{
    heightFog(shader);
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader = 'uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ${leaves || bamboo ? `
        vec2 root = instanceMatrix[3].xz;
        float wobble = sin(dot(root,vec2(.17,.07)) + position.y*.83 - breeze*1.68);
        transformed.x += wobble * ${bamboo ? '.00155*position.y*position.y' : '.015*min(1.,position.y)'};
      `:''}
    `);
    shader.fragmentShader = seasonalLeaves+shader.fragmentShader
      .replace('#include <color_fragment>',leaves ? `
        vec3 leafTint = ${bamboo ? 'vec3(.63,1.04,.46)' : 'vColor.rgb'};
        diffuseColor.rgb = foliage(diffuseColor.rgb,leafTint,(normalize(vNormal)*mat3(viewMatrix)).y);
      ` : `
        #include <color_fragment>
        // Preserve crevice contrast without letting bark go completely black.
        diffuseColor.rgb = max(diffuseColor.rgb, vec3(.022,.016,.011));
        float up = (normalize(vNormal)*mat3(viewMatrix)).y;
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.74,.8,.86),crownSnow*smoothstep(.46,.91,up));
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        ${leaves ? 'normal = normalize(normal*faceDirection*.64 + mat3(viewMatrix)*vec3(0.,.82,0.));' : ''}
      `)
      .replace('#include <opaque_fragment>',`
        ${leaves ? 'outgoingLight += reflectedLight.indirectDiffuse * .23;' : ''}
        #include <opaque_fragment>
      `);
  };
  return m;
}

// Share geometry and PBR maps across batches, including different levels.
// A small grace period absorbs asynchronous swaps at tile boundaries.
export class TreeAssets {
  constructor(uniforms,dirty) {
    this.uniforms=uniforms;
    this.dirty=dirty;
    this.entries=new Map();
    this.maps=new Map();
    this.frame=0;
    this.errors=[];
  }

  texture(name,normal=false) {
    const path=name+(normal?'-n':'')+'.webp';
    if (!this.maps.has(path)) {
      const texture = new T.aw();
      const ready = new T.T().loadAsync(new URL(path,base).href).then(source=>{
        texture.image=source.image;
        texture.needsUpdate=true;
      });
      texture.wrapS=texture.wrapT=T.E;
      texture.flipY=false;
      texture.anisotropy=4;
      if (!normal) texture.colorSpace=T.S;
      if (name==='twig') {
        texture.repeat.set(15,3.4);
        texture.offset.set(0,-2.4);
      }
      this.maps.set(path,{texture,ready,refs:0});
    }
    const map=this.maps.get(path);
    map.refs++;
    return map;
  }

  request(key,tile) {
    if (typeof document==='undefined') return null;
    let entry=this.entries.get(key);
    if (!entry) {
      entry={key,waiting:new Set(),refs:0,materials:new Map(),controller:new AbortController()};
      this.entries.set(key,entry);
      const type=key.split('-')[0];
      const url=modelUrl(key);
      entry.promise=fetch(url,{signal:entry.controller.signal}).then(r=>{
        if (!r.ok) throw Error(url.pathname+' '+r.status);
        return r.arrayBuffer();
      }).then(async buffer=>{
        if (this.disposed || entry.controller.signal.aborted) return;
        const levels=decodeTree(buffer);
        entry.geometry=levels.flat().map(item=>item.geometry);
        const pending=[];
        for (const level of levels) for (const item of level) {
          if (!entry.materials.has(item.part)) {
            const name=surfaceName(type,item.part);
            const albedo=this.texture(name), normal=this.texture(name,true);
            pending.push(albedo.ready,normal.ready);
            entry.materials.set(item.part,treeMaterial(item.part,albedo.texture,normal.texture,this.uniforms,type==='bamboo'));
          }
          item.material=entry.materials.get(item.part);
        }
        // Keep the previous projection until both PBR maps are decoded.
        await Promise.all(pending);
        if (entry.controller.signal.aborted) return;
        entry.levels=levels;
        for (const owner of entry.waiting) this.dirty.add(owner);
        entry.waiting.clear();
        entry.used=this.frame;
      }).catch(error=>{
        if (entry.controller.signal.aborted) return;
        this.errors.push(String(error));
        entry.failed=true;
        entry.waiting.clear();
        console.error(error);
      });
    }
    entry.used=this.frame;
    if (!entry.levels && !entry.failed) entry.waiting.add(tile);
    return entry.levels ? entry : null;
  }

  forget(tile) {
    for (const entry of this.entries.values()) entry.waiting.delete(tile);
  }

  get pending() {
    return [...this.entries.values()].filter(entry=>!entry.levels && !entry.failed).length;
  }

  collect(force=false) {
    this.frame++;
    for (const [key,entry] of this.entries) {
      // A stationary view may hold an entry for minutes without requesting
      // it again. Start the grace period when the last batch goes away.
      if (entry.refs) entry.used=this.frame;
      if (!force && (this.frame-entry.used<90 || (!entry.levels && entry.waiting.size))) continue;
      if (!entry.levels) entry.controller.abort();
      entry.waiting.clear();
      entry.geometry?.forEach(geometry=>geometry.dispose());
      for (const material of entry.materials.values()) {
        for (const [path,map] of this.maps) if (map.texture===material.map || map.texture===material.normalMap) {
          if (--map.refs===0) {map.texture.dispose();this.maps.delete(path);}
        }
        material.dispose();
      }
      this.entries.delete(key);
    }
  }

  dispose() { this.disposed=true; this.collect(true); }
}
