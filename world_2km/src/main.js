import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_COUNT, EYE_HEIGHT, HALF_WORLD, QUALITY_PRESETS, SHOW_DEV_CONTROLS, SPAWN, VEGETATION } from './config.js?v=20261228-8';
import { coverageSummary, regionAt } from './biomes.js?v=20261228-8';
import { daylight, applyLighting } from './atmosphere.js?v=20261228-8';
import { SeasonState } from './season.js';
import { sampleTerrainHeight, TerrainSampler } from './terrain.js?v=20261228-8';
import { ChunkScheduler, LocalAssetStreamer } from './streaming.js?v=20261228-8';
import { installControls } from './controls.js?v=20261228-8';
import { clamp } from './noise.js?v=20261228-8';

const canvas = document.querySelector('#world-canvas');
const statusElement = document.querySelector('#world-status');
const chunkElement = document.querySelector('#chunk-stat');
const lodElement = document.querySelector('#lod-stat');
const seasonElement = document.querySelector('#season-stat');
const creativeButton = document.querySelector('[data-action="creative"]');
const speedButton = document.querySelector('[data-action="speed"]');
const speedSteps = [1, 3, 8, 20];
const params = new URLSearchParams(location.search);
const overviewOnStart = params.get('overview') === '1' || params.get('test') === 'overview';
const touchDevice = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
if (touchDevice) document.documentElement.classList.add('touch-device');

for (const eventName of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(eventName, (event) => event.preventDefault(), { passive: false });
}
document.addEventListener('touchmove', (event) => {
  if (event.touches.length > 1 && event.cancelable) event.preventDefault();
}, { passive: false });

window.addEventListener('error', (event) => {
  const message = event.error?.stack || event.message || 'unknown render error';
  document.body.dataset.qingyeError = message;
  if (statusElement) statusElement.textContent = `渲染错误 · ${message.slice(0, 160)}`;
});
window.addEventListener('unhandledrejection', (event) => {
  const message = event.reason?.stack || String(event.reason || 'unhandled rejection');
  document.body.dataset.qingyeError = message;
  if (statusElement) statusElement.textContent = `资源错误 · ${message.slice(0, 160)}`;
});

