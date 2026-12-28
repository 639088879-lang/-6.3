import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_COUNT, CHUNK_SIZE, EYE_HEIGHT, GRID_SIZE, HALF_WORLD, QUALITY_PRESETS, SPAWN, TERRAIN_LOD, WATER_NODES } from './src/config.js';
import { sampleTerrainHeight, TerrainSampler } from './src/terrain.js?v=20261228-5';
import { ChunkScheduler, LocalAssetStreamer } from './src/streaming.js';
import { SeasonState } from './src/season.js';
import { regionAt, coverageSummary, roads, roadDistance, PATH_RADIUS, waterInfo, wheatWeight } from './src/biomes.js?v=20261228-5';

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

// Fingerprint the complete original waterbed lattice (commit 3a826cd).
const bed = [];
const step = CHUNK_SIZE / TERRAIN_LOD[0].subdivisions;
for (let z = -HALF_WORLD; z <= HALF_WORLD; z += step) for (let x = -HALF_WORLD; x <= HALF_WORLD; x += step) {
  if (waterInfo(x, z)) bed.push(sampleTerrainHeight(x, z));
}
assert.equal(bed.length, 10096);
assert.equal(createHash('sha256').update(Buffer.from(new Float32Array(bed).buffer)).digest('hex'),
  'd24c40afc90983e279878d9a15239dcf0527c1d0e34191ae8952a6f843eb94a7');
const coverage = coverageSummary();
console.log('20 m regional coverage (%)', coverage);
assert.ok(coverage.wheat >= 14 && coverage.wheat <= 16);
assert.equal(coverage.deciduous, Math.max(...Object.values(coverage)));
for (const route of roads) for (let i = 1; i < route.length; i++) {
  const [ax, az] = route[i-1], [bx, bz] = route[i];
  const length = Math.hypot(bx-ax,bz-az);
  for (let j = 0; j <= length; j += .5) {
    const x = ax + (bx-ax)*j/length, z = az + (bz-az)*j/length;
    assert.ok(roadDistance(x,z) < 1e-6 && !waterInfo(x,z));
  }
}
assert.ok(sampleTerrainHeight(755,-210) - sampleTerrainHeight(735,-210) > 23);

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
scheduler.dispose();
assert.equal(scheduler.stats.loaded + streamer.stats.resident + scene.children.length, 0);
const collisionFaces = verifyCollisionGrid();
console.log(JSON.stringify({ ok: true, spawnHeight, collisionFaces, waterNodes: bed.length, wheatPercent: coverage.wheat, densities, disposedMeshes, overviewChunks: CHUNK_COUNT, triangles, disposedChunks: scheduler.stats.disposed }));
