import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_COUNT, QUALITY_PRESETS, SPAWN } from './src/config.js';
import { TerrainSampler } from './src/terrain.js';
import { ChunkScheduler, LocalAssetStreamer } from './src/streaming.js';
import { SeasonState } from './src/season.js';

const scene = new T.a();
const sampler = new TerrainSampler();
const season = new SeasonState('autumn');
const streamer = new LocalAssetStreamer('../staging_inspect/assets/cc0');
const scheduler = new ChunkScheduler({ scene, sampler, season, quality: QUALITY_PRESETS.low, assetStreamer: streamer });

const spawnHeight = sampler.heightAt(SPAWN.x, SPAWN.z);
if (!Number.isFinite(spawnHeight) || spawnHeight < 100) throw new Error(`spawn height invalid ${spawnHeight}`);
if (!Number.isFinite(sampler.heightAt(-1000, -1000))) throw new Error('world boundary height invalid');

scheduler.setOverview(true);
for (let i = 0; i < 24; i += 1) scheduler.update(SPAWN.x, SPAWN.z);
if (scheduler.stats.loaded !== CHUNK_COUNT) throw new Error(`expected ${CHUNK_COUNT} overview chunks, got ${scheduler.stats.loaded}`);
if (scheduler.stats.lodCounts[3] === 0) throw new Error('far LOD was not scheduled');

scheduler.setOverview(false);
scheduler.update(SPAWN.x, SPAWN.z);
if (scheduler.stats.loaded === 0) throw new Error('spawn chunks were unloaded unexpectedly');
scheduler.dispose();
if (scheduler.stats.loaded !== 0 || streamer.stats.resident !== 0) throw new Error('chunk or asset resources were not disposed');

console.log(JSON.stringify({ ok: true, spawnHeight: Number(spawnHeight.toFixed(2)), overviewChunks: CHUNK_COUNT, disposedChunks: scheduler.stats.disposed }));
