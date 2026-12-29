import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, HALF_WORLD, LANDMARKS, SPAWN } from './config.js?v=20261228-11';
import { roadDistance, waterInfo, waterNearby, wheatWeight } from './biomes.js?v=20261228-11';
import { sampleTerrainHeight } from './height.js?v=20261228-11';
import { hash2, smoothstep, valueNoise } from './noise.js?v=20261228-11';
import { sceneLighting } from './atmosphere.js?v=20261228-11';

// Jointed blocks with a buried foot, independent fracture planes and a
// sloping cap. Project the scan separately onto the dominant axis of each face.
export function rockGeometry(variant) {
  const positions=[],normals=[],uvs=[],indices=[];
  const sides=7+variant;
  function facet(a,b,c) {
    const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const y=Math.abs(normal.y), x=Math.abs(normal.x), z=Math.abs(normal.z);
    for (const point of [a,b,c]) {
      const smooth=normal.clone().lerp(point.clone().normalize(),.32).normalize();
      indices.push(positions.length/3);
      positions.push(...point.toArray());
      normals.push(...smooth.toArray());
      uvs.push((x>z && x>y ? point.z : point.x)*.68,(y>x && y>z ? point.z : point.y)*.68);
    }
  }
  let last;
  for (const [level,h] of [-1.1,-.04,.56,.84].entries()) {
    const ring=[];
    for (let i=0;i<sides;i++) {
      const a=(i+.32*hash2(i,variant))*Math.PI*2/sides;
      const r=(.74+.31*hash2(i+3,variant+4)+.11*hash2(i+level,18))*[.88,1,.92,.67][level];
      const x=r*Math.cos(a),z=r*Math.sin(a);
      ring.push(new T.V(x+.13*h,h+.17*x+.12*hash2(i+42,level),z-.09*h));
    }
    if (last) for (let i=0;i<sides;i++) {
      const j=(i+1)%sides;
      facet(last[i],ring[i],last[j]);
      facet(last[j],ring[i],ring[j]);
    }
    last=ring;
  }
  for (let i=1;i<sides-1;i++) facet(last[0],last[i+1],last[i]);
  const geometry=new T.k();
  geometry.setAttribute('position',new T.F(positions,3));
  geometry.setAttribute('normal',new T.F(normals,3));
  geometry.setAttribute('uv',new T.F(uvs,2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export function rockMaterial(maps,uniforms) {
  const material=new T.x({...maps,roughness:1});
  material.normalScale.setScalar(.78);
  material.onBeforeCompile=shader=>{
    sceneLighting(shader);
    shader.uniforms.crownSnow=uniforms.crownSnow;
    shader.fragmentShader='uniform float crownSnow;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=texture2D(normalMap,vNormalMapUv).a;
        float top=(normalize(vNormal)*mat3(viewMatrix)).y;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.82,.89),crownSnow*smoothstep(.23,.85,top));
      `);
  };
  return material;
}

export function clearFoot(x,z,r,atElder=false) {
  return Math.hypot(x-SPAWN.x,z-SPAWN.z)>35+r && roadDistance(x,z,r+3)>1.6+r &&
    wheatWeight(x,z)<.12 && !waterInfo(x,z) &&
    (atElder || LANDMARKS.every(([a,b])=>Math.hypot(x-a,z-b)>r+4));
}

// Cache the full set per tile. Large blocks retain their collision envelope
// at low quality. Only loose stones are thinned.
export function rockSeeds({cx,cz}) {
  const blocks=[];
  const x0=cx*CHUNK_SIZE-HALF_WORLD,z0=cz*CHUNK_SIZE-HALF_WORLD;
  for (let i=0;i<55;i++) {
    const x=x0+hash2(i+z0,x0+1)*CHUNK_SIZE,z=z0+hash2(x0+i,z0+33)*CHUNK_SIZE;
    const h=sampleTerrainHeight(x,z);
    const grade=Math.hypot(sampleTerrainHeight(x+2,z)-sampleTerrainHeight(x-2,z),
      sampleTerrainHeight(x,z+2)-sampleTerrainHeight(x,z-2))/4;
    const bank=waterNearby(x,z,10);
    const seam=valueNoise((x+.37*z)*.024,z*.011);
    const exposure=Math.max(bank?.42:0,smoothstep(.29,.85,grade),.38*smoothstep(121,208,h));
    if (hash2(z+21,x)>=exposure*(.24+seam) || !clearFoot(x,z,2.8)) continue;
    const size=bank ? .4+.75*seam : .84+1.68*seam+.88*Math.min(grade,1);
    for (let j=0;j<4;j++) {
      const yaw=6.283*hash2(x+j,z);
      const r=j ? size*(.16+.32*hash2(x,z-j)) : size;
      const px=x+Math.cos(yaw)*size*j*.65,pz=z+Math.sin(yaw)*size*j*.65;
      if (px<x0 || px>=x0+CHUNK_SIZE || pz<z0 || pz>=z0+CHUNK_SIZE || !clearFoot(px,pz,r)) continue;
      const height=r*(.56+.64*hash2(z+j,x));
      blocks.push({x:px,z:pz,r,height,yaw,moss:bank || (h<98 && grade<.42),rank:j?hash2(px,pz):0});
    }
  }
  return blocks;
}
