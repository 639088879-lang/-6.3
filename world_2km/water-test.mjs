import assert from 'node:assert/strict';
import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';
import { sampleTerrainHeight as terrain } from './src/height.js';
import { TerrainChunk, TerrainSampler } from './src/terrain.js';
import { wheatWeight } from './src/biomes.js';
import { QUALITY_PRESETS, EYE_HEIGHT } from './src/config.js';
import { SeasonState } from './src/season.js';
import { terrainMaterial } from './src/ground-material.js';
import { Watershed, mirrorView } from './src/watershed.js';
import { FollowCamera } from './src/follow-camera.js';
import { FrameMeter, inspectionStart } from './src/inspection.js';
import { waterLevel, riverSegments, bridgePoint, grotto, cavePoint, caveFloor, caveLength, fissures, fallZ, ledge, LIP, POOL, LAKE } from './src/hydrology.js';
import { constrainWalk, floorHeight, waterDepth, waterLanding, cameraFloor, ceilingHeight, WADE_LIMIT } from './src/water-contact.js';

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
// Check the actual bindings on both draws, including the nearly horizontal lip.
const cliff=root.getObjectByName('WaterfallCliff');
assert.equal(cliff.material,root.getObjectByName('WaterfallBoulders').material);
assert.equal(cliff.material.map,ground.userData.maps.mountain_rock.map);
assert.equal(cliff.material.normalMap,ground.userData.maps.mountain_rock.normalMap);
const rockShader={uniforms:{},vertexShader:T.f.meshphysical_vert,fragmentShader:T.f.meshphysical_frag};
cliff.material.onBeforeCompile(rockShader);
assert.match(rockShader.fragmentShader,/projectRock\(map,normalMap/);
assert.doesNotMatch(rockShader.fragmentShader,/mossMap|soilMap|dryMap|leafMap/);
// Weld by the exact float positions sent to the GPU. The passage, three
// skylights and cliff replace holes in the four adjoining terrain chunks.
// Only the outer perimeter of this 200 m square may have unmatched edges.
function verifyKarst() {
  const scene=new T.G(),sampler=new TerrainSampler(),tiles=[];
  for (const cx of [13,14]) for (const cz of [14,15]) {
    const tile=new TerrainChunk({scene,sampler,material:ground,cx,cz});
    tile.update(0,[0,0,0,0]);
    tiles.push(tile);
  }
  const vertices=new Map(),edges=new Map();
  const normals=new Map();
  let reversed=0;
  for (const mesh of [...scene.children,root.getObjectByName('BedrockInterior'),root.getObjectByName('WaterfallCliff')]) {
    const {index,attributes:{position:p,normal,bank}}=mesh.geometry;
    const ids=[];
    for (let i=0;i<p.count;i++) {
      const key=[p.getX(i),p.getY(i),p.getZ(i)].join();
      const x=p.getX(i),z=p.getZ(i);
      if (x>=ledge.left && x<=ledge.right && z>=fallZ-8 && z<=ledge.back) {
        if (bank) assert.equal(bank.getY(i),1,'uncovered rock at '+key);
        if (z>=fallZ && mesh.name!=='BedrockInterior' &&
            (z===ledge.back || x===ledge.left || x===ledge.right || z===ledge.crest)) {
          const n=[normal.getX(i),normal.getY(i),normal.getZ(i)];
          if (normals.has(key)) assert.deepEqual(n,normals.get(key),'broken rim normal at '+key);
          normals.set(key,n);
        }
      }
      if (!vertices.has(key)) vertices.set(key,vertices.size);
      ids.push(vertices.get(key));
    }
    for (let i=0;i<index.count;i++) {
      const a=index.array[i],b=index.array[i%3===2?i-2:i+1];
      if ((p.getX(a)===p.getX(b) && Math.abs(p.getX(a)-400)===100) ||
          (p.getZ(a)===p.getZ(b) && Math.abs(p.getZ(a)-500)===100)) continue;
      const u=ids[a],v=ids[b],key=Math.min(u,v)*1e6+Math.max(u,v);
      assert.notEqual(u,v,'collapsed edge on '+mesh.name);
      const previous=edges.get(key);
      if (previous===undefined) edges.set(key,u);
      else {
        assert.notEqual(previous,null,'more than two faces at an edge on '+mesh.name);
        if (previous!==v) reversed++;
        edges.set(key,null);
      }
    }
  }
  for (const tile of tiles) tile.dispose();
  const open=[...edges.values()].filter(id=>id!==null).length;
  assert.equal(open,0,'unmatched edges at cliff, passage or skylights');
  assert.equal(reversed,0,'inconsistent winding at cliff, passage or skylights');
  console.log('Karst seams',edges.size,'paired edges');
}
verifyKarst();
const sheetSet=new Set(basin.sheets);
const bins=new Map();
let shelfFaces=0,shelfGrade=0;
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
    if (mesh.name==='WaterfallCliff' && Math.max(az,bz,cz)>ledge.crest) {
      assert.ok(Math.min(az,bz,cz)>=ledge.crest && det<0,'rock face folded past crest');
      const x=(ax+bx+cx)/3,z=(az+bz+cz)/3,y=(p[a+1]+p[b+1]+p[c+1])/3;
      assert.ok(Math.abs(y-floorHeight(x,z))<.0001,'walkable shelf detached from bed at '+[x,z]);
      const dy=p[b+1]-p[a+1],ey=p[c+1]-p[a+1];
      shelfGrade=Math.max(shelfGrade,Math.hypot(dy*(cz-az)-ey*(bz-az),dy*(cx-ax)-ey*(bx-ax))/Math.abs(det));
      shelfFaces++;
    }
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
assert.ok(shelfFaces>2500 && shelfGrade<=Math.tan(50*Math.PI/180));
console.log('Rock shelf faces',shelfFaces,'maximum angle',Math.atan(shelfGrade)*180/Math.PI);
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
assert.ok(fall.boundingBox.min.y<=POOL && fall.boundingBox.max.y===LIP && LIP-POOL>=25 && LIP-POOL<=35);
// The complete first row of falling water must clear the lip, between
// two raised banks. Compare against the actual rock triangles.
const lip=fall.attributes.position;
let lipSamples=0;
for (let i=0;i<lip.count;i++) if (lip.getY(i)===LIP) {
  const x=lip.getX(i),z=lip.getZ(i);
  const bed=hits(x,z).filter(hit=>hit.name==='WaterfallCliff');
  assert.ok(bed.length && bed.every(hit=>hit.y<LIP),'blocked outlet at '+x);
  lipSamples++;
}
assert.ok(lipSamples>1);
console.log('Waterfall drop',LIP-POOL,'m, clear lip samples',lipSamples);
for (const x of [393,407.5]) {
  const z=ledge.crest+.5, bank=floorHeight(x,z);
  assert.ok(bank>LIP+1,'missing rock shoulder');
  const caps=hits(x,z).filter(hit=>hit.name==='WaterfallBoulders');
  assert.ok(caps.some(hit=>hit.y<bank) && caps.some(hit=>hit.y>bank),'unseated crest rock at '+x);
}
// Vertical rays through the two flanks and the space behind the curtain
// intersect multiple stones, with a clear entrance below the centre stack.
for (const [x,z] of [[380,500],[400,502.6],[421,500]]) {
  const rock=hits(x,z).filter(h=>h.name==='WaterfallBoulders');
  assert.ok(rock.length>=4,'missing boulders near '+[x,z]);
  if (x===400) assert.ok(rock.every(h=>h.y>POOL+6));
}

function walk(route,check=()=>{},feet) {
  const [x,z]=route[0];
  const state={x,z,groundY:floorHeight(x,z,feet)};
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
// The north shore follows the actual beach, including the submerged bed.
for (let x=-521;x<=-519;x+=.5) {
  for (let z=-404;z>=-424;z-=.25) {
    assert.equal(floorHeight(x,z,32),terrain(x,z));
    assert.equal(waterDepth(x,z,32),Math.max(0,LAKE-terrain(x,z)));
    assert.ok(!hits(x,z).some(h=>!h.wet));
  }
  const end=constrainWalk({x,z:-404,groundY:terrain(x,-404)},{x,z:-438});
  assert.ok(end.z< -411 && end.z> -438 && waterDepth(x,end.z)>.85);
}
const landing=waterLanding({x:-520,z:-560,playerY:124});
assert.ok(waterDepth(landing.x,landing.z,landing.groundY)<=WADE_LIMIT);
const shore={x:-510,z:-406,groundY:floorHeight(-510,-406)};
const stop=constrainWalk(shore,{x:-510,z:-443});
assert.ok(stop.z> -443 && waterDepth(stop.x,stop.z)<=WADE_LIMIT);
assert.equal(constrainWalk({...shore,creative:true},{x:-510,z:-443}).z,-443);

assert.equal(caveLength,75);
// A 22 cm ground probe must never reach the deleted height-field ramp.
for (const x of [383,390,396,404,410,417]) {
  const start={x,z:498,groundY:floorHeight(x,498)};
  const stop=constrainWalk(start,{x,z:504});
  assert.ok(stop.z>499 && stop.z+.22<500);
  assert.equal(cameraFloor(x,499.9,start.groundY+EYE_HEIGHT,start.groundY),Infinity);
}
for (const x of [390,400,410]) for (let z=500;z<=503.125;z+=.125) {
  const landed=waterLanding({x,z,playerY:200});
  assert.ok(landed.z<=500 || landed.z>=503.125);
  const away=landed.z+(landed.z<=500 ? -.4 : .4);
  assert.ok(Math.abs(constrainWalk(landed,{x:landed.x,z:away}).z-away)<1e-6);
}
for (const s of [1,13,23,45,65]) {
  const [x,z]=cavePoint(s);
  const inside=waterLanding({x,z,playerY:POOL+2});
  assert.equal(inside.groundY,caveFloor(x,z));
  if (s>3.125) assert.ok(waterLanding({x,z,playerY:230}).groundY>LIP-2);
}
const tunnel=Array.from({length:Math.floor((caveLength-7)*5)},(_,i)=>cavePoint(i*.2));
assert.ok(waterDepth(grotto.x,grotto.z,112)>1.4);
assert.ok(hits(grotto.x,grotto.z).some(r=>r.name==='GrottoPool'));
const rig=new FollowCamera(),camera=new T.b(60,1.45,.08,5000);
// Body barriers at the ledge and skylights must not extend into the sky.
for (const [x,z] of [[400,501],[400,503.125],[400,505],...fissures.map(f=>[f.x+1,f.z+1])]) {
  const groundY=floorHeight(x,z);
  for (const yaw of [0,Math.PI]) {
    rig.reset();
    const state={x,z,yaw,pitch:0,playerY:185,groundY,thirdPerson:true,creative:true};
    const distance=rig.update(camera,state,0,(a,b,y)=>cameraFloor(a,b,y,groundY),()=>[]);
    assert.ok(distance>3,'high-altitude camera hit a ground barrier at '+[x,z,yaw]);
  }
}
for (const thirdPerson of [false,true]) {
  const route=[[390,498],[400,498],...tunnel];
  const checkPassage=(x,z,y,previous)=>{
    const walls=hits(x,z).filter(r=>!r.wet);
    assert.ok(!walls.some(r=>r.y>y+.07 && r.y<y+2),'stone in passage');
    const state={x,z,playerY:y+EYE_HEIGHT,thirdPerson,pitch:-.19,
      yaw:Math.atan2(previous.x-x,previous.z-z)};
    rig.update(camera,state,1/60,(a,b,h)=>cameraFloor(a,b,h,y),()=>[]);
    const p=camera.position;
    assert.ok(p.y>cameraFloor(p.x,p.z,p.y,y));
  };
  const end=walk(route,checkPassage);
  assert.ok(Math.hypot(end.x-400,end.z-570)<7);
  const exit=walk(route.reverse(),checkPassage,end.groundY);
  assert.equal(exit.groundY,terrain(390,498));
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

// Sweep the four near-plane corners against the rendered rock at both
// walls. Include the maximum ballistic jump height and the pitch limits.
let corners=0;
for (const s of [2,9,21,33,47,56,63]) for (const side of [-1,1]) {
  const [x,z]=cavePoint(s);
  const at=constrainWalk({x,z,groundY:caveFloor(x,z)},{x:x+side*10,z});
  const feet=caveFloor(at.x,at.z);
  for (const thirdPerson of [false,true]) for (const lift of [0,8.2**2/40]) {
    const playerY=Math.min(feet+EYE_HEIGHT+lift,ceilingHeight(at.x,at.z,feet)-.24);
    for (let i=0;i<12;i++) for (const pitch of [-65,0,75]) {
      rig.reset();
      const state={...at,playerY,thirdPerson,yaw:i*Math.PI/6,pitch:pitch*Math.PI/180};
      rig.update(camera,state,1,(a,b,h)=>cameraFloor(a,b,h,feet),()=>[]);
      camera.updateMatrixWorld();
      for (const u of [-1,1]) for (const v of [-1,1]) {
        const p=new T.V(u,v,-1).unproject(camera);
        if (p.z<500) continue;
        const y=caveFloor(p.x,p.z);
        const stone=hits(p.x,p.z).filter(r=>r.name==='BedrockInterior');
        assert.ok(stone.some(r=>Math.abs(r.y-y)<.05),'camera left the cave at '+p.toArray());
        assert.ok(p.y>y && !stone.some(r=>r.y>y+.05 && r.y<=p.y),'camera clipped rock at '+p.toArray());
        corners++;
      }
    }
  }
}
console.log('Cave camera corners',corners);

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
// The stream at the crest is horizontally within the pool reflection
// radius, but its water surface is a full waterfall higher.
for (const [name,level] of [['waterfall',POOL],['crest',LIP],['cave',null],['grotto',null],
  ['shore',LAKE],['bridge',29.7],['wheat',waterLevel(100,-155)],['forest',null]]) {
  const view=inspectionStart(name);
  const {x,z,groundY,yaw,pitch}=view;
  assert.equal(floorHeight(x,z,groundY),groundY);
  assert.ok(waterDepth(x,z,groundY)<=WADE_LIMIT);
  camera.position.set(x,groundY+EYE_HEIGHT,z);
  camera.rotation.set(pitch,yaw,0,'YXZ');
  basin.update(view,QUALITY_PRESETS.high,{renderer,sun,scene:root},camera);
  assert.equal(basin.uniforms.useMirror.value,Number(level!==null),name);
  if (level!==null) assert.ok(Math.abs(basin.uniforms.mirrorLevel.value-level)<.1,name);
}
assert.equal(inspectionStart('overview'),null);
assert.equal(inspectionStart('unknown'),null);
const meter=new FrameMeter();
meter.sample(0,'low',false);
meter.sample(5000,'low',true);
meter.sample(7000,'low',true);
for (let i=1;i<=300;i++) meter.sample(7000+1000*i/30,'low',true);
assert.equal(meter.result.fps,30);
assert.ok(Math.abs(meter.result.p95-1000/30)<.001);
meter.sample(18000,'low',false);
for (let i=1;i<=540;i++) meter.sample(18000+1000*i/60,'low',true);
assert.equal(meter.result.fps,54.1); // Include the one-second stall.
meter.sample(28000,'high',true);
assert.equal(meter.result,null);
basin.dispose();
ground.dispose();
assert.equal(root.children.length,0);
console.log('Water samples',samples,'max bridge grade',grade.toFixed(4),'cave walk',caveLength.toFixed(1),'m');
