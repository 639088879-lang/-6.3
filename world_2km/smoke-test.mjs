import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTree } from './src/tree-assets.js';
import { slide, treePlacement, trunkCircles } from './src/tree-placement.js';
import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_COUNT, CHUNK_SIZE, EYE_HEIGHT, GRID_SIZE, HALF_WORLD, LANDMARKS, QUALITY_PRESETS, SPAWN, TERRAIN_LOD, WATER_NODES } from './src/config.js';
import { sampleTerrainHeight, TerrainSampler } from './src/terrain.js?v=20261228-8';
import { ChunkScheduler, LocalAssetStreamer } from './src/streaming.js';
import { SeasonState } from './src/season.js';
import { regionAt, surfaceLayers, coverageSummary, roads, roadDistance, PATH_RADIUS, waterInfo, wheatWeight } from './src/biomes.js?v=20261228-8';

const scene = new T.a();
const sampler = new TerrainSampler();
const season = new SeasonState('autumn');
const streamer = new LocalAssetStreamer('../staging_inspect/assets/cc0');
const scheduler = new ChunkScheduler({ scene, sampler, season, quality: QUALITY_PRESETS.low, assetStreamer: streamer });

const spawnHeight = sampleTerrainHeight(SPAWN.x, SPAWN.z);
assert.ok(spawnHeight > 100);
assert.equal(sampleTerrainHeight(SPAWN.x + 20, SPAWN.z - 20), spawnHeight);
assert.equal(regionAt(-400, 300), 'wheat');
for (const point of Object.values(WATER_NODES)) assert.equal(regionAt(...point), 'waterbed');
for (const [x,z] of LANDMARKS) {
  for (let dx=-36;dx<=36;dx++) for (let dz=-36;dz<=36;dz++) {
    const w=wheatWeight(x+dx,z+dz);
    assert.equal(w,surfaceLayers(x+dx,z+dz).wheat ?? 0);
    if (Math.hypot(dx,dz)<=22) assert.equal(w,0);
  }
}

