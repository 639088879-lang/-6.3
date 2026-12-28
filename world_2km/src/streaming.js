import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { ASSET_MANIFEST, CHUNK_SIZE, GRID_SIZE, HALF_WORLD, TERRAIN_LOD } from './config.js?v=20261228-5';
import { regionAssetAt } from './biomes.js?v=20261228-5';
import { TerrainChunk, buildHorizon } from './terrain.js?v=20261228-5';
import { Woodland } from './woodland.js?v=20261228-5';
import { WheatField } from './wheat.js?v=20261228-5';
import { terrainMaterial } from './ground-material.js?v=20261228-5';

function chunkKey(cx, cz) { return `${cx},${cz}`; }
function chunkCenter(cx, cz) { return { x: -HALF_WORLD + (cx + .5) * CHUNK_SIZE, z: -HALF_WORLD + (cz + .5) * CHUNK_SIZE }; }
function clampChunk(value) { return Math.max(0, Math.min(GRID_SIZE - 1, value)); }

export class LocalAssetStreamer {
  constructor(basePath = '../../staging_inspect/assets/cc0') {
    this.basePath = basePath;
    this.cache = new Map();
    this.inflight = new Map();
    this.stats = { requests: 0, bytes: 0, resident: 0, disposed: 0 };
  }

  async acquire(assetId, lod = 0) {
    const definition = ASSET_MANIFEST[assetId];
    if (!definition || !definition.lod[lod]) return null;
    const relativePath = definition.lod[lod];
    const url = `${this.basePath}/${relativePath}`;
    const cached = this.cache.get(url);
    if (cached) { cached.refs += 1; return cached; }
    if (this.inflight.has(url)) {
      const pending = await this.inflight.get(url);
      pending.refs += 1;
      return pending;
    }
    const request = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error(`asset unavailable ${response.status} ${url}`);
      const data = await response.arrayBuffer();
      const entry = { url, data, refs: 1, gpuObject: null, kind: definition.kind };
      this.cache.set(url, entry);
      this.stats.requests += 1;
      this.stats.bytes += data.byteLength;
      this.stats.resident = this.cache.size;
      return entry;
    }).finally(() => this.inflight.delete(url));
    this.inflight.set(url, request);
    return request;
  }

  release(entry) {
    if (!entry) return;
    entry.refs = Math.max(0, entry.refs - 1);
    if (entry.refs > 0) return;
    if (entry.gpuObject?.dispose) entry.gpuObject.dispose();
    entry.gpuObject = null;
    entry.data = null;
    this.cache.delete(entry.url);
    this.stats.resident = this.cache.size;
    this.stats.disposed += 1;
  }

  dispose() {
    for (const entry of this.cache.values()) {
      if (entry.gpuObject?.dispose) entry.gpuObject.dispose();
      entry.gpuObject = null;
      entry.data = null;
    }
    this.cache.clear();
    this.inflight.clear();
    this.stats.resident = 0;
  }
}

export class ChunkScheduler {
  constructor({ scene, sampler, season, quality, assetStreamer }) {
    this.scene = scene;
    this.sampler = sampler;
    this.season = season;
    this.quality = quality;
    this.assetStreamer = assetStreamer;
    this.material = terrainMaterial();
    this.wheat = new WheatField(scene, this.material.userData.breeze);
    this.woodland = new Woodland(this.material.userData.breeze);
    this.horizon = new T.M(buildHorizon(sampler, season.season), this.material);
    this.horizon.name = 'OuterRidges';
    scene.add(this.horizon);
    this.tiles = Array.from({ length: GRID_SIZE ** 2 }, (_, i) => new TerrainChunk({
      scene, sampler, material: this.material, cx: i % GRID_SIZE, cz: Math.floor(i / GRID_SIZE),
    }));
    this.loaded = new Map();
    this.queue = [];
    this.assetRefs = new Map();
    this.overview = false;
    this.stats = { loaded: 0, pending: 0, disposed: 0, lodCounts: [0, 0, 0, 0] };
  }

  setQuality(quality) { this.quality = quality; }

  setOverview(enabled) {
    this.overview = enabled;
  }

  desiredChunks(cameraX, cameraZ) {
    const centerCx = clampChunk(Math.floor((cameraX + HALF_WORLD) / CHUNK_SIZE));
    const centerCz = clampChunk(Math.floor((cameraZ + HALF_WORLD) / CHUNK_SIZE));
    const radius = this.overview ? GRID_SIZE : this.quality.chunkRadius;
    const desired = [];
    for (let cz = 0; cz < GRID_SIZE; cz += 1) for (let cx = 0; cx < GRID_SIZE; cx += 1) {
      const center = chunkCenter(cx, cz);
      const distance = Math.hypot(center.x - cameraX, center.z - cameraZ);
      if (this.overview || Math.abs(cx - centerCx) <= radius && Math.abs(cz - centerCz) <= radius) {
        let lod = TERRAIN_LOD.length - 1;
        for (let i = 0; i < TERRAIN_LOD.length; i += 1) if (distance <= TERRAIN_LOD[i].maxDistance) { lod = i; break; }
        desired.push({ cx, cz, lod, distance });
      }
    }
    desired.sort((a, b) => a.distance - b.distance);
    return desired;
  }

