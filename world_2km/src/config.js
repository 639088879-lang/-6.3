export const WORLD_SIZE = 2000;
export const HALF_WORLD = WORLD_SIZE / 2;
export const CHUNK_SIZE = 100;
export const GRID_SIZE = WORLD_SIZE / CHUNK_SIZE;
export const CHUNK_COUNT = GRID_SIZE * GRID_SIZE;
export const SPAWN = { x: -460, z: 750, yaw: -1.08, pitch: -.125 };
export const SHOW_DEV_CONTROLS = true;
export const EYE_HEIGHT = 1.62;
export const WHEAT = {
  // Last visible WebP row (alpha >= .21) within the baked GLB UV range.
  minHeight: 1.15, maxHeight: 1.35, visibleTip: (1009.5/1024-.00229)/(.999333-.00229),
  near: 25, nearBlend: 7, middle: 53, middleBlend: 12, far: 120, farBlend: 28,
  horizon: 260, horizonBlend: 60,
};

export const LANDMARKS = [[43, 363], [-135, -5]];
export const VEGETATION = {
  high:   { density: 1, near: 30, mid: 88, fir: [25,46,108], shadow: 108, splits: [14, 42, 108], mapSize: 2048 },
  medium: { density: .80, near: 25, mid: 76, fir: [20,38,92], shadow: 72, splits: [19, 72], mapSize: 1024 },
  low:    { density: .62, near: 20, mid: 62, fir: [15,31,76], shadow: 0, splits: [], mapSize: 0 },
};

export const TERRAIN_LOD = [
  { id: 0, maxDistance: 170, subdivisions: 32 },
  { id: 1, maxDistance: 420, subdivisions: 16 },
  { id: 2, maxDistance: 820, subdivisions: 8 },
  { id: 3, maxDistance: Infinity, subdivisions: 4 },
];

// Each instance contains a whole baked Wheat clump.
export const QUALITY_PRESETS = {
  high: { id: 'high', wheat: { density: [5.6, 1.48, .29, .05] }, pixelRatioCap: 1.5, renderScale: 1, chunkRadius: 6, maxChunkLoadsPerFrame: 3, dynamicReflection: true, targetFps: 60 },
  medium: { id: 'medium', wheat: { density: [4.43, 1.09, .20, .036] }, pixelRatioCap: 1.25, renderScale: .9, chunkRadius: 5, maxChunkLoadsPerFrame: 3, dynamicReflection: false, targetFps: 45 },
  low: { id: 'low', wheat: { density: [3.61, .79, .146, .025] }, pixelRatioCap: 1, renderScale: .75, chunkRadius: 4, maxChunkLoadsPerFrame: 2, dynamicReflection: false, targetFps: 30 },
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
export const PEAK=[482,718];
export const WATER_PATH = [
  [544,639],[503,609],[448,569],[420,528],[400,503.125],
  [400,489],[372,420],[310,343],[314,262],[235,180],[196,121],
  [150,48],[170,-40],[102,-144],[80,-230],[24,-268],[-30,-351],
  [-110,-390],[-209,-402],[-306,-477],[-408,-521],[-520,-560],
];

export const MAIN_ROAD = [
  [SPAWN.x,SPAWN.z],[-302,668],[-97,630],[-30,520],[-70,380],[-80,220],
  [-150,80],[-270,-70],[-390,-220],[-530,-325],
];

export const MOUNTAIN_ROAD = [
  [SPAWN.x,SPAWN.z],[-218,768],[-36,809],[124,844],[296,867],[531,862],
  [657,752],[694,588],[690,416],[702,160],[730,-80],[762,-246],
];

export const WATER_NODES = {
  spring: WATER_PATH[0],waterfall: [400,500],cave: [400,571],
  stream: [80,-230],bridge: [-110,-390],lake: [-520,-560],
};
