import { MAIN_ROAD, MOUNTAIN_ROAD, REGION_DEFINITIONS, REGION_PALETTE, WATER_PATH } from './config.js';
import { clamp, distanceToPolyline, fbm, smoothstep } from './noise.js';

function inRect(x, z, rect) { return x >= rect[0] && x <= rect[1] && z >= rect[2] && z <= rect[3]; }

export function roadInfo(x, z) {
  const main = distanceToPolyline(x, z, MAIN_ROAD);
  const mountain = distanceToPolyline(x, z, MOUNTAIN_ROAD);
  const mainWidth = 5.2 + main.index * .08;
  const mountainWidth = 4.6 + mountain.index * .07;
  if (main.distance < mainWidth) return { id: 'road', distance: main.distance, width: mainWidth, route: 'main' };
  if (mountain.distance < mountainWidth) return { id: 'road', distance: mountain.distance, width: mountainWidth, route: 'mountain' };
  return null;
}

export function waterInfo(x, z) {
  const river = distanceToPolyline(x, z, WATER_PATH);
  const lake = Math.hypot((x + 520) / 1.15, (z + 560) / .78);
  if (lake < 1) return { id: 'waterbed', kind: 'lake', distance: lake * 160, depth: clamp((1 - lake) * 8, .25, 8) };
  if (river.distance < 5.5) return { id: 'waterbed', kind: river.index === 1 ? 'waterfall' : 'stream', distance: river.distance, depth: clamp((1 - river.distance / 5.5) * 1.4, .12, 1.4) };
  return null;
}

export function regionAt(x, z) {
  const water = waterInfo(x, z);
  if (water) return water.id;
  if (Math.hypot(x, z - 780) < 55) return 'cabin';
  if (roadInfo(x, z)) return 'road';
  for (const region of REGION_DEFINITIONS) if (inRect(x, z, region.rect)) return region.id;
  const edge = Math.max(Math.abs(x), Math.abs(z));
  if (edge > 860) return 'deciduous';
  if (z > 470 && x > -400) return 'meadow';
  if (fbm(x * .006, z * .006, 3) > .58) return 'meadow';
  return 'mountain';
}

export function regionAssetAt(x, z) {
  if (waterInfo(x, z)) return null;
  if (roadInfo(x, z)) return null;
  for (const region of REGION_DEFINITIONS) if (region.asset && inRect(x, z, region.rect)) return region.asset;
  if (Math.max(Math.abs(x), Math.abs(z)) > 860) return 'deciduous_cluster_a';
  return null;
}

export function regionColor(id, x, z, season = 'autumn') {
  const base = REGION_PALETTE[id] ?? REGION_PALETTE.mountain;
  const r = (base >> 16) & 255; const g = (base >> 8) & 255; const b = base & 255;
  const variation = (fbm(x * .035, z * .035, 3) - .5) * .14;
  let seasonTint = [0, 0, 0];
  if (season === 'autumn' && (id === 'deciduous' || id === 'orchard')) seasonTint = [.08, -.015, -.055];
  if (season === 'winter') seasonTint = [.10, .12, .15];
  return [
    clamp(r / 255 + variation + seasonTint[0], 0, 1),
    clamp(g / 255 + variation + seasonTint[1], 0, 1),
    clamp(b / 255 + variation + seasonTint[2], 0, 1),
  ];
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
