import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, HALF_WORLD, EYE_HEIGHT, QUALITY_PRESETS, TERRAIN_LOD, VEGETATION, WHEAT } from './config.js?v=20270102-21';
import { PATH_RADIUS, roadDistance, waterNearby, wheatWeight } from './biomes.js?v=20270102-21';
import { onPlanks } from './irrigation.js?v=20270102-21';
import { hash2, smoothstep } from './noise.js?v=20270102-21';
import { wheatMaterial } from './wheat-material.js?v=20270102-21';

// The two outer belts share the four-triangle GLB cross. The last belt
// batches a whole terrain chunk and repeats the original ears across its width.
export const bands = [
  { lod: 0, side: 10, width: .93, sink: .035, start: 0, end: WHEAT.near + WHEAT.nearBlend },
  { lod: 1, side: 4, width: 1.76, sink: .055, start: WHEAT.near - WHEAT.nearBlend, end: WHEAT.middle + WHEAT.middleBlend },
  { lod: 2, side: 3, width: 3.14, sink: .08, start: WHEAT.middle - WHEAT.middleBlend, end: WHEAT.far + WHEAT.farBlend },
  { lod: 2, side: 1, width: 5.25, sink: .12, start: WHEAT.far - WHEAT.farBlend, end: WHEAT.horizon + WHEAT.horizonBlend },
];
const tiers = [QUALITY_PRESETS.low, QUALITY_PRESETS.medium, QUALITY_PRESETS.high];
const REFRESH_DISTANCE = 2;

// Fit broad clumps to the slope of the underlying terrain grid. Its first
// (n+1)² vertices form the regular lattice, before any edge stitching.
export function rootPlane(tile, x, z, plane) {
  const n = TERRAIN_LOD[tile.lod].subdivisions;
  const step = CHUNK_SIZE / n;
  const gx = (x + HALF_WORLD - tile.cx * CHUNK_SIZE) / step;
  const gz = (z + HALF_WORLD - tile.cz * CHUNK_SIZE) / step;
  const ix = Math.min(n-1, Math.floor(gx)), iz = Math.min(n-1, Math.floor(gz));
  const u = gx - ix, v = gz - iz;
  const pos = tile.mesh.geometry.attributes.position;
  const i = iz * (n+1) + ix;
  // A stitched cell is a fan, not the two triangles of the regular grid.
  // Project the root onto the actual wedge, including a finer neighbour.
  const fan=tile.fans?.get(i);
  if (fan) {
    const ids=tile.mesh.geometry.index.array;
    const a=ids[fan[0]], ax=pos.getX(a), az=pos.getZ(a), ay=pos.getY(a);
    for (let k=fan[0];k<fan[1];k+=3) {
      const b=ids[k+1],c=ids[k+2];
      const bx=pos.getX(b)-ax,bz=pos.getZ(b)-az,cx=pos.getX(c)-ax,cz=pos.getZ(c)-az;
      const det=bx*cz-bz*cx;
      const s=((x-ax)*cz-(z-az)*cx)/det, t=(bx*(z-az)-bz*(x-ax))/det;
      if (Math.min(s,t,1-s-t)<-1e-6) continue;
      const by=pos.getY(b)-ay,cy=pos.getY(c)-ay;
      return plane.set((by*cz-bz*cy)/det,ay+s*by+t*cy,(bx*cy-by*cx)/det);
    }
  }
  const b = pos.getY(i+1), c = pos.getY(i+n+1);
  if (u + v <= 1) {
    const a = pos.getY(i);
    return plane.set((b-a)/step, a + u*(b-a) + v*(c-a), (c-a)/step);
  }
  const d = pos.getY(i+n+2);
  return plane.set((d-c)/step, d + (1-u)*(c-d) + (1-v)*(b-d), (d-b)/step);
}

