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
  meadow: 0x789b56,
  wheat: 0xc39a43,
  bamboo: 0x3d735a,
  deciduous: 0x536d68,
  orchard: 0xb27852,
  mountain: 0x66726b,
  road: 0x8b6c4a,
  waterbed: 0x315d70,
  cabin: 0xbda57a,
};

// The wheat renderer owns the atlas and meshes together, independently of the GLB cache.
export const ASSET_MANIFEST = {
  wheat_cluster_a: {
    kind: 'vegetation', source: 'tools/bake_wheat.py', license: 'project-original', unit: 'm',
    atlas: ['wheat.webp', 'wheat-normal.webp'], textureBudgetMiB: 43,
    lod: ['bent stems and sheaves', 'crossed clumps', 'terrain canopy'], stream: false,
  },
  bamboo_cluster_a: { kind: 'vegetation', stream: false, lod: ['bamboo/cluster_a_lod0.glb', 'bamboo/cluster_a_lod1.glb', 'bamboo/cluster_a_billboard.ktx2'], gpuTexture: 'ktx2' },
  deciduous_cluster_a: { kind: 'vegetation', stream: false, lod: ['deciduous/cluster_a_lod0.glb', 'deciduous/cluster_a_lod1.glb', 'deciduous/cluster_a_billboard.ktx2'], gpuTexture: 'ktx2' },
  orchard_tree_a: { kind: 'vegetation', stream: false, lod: ['orchard/tree_a_lod0.glb', 'orchard/tree_a_lod1.glb', 'orchard/tree_a_billboard.ktx2'], gpuTexture: 'ktx2' },
};

export const REGION_DEFINITIONS = [
  { id: 'wheat', asset: 'wheat_cluster_a', rect: [-920, -520, 250, 650] },
  { id: 'wheat', asset: 'wheat_cluster_a', rect: [-500, -120, 130, 510] },
  { id: 'wheat', asset: 'wheat_cluster_a', rect: [120, 500, 290, 710] },
  { id: 'wheat', asset: 'wheat_cluster_a', rect: [-780, -250, -220, 50] },
  { id: 'meadow', rect: [-80, 480, 160, 650] },
  { id: 'meadow', rect: [-220, 280, -400, -20] },
  { id: 'bamboo', asset: 'bamboo_cluster_a', rect: [520, 920, -100, 360] },
  { id: 'deciduous', asset: 'deciduous_cluster_a', rect: [-920, -380, -720, 180] },
  { id: 'deciduous', asset: 'deciduous_cluster_a', rect: [-970, -550, -180, 140] },
  { id: 'orchard', asset: 'orchard_tree_a', rect: [240, 700, -700, -260] },
];

export const WATER_PATH = [
  [330, 500], [280, 350], [205, 180], [170, -40], [80, -230], [-110, -390], [-320, -500], [-520, -560],
];

export const MAIN_ROAD = [
  [0, 780], [-10, 650], [-30, 520], [-70, 380], [-80, 220], [-150, 80], [-270, -70], [-390, -220], [-540, -390],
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
