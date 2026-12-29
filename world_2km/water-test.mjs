import assert from 'node:assert/strict';
import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';
import { sampleTerrainHeight as terrain } from './src/height.js';
import { wheatWeight } from './src/biomes.js';
import { waterLevel } from './src/hydrology.js';
import { QUALITY_PRESETS, EYE_HEIGHT } from './src/config.js';
import { SeasonState } from './src/season.js';
import { terrainMaterial } from './src/ground-material.js';
import { Watershed, mirrorView } from './src/watershed.js';
import { FollowCamera } from './src/follow-camera.js';
import { riverSegments, bridgePoint, grotto, cavePoint, caveLength, fissures, DOCK, POOL, LAKE } from './src/hydrology.js';
import { constrainWalk, floorHeight, waterDepth, waterLanding, cameraFloor, WADE_LIMIT } from './src/water-contact.js';

// Measure the wet cross-sections normal to flow, excluding the source,
 // plunge pool and the point where the channel opens into the lake.
const widths=[],verges=[];
for (const r of riverSegments) {
  const n=Math.ceil(Math.hypot(r.x-r.a,r.z-r.b));
  for (let j=0;j<n;j++) {
    const x=r.a+(r.x-r.a)*j/n,z=r.b+(r.z-r.b)*j/n;
    if (z>474 || x< -367) continue;
    let width=0;
    for (const side of [-1,1]) {
      const p=d=>[x+side*r.dz*d,z-side*r.dx*d];
      let d=0;
      while (d<14 && terrain(...p(d))<waterLevel(...p(d))) d+=.1;
      width+=d;
      if (side===1 && z< -123 && z> -212) {
        let v=0;
        while (v<10 && wheatWeight(...p(d+v))<.5) v+=.1;
        verges.push(v);
      }
    }
    widths.push(width);
  }
}
assert.ok(widths.length>1200 && Math.min(...widths)>=10 && Math.max(...widths)<=14.001);
assert.ok(verges.length>90 && Math.min(...verges)>=1.999 && Math.max(...verges)<=4.001);
assert.equal(DOCK.width,2.5);
assert.ok(DOCK.length>=8 && DOCK.length<=12);
for (let i=0;i<24;i++) {
  const a=i*Math.PI/24;
  let diameter=0;
  for (const sign of [-1,1]) {
    let d=0;
    while (d<185 && terrain(-520+sign*d*Math.cos(a),-560+sign*d*Math.sin(a))<LAKE) d++;
    diameter+=d;
  }
  assert.ok(diameter>=250 && diameter<=350);
}
console.log('Wet cross sections',widths.length,Math.min(...widths).toFixed(1),Math.max(...widths).toFixed(1),
  'wheat verges',verges.length,Math.min(...verges).toFixed(1),Math.max(...verges).toFixed(1));