function createBatch(field, cell, tile) {
  const { x, z, band, ix, iz } = cell;
  const { lod, side, width, sink } = bands[band];
  const size = CHUNK_SIZE / side, radius = size / Math.SQRT2;
  const across = Math.round(size * Math.sqrt(field.preset.density[band]));
  let seed = (hash2(ix, iz) * 4294967296) >>> 0;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const matrix = new T.e(), data = new T.C(), plane = new T.V();
  const mesh = new T.I(field.geometry[lod], field.material, across * across);
  mesh.receiveShadow = field.receiveShadow;
  mesh.castShadow = band===0 && field.receiveShadow;
  mesh.customDepthMaterial = field.material.userData.depth;
  mesh.name = 'Wheat_' + cell.key;
  const nearRoad = roadDistance(x, z, radius + 4) < radius + 4;
  const nearWater = waterNearby(x, z, radius);
  let n = 0, bottom = Infinity, top = -Infinity;
  for (let i = 0; i < across * across; i++) {
    // Stratified jitter prevents large bare holes at low density.
    const px = x + ((i % across + random()) / across - .5) * size;
    const pz = z + ((Math.floor(i / across) + random()) / across - .5) * size;
    if (random() >= smoothstep(.33, .78, wheatWeight(px, pz))) continue;

    const distance = nearRoad ? roadDistance(px, pz) : Infinity;
    const span = width * (.86 + .25 * random());
    if (onPlanks(px,pz,.54*span) || (nearWater && waterNearby(px,pz,.54*span))) continue;
    if (distance < PATH_RADIUS + span*.45 + random()*.12) continue;
    const height = WHEAT.minHeight + (WHEAT.maxHeight - WHEAT.minHeight) * Math.sqrt(random());
    const angle = Math.PI * 2 * random(), a = Math.cos(angle), b = Math.sin(angle);
    rootPlane(tile, px, pz, plane);
    if (Math.hypot(plane.x,plane.z) > .13) continue;
    // Only bury the root. The visible tip is measured from the soil surface.
    matrix.set(span*a, 0, -span*b, px,
      span*(a*plane.x + b*plane.z), (height + sink)/WHEAT.visibleTip, span*(a*plane.z - b*plane.x), plane.y - sink,
      span*b, 0, span*a, pz, 0, 0, 0, 1);
    mesh.setMatrixAt(n, matrix);
    mesh.setColorAt(n++, data.setRGB(band, .83 + .32 * random(), random()));
    bottom = Math.min(bottom, plane.y);
    top = Math.max(top, plane.y);
  }
  mesh.count = n;
  if (!n) { mesh.dispose(); return null; }
  mesh.boundingSphere = mesh.geometry.boundingSphere.clone();
  mesh.boundingSphere.center.set(x, (bottom + top) / 2, z);
  mesh.boundingSphere.radius = Math.hypot(radius, (top - bottom) / 2) + width + 2;
  return mesh;
}

export class WheatField {
  constructor(scene, breeze, assets) {
    this.assets = assets;
    this.decorate = material => wheatMaterial(material,this.wind);
    this.scene = scene;
    this.batches = new Map();
    this.queue = [];
    this.wind = {
      breeze, fieldEye:{value:new T.V()}, player: { value: new T.V() }, heading: { value: new T.i(0, -1) },
      trail: { value: Array.from({ length: 6 }, () => new T.z(0, 0, -10, 0)) },
    };
    this.disposed = 0;
    this.tier = 2;
    this.seconds = this.frames = this.fastWindows = 0;
  }

