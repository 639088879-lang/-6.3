import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, HALF_WORLD, EYE_HEIGHT, QUALITY_PRESETS } from './config.js?v=20261228-3';
import { PATH_RADIUS, roadDistance, waterNearby, waterInfo, wheatWeight } from './biomes.js?v=20261228-3';
import { hash2, smoothstep } from './noise.js?v=20261228-3';
import { wheatGeometry, wheatMaterial } from './wheat-material.js?v=20261228-3';

// A cell is a draw batch owned by one 100 m terrain chunk. Only the closest
// LOD0 terrain is eligible, so every root uses the rendered triangle height.
const SIDE = 12;
const SIZE = CHUNK_SIZE / SIDE;
const HALF_DIAGONAL = SIZE / Math.SQRT2;
const WIDTH = [.34, 1.18, 1.92];
const tiers = [QUALITY_PRESETS.low, QUALITY_PRESETS.medium, QUALITY_PRESETS.high];

function createBatch(field, cell) {
  const { x, z, lod } = cell;
  const count = Math.ceil(SIZE * SIZE * field.preset.density[lod]);
  let seed = (hash2(cell.ix, cell.iz) * 4294967296) >>> 0;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const matrix = new T.e(), data = new T.C();
  const mesh = new T.I(field.geometry[lod], field.material, count);
  mesh.name = 'Wheat_' + cell.key + '_LOD' + lod;
  // Skip expensive per-root masks in the interior. Bound the road search
  // by the whole batch and test water only within its expanded corridor.
  const nearRoad = roadDistance(x, z, HALF_DIAGONAL + 4) < HALF_DIAGONAL + 4;
  const nearWater = waterNearby(x, z, HALF_DIAGONAL);
  const interior = wheatWeight(x, z) === 1 && [-1, 1].every(a => [-1, 1].every(b =>
    wheatWeight(x + a * SIZE / 2, z + b * SIZE / 2) === 1));
  let n = 0;
  for (let i = 0; i < count; i++) {
    const px = x + (random() - .5) * SIZE, pz = z + (random() - .5) * SIZE;
    if (random() > (interior ? 1 : smoothstep(.33, .78, wheatWeight(px, pz)))) continue;
    if (nearWater && waterInfo(px, pz)) continue;
    const distance = nearRoad ? roadDistance(px, pz) : Infinity;
    const verge = !lod && distance > PATH_RADIUS && distance < PATH_RADIUS + .38 && random() < .065;
    if (!verge && distance < PATH_RADIUS + WIDTH[lod] * .43 + random() * .12) continue;
    const kind = verge ? (random() < .74 ? 6 : 7) : lod ? lod + 7 : Math.floor(random() * 6);
    const width = WIDTH[lod] * (.86 + .25 * random());
    const height = verge ? .52 + random() * .49 : 1.28 + .13 * random();
    const angle = Math.PI * 2 * random(), a = Math.cos(angle), b = Math.sin(angle);
    const base = field.sampler.heightAt(px, pz) - [.035, .085, .15][lod];
    matrix.set(width*a, 0, -b, px, 0, height, 0, base, width*b, 0, a, pz, 0, 0, 0, 1);
    mesh.setMatrixAt(n, matrix);
    mesh.setColorAt(n++, data.setRGB(kind, .73 + .48 * random(), random()));
  }
  mesh.count = n;
  if (!n) { mesh.dispose(); return null; }
  mesh.computeBoundingSphere();
  mesh.boundingSphere.radius += 1.6;
  return mesh;
}

export class WheatField {
  constructor(scene, sampler, breeze) {
    this.scene = scene;
    this.sampler = sampler;
    this.batches = new Map();
    this.wind = {
      breeze, horizon: { value: 0 }, player: { value: new T.V() }, heading: { value: new T.i(0, -1) },
      trail: { value: Array.from({ length: 6 }, () => new T.z(0, 0, -10, 0)) },
    };
    this.disposed = 0;
    this.tier = 2;
    this.seconds = this.frames = this.fastWindows = 0;
  }

  updateWind(state, delta) {
    const { breeze, player, heading, trail } = this.wind;
    const time = breeze.value += delta;
    const height = state.playerY - state.groundY - EYE_HEIGHT;
    const contact = 1 - smoothstep(.12, 1.42, Math.abs(height));
    const dx = state.x - player.value.x, dz = state.z - player.value.y;
    if (!this.initialized || Math.hypot(dx, dz) > 15 || state.overview || !contact) {
      for (const v of trail.value) v.set(state.x, state.z, time, 0);
      heading.value.set(-Math.sin(state.yaw), -Math.cos(state.yaw));
      this.initialized = true;
    } else {
      if (dx*dx + dz*dz > .000001) heading.value.set(dx, dz).normalize();
      if (time - trail.value[0].z >= .14) {
        const sample = trail.value.pop();
        trail.value.unshift(sample.set(player.value.x, player.value.y, time - delta, player.value.z));
      }
    }
    player.value.set(state.x, state.z, state.overview ? 0 : contact);
  }

