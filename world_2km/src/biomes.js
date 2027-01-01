import { aboveCave, CAVE_LAYER_MAX, lakeMargin, lakeZ, bridgeLocal, BRIDGE_ROAD } from './hydrology.js?v=20270102-21';
import { HALF_WORLD, LANDMARKS, MAIN_ROAD, MOUNTAIN_ROAD, REGION_DEFINITIONS, REGION_PALETTE, SPAWN, WATER_NODES, WATER_PATH } from './config.js?v=20270102-21';
import { clamp, distanceToPolyline, fbm, smoothstep } from './noise.js?v=20270102-21';
import { sampleTerrainHeight, waterInfo, waterNearby } from './height.js?v=20270102-21';
import { onPlanks } from './irrigation.js?v=20270102-21';
export { waterInfo, waterNearby };

// The western trail branches from MAIN_ROAD[4] and reaches both large fields.
// These same knots feed the fragment shader, vegetation exclusion and HUD.
export const FIELD_ROAD = [
  MAIN_ROAD[4], [-122, 362], [-177, 351], [-234, 352], [-315, 370],
  [-373, 377], [-451, 374], [-507, 362], [-577, 354], [-715, 370], [-810, 408],
];
export const roads = [MAIN_ROAD, MOUNTAIN_ROAD, FIELD_ROAD, BRIDGE_ROAD];
export const PATH_RADIUS = 1.02;

// Both forest LODs must respect the same openings, even across chunks.
export const SOLITARY_TREES=[
  [-10,610],[-37,471],[-69,296],[-222,-18],[-501,-290],
  [168,680],[478,384],[733,-60],[WATER_NODES.bridge[0]-6,WATER_NODES.bridge[1]+16],
];
export function canPlantGrove(x,z,{conifer,deciduous,ancient,wheat,meadow}) {
  // A feathered forest-floor texture is not permission to plant into the
  // adjoining grassland. Even the resident impostors respect the tree line.
  return Math.max(conifer,deciduous)>meadow && conifer+deciduous>=.07 && ancient<=.08 && wheat<=.15 &&
    Math.hypot(x-SPAWN.x,z-SPAWN.z)>=36 &&
    !SOLITARY_TREES.some(([a,b])=>(x-a)**2+(z-b)**2<15**2);
}

// Thin the sunlit broadleaf stands along the path without also thinning
// the ridge behind them. Use the same clump scale at both viewing ranges.
export function groveDensity({conifer,deciduous}) {
  return conifer+.82*deciduous;
}

export function roadDistance(x, z, radius = 4) {
  let nearest = Infinity;
  for (const route of roads) nearest = Math.min(nearest, distanceToPolyline(x, z, route, radius).distance);
  return nearest;
}

// A rounded, warped signed distance replaces hard rectangular membership.
// Work in world metres so vegetation and both sides of a tile agree.
const fields = REGION_DEFINITIONS.map(({ rect: [l, r, n, s] }) => ({
  x: (l + r) / 2, z: (n + s) / 2, rx: (r - l) / 2, rz: (s - n) / 2,
}));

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
  // Clip the northern lobe against the real bank, including bends. The
  // east-side guard prevents any isolated patches across the channel.
  if (x>245 || x< -980 || z< -269 || z>567) return 0;
  const bank = x> -90 && z<0 ? distanceToPolyline(x,z,WATER_PATH,210) : null;
  const north = bank && x>=bank.x ? -Infinity : inside(fields[1],point);
  const margin = Math.max(inside(fields[0],point),north) + 14;
  // waterNearby includes the narrow ditch. Keep its longer, dry wooden
  // approaches out of the shared ground paint and stalk mask as well.
  if (margin<=-15 || waterNearby(x,z,1.4) || onPlanks(x,z,.2)) return 0;
  return smoothstep(-15,15,margin)*smoothstep(-269,-241,z)*(1-smoothstep(547,567,z))
    * (1-smoothstep(.08,.12,gradeAt(x,z))) * (1-smoothstep(58,66,sampleTerrainHeight(x,z)));
}

function landmarkWeight(x,z) {
  for (const [ax,az] of LANDMARKS) {
    if (Math.abs(x-ax)<36 && Math.abs(z-az)<36) {
      return 1-smoothstep(22,36,Math.hypot(x-ax,z-az));
    }
  }
  return 0;
}

// Apply the same clearing to the individual stalks and the PBR field surface.
export function wheatWeight(x,z) {
  return fieldSuitability(x,z,warp(x,z)) * (1-landmarkWeight(x,z));
}

// Continuous stand weights are also the ground litter and planting masks.
// Keep the open valley below the wooded shoulders, with fingers of birch
// reaching down along the switchbacks and bare breaks on the steepest faces.
const forwardX=-Math.sin(SPAWN.yaw),forwardZ=-Math.cos(SPAWN.yaw);
function lookoutMeadow(x,z) {
  const dx=x-SPAWN.x,dz=z-SPAWN.z;
  const along=dx*forwardX+dz*forwardZ;
  if (along<0 || along>305) return 0;
  const across=Math.abs(dx*forwardZ-dz*forwardX);
  // A tapered strip of alpine grass opens a view down the trail.
  const halfWidth=18+.24*along;
  return (1-smoothstep(halfWidth,halfWidth+30,across))*(1-smoothstep(172,305,along));
}