const renderer = new T.W({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.outputColorSpace = T.S;
renderer.toneMapping = T.A;
const scene = new T.a();
scene.background = new T.C(0xcbd8dd);
scene.fog = { isFog: true, isFogExp2: false, color: new T.C(0xcbd8dd), near: 570, far: 2250 };
const camera = new T.b(60, innerWidth / Math.max(1, innerHeight), .08, 5000);
const hemi = new T.H(0xfff9ed, 0xaf9775, 1.91);
const ambient = new T.j(0xb0c9e0, .36);
const sun = new T.D(0xffe4b6, 2.46);
const sunOffset = new T.V();
const lighting = {renderer,scene,sun,sunOffset,hemi,ambient};
applyLighting(lighting);
scene.add(hemi, ambient, sun, sun.target, daylight(sun));
renderer.shadowMap.type = 2; // PCFSoftShadowMap in the bundled Three.js revision

const worldRoot = new T.G();
worldRoot.name = 'QingyeWorld2km';
scene.add(worldRoot);
const sampler = new TerrainSampler();
const season = new SeasonState('autumn');
const fixedQuality = QUALITY_PRESETS[params.get('quality')];
const quality = fixedQuality || QUALITY_PRESETS.high;
const assetStreamer = new LocalAssetStreamer('../../staging_inspect/assets/cc0');
const scheduler = new ChunkScheduler({ scene: worldRoot, sampler, season, quality, assetStreamer });

// A moving orthographic shadow window follows the walker. Its light direction
// stays fixed so the near shadow pass also works with a future time-of-day rig.
let shadowPreset;
function updateShadows() {
  const preset = VEGETATION[scheduler.wheat.effectiveQuality(quality).id];
  const radius = state.overview ? 0 : preset.shadow;
  if (shadowPreset !== radius) {
    shadowPreset = radius;
    onResize();
    renderer.shadowMap.enabled = sun.castShadow = radius > 0;
    for (const tile of scheduler.tiles) tile.mesh.receiveShadow = radius > 0;
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    if (radius) {
      sun.shadow.mapSize.set(preset.mapSize,preset.mapSize);
      Object.assign(sun.shadow.camera, { left:-radius,right:radius,bottom:-radius,top:radius,near:300,far:850 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias = -.00016;
      sun.shadow.normalBias = .033;
    }
  }
  if (radius) {
    const step = 2*radius/preset.mapSize;
    const snap = x => Math.round(x/step)*step;
    sun.target.position.set(snap(state.x),snap(state.groundY),snap(state.z));
    sun.position.copy(sunOffset).add(sun.target.position);
  }
}

const warmLight = new T.a3(0xffc36e, 3.2, 28, 1.8);
warmLight.position.set(SPAWN.x, sampleTerrainHeight(SPAWN.x, SPAWN.z) + 4.2, SPAWN.z);
worldRoot.add(warmLight);

const state = {
  ...SPAWN,
  playerY: 0,
  groundY: 0,
  jumpVelocity: 0,
  grounded: true,
  overview: overviewOnStart,
  creative: false,
  speed: 1,
  vertical: 0,
  keys: new Set(),
  moveInput: { x: 0, y: 0 },
};

// The footprint encloses the near plane even when looking straight downhill.
function groundAt(x, z) {
  const halfHeight = camera.near * Math.tan(camera.fov * Math.PI / 360);
  const radius = Math.max(.22, Math.hypot(camera.near, halfHeight, halfHeight * camera.aspect));
  let ground = sampleTerrainHeight(x, z);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    ground = Math.max(ground, sampleTerrainHeight(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius));
  }
  return ground;
}

function land() {
  state.groundY = groundAt(state.x, state.z);
  state.playerY = state.groundY + EYE_HEIGHT;
  state.jumpVelocity = 0;
  state.grounded = !state.creative;
}

function jump() {
  if (state.overview || state.creative || !state.grounded) return;
  state.grounded = false;
  state.jumpVelocity = 8.2;
}

function move(delta) {
  const held = (...keys) => Number(keys.some(key => state.keys.has(key)));
  const forward = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') + state.moveInput.y;
  const strafe = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + state.moveInput.x;
  const shift = held('ShiftLeft', 'ShiftRight');
  const speed = (shift && !state.creative ? 26 : 13) * state.speed;
  const distance = speed * delta / Math.max(1, Math.hypot(forward, strafe));
  const sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
  const limit = HALF_WORLD - 12;
  const moved = scheduler.woodland.move(scheduler.tiles,state,
    (cos*strafe-sin*forward)*distance, -(cos*forward+sin*strafe)*distance,
    scheduler.wheat.effectiveQuality(quality));
  state.x = clamp(moved.x,-limit,limit);
  state.z = clamp(moved.z,-limit,limit);
  state.groundY = groundAt(state.x, state.z);
  if (state.creative) {
    const vertical = state.vertical + held('Space') - Math.max(shift, held('KeyC'));
    state.playerY += clamp(vertical, -1, 1) * speed * delta;
    return;
  }

  const floor = state.groundY + EYE_HEIGHT;
  if (!state.grounded) {
    state.jumpVelocity -= 20 * delta;
    state.playerY += state.jumpVelocity * delta;
    if (state.playerY <= floor) {
      state.jumpVelocity = 0;
      state.grounded = true;
    }
  }
  if (state.grounded) state.playerY = floor;
}

function setCameraFromState() {
  if (state.overview) {
    camera.position.set(0, 2030 / Math.min(1, camera.aspect), 1);
    camera.lookAt(0, 0, 0);
    return;
  }
  // The camera and player share one eye position. Rotation cannot move the
  // camera through a slope behind the player as an orbiting rig could.
  camera.position.set(state.x, state.playerY, state.z);
  camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ');
}

function setOverview(enabled) {
  controls.reset();
  state.overview = enabled;
  scheduler.setOverview(enabled);
  scene.fog.near = enabled ? camera.far : 570;
  scene.fog.far = enabled ? camera.far + 1 : 2250;
  document.querySelector('[data-action="overview"]').textContent = enabled ? '返回漫游' : '俯瞰布局';
}

function resetToSpawn() {
  setOverview(false);
  Object.assign(state, SPAWN);
  land();
}

function toggleCreative() {
  if (!SHOW_DEV_CONTROLS) return;
  if (state.overview) setOverview(false);
  controls.releaseButtons();
  state.creative = !state.creative;
  state.grounded = false;
  state.jumpVelocity = 0;
  if (!state.creative) {
    Object.assign(state,scheduler.woodland.move(scheduler.tiles,state,0,0,scheduler.wheat.effectiveQuality(quality)));
    land();
  }
  creativeButton.setAttribute('aria-pressed', String(state.creative));
  creativeButton.textContent = `创造模式 · ${state.creative ? '开' : '关'}`;
  document.documentElement.classList.toggle('creative', state.creative);
}

function nextSpeed() {
  if (!SHOW_DEV_CONTROLS) return;
  state.speed = speedSteps[(speedSteps.indexOf(state.speed) + 1) % speedSteps.length];
  speedButton.textContent = `速度 ${state.speed}×`;
}

const controls = installControls(canvas, state, {
  jump, overview: () => setOverview(!state.overview), reset: resetToSpawn,
  creative: toggleCreative, speed: nextSpeed,
  season: name => season.setSeason(name),
});
document.querySelector('.dev-controls').hidden = !SHOW_DEV_CONTROLS;

function updateHud() {
  const stats = scheduler.stats;
  chunkElement.textContent = `活跃区块 ${stats.loaded} / ${CHUNK_COUNT}`;
  lodElement.textContent = `LOD ${stats.lodCounts.join(' · ')}`;
  seasonElement.textContent = ({ spring:'春季', summer:'夏季', autumn:'秋季', winter:'冬季' })[season.season];
  statusElement.textContent = state.overview ? '2×2km 俯瞰布局 · 20×20 分块' :
    `${state.creative ? '自由飞行' : '地面漫游'} · ${regionAt(state.x, state.z)} · 海拔 ${state.playerY.toFixed(1)} m`;
}

function onResize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, scheduler.wheat.effectiveQuality(quality).pixelRatioCap));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / Math.max(1, innerHeight);
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', onResize);
onResize();
setOverview(state.overview);
land();
scheduler.update(state.x, state.z);
setCameraFromState();
updateHud();

let coverage;
window.__QINGYE_WORLD_DEBUG__ = () => ({
  worldSize: HALF_WORLD * 2,
  chunkGrid: '20x20',
  spawn: { ...SPAWN, y: sampleTerrainHeight(SPAWN.x, SPAWN.z) },
  loadedChunks: scheduler.stats.loaded,
  pending: scheduler.stats.pending,
  lodCounts: [...scheduler.stats.lodCounts],
  assetStreamer: { ...assetStreamer.stats },
  wheat: scheduler.wheat.stats(),
  vegetation: { pending: scheduler.woodland.queue.length + scheduler.woodland.assets.pending, errors:scheduler.woodland.assets.errors, shadowRadius: shadowPreset },
  gpu: { ...renderer.info.memory, calls:renderer.info.render.calls, programs: renderer.info.programs.length, triangles: renderer.info.render.triangles },
  coverage: coverage ??= coverageSummary(),
  season: season.season,
  ...state,
  keys: [...state.keys],
  moveInput: { ...state.moveInput },
  pointers: controls.pointers(),
  eyeHeight: EYE_HEIGHT,
  camera: { ...camera.position, near: camera.near, fov: camera.fov, matrix: camera.matrixWorld.toArray() },
});

let lastFrame = performance.now();
let lastHud = 0;
let lastUpdate;
function frame(now) {
  const elapsed = (now - lastFrame) / 1000;
  const delta = Math.min(.05, Math.max(0, elapsed));
  if (!fixedQuality) scheduler.wheat.adapt(elapsed);
  const effective = scheduler.wheat.effectiveQuality(quality);
  lastFrame = now;
  state.delta = delta;
  controls.applyLook();
  if (!state.overview) move(delta);
  // Even at 20×, replace coarse ground well before the camera reaches it.
  if (!lastUpdate || scheduler.stats.pending || scheduler.quality !== effective || lastUpdate.season !== season.season ||
    state.overview !== lastUpdate.overview || Math.hypot(state.x - lastUpdate.x, state.z - lastUpdate.z) >= 15) {
    scheduler.setQuality(effective);
    scheduler.update(state.x, state.z);
    lastUpdate = { x: state.x, z: state.z, season: season.season, overview: state.overview };
  }
  scheduler.animate(state, delta);
  updateShadows();
  season.update(delta);
  setCameraFromState();
  renderer.render(scene, camera);
  if (now - lastHud > 200) {
    updateHud();
    lastHud = now;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
