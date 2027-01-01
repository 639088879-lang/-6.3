import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, HALF_WORLD, LANDMARKS, SPAWN } from './config.js?v=20270102-21';
import { openShoulder, roadDistance, waterInfo, wheatWeight } from './biomes.js?v=20270102-21';
import { sampleTerrainHeight, streamBank } from './height.js?v=20270102-21';
import { hash2, valueNoise } from './noise.js?v=20270102-21';
import { bridgePoint, lakeMargin, clearOutlet } from './hydrology.js?v=20270102-21';
import { sceneLighting } from './atmosphere.js?v=20270102-21';
import { ditchInfo, onPlanks } from './irrigation.js?v=20270102-21';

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
    !onPlanks(x,z,r) && !ditchInfo(x,z,1.4*r) && wheatWeight(x,z)<.12 && !waterInfo(x,z) &&
    (atElder || LANDMARKS.every(([a,b])=>Math.hypot(x-a,z-b)>r+4));
}

// Keep a few half-buried mossy stones on both banks, outside the span and
// its dry approaches. Share the same instancing and collisions as outcrops.
const bridgeRocks=[[8.55,-6.7,1.25],[-8.2,7.6,1.1],[9.5,13,1.4],[-8.8,-12,1.32]]
  .map(([s,u,r])=>{
    const [x,z]=bridgePoint(s,u);
    return {x,z,r,height:.8*r,yaw:6.283*hash2(x,z),moss:true,habitat:'bank',rank:0};
  });

// No scatter on ordinary slopes. Look uphill to locate a cliff foot,
// retaining only solitary, walk-blocking outcrops across all quality levels.
export function rockSeeds({cx,cz}) {
  const blocks=[];
  const x0=cx*CHUNK_SIZE-HALF_WORLD,z0=cz*CHUNK_SIZE-HALF_WORLD;
  for (const block of bridgeRocks) {
    const {x,z,r}=block;
    if (x>=x0 && x<x0+CHUNK_SIZE && z>=z0 && z<z0+CHUNK_SIZE && clearFoot(x,z,r)) blocks.push(block);
  }
  for (let i=0;i<55;i++) {
    const x=x0+hash2(i+z0,x0+1)*CHUNK_SIZE,z=z0+hash2(x0+i,z0+33)*CHUNK_SIZE;
    if (lakeMargin(x,z)>-12 || openShoulder(x,z)>.05) continue;
    const bank=streamBank(x,z,9);
    const road=roadDistance(x,z,8);
    const verge=road>4.8 && road<8;
    const h=sampleTerrainHeight(x,z);
    const dx=sampleTerrainHeight(x+3,z)-sampleTerrainHeight(x-3,z);
    const dz=sampleTerrainHeight(x,z+3)-sampleTerrainHeight(x,z-3);
    const rise=Math.hypot(dx,dz);
    const cliff=rise>1 && rise<5.3 && sampleTerrainHeight(x+dx*10/rise,z+dz*10/rise)-h>7;
    const habitat=bank?'bank':cliff?'cliff':verge?'verge':null;
    if (!habitat || hash2(z+21,x)>(bank?.46:cliff?.51:.065)) continue;
    const seam=valueNoise((x+.37*z)*.024,z*.011);
    const r=cliff && !bank ? 1.63+1.35*seam : 1.08+.75*seam;
    if (!clearOutlet(x,z,1.4*r) || !clearFoot(x,z,r) || blocks.some(b=>(b.x-x)**2+(b.z-z)**2<100)) continue;
    blocks.push({x,z,r,height:r*(.78+.32*hash2(z,x)),yaw:6.283*hash2(x,z),
      moss:habitat!=='cliff',habitat,rank:0});
  }
  return blocks;
}
