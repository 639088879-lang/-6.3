import { LANDMARKS, MAIN_ROAD, MOUNTAIN_ROAD, REGION_DEFINITIONS, REGION_PALETTE, SPAWN } from './config.js?v=20261228-5';
import { clamp, distanceToPolyline, fbm, smoothstep } from './noise.js?v=20261228-5';
import { sampleTerrainHeight, waterInfo, waterNearby } from './height.js?v=20261228-5';
export { waterInfo, waterNearby };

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

function inside(zone, point) {
  const u = Math.abs(point.x - zone.x) / zone.rx;
  const v = Math.abs(point.z - zone.z) / zone.rz;
  return (1 - (u ** 3 + v ** 3) ** (1 / 3)) * Math.min(zone.rx, zone.rz);
}

// Prefer the flat valley floor. Cliffs, banks and uplands can never be
// selected, even if a field boundary runs across them.
function valleyScore(x, z, point) {
  const margin = Math.max(inside(fields[0], point), inside(fields[1], point));
  if (margin < -90 || x < -890 || Math.abs(point.z - 60) < 9 || waterNearby(x,z,2)) return -Infinity;
  const h = sampleTerrainHeight(x,z);
  if (h > 151) return -Infinity;
  const dx = sampleTerrainHeight(x+6.25,z) - sampleTerrainHeight(x-6.25,z);
  const dz = sampleTerrainHeight(x,z+6.25) - sampleTerrainHeight(x,z-6.25);
  const grade = Math.hypot(dx,dz) / 12.5;
  if (grade > .42) return -Infinity;
  return margin - 85*smoothstep(.22,.42,grade) - 52*smoothstep(99,151,h);
}

// Select a common contour once on the same 20 m lattice used by the HUD.
// Changing either valley or its slope limit keeps the combined area near 15%.
const sampleStep = 20;
function valleyContour() {
  const scores = [];
  for (let z = -490; z < 790; z += sampleStep) for (let x = -890; x < 0; x += sampleStep) {
    const score = valleyScore(x,z,warp(x,z));
    if (Number.isFinite(score) && roadDistance(x,z) > PATH_RADIUS) scores.push(score);
  }
  scores.sort((a,b) => b-a);
  const target = Math.round(.15 * (2000/sampleStep)**2);
  return scores[Math.min(target - 1, scores.length - 1)] ?? 0;
}
const contour = valleyContour();

export function wheatWeight(x, z, point = warp(x,z)) {
  return smoothstep(contour-19, contour+19, valleyScore(x,z,point));
}

export function surfaceLayers(x, z) {
  const point = warp(x, z);
  const layers = {};
  const ancient = Math.max(...LANDMARKS.map(([ax,az]) => 1-smoothstep(22,36,Math.hypot(x-ax,z-az))));
  const corridor = 1-smoothstep(13,32,distanceToPolyline(x,z,MOUNTAIN_ROAD,32).distance);
  const wheat = wheatWeight(x,z,point);
  if (ancient) layers.ancient = ancient;
  if (wheat) layers.wheat = wheat * (1-ancient);
  let remaining = (1-ancient)*(1-wheat);
  if (corridor) layers.deciduous = remaining*corridor;
  remaining *= 1-corridor;
  for (const zone of zones) {
    if (zone.id === 'wheat') continue;
    const amount = smoothstep(-36,36,inside(zone,point)+12) * remaining;
    if (amount > 0) layers[zone.id] = (layers[zone.id] || 0) + amount;
    remaining -= amount;
    if (remaining < .001) break;
  }
  if (remaining > 0) {
    const rim = smoothstep(790,962,Math.max(Math.abs(point.x),Math.abs(point.z)));
    const noise = fbm(x*.005,z*.005,3);
    const forest = Math.max(rim,1-smoothstep(.35,.54,noise));
    const open = smoothstep(.47,.65,noise);
    layers.deciduous = (layers.deciduous || 0) + remaining*forest;
    layers.meadow = (layers.meadow || 0) + remaining*(1-forest)*open;
    layers.mountain = remaining*(1-forest)*(1-open);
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
  return { color, water: water ? 1 : 0, wheat: water ? 0 : layers.wheat || 0, meadow: water ? 0 : layers.meadow || 0 };
}

export function coverageSummary() {
  const counts = {};
  for (let z = -1000; z < 1000; z += sampleStep) for (let x = -1000; x < 1000; x += sampleStep) {
    const id = regionAt(x + sampleStep * .5, z + sampleStep * .5); counts[id] = (counts[id] || 0) + 1;
  }
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(Object.entries(counts).map(([id, count]) => [id, Number((count / total * 100).toFixed(1))]));
}