  update(cameraX, cameraZ) {
    const desired = this.desiredChunks(cameraX, cameraZ);
    const desiredKeys = new Set(desired.map((item) => chunkKey(item.cx, item.cz)));
    for (const key of this.loaded.keys()) if (!desiredKeys.has(key)) this.unload(key);
    // Rebuild the queue from current distances. A fast flight or reset can
    // otherwise load obsolete requests ahead of the ground below the player.
    this.queue = [];
    const levels = new Uint8Array(this.tiles.length).fill(TERRAIN_LOD.length - 1);
    let budget = this.overview ? 24 : this.quality.maxChunkLoadsPerFrame;
    for (const item of desired) {
      const key = chunkKey(item.cx, item.cz);
      if (!this.loaded.has(key)) {
        if (budget <= 0 && item.distance > CHUNK_SIZE) {
          this.queue.push(item);
          continue;
        }
        this.load(item);
        budget--;
      }
      levels[item.cz * GRID_SIZE + item.cx] = item.lod;
    }

    // Unloaded tiles retain only a coarse surface. Swap geometry in place so
    // neither a missing frame nor two overlapping surfaces can be rendered.
    const level = (x, z) => x < 0 || x >= GRID_SIZE || z < 0 || z >= GRID_SIZE ? 0 : levels[z * GRID_SIZE + x];
    for (const tile of this.tiles) {
      const { cx, cz } = tile;
      const lod = level(cx, cz);
      // Re-anchor clumps when their terrain changes resolution, even at rest.
      if (tile.lod !== lod && (lod <= 1 || tile.lod <= 1)) this.wheat.last = null;
      if (tile.lod !== lod) this.woodland.dirty.add(tile);
      tile.update(lod, this.season.season, [
        level(cx - 1, cz), level(cx, cz + 1), level(cx + 1, cz), level(cx, cz - 1),
      ]);
    }
    if (this.lastSeason && this.lastSeason !== this.season.season) {
      this.horizon.geometry.dispose();
      this.horizon.geometry = buildHorizon(this.sampler, this.season.season);
    }
    this.material.userData.snow.value = Number(this.season.snowEnabled);
    this.lastSeason = this.season.season;
    this.stats.pending = this.queue.length;
    this.refreshStats();
  }

  load(item) {
    const key = chunkKey(item.cx, item.cz);
    this.loaded.set(key, this.tiles[item.cz * GRID_SIZE + item.cx]);
    const center = chunkCenter(item.cx, item.cz);
    const assetId = regionAssetAt(center.x, center.z);
    const definition = assetId && ASSET_MANIFEST[assetId];
    if (definition?.stream) {
      // The reference is held here so moving out of a chunk can release both binary and GPU objects.
      const reference = { assetId, lod: Math.min(item.lod, 2), entry: null };
      this.assetRefs.set(key, reference);
      this.assetStreamer.acquire(assetId, reference.lod).then((entry) => {
        if (!this.loaded.has(key) || this.assetRefs.get(key) !== reference) this.assetStreamer.release(entry);
        else reference.entry = entry;
      }).catch((error) => { reference.error = error.message; });
    }
  }

  animate(state, delta) {
    this.wheat.updateWind(state, delta);
    this.wheat.sync(state, this.loaded, this.quality, this.overview);
    const effective = this.wheat.effectiveQuality(this.quality);
    this.woodland.update(this.tiles,state,this.season,effective,this.overview);
  }

  unload(key) {
    this.wheat.unload(key);
    if (!this.disposing) this.woodland.unload(this.loaded.get(key));
    const reference = this.assetRefs.get(key);
    if (reference?.entry) this.assetStreamer.release(reference.entry);
    this.assetRefs.delete(key);
    this.loaded.delete(key);
    this.stats.disposed += 1;
  }

  refreshStats() {
    this.stats.loaded = this.loaded.size;
    this.stats.lodCounts = [0, 0, 0, 0];
    for (const chunk of this.loaded.values()) this.stats.lodCounts[chunk.lod] += 1;
  }

  dispose() {
    this.disposing = true;
    for (const key of this.loaded.keys()) this.unload(key);
    this.wheat.clear();
    this.woodland.dispose();
    for (const tile of this.tiles) tile.dispose();
    this.tiles.length = 0;
    this.horizon.removeFromParent();
    this.horizon.geometry.dispose();
    this.material.dispose();
    this.queue.length = 0;
    this.refreshStats();
    this.assetStreamer.dispose();
  }
}
