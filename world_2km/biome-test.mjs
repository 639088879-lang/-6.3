import assert from 'node:assert/strict';
import { CHUNK_SIZE, GRID_SIZE, MAIN_ROAD, MOUNTAIN_ROAD, HALF_WORLD, WATER_NODES, EYE_HEIGHT, VEGETATION } from './src/config.js';
import { regionAt, roadDistance, surfaceLayers, waterNearby, wheatWeight } from './src/biomes.js';
import { inspectionStart } from './src/inspection.js';
import { sampleTerrainHeight } from './src/height.js';
import { bridgeLocal, lakeMargin, lakeZ } from './src/hydrology.js';
import { onPlanks } from './src/irrigation.js';

// Exercise the real roadside batch on the trail above the first valley fork.
function verifyVerge(scheduler) {
  const [x,z]=MAIN_ROAD[3].map((a,i)=>a+(MAIN_ROAD[4][i]-a)*.45);
  const cell=v=>Math.floor((v+HALF_WORLD)/CHUNK_SIZE);
  const tile=scheduler.tiles[cell(z)*GRID_SIZE+cell(x)],grove=scheduler.woodland;
  const state={x,z,playerY:sampleTerrainHeight(x,z)+EYE_HEIGHT};
  const {map,normalMap}=scheduler.material.userData.maps.leafy_grass;
  grove.build(tile,state,VEGETATION.high,false);
  const batch=grove.patches.get(tile).meshes.find(m=>m.name==='Woodland_foxtail');
  assert.ok(batch?.count>0,'no foxtail batch beside the trail');
  assert.equal(batch.material.map,map);
  assert.equal(batch.material.normalMap,normalMap);
  const {position,plume}=batch.geometry.attributes;
  assert.equal(position.count,plume.count);
  assert.ok(position.array.every(Number.isFinite));
  for (let i=0;i<batch.count;i++) {
    const a=batch.instanceMatrix.array,px=a[i*16+12],pz=a[i*16+14];
    const d=roadDistance(px,pz);
    assert.ok(d>=1.6799 && d<=3.4001 && !waterNearby(px,pz,1.99));
    assert.ok(!onPlanks(px,pz,.44) && wheatWeight(px,pz)<.5);
  }
  console.log('Roadside foxtails',batch.count);
  grove.unload(tile);
}

// Count actual tree roots in both streams. A land-cover percentage alone
// would not detect trees growing over an otherwise open grass texture.
export function verifyBiomes(roots,rocks,scheduler) {
  const [ax,az]=MOUNTAIN_ROAD.at(-2),[bx,bz]=MOUNTAIN_ROAD.at(-1);
  const [cx,cz]=WATER_NODES.bridge;
  function checkView(x,z,radius=0) {
    const t=(z-az)/(bz-az),west=ax+t*(bx-ax)-x;
    assert.ok(t<.12 || t>1 || west< -radius || west>105+radius,'blocked switchback');
  }
  const vista=inspectionStart('switchback'),field=inspectionStart('meadow');
  assert.equal(regionAt(field.x,field.z),'meadow');
  assert.equal(regionAt(vista.x,vista.z),'road');
  const drop=vista.groundY-sampleTerrainHeight(vista.x-55,vista.z);
  assert.ok(drop>15,'missing valley below the bend');
  const moss=[0,0];
  for (const {x,z,r,moss:green} of rocks) {
    checkView(x,z,r);
    if (green && Math.hypot(x-cx,z-cz)<19) {
      const {s,u}=bridgeLocal(x,z);
      assert.ok(Math.abs(u)>1.84+r,'boulder on the arched span');
      moss[Number(s>0)]++;
    }
  }
  assert.ok(moss.every(n=>n>0),'mossy boulders on both banks of the arch');
  console.log('Switchback drop at 55 m',drop.toFixed(2),'m, bridge boulders',moss);
  const counts=()=>({trees:0,rimFirs:0,farShore:0,bridge:[0,0,0,0]});
  const near=counts(),far=counts();
  function tree(x,z,fir,stats) {
    checkView(x,z);
    const bridge=Math.hypot(x-cx,z-cz)<68;
    const {meadow,conifer,deciduous}=surfaceLayers(x,z);
    assert.ok(Math.max(conifer,deciduous)+.0001>=meadow,'trees in open meadow');
    if (fir && !bridge) assert.ok(sampleTerrainHeight(x,z)>111,'lowland fir');
    if (fir && Math.max(Math.abs(x),Math.abs(z))>HALF_WORLD-100) stats.rimFirs++;
    if (bridge) {
      const {s,u}=bridgeLocal(x,z);
      assert.ok(u>-32,'blocked downstream view');
      stats.bridge[Number(s>0)*2+Number(fir)]++;
    }
    if (lakeMargin(x,z)>-15) {
      assert.ok(z<lakeZ+52,'trees in near shingle');
      if (z<lakeZ-60) stats.farShore++;
    }
    stats.trees++;
  }
  for (const {x,z,kind} of roots) {
    if (kind==='solitary' || kind==='ancient') {
      checkView(x,z);
      continue;
    }
    tree(x,z,kind==='conifer',near);
  }
  const ridge=[0,0];
  for (const [name,mesh] of scheduler.cover.blocks) {
    for (let i=0;i<mesh.count;i++) {
      const slot=mesh.instanceColor.getX(i);
      const a=mesh.instanceMatrix.array,k=i*16,x=a[k+12],z=a[k+14];
      if (slot===15) {
        const radius=Math.hypot(a[k],a[k+2])*Math.SQRT1_2-.001;
        assert.ok(!waterNearby(x,z,radius) && !onPlanks(x,z,radius),'distant wheat over water');
      } else if (slot<14) {
        if (name.startsWith('ridge_')) ridge[Number(slot===0)]++;
        else tree(x,z,slot===0,far);
      }
    }
  }
  console.log('Tree lines, bridge banks [broadleaf, fir] and outer ridges',{near,far,ridge});
  assert.ok(ridge[0]>0 && ridge[1]>ridge[0]);
  for (const stats of [near,far]) {
    assert.ok(stats.bridge.every(n=>n>0),'both species at each abutment');
    assert.ok(stats.rimFirs>9000 && stats.farShore>12);
  }
  verifyVerge(scheduler);
}