  updateWind(state, delta) {
    const { breeze, player, heading, trail } = this.wind;
    const time = breeze.value += delta;
    this.wind.fieldEye.value.set(state.x,state.playerY,state.z);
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
  adapt(elapsed,limit=60) {
    if (elapsed <= 0 || elapsed > .5) return;
    this.seconds += elapsed;
    this.frames++;
    if (this.seconds < 2) return;
    const fps = this.frames / this.seconds * (limit===30?2:1);
    this.fastWindows = fps >= 59 ? this.fastWindows + 1 : 0;
    if (fps < 52 && this.tier > 0) this.tier--;
    if (this.fastWindows >= 5 && this.tier < 2) {
      this.tier++;
      this.fastWindows = 0;
    }
    this.seconds = this.frames = 0;
  }

  effectiveQuality(quality) {
    return tiers[Math.min(this.tier, tiers.findIndex(t => t.id === quality.id))] ?? quality;
  }

  plan({ x, z, playerY }, loaded) {
    this.last = { x, z, playerY };
    const desired = new Set(), plane = new T.V();
    this.queue.length = 0;
    for (const [band, { side, start: inner, end }] of bands.entries()) {
      const size = CHUNK_SIZE / side;
      const reach = end + size / Math.SQRT2 + REFRESH_DISTANCE;
      const start = v => Math.floor((v + HALF_WORLD - reach) / size);
      const stop = v => Math.ceil((v + HALF_WORLD + reach) / size);
      for (let iz = start(z); iz < stop(z); iz++) for (let ix = start(x); ix < stop(x); ix++) {
        const px = (ix + .5) * size - HALF_WORLD, pz = (iz + .5) * size - HALF_WORLD;
        const distance = Math.hypot(px - x, pz - z);
        if (distance > reach) continue;
        // Test the closest point of the cell too. A circumscribed circle
        // alone overdraws whole rows of off-band clumps along each axis.
        const dx = Math.max(0,Math.abs(px-x)-size*.5);
        const dz = Math.max(0,Math.abs(pz-z)-size*.5);
        if (dx*dx+dz*dz > (end+REFRESH_DISTANCE)**2) continue;
        const owner = Math.floor(ix / side) + ',' + Math.floor(iz / side);
        const tile = loaded.get(owner);
        if (!tile?.hasWheat || tile.lod > (band >= 2 ? 1 : 0)) continue;
        rootPlane(tile,px,pz,plane);
        const range = Math.hypot(distance,playerY-plane.y);
        const margin = size*.78+REFRESH_DISTANCE;
        if (range> end+margin || range<inner-margin) continue;
        const key = band + ':' + ix + ',' + iz;
        desired.add(key);
        const current = this.batches.get(key);
        if (current?.preset === this.preset && current.terrainLod === tile.lod) continue;
        this.queue.push({ key, owner, ix, iz, x: px, z: pz, band, distance,
          preset: this.preset, terrainLod: tile.lod });
      }
    }
    for (const [key, batch] of this.batches) if (!desired.has(key)) this.remove(key, batch);
    // Pop nearest first and reuse the remaining queue across stationary frames.
    this.queue.sort((a, b) => b.distance - a.distance);
  }

  sync(state, loaded, quality, overview) {
    if (overview) { this.clear(); return; }
    quality = this.effectiveQuality(quality);
    if (quality.wheat !== this.preset) {
      this.last = null;
      this.preset = quality.wheat;
      this.receiveShadow = VEGETATION[quality.id].shadow > 0;
    }
    const last = this.last;
    if (!last || Math.hypot(state.x - last.x, state.z - last.z, state.playerY - last.playerY) >= REFRESH_DISTANCE) {
      this.plan(state, loaded);
    }
    if (this.queue.length && !this.entry) {
      const entry = this.assets.request('wheat',this.decorate);
      if (!entry) return;
      this.entry = entry;
      entry.refs++;
      this.material = entry.levels[0][0].material;
      this.geometry = entry.levels.map(level=>level[0].geometry);
    }
    // Cell costs vary sharply at banks and trails. Bound elapsed CPU time
    // as well as candidate count, always finishing at least one cell.
    const start=performance.now();
    let budget = quality.maxChunkLoadsPerFrame * 1800;
    while (this.queue.length && budget > 0) {
      const cell = this.queue.pop();
      const old = this.batches.get(cell.key);
      if (old) this.remove(cell.key, old);
      cell.mesh = createBatch(this, cell, loaded.get(cell.owner));
      if (cell.mesh) this.scene.add(cell.mesh);
      this.batches.set(cell.key, cell);
      const size = CHUNK_SIZE / bands[cell.band].side;
      budget -= size * size * this.preset.density[cell.band];
      if (performance.now()-start>=2.5) break;
    }
    if (!this.batches.size && this.material) this.clear();
  }

  get pending() { return this.entry ? this.queue.length : 0; }

  remove(key, batch) {
    if (batch.mesh) {
      batch.mesh.removeFromParent();
      batch.mesh.dispose(); // releases instanceMatrix, instanceColor and binding state
      this.disposed++;
    }
    this.batches.delete(key);
  }

  unload(owner) {
    this.last = null;
    for (const [key, batch] of this.batches) if (batch.owner === owner) this.remove(key, batch);
    if (!this.batches.size && this.material) this.clear();
  }

  clear() {
    for (const [key, batch] of this.batches) this.remove(key, batch);
    if (this.entry) this.entry.refs--;
    this.entry = null;
    this.material = this.geometry = this.last = null;
    this.queue.length = 0;
    this.seconds = this.frames = this.fastWindows = 0;
  }

  stats() {
    const instances = bands.map(()=>0);
    for (const { mesh, band } of this.batches.values()) if (mesh) instances[band] += mesh.count;
    const { breeze, player, trail } = this.wind;
    return {
      quality: tiers.find(entry => entry.wheat === this.preset)?.id,
      instances, batches: this.batches.size, disposed: this.disposed, pending: this.pending,
      time: breeze.value, player: player.value.toArray(), trail: trail.value.map(point => point.toArray()),
      ready: !!this.material?.normalMap.image && !!this.material?.map.image && !!this.material?.roughnessMap.image,
    };
  }
}
