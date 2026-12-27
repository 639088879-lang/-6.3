import { ASSET_MANIFEST, CHUNK_SIZE, GRID_SIZE, HALF_WORLD, TERRAIN_LOD } from './config.js';
import { regionAssetAt } from './biomes.js';
import { TerrainChunk } from './terrain.js';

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
    this.loaded = new Map();
    this.queue = [];
    this.assetRefs = new Map();
    this.overview = false;
    this.lastCenter = null;
    this.stats = { loaded: 0, pending: 0, disposed: 0, lodCounts: [0, 0, 0, 0] };
  }

  setQuality(quality) { this.quality = quality; }

  setOverview(enabled) {
    this.overview = enabled;
    this.lastCenter = null;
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
    for (const [key, chunk] of this.loaded) if (!desiredKeys.has(key)) this.unload(key, chunk);
    const queuedKeys = new Set(this.queue.map((item) => chunkKey(item.cx, item.cz)));
    for (const item of desired) {
      const key = chunkKey(item.cx, item.cz);
      const loaded = this.loaded.get(key);
      if (loaded) {
        if (loaded.lod !== item.lod) loaded.setLod(item.lod);
        if (loaded.season !== this.season.season) loaded.setSeason(this.season.season);
      } else if (!queuedKeys.has(key)) this.queue.push(item);
    }
    this.queue.sort((a, b) => a.distance - b.distance);
    const budget = this.overview ? 24 : this.quality.maxChunkLoadsPerFrame;
    for (let i = 0; i < budget && this.queue.length; i += 1) this.load(this.queue.shift());
    this.stats.pending = this.queue.length;
    this.refreshStats();
  }

  load(item) {
    const key = chunkKey(item.cx, item.cz);
    const chunk = new TerrainChunk({ scene: this.scene, sampler: this.sampler, cx: item.cx, cz: item.cz, lod: item.lod, season: this.season.season });
    this.loaded.set(key, chunk);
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

  unload(key, chunk) {
    chunk.dispose();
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
    for (const [key, chunk] of this.loaded) this.unload(key, chunk);
    this.queue.length = 0;
    this.refreshStats();
    this.assetStreamer.dispose();
  }
}
