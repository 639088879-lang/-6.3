export const WORLD_SIZE = 2000;
export const HALF_WORLD = WORLD_SIZE / 2;
export const CHUNK_SIZE = 100;
export const GRID_SIZE = WORLD_SIZE / CHUNK_SIZE;
export const CHUNK_COUNT = GRID_SIZE * GRID_SIZE;
export const SPAWN = { x: 0, z: 780, yaw: 0.08, pitch: -0.16 };
export const SHOW_DEV_CONTROLS = true;
export const EYE_HEIGHT = 1.62;
export const WHEAT = {
  // Last visible WebP row (alpha >= .21) within the baked GLB UV range.
  minHeight: 1.15, maxHeight: 1.35, visibleTip: (1009.5/1024-.00229)/(.999333-.00229),
  near: 18, nearBlend: 4, middle: 48, middleBlend: 10, far: 110, farBlend: 24,
  horizon: 218, horizonBlend: 46,
};

export const LANDMARKS = [[43, 363], [-135, -5]];
export const VEGETATION = {
  high:   { density: 1, near: 34, mid: 106, shadow: 108, splits: [14, 42, 108], mapSize: 2048 },
  medium: { density: .80, near: 28, mid: 86, shadow: 72, splits: [19, 72], mapSize: 1024 },
  low:    { density: .62, near: 22, mid: 68, shadow: 0, splits: [], mapSize: 0 },
};

export const TERRAIN_LOD = [
  { id: 0, maxDistance: 170, subdivisions: 32 },
  { id: 1, maxDistance: 420, subdivisions: 16 },
  { id: 2, maxDistance: 820, subdivisions: 8 },
  { id: 3, maxDistance: Infinity, subdivisions: 4 },
];

// Each instance contains a whole baked Wheat clump.
export const QUALITY_PRESETS = {
  high: { id: 'high', wheat: { density: [7.5, 2.04, .44, .07] }, pixelRatioCap: 1.5, chunkRadius: 6, maxChunkLoadsPerFrame: 3, dynamicReflection: true, targetFps: 60 },
  medium: { id: 'medium', wheat: { density: [6, 1.54, .31, .05] }, pixelRatioCap: 1.25, chunkRadius: 5, maxChunkLoadsPerFrame: 3, dynamicReflection: true, targetFps: 45 },
  low: { id: 'low', wheat: { density: [4.8, 1.08, .21, .032] }, pixelRatioCap: 1, chunkRadius: 4, maxChunkLoadsPerFrame: 2, dynamicReflection: false, targetFps: 30 },
};

export const REGION_PALETTE = {
  meadow: 0x969758,
  wheat: 0xd7a44d,
  bamboo: 0x73764f,
  deciduous: 0x807252,
  ancient: 0x8c9753,
  orchard: 0x8a865a,
  mountain: 0x83805e,
  road: 0x8b6c4a,
  waterbed: 0x756f5b,
  cabin: 0xbda57a,
};

// Detailed GLBs and their independently streamed crown atlases.
export const ASSET_MANIFEST = {
  poplar: 'black-poplar', orchid: 'hong-kong-orchid-tree', orange: 'sour-orange',
  poplarCrown: 'black-poplar-crown', orchidCrown: 'hong-kong-orchid-tree-crown', orangeCrown: 'sour-orange-crown',
  litter: 'red-oak-leaf-litter', bamboo: 'golden-bamboo', wheat: 'wheat',
};

// Rounded footprints are evaluated after a continuous, metre-scale warp.
// The eastern bamboo basin has priority over every broadleaf shade corridor.
export const REGION_DEFINITIONS = [
  { id: 'wheat', rect: [-828, -176, 166, 530] },
  { id: 'wheat', rect: [-820, -170, -212, -51] },
  { id: 'bamboo', rect: [275, 985, -248, 715] },
  { id: 'orchard', rect: [55, 853.4, -838, -249] },
  { id: 'deciduous', rect: [-960, -645, 514, 937] },
  { id: 'deciduous', rect: [-746, -117, 577, 955] },
  { id: 'deciduous', rect: [-218, 167, -966, -498] },
  { id: 'deciduous', rect: [319, 976, 487, 956] },
  { id: 'meadow', rect: [-246, 417, -414, 652] },
];

export const WATER_PATH = [
  [330, 500], [293, 443], [300, 392], [280, 350], [250, 260], [208, 190],
  [196, 121], [150, 48], [170, -40], [102, -144], [80, -230],
  [24, -268], [-30, -351], [-110, -390], [-209, -402], [-320, -500], [-520, -560],
];

export const MAIN_ROAD = [
  [0, 780], [-10, 650], [-30, 520], [-70, 380], [-80, 220], [-150, 80], [-270, -70], [-390, -220], [-530, -325],
];

export const MOUNTAIN_ROAD = [
  [0, 780], [190, 680], [360, 540], [500, 370], [625, 160], [730, -80], [780, -340],
];

export const WATER_NODES = {
  spring: [330, 500],
  waterfall: [250, 260],
  cave: [208, 190],
  stream: [80, -230],
  bridge: [-110, -390],
  lake: [-520, -560],
};
