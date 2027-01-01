import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { waterInfo, wheatWeight } from './src/biomes.js';
import { sampleTerrainHeight } from './src/height.js';
import { intersectsChannel, waterLevel } from './src/hydrology.js';
import { cameraFloor, constrainWalk, floorHeight, waterDepth, waterLanding } from './src/water-contact.js';

export async function verifyIrrigation(basin,hits) {
  const x=-450, z=374.04;
  const bridge=basin.group.getObjectByName('FieldPlanks');
  assert.ok(bridge?.material.map && bridge.material.normalMap);
  // The DOM-free material has placeholder textures. Verify both files
  // referenced by the browser as well, including the packed normal scan.
  for (const name of ['twig.webp','twig-n.webp']) {
    const bytes=await readFile(new URL('./assets/grove/'+name,import.meta.url));
    const {info}=await sharp(bytes).raw().toBuffer({resolveWithObject:true});
    assert.deepEqual([info.width,info.height],[512,512],name);
  }
  assert.ok(intersectsChannel(x,350),'field ditch must retain the finest terrain mesh');
  // Probe both dry end caps as well as the two banks. The water under
  // the deck remains visible between the boards, but feet stay dry.
  let wet=0;
  for (let j=312;j<=394;j+=.5) for (let k=-12;k<=12;k++) {
    const a=x+.1*k, depth=waterLevel(a,j)-sampleTerrainHeight(a,j);
    const sheet=hits(a,j).find(h=>h.wet);
    assert.equal(!!sheet,depth>.001,'ditch shoreline '+[a,j]);
    if (!sheet) continue;
    wet++;
    assert.ok(Math.abs(sheet.y-waterLevel(a,j))<.00001);
    assert.equal(waterInfo(a,j)?.kind,'irrigation');
    assert.equal(wheatWeight(a,j),0);
  }
  assert.ok(wet>2200 && wet<2400);
  assert.ok(Math.abs(waterDepth(x,350)-.11)<.001);
  assert.ok(wheatWeight(x-10,350)>.5 && wheatWeight(x+10,350)>.5);
  const landing=waterLanding({x,z,playerY:90});
  assert.equal(landing.groundY,floorHeight(x,z));
  assert.ok(landing.groundY>waterLevel(x,z)+.39);
  for (const direction of [-1,1]) {
    const start=x-direction*5, target=x+direction*5;
    const stop=constrainWalk({x:start,z,groundY:floorHeight(start,z)},{x:target,z});
    assert.ok(Math.abs(stop.x-target)<.00001);
  }
  let last=floorHeight(x-4,z), supported=0;
  for (let i=-80;i<=80;i++) {
    const a=x+.05*i, foot=floorHeight(a,z);
    assert.ok(Math.abs(foot-last)<.07,'step onto planks');
    assert.equal(waterDepth(a,z),0);
    assert.equal(cameraFloor(a,z,foot+1.62,foot),foot);
    const top=hits(a,z).some(h=>h.name==='FieldPlanks' && Math.abs(h.y-foot)<.01);
    if (top) supported++;
    last=foot;
  }
  assert.ok(supported>=125,'plank geometry below walking surface');
  console.log('Field ditch',wet,'wet samples, deck supported at',supported,'points, crossed both ways');
}
