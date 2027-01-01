import { intersectsChannel } from './hydrology.js?v=20270101-20';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, GRID_SIZE, HALF_WORLD, TERRAIN_LOD } from './config.js?v=20270101-20';
export { LocalAssetStreamer } from './model-loader.js?v=20270101-20';
import { TerrainChunk, buildHorizon, backgroundLod } from './terrain.js?v=20270101-20';
import { DistanceCover } from './distance-cover.js?v=20270101-20';
import { Woodland } from './woodland.js?v=20270101-20';
import { WheatField } from './wheat.js?v=20270101-20';
import { terrainMaterial } from './ground-material.js?v=20270101-20';

function chunkKey(cx, cz) { return `${cx},${cz}`; }
function chunkCenter(cx, cz) { return { x: -HALF_WORLD + (cx + .5) * CHUNK_SIZE, z: -HALF_WORLD + (cz + .5) * CHUNK_SIZE }; }
function clampChunk(value) { return Math.max(0, Math.min(GRID_SIZE - 1, value)); }

export class ChunkScheduler {
  constructor({ scene, sampler, season, quality, assetStreamer }) {
    this.scene = scene;
    this.sampler = sampler;
    this.season = season;
    this.quality = quality;
    this.assetStreamer = assetStreamer;
    this.material = terrainMaterial(season);
    this.wheat = new WheatField(scene, this.material.userData.breeze, assetStreamer);
    this.woodland = new Woodland(this.material.userData.breeze, assetStreamer, this.material.userData.maps, season);
    const {player,heading,trail,fieldEye}=this.wheat.wind;
    Object.assign(this.woodland.surface.uniforms,{player,heading,trail,fieldEye});
    this.wheat.wind.seasonIndex = this.woodland.surface.uniforms.seasonIndex;
    this.wheat.wind.crownSnow = this.woodland.surface.uniforms.crownSnow;
    this.horizon = new T.M(buildHorizon(sampler), this.material);
    this.horizon.name = 'OuterRidges';
    scene.add(this.horizon);
    this.cover=new DistanceCover(this.horizon,this.woodland.surface.uniforms);
    this.woodland.cover=this.cover;
    this.tiles = Array.from({ length: GRID_SIZE ** 2 }, (_, i) => new TerrainChunk({
      scene, sampler, material: this.material, cx: i % GRID_SIZE, cz: Math.floor(i / GRID_SIZE),
    }));
    this.background=Uint8Array.from(this.tiles,tile=>{
      const {x,z}=chunkCenter(tile.cx,tile.cz);
      return intersectsChannel(x,z) ? 0 : backgroundLod(tile);
    });
    this.loaded = new Map();
    this.queue = [];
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
    for (let cz = clampChunk(centerCz-radius); cz <= clampChunk(centerCz+radius); cz++)
      for (let cx = clampChunk(centerCx-radius); cx <= clampChunk(centerCx+radius); cx++) {
        const center = chunkCenter(cx, cz);
        const distance = Math.hypot(center.x - cameraX, center.z - cameraZ);
        let lod = TERRAIN_LOD.length - 1;
        for (let i = 0; i < TERRAIN_LOD.length; i += 1) if (distance <= TERRAIN_LOD[i].maxDistance) { lod = i; break; }
        desired.push({ cx, cz, lod, distance });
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
    const levels = this.background.slice();
    let budget = this.overview ? GRID_SIZE * 2 : this.quality.maxChunkLoadsPerFrame;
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
      const id=item.cz*GRID_SIZE+item.cx;
      levels[id]=Math.min(levels[id],item.lod);
    }

    // Unloaded tiles retain only a coarse surface. Swap geometry in place so
    // neither a missing frame nor two overlapping surfaces can be rendered.
    const level = (x, z) => x < 0 || x >= GRID_SIZE || z < 0 || z >= GRID_SIZE ? 0 : levels[z * GRID_SIZE + x];
    // A 1:8 fan can tilt more steeply than either source lattice. Add
    // a 1:4 transition beside the fine banks, moving tiles and outer rim.
    for (const {cx,cz} of this.tiles) {
      if (level(cx,cz)===3 && Math.min(level(cx-1,cz),level(cx+1,cz),level(cx,cz-1),level(cx,cz+1))===0)
        levels[cz*GRID_SIZE+cx]=2;
    }
    for (const tile of this.tiles) {
      const { cx, cz } = tile;
      const lod = level(cx, cz);
      // Re-anchor clumps when their terrain changes resolution, even at rest.
      const old=tile.lod;
      if (tile.update(lod, [
        level(cx - 1, cz), level(cx, cz + 1), level(cx + 1, cz), level(cx, cz - 1),
      ])) {
        if (lod<=1 || old<=1) this.wheat.last=null;
        this.cover.anchor(tile);
        this.woodland.dirty.add(tile);
      }
    }
    this.cover.commit();
    this.cover.updateVisibility({x:cameraX,z:cameraZ,overview:this.overview});
    this.stats.pending = this.queue.length;
    this.refreshStats();
  }

  load(item) {
    const key = chunkKey(item.cx, item.cz);
    this.loaded.set(key, this.tiles[item.cz * GRID_SIZE + item.cx]);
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
    this.cover.dispose();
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
