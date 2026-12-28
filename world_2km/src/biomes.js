import { MAIN_ROAD, MOUNTAIN_ROAD, REGION_DEFINITIONS, REGION_PALETTE, SPAWN, WATER_NODES, WATER_PATH } from './config.js?v=20261227-2';
import { clamp, distanceToPolyline, fbm, smoothstep } from './noise.js?v=20261227-2';

function inRect(x, z, rect) { return x >= rect[0] && x <= rect[1] && z >= rect[2] && z <= rect[3]; }

export function roadInfo(x, z) {
  const main = distanceToPolyline(x, z, MAIN_ROAD, 7);
  const mountain = distanceToPolyline(x, z, MOUNTAIN_ROAD, 6);
  const distance = Math.min(main.distance, mountain.distance);
  const strength = Math.max(1 - smoothstep(3, 7, main.distance), 1 - smoothstep(2.5, 6, mountain.distance));
  return strength > 0 ? { id: 'road', distance, strength, route: main.distance <= mountain.distance ? 'main' : 'mountain' } : null;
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

export function regionAt(x, z) {
  const water = waterInfo(x, z);
  if (water) return water.id;
  if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 34) return 'cabin';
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
  const color = [
    clamp(r / 255 + variation + seasonTint[0], 0, 1),
    clamp(g / 255 + variation + seasonTint[1], 0, 1),
    clamp(b / 255 + variation + seasonTint[2], 0, 1),
  ];
  if (id !== 'cabin') return color;
  const distance = Math.hypot(x - SPAWN.x, z - SPAWN.z);
  const path = (roadInfo(x, z)?.strength ?? 0) * smoothstep(3, 13, distance);
  const edge = smoothstep(19, 34, distance);
  const dirt = regionColor('road', x, z, season);
  const grass = regionColor('meadow', x, z, season);
  return color.map((v, i) => ((1 - edge) * v + edge * grass[i]) * (1 - path) + dirt[i] * path);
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
