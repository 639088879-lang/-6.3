export const WORLD_SIZE = 2000;
export const HALF_WORLD = WORLD_SIZE / 2;
export const CHUNK_SIZE = 100;
export const GRID_SIZE = WORLD_SIZE / CHUNK_SIZE;
export const CHUNK_COUNT = GRID_SIZE * GRID_SIZE;
export const SPAWN = { x: 0, z: 780, yaw: 0.08, pitch: -0.16 };
export const SHOW_DEV_CONTROLS = true;
export const EYE_HEIGHT = 1.62;
export const WHEAT = {
  minHeight: 1.15, maxHeight: 1.35,
  near: 70, nearBlend: 10, middle: 220, middleBlend: 30,
};

export const LANDMARKS = [[43, 363], [-135, -5]];
export const VEGETATION = {
  high:   { density: 1, near: 34, mid: 96, shadow: 43, mapSize: 2048 },
  medium: { density: .80, near: 28, mid: 78, shadow: 30, mapSize: 1024 },
  low:    { density: .62, near: 22, mid: 61, shadow: 0, mapSize: 0 },
};

export const TERRAIN_LOD = [
  { id: 0, maxDistance: 170, subdivisions: 32 },
  { id: 1, maxDistance: 420, subdivisions: 16 },
  { id: 2, maxDistance: 820, subdivisions: 8 },
  { id: 3, maxDistance: Infinity, subdivisions: 4 },
];

// Instances per m² for detailed stems, wider near sheaves and crossed mid-field clumps.
// The far canopy uses the terrain itself at every quality level.
export const QUALITY_PRESETS = {
  high: { id: 'high', wheat: { density: [33, 1.65, .16] }, pixelRatioCap: 1.5, chunkRadius: 6, maxChunkLoadsPerFrame: 3, dynamicReflection: true, targetFps: 60 },
  medium: { id: 'medium', wheat: { density: [24, 1.25, .12] }, pixelRatioCap: 1.25, chunkRadius: 5, maxChunkLoadsPerFrame: 3, dynamicReflection: true, targetFps: 45 },
  low: { id: 'low', wheat: { density: [16, .9, .085] }, pixelRatioCap: 1, chunkRadius: 4, maxChunkLoadsPerFrame: 2, dynamicReflection: false, targetFps: 30 },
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

// The wheat renderer owns the atlas and meshes together, independently of the GLB cache.
export const ASSET_MANIFEST = {
  wheat_cluster_a: {
    kind: 'vegetation', source: 'tools/bake_wheat.py', license: 'project-original', unit: 'm',
    atlas: ['wheat.webp', 'wheat-normal.webp'], textureBudgetMiB: 43,
    lod: ['bent stems and sheaves', 'crossed clumps', 'terrain canopy'], stream: false,
  },
  woodland: {
    kind: 'vegetation', source: 'assets/grove/SOURCES.md', unit: 'm',
    license: 'CC0 Poly Haven and Nobiax, project-original meadow',
    atlas: ['woodland.webp', 'woodland-normal.webp', 'woodland-roughness.webp'],
    lod: ['GLB', 'reduced GLB', 'projected canopy'], stream: false,
  },
};

// Rounded footprints are evaluated after a continuous, metre-scale warp.
// The eastern bamboo basin has priority over every broadleaf shade corridor.
export const REGION_DEFINITIONS = [
  { id: 'wheat', asset: 'wheat_cluster_a', rect: [-885, -131, 88, 608] },
  { id: 'wheat', asset: 'wheat_cluster_a', rect: [-879, -114, -290, 27] },
  { id: 'bamboo', asset: 'woodland', rect: [275, 970, -248, 691] },
  { id: 'orchard', asset: 'woodland', rect: [55, 849.4, -838, -249] },
  { id: 'deciduous', asset: 'woodland', rect: [-960, -645, 514, 937] },
  { id: 'deciduous', asset: 'woodland', rect: [-746, -117, 577, 955] },
  { id: 'deciduous', asset: 'woodland', rect: [-218, 167, -966, -498] },
  { id: 'deciduous', asset: 'woodland', rect: [319, 976, 487, 956] },
  { id: 'meadow', asset: 'woodland', rect: [-246, 417, -414, 652] },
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
