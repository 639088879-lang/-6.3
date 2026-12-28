import { MAIN_ROAD, MOUNTAIN_ROAD, REGION_DEFINITIONS, REGION_PALETTE, SPAWN, WATER_NODES, WATER_PATH } from './config.js?v=20261228-3';
import { clamp, distanceToPolyline, fbm, smoothstep } from './noise.js?v=20261228-3';

// Keep the established grading corridor independent of the visible footpath.
export function roadGrading(x, z) {
  const main = distanceToPolyline(x, z, MAIN_ROAD, 7);
  const mountain = distanceToPolyline(x, z, MOUNTAIN_ROAD, 6);
  return Math.max(1 - smoothstep(3, 7, main.distance), 1 - smoothstep(2.5, 6, mountain.distance));
}

// The western trail branches from MAIN_ROAD[3] and reaches both large fields.
// These same knots feed the fragment shader, vegetation exclusion and HUD.
export const FIELD_ROAD = [
  MAIN_ROAD[3], [-122, 362], [-177, 351], [-234, 352], [-315, 370],
  [-373, 377], [-451, 374], [-507, 362], [-577, 354], [-715, 370], [-810, 408],
];
export const roads = [MAIN_ROAD, MOUNTAIN_ROAD, FIELD_ROAD];
export const PATH_RADIUS = 1.02;

export function roadDistance(x, z, radius = 4) {
  let nearest = Infinity;
  for (const route of roads) nearest = Math.min(nearest, distanceToPolyline(x, z, route, radius).distance);
  return nearest;
}

export function waterNearby(x, z, radius) {
  const [lx, lz] = WATER_NODES.lake;
  return Math.hypot(x - lx, z - lz) < 185 * 1.05 + radius ||
    distanceToPolyline(x, z, WATER_PATH, 10 + radius).distance <= 10 + radius ||
    riverNodes.some(([nx, nz]) => Math.hypot(x - nx, z - nz) < 10 + radius);
}

export function waterInfo(x, z) {
  const [lx, lz] = WATER_NODES.lake;
  const lake = Math.hypot((x - lx) / 185, (z - lz) / 125);
  const river = distanceToPolyline(x, z, WATER_PATH, 7);
  const basin = 1 - smoothstep(.35, 1.05, lake);
  const stream = 1 - smoothstep(0, 7, river.distance);
  // Widen the bed at the reserved spring, waterfall, cave and crossing.
  let node = 0;
  for (const [nx, nz] of riverNodes) {
    if (Math.abs(x - nx) <= 10 && Math.abs(z - nz) <= 10) {
      node = Math.max(node, 1 - smoothstep(2, 10, Math.hypot(x - nx, z - nz)));
    }
  }
  const strength = Math.max(basin, stream, node);
  if (!strength) return null;
  return { id: 'waterbed', kind: basin ? 'lake' : 'stream', strength, depth: Math.max(basin * 8, stream * 2.2, node * 1.6) };
}

const riverNodes = Object.values(WATER_NODES).filter(point => point !== WATER_NODES.lake);

// A rounded, warped signed distance replaces hard rectangular membership.
// Work in world metres so vegetation and both sides of a tile agree.
const zones = REGION_DEFINITIONS.map(({ id, asset, rect: [l, r, n, s] }) => ({
  id, asset, x: (l + r) / 2, z: (n + s) / 2, rx: (r - l) / 2, rz: (s - n) / 2,
}));
const fields = zones.filter(zone => zone.id === 'wheat');

function warp(x, z) {
  return {
    x: x + (fbm(.005 * x + 37, .006 * z, 4) - .5) * 166,
    z: z + (fbm(.006 * x, .005 * z - 29, 4) - .5) * 155,
  };
}

function weight(zone, point) {
  const u = Math.abs(point.x - zone.x) / zone.rx;
  const v = Math.abs(point.z - zone.z) / zone.rz;
  const inside = (1 - (u ** 3 + v ** 3) ** (1 / 3)) * Math.min(zone.rx, zone.rz);
  const margin = zone.id === 'wheat' ? 31 : 12;
  return smoothstep(-36, 36, inside + margin);
}

export function wheatWeight(x, z) {
  const point = warp(x, z);
  let result = 0;
  for (const field of fields) result = Math.max(result, weight(field, point));
  return result;
}

export function surfaceLayers(x, z) {
  const point = warp(x, z);
  const layers = {};
  let remaining = 1;
  for (const zone of zones) {
    const amount = weight(zone, point) * remaining;
    if (amount > 0) layers[zone.id] = (layers[zone.id] || 0) + amount;
    remaining -= amount;
    if (remaining < .001) break;
  }
  if (remaining > 0) {
    const rim = smoothstep(810, 970, Math.max(Math.abs(point.x), Math.abs(point.z)));
    const open = smoothstep(.42, .74, fbm(x * .006, z * .006, 3));
    layers.deciduous = (layers.deciduous || 0) + remaining * rim;
    layers.meadow = (layers.meadow || 0) + remaining * (1 - rim) * open;
    layers.mountain = remaining * (1 - rim) * (1 - open);
  }
  return layers;
}

export function regionAt(x, z) {
  if (waterInfo(x, z)) return 'waterbed';
  if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 34) return 'cabin';
  if (roadDistance(x, z) < PATH_RADIUS) return 'road';
  const layers = surfaceLayers(x, z);
  return Object.keys(layers).reduce((a, b) => layers[a] >= layers[b] ? a : b);
}

export function regionAssetAt(x, z) {
  const id = regionAt(x, z);
  return zones.find(region => region.id === id)?.asset;
}

export function surfaceColor(x, z, season) {
  const layers = surfaceLayers(x, z);
  const water = waterInfo(x, z);
  const cabin = 1 - smoothstep(19, 34, Math.hypot(x - SPAWN.x, z - SPAWN.z));
  const ground = [0, 0, 0];
  const variation = (fbm(x * .035, z * .035, 3) - .5) * .17;
  for (const id in layers) {
    const tint = season === 'autumn' && (id === 'deciduous' || id === 'orchard');
    const base = REGION_PALETTE[id];
    ground[0] += layers[id] * (((base >> 16) & 255) / 255 + (tint ? .08 : 0));
    ground[1] += layers[id] * (((base >> 8) & 255) / 255 - (tint ? .015 : 0));
    ground[2] += layers[id] * ((base & 255) / 255 - (tint ? .055 : 0));
  }
  const color = ground.map((v, i) => {
    const shift = 16 - i * 8;
    const soil = (1 - cabin) * v + cabin * ((REGION_PALETTE.cabin >> shift) & 255) / 255;
    const value = water ? ((REGION_PALETTE.waterbed >> shift) & 255) / 255 : soil;
    return clamp(value + variation + (season === 'winter' ? [.10, .12, .15][i] : 0), 0, 1);
  });
  return { color, water: water ? 1 : 0, wheat: layers.wheat || 0 };
}

export function coverageSummary() {
  const counts = {};
  const sampleStep = 20;
  for (let z = -1000; z < 1000; z += sampleStep) for (let x = -1000; x < 1000; x += sampleStep) {
    const id = regionAt(x + sampleStep * .5, z + sampleStep * .5); counts[id] = (counts[id] || 0) + 1;
  }
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(Object.entries(counts).map(([id, count]) => [id, Number((count / total * 100).toFixed(1))]));
}