// Validate the actual shipped primitives. The Node renderer does not fetch GLBs.
const bark=new Map();
for (const [file,levels] of Object.entries({
  'island1':3,'island2':2,'island3':2,'bamboo':2,'elder':2,'apple':1,
  'island_tree_02_lod0':1,'island_tree_03_lod0':1,
})) {
  const dir=file.includes('lod0')?'../staging_inspect/assets/cc0/models/trees/':'./assets/grove/';
  const data=readFileSync(new URL(dir+file+'.glb',import.meta.url));
  const model=decodeTree(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
  assert.equal(model.length,levels);
  if (file!=='apple') {
    const name=file.replace(/island_tree_0(\d)_lod0/,'island$1');
    bark.set(name,model[0].find(item=>item.part==='wood').geometry);
  }
  let previous=Infinity;
  for (const level of model) {
    const parts=level.map(item=>item.part).sort();
    assert.deepEqual(parts,file==='apple'?['fruit']:file==='bamboo'?['leaf','wood']:['leaf','limb','wood']);
    let triangles=0;
    for (const {geometry} of level) {
      const {position,normal,uv}=geometry.attributes;
      assert.equal(position.count,normal.count);
      assert.equal(position.count,uv.count);
      assert.ok(geometry.index.array.every(i=>i<position.count));
      assert.ok(geometry.boundingSphere.radius>0);
      triangles+=geometry.index.count/3;
      geometry.dispose();
    }
    assert.ok(triangles>0 && triangles<previous);
    previous=triangles;
  }
}

// Slice actual GLB triangles at shin and chest height. Check the collision
// envelope independently of the authored circle centres, including the long
// bamboo faces with no vertices between the soil and the first node.
function checkTrunk(form,circles) {
  const g=bark.get(form.model), p=g.attributes.position, indices=g.index.array;
  const sink=form.model==='elder' ? .48 : form.model==='bamboo' ? .13 : .21;
  for (const stem of form.stems) for (const height of [.6,1.3]) {
    const h=(height+sink)/stem.sy;
    const a=Math.cos(stem.yaw), b=Math.sin(stem.yaw);
    let hits=0;
    for (let i=0;i<indices.length;i++) {
      const j=indices[i], k=indices[i%3===2 ? i-2 : i+1];
      const y=p.getY(j), end=p.getY(k);
      if ((y<h)===(end<h)) continue;
      const t=(h-y)/(end-y);
      const u=stem.sx*((1-t)*p.getX(j)+t*p.getX(k))+stem.lean*(height+sink);
      const v=stem.sx*((1-t)*p.getZ(j)+t*p.getZ(k));
      const x=stem.x+a*u-b*v, z=stem.z+b*u+a*v;
      // Reserve 11 cm of the player's 32 cm radius for the near plane.
      assert.ok(circles.some(c=>Math.hypot(c.x-x,c.z-z)<=c.r+.21),form.model+' trunk at '+height+' m');
      hits++;
    }
    assert.ok(hits>0);
  }
}

const bed = [];
const step = CHUNK_SIZE / TERRAIN_LOD[0].subdivisions;
for (let z = -HALF_WORLD; z <= HALF_WORLD; z += step) for (let x = -HALF_WORLD; x <= HALF_WORLD; x += step) {
  if (!waterInfo(x,z)) continue;
  assert.equal(wheatWeight(x,z),0);
  bed.push(sampleTerrainHeight(x,z));
}
assert.ok(bed.length*step*step>=400000 && bed.length*step*step<=600000);
assert.ok(waterInfo(...WATER_NODES.lake).depth>12);
assert.ok(waterInfo(...WATER_NODES.cave).depth>9);
const coverage = coverageSummary(5);
console.log('5 m regional coverage (%)', coverage);
for (const id of ['deciduous','bamboo','waterbed']) {
  assert.ok(coverage[id]>=(id==='waterbed'?10:12) && coverage[id]<=15);
}
assert.ok(Math.abs(coverage.wheat-15)<.06 && Math.abs(coverage.orchard-10)<.06);
assert.ok(coverage.meadow+coverage.mountain>=30 && coverage.meadow+coverage.mountain<=35);

// Flood-fill the underlying habitats beneath narrow roads. Reject isolated
// fragments, even where their contribution to total area rounds to zero.
const side=400, grid=new Uint8Array(side*side);
for (let i=0;i<grid.length;i++) {
  const x=(i%side+.5)*5-HALF_WORLD, z=(Math.floor(i/side)+.5)*5-HALF_WORLD;
  let id=regionAt(x,z);
  if (id==='road') id=Object.entries(surfaceLayers(x,z)).sort((a,b)=>b[1]-a[1])[0][0];
  grid[i]=['wheat','bamboo','waterbed','orchard'].indexOf(id)+1;
  if (id==='wheat') {
    const dx=sampleTerrainHeight(x+6.25,z)-sampleTerrainHeight(x-6.25,z);
    const dz=sampleTerrainHeight(x,z+6.25)-sampleTerrainHeight(x,z-6.25);
    assert.ok(Math.hypot(dx,dz)<.25*12.5 && sampleTerrainHeight(x,z)<93);
  }
}
const islands=[0,0,0,0];
for (let i=0;i<grid.length;i++) {
  const id=grid[i];
  if (!id) continue;
  islands[id-1]++;
  const queue=[i];
  grid[i]=0;
  while (queue.length) {
    const u=queue.pop();
    for (const v of [u-side,u+side,u%side?u-1:-1,(u+1)%side?u+1:-1]) {
      if (grid[v]===id) { queue.push(v); grid[v]=0; }
    }
  }
}
assert.deepEqual(islands,[2,1,1,1]);
for (const route of roads) for (let i = 1; i < route.length; i++) {
  const [ax, az] = route[i-1], [bx, bz] = route[i];
  const length = Math.hypot(bx-ax,bz-az);
  for (let j = 0; j <= length; j += .5) {
    const x = ax + (bx-ax)*j/length, z = az + (bz-az)*j/length;
    assert.ok(roadDistance(x,z) < 1e-6 && !waterInfo(x,z));
  }
}
assert.ok(sampleTerrainHeight(755,-210) - sampleTerrainHeight(735,-210) > 23);

// Disc sweeps include the longest frame at Shift+20x. Test an oblique
// impact, a stationary landing, a chunk boundary and the creative bypass.
const trunk=[{x:0,z:0,r:.46}];
const impact=slide(-10,0,26,0,trunk);
assert.ok(Math.abs(impact.x+.78)<.005);
const glance=slide(-2,.38,4,0,trunk);
assert.ok(glance.z>.8 && Math.hypot(glance.x,glance.z)>.78);
const testGrove=scheduler.woodland;
const visited=new Set();
const checkedForms=new Set();
const stands={};
let woodyStems=0;
let seam=false;
for (const tile of scheduler.tiles) {
  const roots=testGrove.rootsFor(tile);
  for (const root of roots) {
    if (!root.form) continue;
    const {kind,x,z}=root;
    const form=treePlacement(root);
    stands[kind]=(stands[kind]??0)+1;
    // Check the culms on the outside of the clump as well as its centre.
    for (const stem of form.stems) {
      woodyStems++;
      assert.ok(!waterInfo(stem.x,stem.z) && roadDistance(stem.x,stem.z)>PATH_RADIUS);
      assert.ok(wheatWeight(stem.x,stem.z)<.5);
    }
    if (root.rank>.6) continue;
    const edge=!seam && Math.abs(x%100)<2 && kind==='bamboo';
    const key=kind+'-'+root.form.model;
    if (checkedForms.has(key) && !edge && kind!=='ancient') continue;
    const circles=trunkCircles(root);
    checkTrunk(form,circles);
    checkedForms.add(key);
    visited.add(kind);
    const {x:cx,z:cz}=circles[0];
    const run=(state,dx)=>testGrove.move(scheduler.tiles,state,dx,0,QUALITY_PRESETS.high);
    const landing=run({x:cx,z:cz},0);
    assert.ok(circles.every(c=>Math.hypot(landing.x-c.x,landing.z-c.z)>=c.r+.3199));
    const start={x:cx-3,z:cz};
    const stopped=run(start,6);
    assert.ok(Math.hypot(stopped.x-cx,stopped.z-cz)>=circles[0].r+.3199);
    assert.deepEqual(run({...start,creative:true},6),{x:start.x+6,z:cz});
    if (kind==='bamboo') assert.ok(form.stems.length>=5 && circles.length>=form.stems.length);
    if (kind==='ancient') {
      const charge=run({x:cx-13,z:cz},26);
      assert.ok(charge.x<cx && Math.hypot(charge.x-cx,charge.z-cz)>=circles[0].r+.3199);
    }
    if (edge) seam=true;
  }
}
assert.equal(stands.ancient,LANDMARKS.length);
console.log('Full-density roots / bamboo clumps',stands,'total stems',woodyStems);
assert.equal(checkedForms.size,8);
bark.clear();
assert.deepEqual([...visited].sort(),['ancient','bamboo','deciduous','orchard']);
assert.ok(seam && testGrove.collisions.size);
for (const tile of testGrove.collisions.keys()) testGrove.unload(tile);
assert.equal(testGrove.collisions.size,0);
for (const name of ['spring','summer','winter','autumn']) {
  season.setSeason(name);
  const mapsBefore=new Set(scheduler.material.userData.textures);
  let swapped=0;
  mapsBefore.forEach(map=>map.addEventListener('dispose',()=>swapped++));
  scheduler.material.userData.setSnow(season.snowEnabled);
  const expected=name==='winter' || name==='autumn' ? 2 : 0;
  assert.equal(swapped,expected);
  assert.equal(scheduler.material.userData.textures.filter(t=>!mapsBefore.has(t)).length,expected);
  testGrove.surface.update(season);
  assert.equal(testGrove.surface.uniforms.seasonIndex.value,season.supported.indexOf(name));
  assert.equal(scheduler.wheat.wind.crownSnow.value>0,name==='winter');
}

// Check both sides of every collision diagonal, even in areas outside the
// current view. Interpolation at each centroid must match the rendered face.
function verifyCollisionGrid() {
  const step = CHUNK_SIZE / TERRAIN_LOD[0].subdivisions;
  let faces = 0;
  for (let z = -HALF_WORLD; z < HALF_WORLD; z += step) for (let x = -HALF_WORLD; x < HALF_WORLD; x += step) {
    const a = sampleTerrainHeight(x, z), b = sampleTerrainHeight(x + step, z);
    const c = sampleTerrainHeight(x, z + step), d = sampleTerrainHeight(x + step, z + step);
    const first = sampleTerrainHeight(x + step / 3, z + step / 3);
    const second = sampleTerrainHeight(x + 2 * step / 3, z + 2 * step / 3);
    assert.ok(Math.abs(first - (a + b + c) / 3) < 1e-7);
    assert.ok(Math.abs(second - (b + c + d) / 3) < 1e-7);
    faces += 2;
  }
  return faces;
}

// Every internal edge must have two oppositely wound triangles, including
// the seams between meshes and the outer ridge. Only the far fog ring is open.
function verifySurface() {
  const edges = new Map();
  const vertices = new Map();
  let triangles = 0;
  for (const mesh of scene.children) {
    const { position: p, normal } = mesh.geometry.attributes;
    const indices = mesh.geometry.index.array;
    const ids = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
      assert.ok(Number.isFinite(y) && normal.getY(i) > 0);
      if (Math.max(Math.abs(x), Math.abs(z)) <= HALF_WORLD) {
        assert.equal(y, Math.fround(sampleTerrainHeight(x, z)));
      }
      const key = x + ',' + z;
      let vertex = vertices.get(key);
      if (!vertex) {
        vertex = { id: vertices.size, y, nx: normal.getX(i), ny: normal.getY(i), nz: normal.getZ(i) };
        vertices.set(key, vertex);
      } else {
        assert.equal(vertex.y, y);
        assert.equal(vertex.nx, normal.getX(i));
        assert.equal(vertex.ny, normal.getY(i));
        assert.equal(vertex.nz, normal.getZ(i));
      }
      ids.push(vertex.id);
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const up = (p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a));
      assert.ok(up > 0, 'inverted or degenerate triangle on ' + mesh.name);
      triangles++;
      for (const [from, to] of [[a, b], [b, c], [c, a]]) {
        const u = ids[from], v = ids[to];
        const key = Math.min(u, v) * 1e6 + Math.max(u, v);
        const other = edges.get(key);
        if (other === undefined) edges.set(key, u);
        else {
          assert.equal(other, v, 'duplicate or inconsistent winding');
          edges.set(key, null);
        }
      }
    }
  }
  const open = new Set([...edges.values()].filter(id => id !== null));
  for (const [key, vertex] of vertices) if (open.has(vertex.id)) {
    const [x, z] = key.split(',').map(Number);
    assert.ok(Math.max(Math.abs(x), Math.abs(z)) > 3000, 'open edge at ' + key);
  }
  assert.equal(scene.children.length, CHUNK_COUNT + 1);
  return triangles;
}