const root=new T.G(),season=new SeasonState(),ground=terrainMaterial(season);
const basin=new Watershed(root,ground.userData,season);
const sheetSet=new Set(basin.sheets);
const bins=new Map();
// Index the actual horizontal footprints. Test the water triangles, stone
// courses and passage independently of the functions that drive collision.
for (const mesh of basin.group.children) {
  if (!mesh.geometry || mesh.isInstancedMesh) continue;
  const {position}=mesh.geometry.attributes;
  const p=position.array, idx=mesh.geometry.index.array;
  assert.ok(p.every(Number.isFinite),mesh.name);
  assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite),mesh.name);
  for (let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    const ax=p[a],az=p[a+2],bx=p[b],bz=p[b+2],cx=p[c],cz=p[c+2];
    const det=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);
    if (Math.abs(det)<1e-8) continue;
    const tri={p,a,b,c,det,ax,az,bx,bz,cx,cz,mesh};
    for (let x=Math.floor(Math.min(ax,bx,cx)/3);x<=Math.floor(Math.max(ax,bx,cx)/3);x++)
      for (let z=Math.floor(Math.min(az,bz,cz)/3);z<=Math.floor(Math.max(az,bz,cz)/3);z++) {
        const key=x+z*1024;
        if (!bins.has(key)) bins.set(key,[]);
        bins.get(key).push(tri);
      }
  }
}
function hits(x,z) {
  const out=[];
  for (const t of bins.get(Math.floor(x/3)+Math.floor(z/3)*1024)??[]) {
    const {p,a,b,c,det,ax,az,bx,bz,cx,cz,mesh}=t;
    const u=((x-ax)*(cz-az)-(cx-ax)*(z-az))/det;
    const v=((bx-ax)*(z-az)-(x-ax)*(bz-az))/det;
    if (Math.min(u,v,1-u-v)<-1e-7) continue;
    out.push({name:mesh.name,wet:sheetSet.has(mesh),y:p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v});
  }
  return out;
}
let samples=0;
for (const {x,z,y,a,b,h} of riverSegments) {
  assert.ok(y<=h);
  const n=Math.ceil(4*Math.hypot(x-a,z-b));
  for (let i=0;i<=n;i++) {
    const px=a+(x-a)*i/n,pz=b+(z-b)*i/n;
    const floor=floorHeight(px,pz,pz>500?170:0);
    const water=hits(px,pz).find(r=>r.wet && r.y>floor+.04);
    assert.ok(water,'dry at '+px+','+pz);
    assert.ok(Math.abs(water.y-(h+(y-h)*i/n))<.45,[px,pz,water.y,h+(y-h)*i/n].join());
    samples++;
  }
}
assert.ok(hits(-520,-560).some(r=>r.wet && Math.abs(r.y-LAKE)<.001));
assert.ok(waterDepth(-520,-560)>10 && waterDepth(400,489)>4.5);
assert.ok(waterDepth(100,-155)>.1);
const fall=root.getObjectByName('FallingWater').geometry;
fall.computeBoundingBox();
assert.ok(fall.boundingBox.min.y<=POOL && fall.boundingBox.max.y===164 && fall.boundingBox.max.y-POOL===52);

function walk(route,check=()=>{}) {
  const [x,z]=route[0];
  const state={x,z,groundY:floorHeight(x,z)};
  for (const [x,z] of route.slice(1)) {
    const p=constrainWalk(state,{x,z});
    assert.ok(Math.hypot(x-p.x,z-p.z)<1e-5,'blocked at '+x+','+z);
    const y=floorHeight(x,z,state.groundY);
    check(x,z,y,state);
    Object.assign(state,{x,z,groundY:y});
  }
  return state;
}
let grade=0;
const crossing=Array.from({length:241},(_,i)=>bridgePoint(i/10-12));
walk(crossing,(x,z,y,s)=>{
  grade=Math.max(grade,Math.abs(y-s.groundY)*10);
  assert.equal(waterDepth(x,z,y),0);
  if (Math.abs(z+390)<10.45)
    assert.ok(hits(x,z).some(r=>r.name==='BluestoneArch' && Math.abs(y-r.y)<.046));
});
assert.ok(grade<.08);
walk(crossing.reverse());
walk([[88,-155],[111,-155]]);
walk(Array.from({length:121},(_,i)=>[DOCK.x,DOCK.z+1-i/10]));
const landing=waterLanding({x:-520,z:-560,playerY:124});
assert.ok(waterDepth(landing.x,landing.z,landing.groundY)<=WADE_LIMIT);
const shore={x:-510,z:-406,groundY:floorHeight(-510,-406)};
const stop=constrainWalk(shore,{x:-510,z:-443});
assert.ok(stop.z> -443 && waterDepth(stop.x,stop.z)<=WADE_LIMIT);
assert.equal(constrainWalk({...shore,creative:true},{x:-510,z:-443}).z,-443);

