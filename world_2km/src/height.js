// Height, grading and drainage are upstream of all habitat decisions.
import { CHUNK_SIZE, GRID_SIZE, HALF_WORLD, MAIN_ROAD, MOUNTAIN_ROAD, SPAWN, TERRAIN_LOD, WATER_NODES, WATER_PATH } from './config.js?v=20261228-10';
import { distanceToPolyline, fbm, lerp, smoothstep } from './noise.js?v=20261228-10';

// Keep the established grading corridor independent of the visible footpath.
export function roadGrading(x, z) {
  const main = distanceToPolyline(x, z, MAIN_ROAD, 7);
  const mountain = distanceToPolyline(x, z, MOUNTAIN_ROAD, 6);
  return Math.max(1 - smoothstep(3, 7, main.distance), 1 - smoothstep(2.5, 6, mountain.distance));
}

// Reserve the full banks and floodplain as well as the channel. No water
// geometry is rendered. The future wet width can be much smaller upstream.
const pools = [
  [WATER_NODES.spring, 41, 4], [WATER_NODES.waterfall, 59, 8],
  [WATER_NODES.cave, 83, 13], [WATER_NODES.stream, 63, 4],
  [WATER_NODES.bridge, 48, 3],
];

function lakeMargin(x, z) {
  const [lx,lz] = WATER_NODES.lake;
  const r = Math.hypot((x-lx)/480, (z-lz+79)/305);
  if (r > 1.65) return (1-r)*305;
  return (1-r)*305 + 42*(fbm(x*.005+12,z*.006,3)-.5) + 10*Math.sin(x*.024+z*.019);
}

function drainage(x,z,buffer) {
  const lake = lakeMargin(x,z);
  const river = distanceToPolyline(x,z,WATER_PATH,87+buffer);
  const width = 26 + 44*smoothstep(-365,380,160-z) + 9*Math.sin(.028*z-.016*x);
  const channel = width-river.distance;
  let basin = -Infinity, depth = 0;
  for (const [[nx,nz],radius,cut] of pools) {
    const margin = radius-Math.hypot(x-nx,z-nz);
    basin = Math.max(basin,margin);
    if (margin>0) depth = Math.max(depth,cut*smoothstep(0,radius*.87,margin));
  }
  const margin = Math.max(lake,channel,basin);
  if (margin <= -buffer) return null;
  const strength = smoothstep(0,34,margin);
  return {id:'waterbed', kind:lake>0?'lake':basin>0?'pool':'stream', strength, lake,
    depth:Math.max(depth, 16*smoothstep(0,165,lake), 3.6*smoothstep(0,width,channel))};
}

export function waterNearby(x,z,radius) {
  return !!drainage(x,z,radius);
}

export function waterInfo(x,z) {
  return drainage(x,z,0);
}

const FINE = TERRAIN_LOD[0].subdivisions;
const STEP = CHUNK_SIZE / FINE;
const SIDE = GRID_SIZE * FINE + 1;
const heights = new Float32Array(SIDE * SIDE).fill(NaN);

function terrainNode(x, z) {
  const edge = Math.max(Math.abs(x), Math.abs(z));
  // Continue the enclosing ridge beyond the walkable square, out into the fog.
  const rim = smoothstep(876, 1310, edge);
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
  const bed = drainage(x,z,121);
  const base = 18 + broad * 26 + summit * 182 + ridgeX * 58 + ridgeZ * 48
    + smoothstep(580, 1000, edge) * 68 - lake * 34 + cliff * 18;
  // Along the final mountain traverse the west shoulder falls away. Keep
  // the tread, riverbed and all other terrain on the original height field.
  const west = 730 + (-80 - z) * (50 / 260) - x;
  const drop = smoothstep(-334, -266, z) * (1 - smoothstep(-155, -86, z))
    * smoothstep(3.5, 17, west) * (1 - smoothstep(21, 108, west));
  // A broad bench flattens the valley naturally beyond both field edges.
  const bench = smoothstep(-985,-858,x)*(1-smoothstep(-179,58,x))
    * smoothstep(-393,-258,z)*(1-smoothstep(564,848,z));
  const valley = 38 + broad*16 + .000082*(x+475)**2 + .000061*(z+42)**2;
  const summitApron = smoothstep(-350,0,x)*smoothstep(345,710,z);
  const graded = lerp(base,valley,.95*bench*(1-summitApron));
  const shore = bed ? smoothstep(-121,10,bed.lake) : 0;
  const surface = lerp(graded,32,shore) + detail * (7 - 4*bench - road*2) * (1-.74*shore)
    - road * .18 - (bed?.depth ?? 0) - 26 * drop;
  const clearing = smoothstep(36, 93, Math.hypot(x - SPAWN.x, z - SPAWN.z));
  return lerp(lerp(243, surface, clearing), mountains, rim*(1-shore));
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