scheduler.update(SPAWN.x, SPAWN.z);
assert.ok(scheduler.stats.pending > 0);
verifySurface(); // adjacent LOD0 and fallback LOD3
for (const [x, z] of [[988, 988], [-988, -988], [250, 260], [0, 0]]) {
  scheduler.update(x, z);
  const cx = Math.floor((x + HALF_WORLD) / CHUNK_SIZE);
  const cz = Math.floor((z + HALF_WORLD) / CHUNK_SIZE);
  assert.equal(scheduler.tiles[cz * GRID_SIZE + cx].lod, 0);
  assert.ok(scheduler.queue.every(item => !scheduler.loaded.has(item.cx + ',' + item.cz)));
}
verifySurface();

scheduler.setOverview(true);
for (let i = 0; i < 24; i++) scheduler.update(SPAWN.x, SPAWN.z);
assert.equal(scheduler.stats.loaded, CHUNK_COUNT);
assert.ok(scheduler.stats.lodCounts.every(count => count > 0));
const triangles = verifySurface();
scheduler.setOverview(false);
scheduler.update(SPAWN.x, SPAWN.z);
assert.ok(scheduler.stats.loaded > 0 && scheduler.stats.loaded < CHUNK_COUNT);
// Cross into an actual wheat field and change quality without moving.
const player = { x: -315, z: 370, yaw: 1.69, groundY: 72.54, playerY: 72.54 + EYE_HEIGHT };
const densities = [];
let disposedMeshes = 0, expectedMeshes = 0, textures = 0;
for (const quality of [QUALITY_PRESETS.low, QUALITY_PRESETS.medium, QUALITY_PRESETS.high]) {
  scheduler.setQuality(quality);
  do scheduler.update(player.x, player.z); while (scheduler.stats.pending);
  do scheduler.animate(player, .016); while (scheduler.wheat.pending);
  const field = scheduler.wheat;
  const stats = field.stats();
  assert.ok(stats.instances.every(n => n > 0));
  densities.push(stats.instances.reduce((a,b) => a+b));
  if (densities.length === 1) {
    for (const name of ['map', 'normalMap']) field.material[name].addEventListener('dispose', () => textures++);
  }
  let verge = 0;
  for (const cell of field.batches.values()) {
    const {mesh, owner} = cell;
    assert.equal(scheduler.loaded.get(owner).lod, cell.terrainLod);
    assert.ok(cell.terrainLod <= (cell.band === 2 ? 1 : 0));
    if (!mesh) continue;
    expectedMeshes++;
    mesh.addEventListener('dispose', () => disposedMeshes++);
    assert.ok(mesh.isInstancedMesh);
    for (let i = 0; i < mesh.count; i += 1) {
      const index = i * 16, a = mesh.instanceMatrix.array;
      const x = a[index + 12], y = a[index + 13], z = a[index + 14];
      const kind = mesh.instanceColor.getX(i);
      assert.ok(wheatWeight(x,z) > .32 && !waterInfo(x,z));
      const distance = roadDistance(x,z);
      assert.ok(distance >= PATH_RADIUS);
      if (kind === 6 || kind === 7) {
        verge++;
        assert.ok(distance < PATH_RADIUS + .381);
      } else {
        const sink = [.035, .06, .10][cell.band];
        if (cell.terrainLod === 0) assert.ok(Math.abs(y - sampleTerrainHeight(x,z) + sink) < .001);
        const head = a[index + 5] - sink;
        assert.ok(head >= 1.15 && head <= 1.35);
      }
    }
  }
  assert.ok(verge > 0 && verge < stats.instances[0] * .01);
}
assert.ok(densities[0] < densities[1] && densities[1] < densities[2]);
for (let i = 0; i < 100; i++) scheduler.wheat.adapt(.04);
assert.equal(scheduler.wheat.tier, 0);
for (let i = 0; i < 1220; i++) scheduler.wheat.adapt(1/60);
assert.equal(scheduler.wheat.tier, 2);
scheduler.setOverview(true);
scheduler.animate(player, .016);
assert.equal(disposedMeshes, expectedMeshes);
assert.equal(textures, 2);
assert.equal(scheduler.wheat.batches.size, 0);
assert.equal(scene.children.length, CHUNK_COUNT + 1);
let groundReleased=0;
const maps=scheduler.material.userData.textures;
for (const texture of maps) texture.addEventListener('dispose',()=>groundReleased++);
scheduler.dispose();
assert.equal(groundReleased,maps.length);
assert.equal(testGrove.patches.size+testGrove.assets.maps.size+testGrove.templates.size,0);
assert.equal(scheduler.stats.loaded + streamer.stats.resident + scene.children.length, 0);
const collisionFaces = verifyCollisionGrid();
console.log(JSON.stringify({ ok: true, spawnHeight, collisionFaces, waterNodes: bed.length, wheatPercent: coverage.wheat, densities, disposedMeshes, overviewChunks: CHUNK_COUNT, triangles, disposedChunks: scheduler.stats.disposed }));