assert.equal(caveLength,75);
const tunnel=Array.from({length:Math.floor((caveLength-7)*5)},(_,i)=>cavePoint(i*.2));
assert.ok(waterDepth(grotto.x,grotto.z,112)>1.4);
assert.ok(hits(grotto.x,grotto.z).some(r=>r.name==='GrottoPool'));
const rig=new FollowCamera(),camera=new T.b(60,1.45,.08,5000);
for (const thirdPerson of [false,true]) {
  const end=walk([[390,498],[400,498],...tunnel],(x,z,y,previous)=>{
    const walls=hits(x,z).filter(r=>!r.wet);
    assert.ok(!walls.some(r=>r.y>y+.07 && r.y<y+2),'stone in passage');
    const state={x,z,playerY:y+EYE_HEIGHT,thirdPerson,pitch:-.19,
      yaw:Math.atan2(previous.x-x,previous.z-z)};
    rig.update(camera,state,1/60,(a,b,h)=>cameraFloor(a,b,h,y),()=>[]);
    const p=camera.position;
    assert.ok(p.y>cameraFloor(p.x,p.z,p.y,y));
  });
  assert.ok(Math.hypot(end.x-400,end.z-570)<7);
}
const [x,z]=cavePoint(20);
const wall=constrainWalk({x,z,groundY:floorHeight(x,z,112)},{x:x+15,z});
assert.ok(wall.x<x+4.6);
for (const f of fissures) {
  const s=f.s+f.span/2;
  assert.ok(!hits(...cavePoint(s)).some(r=>r.name==='BedrockInterior' && r.y>115 && r.y<119));
  assert.ok(hits(...cavePoint(f.s-4)).some(r=>r.name==='BedrockInterior' && r.y>115 && r.y<119));
}
assert.equal(basin.effects.children.filter(o=>o.name==='FissureShaft').length,3);

// Exercise quality switching and mirror-plane clipping without any browser.
camera.position.set(-520,31,-414);
camera.lookAt(-520,LAKE,-445);
const mirror=new T.b();
assert.ok(mirrorView(camera,mirror,LAKE));
assert.ok(Math.abs(mirror.position.y-(2*LAKE-31))<1e-6);
assert.ok(new T.V(-520,LAKE-1,-430).project(mirror).z< -1);
assert.ok(new T.V(-520,LAKE+1,-430).project(mirror).z> -1);
let renders=0,copies=0,target=null;
const renderer={shadowMap:{autoUpdate:true},getRenderTarget:()=>target,setRenderTarget:t=>target=t,
  render(){ assert.ok(target?.isWebGLRenderTarget); renders++; },
  getDrawingBufferSize:v=>v.set(1024,768),copyFramebufferToTexture(){ copies++; }};
const sun=new T.D(0xffe1b5,3.05);
sun.position.set(-310,306,268);
const state={x:-520,z:-414,groundY:29,grounded:true};
for (const id of ['high','medium','low']) {
  season.setSeason(id==='medium'?'winter':'summer');
  basin.update(state,QUALITY_PRESETS[id],{renderer,sun,scene:root},camera);
  for (const sheet of basin.sheets) sheet.onBeforeRender(renderer);
  assert.equal(basin.uniforms.useMirror.value,Number(id==='high'));
  assert.equal(basin.uniforms.refraction.value,Number(id==='high'));
  assert.equal(basin.uniforms.snow.value,Number(id==='medium'));
  assert.ok(basin.ecology.pebbles.count>20 && !('reeds' in basin.ecology));
  assert.ok(!target && renderer.shadowMap.autoUpdate);
  if (id!=='high') assert.ok(!basin.target && !basin.bottom);
}
assert.equal(renders,1);
assert.equal(copies,1);
basin.dispose();
ground.dispose();
assert.equal(root.children.length,0);
console.log('Water samples',samples,'max bridge grade',grade.toFixed(4),'cave walk',caveLength.toFixed(1),'m');
