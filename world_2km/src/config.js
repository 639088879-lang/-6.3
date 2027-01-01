export const WORLD_SIZE = 4000;
export const HALF_WORLD = WORLD_SIZE / 2;
export const CHUNK_SIZE = 100;
export const GRID_SIZE = WORLD_SIZE / CHUNK_SIZE;
export const CHUNK_COUNT = GRID_SIZE * GRID_SIZE;
export const WALK_LIMIT = HALF_WORLD - 12;
export const VIEW = { fogNear: 880, fogFar: 3900, far: 9400, horizon: 4200 };
export const SPAWN = { x: -840, z: 1320, yaw: -.84, pitch: -.035 };
export const SHOW_DEV_CONTROLS = true;
export const EYE_HEIGHT = 1.62;
export const WHEAT = {
  // Last visible WebP row (alpha >= .21) within the baked GLB UV range.
  minHeight: 1.15, maxHeight: 1.35, visibleTip: (1009.5/1024-.00229)/(.999333-.00229),
  near: 25, nearBlend: 7, middle: 53, middleBlend: 12, far: 120, farBlend: 28,
  horizon: 260, horizonBlend: 60,
};

export const LANDMARKS = [[43, 363], [-135, -5]];
// The low-cost layer overlaps the last belt of individual tufts and
// crowns, and stays in the scene when detailed vegetation is streamed out.
export const DISTANT = {
  grassStart: 105, grassFull: 155, tuftEnd: 185,
  treeStart: 420, treeFull: 670, treeEnd: 820,
};
export const VEGETATION = {
  high:   { density: 1, near: 30, mid: 100, grass: 82, fir: [25,46,108], shadow: 108, splits: [14, 42, 108], mapSize: 2048 },
  medium: { density: .80, near: 25, mid: 86, grass: 68, fir: [20,38,92], shadow: 72, splits: [19, 72], mapSize: 1024 },
  low:    { density: .62, near: 20, mid: 72, grass: 54, fir: [15,31,76], shadow: 0, splits: [], mapSize: 0 },
};

export const TERRAIN_LOD = [
  { id: 0, maxDistance: 210, subdivisions: 32 },
  { id: 1, maxDistance: 490, subdivisions: 16 },
  { id: 2, maxDistance: 1050, subdivisions: 8 },
  { id: 3, maxDistance: Infinity, subdivisions: 4 },
];

// Each instance contains a whole baked Wheat clump.
export const QUALITY_PRESETS = {
  high: { id: 'high', wheat: { density: [5.6, 1.48, .29, .05] }, pixelRatioCap: 1.5, renderScale: 1, chunkRadius: 7, maxChunkLoadsPerFrame: 3, dynamicReflection: true, targetFps: 60 },
  medium: { id: 'medium', wheat: { density: [4.43, 1.09, .20, .036] }, pixelRatioCap: 1.25, renderScale: .9, chunkRadius: 6, maxChunkLoadsPerFrame: 3, dynamicReflection: false, targetFps: 45 },
  low: { id: 'low', wheat: { density: [3.61, .79, .146, .025] }, pixelRatioCap: 1, renderScale: .75, chunkRadius: 5, maxChunkLoadsPerFrame: 2, dynamicReflection: false, targetFps: 30 },
};

export const REGION_PALETTE = {
  meadow: 0x969758,
  wheat: 0xd7a44d,
  conifer: 0x49553d,
  deciduous: 0x807252,
  ancient: 0x8c9753,
  mountain: 0x83805e,
  road: 0x8b6c4a,
  waterbed: 0x756f5b,
  cabin: 0xbda57a,
};

// Detailed GLBs and their independently streamed crown atlases.
export const ASSET_MANIFEST = {
  poplar: 'black-poplar', orchid: 'hong-kong-orchid-tree', fir: 'silver-fir',
  poplarCrown: 'black-poplar-crown', orchidCrown: 'hong-kong-orchid-tree-crown', firCrown: 'silver-fir-crown',
  litter: 'red-oak-leaf-litter', wheat: 'wheat',
};

// Rounded footprints are evaluated after a continuous, metre-scale warp.
export const REGION_DEFINITIONS = [
  { id: 'wheat', rect: [-802, -198, 179, 518] },
  { id: 'wheat', rect: [-740, 146, -224, -67] },
];

// In the valley map +Z is north and +X is east.
export const PEAK=[882,1118];
// Keep the bridge, field banks, pool and tunnel widths in metres. Extend
// the reaches between them instead of scaling up the local structures.
export const WATER_PATH = [
  [944,1039],[903,1009],[864,962],[849,927],[824,893],[800,889],
  [772,820],[672,727],[650,617],[510,536],[474,415],[351,356],
  [314,262],[235,180],[196,121],[150,48],[170,-40],[102,-144],
  [80,-230],[24,-268],[-30,-351],[-110,-390],[-209,-402],
  [-306,-477],[-434,-533],[-490,-655],[-611,-708],[-706,-877],
  [-808,-921],[-920,-960],
];

export const MAIN_ROAD = [
  [SPAWN.x,SPAWN.z],[-575,1050],[-268,902],[-30,520],[-70,380],[-80,220],
  [-150,80],[-270,-70],[-390,-220],[-530,-325],
];

export const MOUNTAIN_ROAD = [
  [SPAWN.x,SPAWN.z],[-470,1340],[-85,1280],[314,1310],[696,1267],[931,1262],
  [1057,1152],[1094,988],[1090,816],[1088,508],[978,236],[810,74],[730,-80],[762,-246],
];

export const WATER_NODES = {
  spring: WATER_PATH[0],mouth: [800,900],cave: [800,971],
  stream: [80,-230],bridge: [-110,-390],lake: WATER_PATH.at(-1),
};
