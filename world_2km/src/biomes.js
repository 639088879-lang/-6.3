import { LANDMARKS, MAIN_ROAD, MOUNTAIN_ROAD, REGION_DEFINITIONS, REGION_PALETTE, SPAWN } from './config.js?v=20261228-8';
import { clamp, distanceToPolyline, fbm, smoothstep } from './noise.js?v=20261228-8';
import { sampleTerrainHeight, waterInfo, waterNearby } from './height.js?v=20261228-8';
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
    x: x + (fbm(.005 * x + 37, .006 * z, 4) - .5) * 127,
    z: z + (fbm(.006 * x, .005 * z - 29, 4) - .5) * 112,
  };
}

function inside(zone, point) {
  const u = Math.abs(point.x - zone.x) / zone.rx;
  const v = Math.abs(point.z - zone.z) / zone.rz;
  return (1 - (u ** 3 + v ** 3) ** (1 / 3)) * Math.min(zone.rx, zone.rz);
}

// Sample on a 12.5 m baseline to reject escarpments without picking up
// individual micro-relief pixels. Wheat batches also test their actual face.
function gradeAt(x,z) {
  const dx = sampleTerrainHeight(x+6.25,z)-sampleTerrainHeight(x-6.25,z);
  const dz = sampleTerrainHeight(x,z+6.25)-sampleTerrainHeight(x,z-6.25);
  return Math.hypot(dx,dz)/12.5;
}

function fieldSuitability(x,z,point) {
  const margin = Math.max(inside(fields[0],point),inside(fields[1],point)) + 17;
  if (margin <= -16 || waterNearby(x,z,5)) return 0;
  return smoothstep(-16,16,margin) * smoothstep(-298,-270,z) * (1-smoothstep(593,618,z)) * (1-smoothstep(.175,.25,gradeAt(x,z)))
    * (1-smoothstep(78,93,sampleTerrainHeight(x,z)));
}

function landmarkWeight(x,z) {
  for (const [ax,az] of LANDMARKS) {
    if (Math.abs(x-ax)<36 && Math.abs(z-az)<36) {
      return 1-smoothstep(22,36,Math.hypot(x-ax,z-az));
    }
  }
  return 0;
}

// Apply the same clearing to the individual stalks and the terrain canopy.
export function wheatWeight(x,z) {
  return fieldSuitability(x,z,warp(x,z)) * (1-landmarkWeight(x,z));
}

const stands = zones.filter(zone => zone.id === 'deciduous');
const bamboo = zones.find(zone => zone.id === 'bamboo');
const orchard = zones.find(zone => zone.id === 'orchard');
const meadow = zones.find(zone => zone.id === 'meadow');

export function surfaceLayers(x, z) {
  const point = warp(x, z);
  const layers = {};
  let remaining = 1;
  function cover(id,weight) {
    if (weight>0 && remaining>0) layers[id]=weight*remaining;
    remaining *= 1-weight;
  }
  cover('ancient',landmarkWeight(x,z));
  cover('wheat',fieldSuitability(x,z,point));
  const eastBank = 262 + 95*smoothstep(255,515,z);
  const grove = Math.min(inside(bamboo,point),x-eastBank);
  cover('bamboo',smoothstep(-30,30,grove));
  const along = distanceToPolyline(x,z,MOUNTAIN_ROAD,128).distance;
  const shade = 1-smoothstep(48,99,along + .31*(point.x-x));
  const foot = inside(orchard,point);
  if (foot>-38) cover('orchard',smoothstep(-38,38,foot)*(1-smoothstep(.24,.37,gradeAt(x,z)))*(1-shade));
  const flank = Math.max(...stands.map(zone=>inside(zone,point)));
  const hillside = smoothstep(-42,42,flank)*smoothstep(66,96,sampleTerrainHeight(x,z));
  cover('deciduous',Math.max(shade,hillside)*(1-smoothstep(-23,0,grove)));
  const rim = smoothstep(730,945,Math.max(Math.abs(point.x),Math.abs(point.z)));
  const opening = smoothstep(.33,.56,fbm(x*.005,z*.005,3)-.15*rim);
  cover('meadow',Math.max(smoothstep(-54,54,inside(meadow,point)),opening));
  if (remaining>0) layers.mountain=remaining;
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

export function surfaceColor(x, z) {
  const layers = surfaceLayers(x, z);
  const water = waterInfo(x, z);
  const cabin = 1 - smoothstep(19, 34, Math.hypot(x - SPAWN.x, z - SPAWN.z));
  const ground = [0, 0, 0];
  const variation = (fbm(x * .035, z * .035, 3) - .5) * .17;
  for (const id in layers) {
    const base = REGION_PALETTE[id];
    ground[0] += layers[id] * (((base >> 16) & 255) / 255);
    ground[1] += layers[id] * (((base >> 8) & 255) / 255);
    ground[2] += layers[id] * ((base & 255) / 255);
  }
  const color = ground.map((v, i) => {
    const shift = 16 - i * 8;
    const soil = (1 - cabin) * v + cabin * ((REGION_PALETTE.cabin >> shift) & 255) / 255;
    const value = water ? ((REGION_PALETTE.waterbed >> shift) & 255) / 255 : soil;
    return clamp(value + variation, 0, 1);
  });
  const shade = (layers.deciduous || 0) + (layers.bamboo || 0) + (layers.orchard || 0) + (layers.ancient || 0);
  return { color, shade: water ? 0 : shade, grove: layers.bamboo || 0, water: water ? 1 : 0, wheat: water ? 0 : layers.wheat || 0, meadow: water ? 0 : layers.meadow || 0 };
}

export function coverageSummary(sampleStep = 10) {
  const counts = {};
  for (let z = -1000; z < 1000; z += sampleStep) for (let x = -1000; x < 1000; x += sampleStep) {
    const id = regionAt(x + sampleStep * .5, z + sampleStep * .5); counts[id] = (counts[id] || 0) + 1;
  }
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(Object.entries(counts).map(([id, count]) => [id, Number((count / total * 100).toFixed(2))]));
}
