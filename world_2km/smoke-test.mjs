import assert from 'node:assert/strict';
import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_COUNT, CHUNK_SIZE, GRID_SIZE, HALF_WORLD, QUALITY_PRESETS, SPAWN, TERRAIN_LOD, WATER_NODES } from './src/config.js';
import { sampleTerrainHeight, TerrainSampler } from './src/terrain.js?v=20261227-2';
import { ChunkScheduler, LocalAssetStreamer } from './src/streaming.js';
import { SeasonState } from './src/season.js';
import { regionAt } from './src/biomes.js?v=20261227-2';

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
scheduler.dispose();
assert.equal(scheduler.stats.loaded + streamer.stats.resident + scene.children.length, 0);
const collisionFaces = verifyCollisionGrid();
console.log(JSON.stringify({ ok: true, spawnHeight, collisionFaces, overviewChunks: CHUNK_COUNT, triangles, disposedChunks: scheduler.stats.disposed }));