  // Explicit quality selections stay fixed. In automatic mode use a longer
  // recovery window than the step-down window to avoid oscillation.
  adapt(elapsed) {
    if (!this.material || elapsed <= 0 || elapsed > .5) return;
    this.seconds += elapsed;
    this.frames++;
    if (this.seconds < 2) return;
    const fps = this.frames / this.seconds;
    this.fastWindows = fps >= 59 ? this.fastWindows + 1 : 0;
    if (fps < 52 && this.tier > 0) this.tier--;
    if (this.fastWindows >= 5 && this.tier < 2) {
      this.tier++;
      this.fastWindows = 0;
    }
    this.seconds = this.frames = 0;
  }

  sync(state, loaded, quality, overview) {
    quality = tiers[Math.min(this.tier, tiers.indexOf(quality))] ?? quality;
    if (quality.wheat !== this.preset) {
      this.last = null;
      this.preset = quality.wheat;
    }
    const { x, z } = state;
    const distances = this.preset.distance;
    const far = distances[2];
    this.wind.horizon.value = far;
    const hidden = overview || Math.abs(state.playerY - state.groundY) > far;
    if (hidden) { this.clear(); return; }
    if (!this.pending && this.last && Math.hypot(x - this.last.x, z - this.last.z) < 1.5) return;
    this.last = { x, z };
    const desired = new Set(), queue = [];
    const start = v => Math.floor((v + HALF_WORLD - far - HALF_DIAGONAL) / SIZE);
    const end = v => Math.ceil((v + HALF_WORLD + far + HALF_DIAGONAL) / SIZE);
    for (let iz = start(z); iz < end(z); iz++) for (let ix = start(x); ix < end(x); ix++) {
      const px = (ix + .5) * SIZE - HALF_WORLD, pz = (iz + .5) * SIZE - HALF_WORLD;
      const distance = Math.hypot(px - x, pz - z);
      if (distance > far + HALF_DIAGONAL) continue;
      const owner = Math.floor(ix / SIDE) + ',' + Math.floor(iz / SIDE);
      if (loaded.get(owner)?.lod !== 0) continue;
      const key = ix + ',' + iz;
      const current = this.batches.get(key);
      if (!current && wheatWeight(px, pz) < .035) continue;
      desired.add(key);
      const lod = distance < distances[0] + 2 ? 0 : distance < distances[1] + 2 ? 1 : 2;
      if (current?.preset === this.preset && (current.lod === lod || (lod > current.lod && distance < distances[current.lod] + 4))) continue;
      queue.push({ key, owner, ix, iz, x: px, z: pz, lod, distance, preset: this.preset });
    }
    for (const [key, batch] of this.batches) if (!desired.has(key)) this.remove(key, batch);
    queue.sort((a, b) => a.distance - b.distance);
    let budget = quality.maxChunkLoadsPerFrame * 4;
    let remaining = queue.length;
    for (const cell of queue) {
      if (budget <= 0 && cell.distance > 10) break;
      if (!this.material) {
        this.material = wheatMaterial(this.wind);
        this.geometry = [0, 1, 2].map(wheatGeometry);
      }
      const old = this.batches.get(cell.key);
      if (old) this.remove(cell.key, old);
      cell.mesh = createBatch(this, cell);
      if (cell.mesh) this.scene.add(cell.mesh);
      this.batches.set(cell.key, cell);
      remaining--;
      budget -= [6, 2, 1][cell.lod];
    }
    this.pending = remaining;
    if (!this.batches.size && this.material) this.clear();
  }

  remove(key, batch) {
    if (batch.mesh) {
      batch.mesh.removeFromParent();
      batch.mesh.dispose(); // releases instanceMatrix, instanceColor and binding state
      this.disposed++;
    }
    this.batches.delete(key);
  }

  unload(owner) {
    for (const [key, batch] of this.batches) if (batch.owner === owner) this.remove(key, batch);
    if (!this.batches.size && this.material) this.clear();
  }

  clear() {
    for (const [key, batch] of this.batches) this.remove(key, batch);
    this.material?.dispose();
    this.geometry?.forEach(g => g.dispose());
    this.material = this.geometry = this.last = null;
    this.pending = 0;
    this.seconds = this.frames = this.fastWindows = 0;
  }

  stats() {
    const instances = [0, 0, 0];
    for (const { mesh, lod } of this.batches.values()) if (mesh) instances[lod] += mesh.count;
    const { breeze, player, trail } = this.wind;
    return {
      quality: tiers.find(entry => entry.wheat === this.preset)?.id,
      instances, batches: this.batches.size, disposed: this.disposed, pending: this.pending,
      time: breeze.value, player: player.value.toArray(), trail: trail.value.map(point => point.toArray()),
      ready: !!this.material?.uniforms.relief.value.image && !!this.material?.uniforms.albedo.value.image,
    };
  }
}
