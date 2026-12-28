// Height, grading and drainage are upstream of all habitat decisions.
import { CHUNK_SIZE, GRID_SIZE, HALF_WORLD, MAIN_ROAD, MOUNTAIN_ROAD, SPAWN, TERRAIN_LOD, WATER_NODES, WATER_PATH } from './config.js?v=20261228-5';
import { distanceToPolyline, fbm, lerp, smoothstep } from './noise.js?v=20261228-5';

// Keep the established grading corridor independent of the visible footpath.
export function roadGrading(x, z) {
  const main = distanceToPolyline(x, z, MAIN_ROAD, 7);
  const mountain = distanceToPolyline(x, z, MOUNTAIN_ROAD, 6);
  return Math.max(1 - smoothstep(3, 7, main.distance), 1 - smoothstep(2.5, 6, mountain.distance));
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

const FINE = TERRAIN_LOD[0].subdivisions;
const STEP = CHUNK_SIZE / FINE;
const SIDE = GRID_SIZE * FINE + 1;
const heights = new Float32Array(SIDE * SIDE).fill(NaN);

function terrainNode(x, z) {
  const edge = Math.max(Math.abs(x), Math.abs(z));
  // Continue the enclosing ridge beyond the walkable square, out into the fog.
  const rim = smoothstep(830, 1190, edge);
  const mountains = rim > 0 ? 130 + 360 * fbm(x * .0031, z * .0031, 4) : 0;
  if (rim === 1) return mountains;
  const broad = fbm(x * .0024 + 12, z * .0024 - 5, 5);
  const detail = fbm(x * .012 - 7, z * .012 + 9, 4) - .5;
  const summit = Math.exp(-(x ** 2 / 210000 + (z - 735) ** 2 / 150000));
  const ridgeX = Math.exp(-((x - 560) ** 2) / 130000) * smoothstep(-800, 620, z) * .55;
  const ridgeZ = Math.exp(-((z + 720) ** 2) / 180000) * .45;
  const [lx, lz] = WATER_NODES.lake;
  const lake = Math.exp(-((x - lx) ** 2 / 90000 + (z - lz) ** 2 / 56000));
  const [wx, wz] = WATER_NODES.waterfall;
  const cliff = 1 - smoothstep(10, 40, Math.hypot(x - wx, z - wz));
  const road = roadGrading(x, z);
  const bed = waterInfo(x, z)?.depth ?? 0;
  const base = 18 + broad * 26 + summit * 182 + ridgeX * 58 + ridgeZ * 48
    + smoothstep(580, 1000, edge) * 68 - lake * 34 + cliff * 18;
  // Along the final mountain traverse the west shoulder falls away. Keep
  // the tread, riverbed and all other terrain on the original height field.
  const west = 730 + (-80 - z) * (50 / 260) - x;
  const drop = smoothstep(-334, -266, z) * (1 - smoothstep(-155, -86, z))
    * smoothstep(3.5, 17, west) * (1 - smoothstep(21, 108, west));
  const surface = base + detail * (7 - road * 6) - road * .18 - bed - 26 * drop;
  const clearing = smoothstep(36, 93, Math.hypot(x - SPAWN.x, z - SPAWN.z));
  return lerp(lerp(243, surface, clearing), mountains, rim);
}

function nodeHeight(ix, iz) {
  const index = iz * SIDE + ix;
  if (Number.isNaN(heights[index])) heights[index] = terrainNode(ix * STEP - HALF_WORLD, iz * STEP - HALF_WORLD);
  return heights[index];
}

// Interpolate on the exact b–c diagonal drawn at LOD0, including at chunk borders.
// Coarser vertices are a subset of this lattice. The scheduler pins LOD0 underfoot.
export function sampleTerrainHeight(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) > HALF_WORLD) return terrainNode(x, z);
  const gx = (x + HALF_WORLD) / STEP;
  const gz = (z + HALF_WORLD) / STEP;
  const ix = Math.min(SIDE - 2, Math.floor(gx));
  const iz = Math.min(SIDE - 2, Math.floor(gz));
  const u = gx - ix, v = gz - iz;
  if (!u && !v) return nodeHeight(ix, iz);
  const b = nodeHeight(ix + 1, iz), c = nodeHeight(ix, iz + 1);
  if (u + v <= 1) return (1 - u - v) * nodeHeight(ix, iz) + u * b + v * c;
  return (u + v - 1) * nodeHeight(ix + 1, iz + 1) + (1 - v) * b + (1 - u) * c;
}