// The last switchback overlooks the valley to the west. Derive its edge
// from the road knots, and soften the ends beyond the unobstructed view.
const [ax,az]=MOUNTAIN_ROAD.at(-2),[bx,bz]=MOUNTAIN_ROAD.at(-1);
export function openShoulder(x,z) {
  const t=(z-az)/(bz-az);
  if (t<-.08 || t>1.12) return 0;
  const west=ax+t*(bx-ax)-x;
  return smoothstep(-.08,.12,t)*(1-smoothstep(1,1.12,t))*
    smoothstep(-8,0,west)*(1-smoothstep(105,161,west));
}

export function surfaceLayers(x, z) {
  const point=warp(x,z);
  const ancient=landmarkWeight(x,z);
  const wheat=fieldSuitability(x,z,point)*(1-ancient);
  const height=sampleTerrainHeight(x,z);
  const along=distanceToPolyline(x,z,MOUNTAIN_ROAD,132).distance;
  const shade=1-smoothstep(18,72,along+.26*(point.x-x));
  const stand=fbm(.0055*point.x,.006*point.z,3);
  const ledge=gradeAt(x,z);
  const bridge=bridgeLocal(x,z);
  // A mixed stand wraps the upstream side of the arch only. The far
  // lakeshore is wooded down to the water, opposite a dry shingle beach.
  const grove=(1-smoothstep(38,68,Math.hypot(bridge.s,bridge.u)))*smoothstep(-32,-8,bridge.u);
  const bank=Math.abs(lakeMargin(x,z));
  const farShore=smoothstep(-52,45,lakeZ-z);
  const shore=(1-smoothstep(28,109,bank))*farShore;
  const beach=(1-smoothstep(16,42,bank))*(1-farShore);
  const lookout=Math.max(lookoutMeadow(x,z),openShoulder(x,z),beach,
    1-smoothstep(35,57,Math.hypot(x-SPAWN.x,z-SPAWN.z)));
  const room=(1-ancient-wheat)*(1-lookout)*(1-smoothstep(.64,.94,ledge));
  const fringe=fbm(.026*x-9,.028*z+47,3)-.5;
  const belt=height+37*(stand-.5)+fringe*21;
  // Broadleaf stands occupy the lower shoulders and follow the dirt path.
  // Firs need real elevation even where noise pushes a patch downhill.
  const rim=smoothstep(HALF_WORLD-575,HALF_WORLD-240,Math.max(Math.abs(x),Math.abs(z)));
  const upland=smoothstep(111,138,height)*smoothstep(131-19*rim,171-23*rim,belt);
  const density=Math.max(grove,shore,.83*shade,.94*upland,
    smoothstep(83,124,belt)*(.47+.48*smoothstep(.21,.61,stand)));
  const mix=Math.max(grove*.35,upland*(.89+.11*stand)*(1-.89*shade));
  const conifer=room*density*mix;
  const deciduous=room*density*(1-mix);
  const open=Math.max(0,1-ancient-wheat-conifer-deciduous);
  const meadow=open*Math.max(lookout,(1-smoothstep(108,154,belt))*(1-smoothstep(.36,.72,ledge)));
  return {ancient,wheat,conifer,deciduous,meadow,mountain:open-meadow};
}

export function regionAt(x, z, groundY) {
  if (onPlanks(x,z)) return 'road';
  const onHill=groundY>=CAVE_LAYER_MAX && aboveCave(x,z);
  if (!onHill && waterInfo(x, z)) return 'waterbed';
  if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 34) return 'cabin';
  if (roadDistance(x, z) < PATH_RADIUS) return 'road';
  const layers = surfaceLayers(x, z);
  return Object.keys(layers).reduce((a, b) => layers[a] >= layers[b] ? a : b);
}

export function surfaceColor(x, z) {
  const layers = surfaceLayers(x, z);
  // Underground water must not paint a riverbed on the hill above it.
  const water = !aboveCave(x,z) && waterInfo(x, z);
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
  const shade = layers.deciduous + layers.conifer + layers.ancient;
  return { color, shade: water ? 0 : shade, conifer: layers.conifer, water: water ? 1 : 0, wheat: water ? 0 : layers.wheat || 0, meadow: water ? 0 : layers.meadow || 0 };
}

export function coverageSummary(sampleStep = 10) {
  const counts = {};
  for (let z = -HALF_WORLD; z < HALF_WORLD; z += sampleStep) for (let x = -HALF_WORLD; x < HALF_WORLD; x += sampleStep) {
    const id = regionAt(x + sampleStep * .5, z + sampleStep * .5); counts[id] = (counts[id] || 0) + 1;
  }
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(Object.entries(counts).map(([id, count]) => [id, Number((count / total * 100).toFixed(2))]));
}
