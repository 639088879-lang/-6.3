import assert from 'node:assert/strict';
import { verifyIrrigation } from './irrigation-test.mjs';
import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';
import { sampleTerrainHeight as terrain } from './src/height.js';
import { TerrainChunk, TerrainSampler } from './src/terrain.js';
import { surfaceColor, wheatWeight, regionAt } from './src/biomes.js';
import { QUALITY_PRESETS, EYE_HEIGHT, HALF_WORLD, CHUNK_SIZE, WALK_LIMIT } from './src/config.js';
import { SeasonState } from './src/season.js';
import { terrainMaterial } from './src/ground-material.js';
import { Watershed, mirrorView } from './src/watershed.js';
import { FollowCamera } from './src/follow-camera.js';
import { FrameMeter, inspectionStart } from './src/inspection.js';
import { waterLevel, riverSegments, bridgePoint, grotto, cavePoint, caveFloor, caveLength, fissures, mouthX, mouthZ, lakeX, lakeZ, poolZ, plungeZ, clearOutlet, springX, springZ, portal, opening, POOL, LAKE } from './src/hydrology.js';
import { constrainWalk, floorHeight, waterDepth, waterLanding, cameraFloor, ceilingHeight, WADE_LIMIT } from './src/water-contact.js';

// Measure the wet cross-sections normal to flow, excluding the source,
// pool and the point where the channel opens into the lake.
const widths=[],verges=[];
for (const r of riverSegments) {
  const n=Math.ceil(Math.hypot(r.x-r.a,r.z-r.b));
  for (let j=0;j<n;j++) {
    const x=r.a+(r.x-r.a)*j/n,z=r.b+(r.z-r.b)*j/n;
    if (z>mouthZ-26 || x<lakeX+153) continue;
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
assert.ok(widths.length>2100 && Math.min(...widths)>=10 && Math.max(...widths)<=14.001);
assert.ok(verges.length>90 && Math.min(...verges)>=1.999 && Math.max(...verges)<=4.001);
for (let i=0;i<24;i++) {
  const a=i*Math.PI/24;
  let diameter=0;
  for (const sign of [-1,1]) {
    let d=0;
    while (d<185 && terrain(lakeX+sign*d*Math.cos(a),lakeZ+sign*d*Math.sin(a))<LAKE) d++;
    diameter+=d;
  }
  assert.ok(diameter>=250 && diameter<=350);
}
console.log('Wet cross sections',widths.length,Math.min(...widths).toFixed(1),Math.max(...widths).toFixed(1),
  'wheat verges',verges.length,Math.min(...verges).toFixed(1),Math.max(...verges).toFixed(1));

const root=new T.G(),season=new SeasonState(),ground=terrainMaterial(season);
const basin=new Watershed(root,ground.userData,season);
// Only the spring curtain is needed. Keep the former shelf and its
// overhanging boulders out of the playable passage.
for (const name of ['ImpactMist','WaterfallCliff','WaterfallBoulders'])
  assert.equal(root.getObjectByName(name),undefined,name);
const shader={uniforms:{},vertexShader:T.f.meshphysical_vert,fragmentShader:T.f.meshphysical_frag};
basin.sheets[0].material.onBeforeCompile(shader);
assert.doesNotMatch(shader.fragmentShader,/\bfoam\b|\bimpact\b/);
assert.notDeepEqual(inspectionStart('waterfall'),inspectionStart('pool'));
assert.deepEqual(inspectionStart('crest'),inspectionStart('hillside'));
assert.notEqual(regionAt(mouthX,mouthZ+10,terrain(mouthX,mouthZ+10)),'waterbed');
// Weld by the exact float positions sent to the GPU. The passage, three
// skylights and arch replace holes in the four adjoining terrain chunks.
// Only the outer perimeter of this 200 m square may have unmatched edges.
function verifyKarst() {
  const scene=new T.G(),sampler=new TerrainSampler(),tiles=[];
  const column=(mouthX+HALF_WORLD)/CHUNK_SIZE, row=(mouthZ+HALF_WORLD)/CHUNK_SIZE;
  for (const cx of [column-1,column]) for (const cz of [row-1,row]) {
    const tile=new TerrainChunk({scene,sampler,material:ground,cx,cz});
    tile.update(0,[0,0,0,0]);
    tiles.push(tile);
  }
  const vertices=new Map(),edges=new Map();
  let restored=0;
  let reversed=0;
  for (const mesh of [...scene.children,root.getObjectByName('BedrockInterior'),root.getObjectByName('CaveMouth')]) {
    const {index,attributes:{position:p,bank}}=mesh.geometry;
    const ids=[];
    for (let i=0;i<p.count;i++) {
      const key=[p.getX(i),p.getY(i),p.getZ(i)].join();
      const x=p.getX(i),z=p.getZ(i);
      if (bank && x>=mouthX-43.75 && x<=mouthX+43.75 && z>=mouthZ && z<=mouthZ+caveLength) {
        assert.equal(bank.itemSize,1,'only river depth should be sent to terrain');
        if (!opening(x,z)) assert.equal(p.getY(i),Math.fround(terrain(x,z)));
      }
      if (!vertices.has(key)) vertices.set(key,vertices.size);
      ids.push(vertices.get(key));
    }
    if (bank) for (let i=0;i<index.count;i+=3) {
      const [a,b,c]=index.array.subarray(i,i+3);
      const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;
      if (x<mouthX-43.75 || x>mouthX+43.75 || z<mouthZ || z>mouthZ+caveLength) continue;
      const y=(p.getY(a)+p.getY(b)+p.getY(c))/3;
      assert.ok(Math.abs(y-floorHeight(x,z))<.0001,'detached hill at '+[x,z]);
      restored+=Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-
        (p.getX(c)-p.getX(a))*(p.getZ(b)-p.getZ(a)))/2;
    }
    for (let i=0;i<index.count;i++) {
      const a=index.array[i],b=index.array[i%3===2?i-2:i+1];
      if ((p.getX(a)===p.getX(b) && Math.abs(p.getX(a)-mouthX)===100) ||
          (p.getZ(a)===p.getZ(b) && Math.abs(p.getZ(a)-mouthZ)===100)) continue;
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
  assert.equal(open,0,'unmatched edges at arch, passage or skylights');
  assert.equal(reversed,0,'inconsistent winding at arch, passage or skylights');
  const holes=(portal.right-portal.left)*(portal.back-mouthZ)+fissures.reduce((a,f)=>a+3.125*f.span,0);
  assert.ok(Math.abs(restored-(87.5*caveLength-holes))<.001,'missing ordinary terrain');
  console.log('Karst seams',edges.size,'paired edges, restored terrain',restored,'m²');
}
verifyKarst();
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
    if (mesh.name==='BedrockInterior' && Math.min(az,bz,cz)>=portal.back) {
      for (const k of [a,b,c])
        assert.ok(p[k+1]<=terrain(p[k],p[k+2])+.0001,'cave protrudes through hillside');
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
function hits(x,z) {
  const out=[];
  for (const t of bins.get(Math.floor(x/3)+Math.floor(z/3)*1024)??[]) {
    const {p,a,b,c,det,ax,az,bx,bz,cx,cz,mesh}=t;
    const u=((x-ax)*(cz-az)-(cx-ax)*(z-az))/det;
    const v=((bx-ax)*(z-az)-(x-ax)*(bz-az))/det;
    if (Math.min(u,v,1-u-v)<-1e-7) continue;
    // Water fragments use the interpolated column, including negative
    // depths at dry vertices. Count only fragments the shader keeps.
    const water=sheetSet.has(mesh);
    if (water) {
      const depths=mesh.geometry.attributes.color.array;
      if (depths[a]*(1-u-v)+depths[b]*u+depths[c]*v<=.001) continue;
    }
    out.push({name:mesh.name,wet:water,y:p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v});
  }
  return out;
}
await verifyIrrigation(basin,hits);
// Test the rendered curtain against the actual rock triangles and wet
// surface. The lip must start in rock and the lower edge must enter water.
const fall=root.getObjectByName('FallingWater');
{
  assert.ok(fall?.parent===basin.effects && fall.visible);
  assert.ok(fall.material.transparent && !fall.material.depthWrite && fall.layers.isEnabled(1));
  assert.equal(fall.material.side,T.X,'waterfall must be visible on the way out');
  assert.ok(fall.material.forceSinglePass && basin.sheets.every(s=>s.renderOrder<fall.renderOrder));
  assert.equal(fall.material.uniforms.seconds,basin.uniforms.seconds);
  assert.equal(fall.material.uniforms.sunRay,basin.uniforms.sunRay);
  assert.equal(fall.material.uniforms.irradiance,basin.uniforms.irradiance);
  const {position,uv}=fall.geometry.attributes;
  let lips=0,feet=0,maxDepth=0;
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    if (!uv.getY(i)) {
      assert.ok(hits(x,z).some(h=>h.name==='CaveMouth' && h.y>=y && h.y-y<.4),
        'unsupported curtain at '+[x,y,z]);
      lips++;
    } else if (uv.getY(i)===1) {
      assert.ok(hits(x,z).some(h=>h.wet && h.y>y && h.y-y<.21),'dry cascade at '+[x,z]);
      assert.ok(Math.abs(z-plungeZ)<.25 && y>terrain(x,z),'cascade misses the shallow apron');
      maxDepth=Math.max(maxDepth,waterDepth(x,z));
      feet++;
    } else {
      assert.ok(y<position.getY(i-lips) && z<position.getZ(i-lips));
    }
  }
  assert.ok(lips>32 && lips===feet);
  assert.ok(maxDepth<=WADE_LIMIT,'deep cascade at '+maxDepth);
  console.log('Cascade seated in arch and pool',lips,'columns, max depth',maxDepth.toFixed(3),'m');
}
let samples=0,previous;
for (const {x,z,y,a,b,h} of riverSegments) {
  assert.ok(y<=h);
  if (previous) assert.deepEqual([a,b,h],previous,'disconnected spring channel');
  assert.ok(h-y<=.55*Math.hypot(x-a,z-b),'vertical step in stream');
  previous=[x,z,y];
  const n=Math.ceil(4*Math.hypot(x-a,z-b));
  for (let i=0;i<=n;i++) {
    const px=a+(x-a)*i/n,pz=b+(z-b)*i/n;
    const floor=floorHeight(px,pz,0);
    const water=hits(px,pz).find(r=>r.wet && r.y>floor+.04);
    assert.ok(water,'dry at '+px+','+pz);
    assert.ok(Math.abs(water.y-(h+(y-h)*i/n))<.45,[px,pz,water.y,h+(y-h)*i/n].join());
    samples++;
  }
}
assert.ok(hits(lakeX,lakeZ).some(r=>r.wet && Math.abs(r.y-LAKE)<.001));
assert.ok(waterDepth(lakeX,lakeZ)>10 && waterDepth(mouthX,poolZ)>4.5);
assert.ok(waterDepth(100,-155)>.1);
// Test the shore between channel stations, including the doorway and
// lateral inflow. A centre-line test alone misses a clipped shoreline.
{
  let wet=0,missing=0,extra=0,maxError=0,worst;
  for (let z=mouthZ-35;z<=mouthZ+20;z+=.25) for (let x=mouthX-25;x<=mouthX+40;x+=.25) {
    const floor=terrain(x,z),depth=waterLevel(x,z)-floor;
    const sheet=hits(x,z).find(h=>h.name.startsWith('Water_') && h.y>=floor);
    if (depth>.05) {
      wet++;
      if (!sheet) missing++;
      else {
        const error=Math.abs(sheet.y-floor-depth);
        if (error>maxError) { maxError=error; worst=[x,z]; }
      }
    } else if (sheet && depth<-.05) extra++;
  }
  console.log('Pool shore',{wet,missing,extra,maxError,worst});
  assert.ok(wet>13000 && !missing && !extra,'clipped or flooded pool shore');
  assert.ok(maxError<.05,'water level differs from the mesh by more than 5 cm at '+worst);
}
// Catch a crease where the protective roof meets the natural hill.
// Compare consecutive cross-slope tangents outside the cutaway arch.
{
  const step=portal.back-mouthZ;
  let turn=0,location;
  for (let dz=2*step;dz<=6*step;dz+=step) for (let dx=-4*step;dx<=4*step;dx+=step) {
    const h=u=>terrain(mouthX+dx+u,mouthZ+dz);
    const a=Math.atan2(h(0)-h(-step),step),b=Math.atan2(h(step)-h(0),step);
    const change=Math.abs(a-b)*180/Math.PI;
    if (change>turn) { turn=change; location=[mouthX+dx,mouthZ+dz]; }
  }
  const {color,position}=root.getObjectByName('BedrockInterior').geometry.attributes;
  let min=1,max=0;
  for (let i=0;i<color.count;i++) {
    min=Math.min(min,color.getY(i));
    max=Math.max(max,color.getY(i));
  }
  console.log('Roof tangent change (deg)',turn,location,'cave tint range',min,max);
  assert.ok(turn<22,'abrupt slope across cave roof at '+location);
  assert.ok(min>.28 && max-min>.35 && max<.85,'cave material lost its shadow floor or highlights');
  // Check the actual floor under each opening, not just the brightest
  // vertex, which could be at the entrance even if the tunnel was dark.
  for (const f of fissures) {
    const [cx,cz]=cavePoint(f.s+f.span*.5);
    let n=0,sum=0;
    for (let i=0;i<color.count;i++) {
      if (Math.abs(position.getZ(i)-cz)>.4 || Math.abs(position.getX(i)-cx)>1 ||
          position.getY(i)>POOL+1.5) continue;
      n++;
      sum+=color.getY(i);
    }
    assert.ok(n>10 && sum/n>.55,'unlit floor under skylight at '+f.s);
  }
}
// The hill behind the new spring remains dry and walkable.
for (const z of [mouthZ+5,mouthZ+10,mouthZ+15]) for (let x=mouthX-20;x<=mouthX+20;x+=.5) {
  assert.equal(waterDepth(x,z),0);
  if (Math.abs(x-mouthX)<15) assert.equal(surfaceColor(x,z).water,0);
  assert.ok(!hits(x,z).some(hit=>hit.wet && hit.y>terrain(x,z)));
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
// Walk across both former shoulders, then around each end of the arch.
for (const z of [mouthZ+5,mouthZ+10,mouthZ+15]) {
  const route=[[mouthX-20,z],[mouthX+20,z]];
  walk(route);
  walk(route.reverse());
}
for (const x of [mouthX-17,mouthX+17]) walk([[x,mouthZ-2],[x,mouthZ+8],[x,mouthZ-2]]);
assert.equal(waterDepth(mouthX,mouthZ),0);
assert.ok(waterDepth(mouthX,mouthZ-3.125)>0);
for (const {x,z} of fissures) {
  const start={x:x-1,z:z+1,groundY:terrain(x-1,z+1)};
  const end=constrainWalk(start,{x:x+4,z:z+1});
  assert.ok(end.x<x,'walked through skylight');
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
for (let x=lakeX-1;x<=lakeX+1;x+=.5) {
  for (let z=lakeZ+156;z>=lakeZ+136;z-=.25) {
    assert.equal(floorHeight(x,z,32),terrain(x,z));
    assert.equal(waterDepth(x,z,32),Math.max(0,LAKE-terrain(x,z)));
    assert.ok(!hits(x,z).some(h=>!h.wet));
  }
  const end=constrainWalk({x,z:lakeZ+156,groundY:terrain(x,lakeZ+156)},{x,z:lakeZ+122});
  assert.ok(end.z< lakeZ+149 && end.z> lakeZ+122 && waterDepth(x,end.z)>.85);
}
const landing=waterLanding({x:lakeX,z:lakeZ,playerY:124});
assert.ok(waterDepth(landing.x,landing.z,landing.groundY)<=WADE_LIMIT);
const shore={x:lakeX+10,z:lakeZ+154,groundY:floorHeight(lakeX+10,lakeZ+154)};
const stop=constrainWalk(shore,{x:lakeX+10,z:lakeZ+117});
assert.ok(stop.z> lakeZ+117 && waterDepth(stop.x,stop.z)<=WADE_LIMIT);
assert.equal(constrainWalk({...shore,creative:true},{x:lakeX+10,z:lakeZ+117}).z,lakeZ+117);

for (const v of [-WALK_LIMIT,WALK_LIMIT]) {
  const landed=waterLanding({x:v,z:v,playerY:350});
  assert.deepEqual([landed.x,landed.z],[v,v]);
}
assert.equal(caveLength,75);
// A 22 cm ground probe must never reach the deleted height-field ramp.
for (const x of [mouthX-10,mouthX-4,mouthX+4,mouthX+10]) {
  const start={x,z:mouthZ-2,groundY:floorHeight(x,mouthZ-2)};
  const stop=constrainWalk(start,{x,z:mouthZ+4});
  assert.ok(stop.z>mouthZ-1 && stop.z+.22<mouthZ);
  assert.equal(cameraFloor(x,mouthZ-.1,start.groundY+EYE_HEIGHT,start.groundY),Infinity);
}
for (const x of [mouthX-10,mouthX,mouthX+10]) for (let z=mouthZ;z<=portal.back;z+=.125) {
  const landed=waterLanding({x,z,playerY:200});
  assert.ok(landed.z<=mouthZ || landed.z>=portal.back);
  const away=landed.z+(landed.z<=mouthZ ? -.4 : .4);
  assert.ok(Math.abs(constrainWalk(landed,{x:landed.x,z:away}).z-away)<1e-6);
}
for (const s of [1,13,23,45,65]) {
  const [x,z]=cavePoint(s);
  const inside=waterLanding({x,z,playerY:POOL+2});
  assert.equal(inside.groundY,caveFloor(x,z));
  if (s>3.125) {
    const above=waterLanding({x,z,playerY:230});
    assert.equal(above.groundY,terrain(above.x,above.z));
    assert.ok(above.groundY>ceilingHeight(above.x,above.z,POOL)+.5);
  }
}
const tunnel=Array.from({length:Math.floor((caveLength-7)*5)},(_,i)=>cavePoint(i*.2));
assert.ok(waterDepth(grotto.x,grotto.z,112)>1.4);
assert.ok(hits(grotto.x,grotto.z).some(r=>r.name==='GrottoPool'));
const rig=new FollowCamera(),camera=new T.b(60,1.45,.08,5000);
// Body barriers at the arch and skylights must not extend into the sky.
for (const [x,z] of [[mouthX,mouthZ+1],[mouthX,portal.back],[mouthX,mouthZ+5],...fissures.map(f=>[f.x+1,f.z+1])]) {
  const groundY=floorHeight(x,z);
  for (const yaw of [0,Math.PI]) {
    rig.reset();
    const state={x,z,yaw,pitch:0,playerY:185,groundY,thirdPerson:true,creative:true};
    const distance=rig.update(camera,state,0,(a,b,y)=>cameraFloor(a,b,y,groundY),()=>[]);
    assert.ok(distance>3,'high-altitude camera hit a ground barrier at '+[x,z,yaw]);
  }
}
for (const thirdPerson of [false,true]) {
  const route=[[mouthX-10,mouthZ-2],[mouthX-5,mouthZ-2],[mouthX,plungeZ-.3],
    ...Array.from({length:15},(_,i)=>[mouthX,plungeZ-.3+(mouthZ-plungeZ+.3)*(i+1)/16]),...tunnel];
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
  assert.ok(Math.hypot(end.x-mouthX,end.z-mouthZ-70)<7);
  const exit=walk(route.reverse(),checkPassage,end.groundY);
  assert.equal(exit.groundY,terrain(mouthX-10,mouthZ-2));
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
        if (p.z<mouthZ) continue;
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
camera.position.set(lakeX,31,lakeZ+146);
camera.lookAt(lakeX,LAKE,lakeZ+115);
const mirror=new T.b();
assert.ok(mirrorView(camera,mirror,LAKE));
assert.ok(Math.abs(mirror.position.y-(2*LAKE-31))<1e-6);
assert.ok(new T.V(lakeX,LAKE-1,lakeZ+130).project(mirror).z< -1);
assert.ok(new T.V(lakeX,LAKE+1,lakeZ+130).project(mirror).z> -1);
let renders=0,copies=0,target=null;
const renderer={shadowMap:{autoUpdate:true},getRenderTarget:()=>target,setRenderTarget:t=>target=t,
  render(){ assert.ok(target?.isWebGLRenderTarget); renders++; },
  getDrawingBufferSize:v=>v.set(1024,768),copyFramebufferToTexture(){ copies++; }};
const sun=new T.D(0xffe1b5,3.05);
sun.position.set(-310,306,268);
const state={x:lakeX,z:lakeZ+146,groundY:29,grounded:true};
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
const zones=[[mouthX,mouthZ,18],[mouthX+24,poolZ+4,10],[mouthX-2,mouthZ-28,7],[springX,springZ,9]];
for (const [x,z,r] of zones) for (const quality of Object.values(QUALITY_PRESETS)) {
  assert.ok(!clearOutlet(x+r+.1,z,.2),'a rock can overhang the outlet');
  basin.ecology.update({x,z,overview:false},quality);
  const {pebbles}=basin.ecology;
  const matrix=new T.e();
  for (let i=0;i<pebbles.count;i++) {
    pebbles.getMatrixAt(i,matrix);
    const m=matrix.elements;
    const width=Math.hypot(m[0],m[2]);
    assert.ok(Math.hypot(m[12]-x,m[14]-z)>r+width,'gravel at '+[x,z]);
    assert.ok(clearOutlet(m[12],m[14],width));
  }
}
// Only the pool, not the dry hill above the cave, needs a mirror.
for (const [name,level] of [['pool',POOL],['waterfall',POOL],['planks',null],['meadow',null],['switchback',null],
  ['hillside',null],['cave',null],['grotto',null],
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
  if (name==='waterfall') {
    assert.ok(basin.effects.visible && fall.layers.test(camera.layers));
    camera.updateMatrixWorld();
    const p=fall.geometry.attributes.position;
    for (let i=0;i<p.count;i++) {
      const point=new T.V().fromBufferAttribute(p,i).project(camera);
      assert.ok(Math.abs(point.x)<1 && Math.abs(point.y)<1 && Math.abs(point.z)<1,
        'inspection view crops the waterfall');
    }
    basin.update({...view,overview:true},QUALITY_PRESETS.low,{renderer,sun,scene:root},camera);
    assert.equal(basin.effects.visible,false,'distant overview should omit translucent effects');
    basin.update(view,QUALITY_PRESETS.low,{renderer,sun,scene:root},camera);
    assert.ok(basin.effects.visible && !basin.target,'low quality should retain the spring without a mirror');
  }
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
const released=new Set();
for (const resource of [fall.geometry,fall.material])
  resource.addEventListener('dispose',()=>released.add(resource));
basin.dispose();
assert.equal(released.size,2,'spring geometry or shader leaked');
ground.dispose();
assert.equal(root.children.length,0);
console.log('Water samples',samples,'max bridge grade',grade.toFixed(4),'cave walk',caveLength.toFixed(1),'m');
