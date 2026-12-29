// Height, grading and drainage are upstream of all habitat decisions.
import { CHUNK_SIZE, GRID_SIZE, HALF_WORLD, MAIN_ROAD, MOUNTAIN_ROAD, SPAWN, TERRAIN_LOD, WATER_NODES, WATER_PATH } from './config.js?v=20261228-12';
import { distanceToPolyline, fbm, lerp, smoothstep } from './noise.js?v=20261228-12';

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
  [WATER_NODES.cave, 83, 13], [WATER_NODES.stream, 7, 2.4],
  [WATER_NODES.bridge, 8, 3],
];

function lakeMargin(x, z) {
  const [lx,lz] = WATER_NODES.lake;
  const r = Math.hypot((x-lx)/480, (z-lz+79)/305);
  if (r > 1.65) return (1-r)*305;
  return (1-r)*305 + 42*(fbm(x*.005+12,z*.006,3)-.5) + 10*Math.sin(x*.024+z*.019);
}

// Bed elevations at successive WATER_PATH knots from the shallow channel
// through the bridge approach. The cave and the lake keep their own cuts.
const bedLevels=[34,32.9,32,31.3,30.6,29.9,29.2,28.2];
const bedStart=7;

function drainage(x,z,buffer) {
  const lake = lakeMargin(x,z);
  const river = distanceToPolyline(x,z,WATER_PATH,87+buffer);
  // A narrow reach at the field. Blend back into the pool buffers downstream.
  const [bx,bz]=WATER_NODES.bridge;
  const crossing=1-smoothstep(23,122,Math.hypot(x-bx,z-bz));
  const reach = Math.max(crossing,smoothstep(-312,-238,z)*(1-smoothstep(-85,-15,z)));
  const width = lerp(26 + 44*smoothstep(-365,380,160-z) + 9*Math.sin(.028*z-.016*x),7,reach);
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
  const i=river.index-bedStart;
  const bed=i>=0 && i<bedLevels.length-1 ? lerp(bedLevels[i],bedLevels[i+1],river.t) : 0;
  const grade=bed ? smoothstep(0,Math.min(18,width),channel)*smoothstep(0,.5,i+river.t)
    *(1-smoothstep(bedLevels.length-1.5,bedLevels.length-1,i+river.t)) : 0;
  return {id:'waterbed', kind:lake>0?'lake':basin>0?'pool':'stream', strength, lake, bed, grade,
    depth:Math.max(depth, 16*smoothstep(0,165,lake), (3.6-1.2*reach)*smoothstep(0,width,channel))};
}

export function waterNearby(x,z,radius) {
  return !!drainage(x,z,radius);
}

export function streamBank(x,z,radius) {
  const bed=drainage(x,z,radius);
  return !!bed && bed.lake<=-radius && !waterInfo(x,z);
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
  // Along the final mountain traverse the west shoulder falls away.
  const west = 730 + (-80 - z) * (50 / 260) - x;
  const drop = smoothstep(-334, -266, z) * (1 - smoothstep(-155, -86, z))
    * smoothstep(3.5, 17, west) * (1 - smoothstep(21, 108, west));
  // Two low terraces. Grade the north bank towards the stream, continuing
  // the same plane below the thalweg before cutting the actual channel.
  const benchWest = smoothstep(-970,-870,x);
  const north = benchWest*(1-smoothstep(180,285,x))*smoothstep(-360,-264,z)*(1-smoothstep(-18,86,z));
  const south = benchWest*(1-smoothstep(-118,48,x))*smoothstep(32,128,z)*(1-smoothstep(564,820,z));
  const bench = north+south;
  const floodplain = 34.2+.014*(z+180)-.019*(x-100);
  const valley = 46+.000024*(x+466)**2+.000022*(z-180)**2;
  const shore = bed ? smoothstep(-100,10,bed.lake) : 0;
  const rockBand = smoothstep(86,156,base)*(1-bench)*(1-road)*(1-shore);
  const strata = smoothstep(.47,.6,fbm(x*.009+7,z*.005-11,3));
  const relief = rockBand*(10*(strata-.5)+detail*7);
  const graded = lerp(lerp(base+relief,valley,south),floodplain,north);
  const surface = lerp(graded,32,shore) + detail * (7 - 6.1*bench - road*1.5*(1-bench)) * (1-.74*shore)
    - road * .12 - (bed?.depth ?? 0) - 26 * drop;
  const clearing = smoothstep(36, 93, Math.hypot(x - SPAWN.x, z - SPAWN.z));
  const channel=bed?.grade ? lerp(surface,bed.bed,bed.grade) : surface;
  return lerp(lerp(243, channel, clearing), mountains, rim*(1-shore));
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

