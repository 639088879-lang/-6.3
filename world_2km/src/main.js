import { loadSettings, installSettings, FramePacer } from './settings.js?v=20270102-21';
import { Watershed } from './watershed.js?v=20270102-21';
import { constrainWalk, waterDepth, floorHeight, cameraFloor, ceilingHeight, waterLanding } from './water-contact.js?v=20270102-21';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_COUNT, GRID_SIZE, WORLD_SIZE, EYE_HEIGHT, HALF_WORLD, WALK_LIMIT, VIEW, QUALITY_PRESETS, SHOW_DEV_CONTROLS, SPAWN, VEGETATION } from './config.js?v=20270102-21';
import { coverageSummary, regionAt } from './biomes.js?v=20270102-21';
import { daylight, applyLighting, CascadedShadows } from './atmosphere.js?v=20270102-21';
import { SeasonState } from './season.js?v=20270102-21';
import { sampleTerrainHeight, TerrainSampler } from './terrain.js?v=20270102-21';
import { ChunkScheduler, LocalAssetStreamer } from './streaming.js?v=20270102-21';
import { FollowCamera } from './follow-camera.js?v=20270102-21';
import { Traveler } from './traveler.js?v=20270102-21';
import { installControls } from './controls.js?v=20270102-21';
import { FrameMeter, inspectionStart } from './inspection.js?v=20270102-21';
import { clamp } from './noise.js?v=20270102-21';

const canvas = document.querySelector('#world-canvas');
const statusElement = document.querySelector('#world-status');
const chunkElement = document.querySelector('#chunk-stat');
const lodElement = document.querySelector('#lod-stat');
const creativeButton = document.querySelector('[data-action="creative"]');
const speedButton = document.querySelector('[data-action="speed"]');
const viewButton = document.querySelector('[data-action="perspective"]');
const follow = new FollowCamera();
const traveler = new Traveler();
const speedSteps = [1, 3, 8, 20];
const params = new URLSearchParams(location.search);
const overviewOnStart = params.get('overview') === '1' || params.get('test') === 'overview';
const view = SHOW_DEV_CONTROLS && !overviewOnStart && inspectionStart(params.get('test'));
const meter = view ? new FrameMeter() : null;
const readings = meter && document.createElement('p');
if (meter) {
  statusElement.after(readings);
  document.addEventListener('visibilitychange', () => meter.reset());
}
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
scene.fog = { isFog: true, isFogExp2: false, color: new T.C(0xcbd8dd), near: VIEW.fogNear, far: VIEW.fogFar };
const camera = new T.b(60, innerWidth / Math.max(1, innerHeight), .08, VIEW.far);
const hemi = new T.H(0xfff9ed, 0xaf9775, 1.91);
const ambient = new T.j(0xb0c9e0, .36);
const sun = new T.D(0xffe4b6, 2.46);
const sunOffset = new T.V();
const lighting = {renderer,scene,sun,sunOffset,hemi,ambient};
applyLighting(lighting);
scene.add(hemi, ambient, sun, sun.target, daylight(sun));
// Keep daylight as the sky's reference exposure even in the moonlit view.
if (params.get('time') === 'night') {
  applyLighting(lighting, {
    color:0xb3d0ff, intensity:.17, sky:0xadcbff, bounce:0x7891b9,
    fill:.57, ambientPower:.17, haze:0x536681,
  });
}
const shadows = new CascadedShadows(lighting);

const worldRoot = new T.G();
worldRoot.name = 'QingyeWorld4km';
scene.add(worldRoot,traveler.mesh);
const sampler = new TerrainSampler();
const season = new SeasonState();
const preferences=loadSettings();
const override=params.get('quality');
let fixedQuality=Object.hasOwn(QUALITY_PRESETS,override) ? QUALITY_PRESETS[override] : QUALITY_PRESETS[preferences.quality];
let quality=fixedQuality || QUALITY_PRESETS.high;
const pacer=new FramePacer();
const assetStreamer = new LocalAssetStreamer();
const scheduler = new ChunkScheduler({ scene: worldRoot, sampler, season, quality, assetStreamer });

const water=new Watershed(worldRoot,scheduler.material.userData,season);
scheduler.material.addEventListener('dispose',()=>water.dispose());
for (const obj of scene.children) if (obj.isLight || obj.isMesh) obj.layers.enable(1);
scheduler.horizon.layers.enable(1);
for (const tile of scheduler.tiles) tile.mesh.layers.enable(1);

function updateShadows() {
  const preset = VEGETATION[scheduler.wheat.effectiveQuality(quality).id];
  const previous = shadows.radius;
  shadows.update(state,preset);
  if (previous!==shadows.radius) {
    onResize();
    for (const tile of scheduler.tiles) {
      tile.mesh.receiveShadow = shadows.radius>0;
      tile.mesh.castShadow = shadows.radius>0;
    }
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
  thirdPerson: preferences.thirdPerson,
  sensitivity: preferences.sensitivity,
  speed: 1,
  vertical: 0,
  keys: new Set(),
  moveInput: { x: 0, y: 0 },
  ...view,
};

// The footprint encloses the near plane even when looking straight downhill.
function groundAt(x, z) {
  const halfHeight = camera.near * Math.tan(camera.fov * Math.PI / 360);
  const radius = Math.max(.22, Math.hypot(camera.near, halfHeight, halfHeight * camera.aspect));
  let ground = floorHeight(x,z,state.groundY);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    ground = Math.max(ground, floorHeight(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius,state.groundY));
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
  // Preserve the original first-person and flight speeds. At full stick
  // deflection a touch player can run without a separate modifier.
  const running=shift || Math.hypot(state.moveInput.x,state.moveInput.y)>.88;
  const gait=(running?4.35:1.65)*state.speed;
  const travelSpeed=state.creative || !state.thirdPerson ? speed : gait;
  const wet=state.creative ? 0 : waterDepth(state.x,state.z,state.groundY);
  const distance = travelSpeed * (1-Math.min(.55,wet*.68)) * delta / Math.max(1, Math.hypot(forward, strafe));
  const sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
  const limit = WALK_LIMIT;
  const moved = constrainWalk(state,scheduler.woodland.move(scheduler.tiles,state,
    (cos*strafe-sin*forward)*distance, -(cos*forward+sin*strafe)*distance,
    scheduler.wheat.effectiveQuality(quality)));
  const dx=moved.x-state.x,dz=moved.z-state.z;
  state.forwardSpeed=-(dx*sin+dz*cos)/Math.max(.0001,delta);
  state.strafeSpeed=(dx*cos-dz*sin)/Math.max(.0001,delta);
  state.x = clamp(moved.x,-limit,limit);
  state.z = clamp(moved.z,-limit,limit);
  state.groundY = groundAt(state.x, state.z);
  if (state.creative) {
    const vertical = state.vertical + held('Space') - Math.max(shift, held('KeyC'));
    state.playerY += clamp(vertical, -1, 1) * speed * delta;
    // Flight may cross a ridge or a tree. Keep the body above the local floor.
    state.playerY=Math.max(state.playerY,state.groundY+EYE_HEIGHT);
    return;
  }

  const floor = state.groundY + EYE_HEIGHT;
  if (!state.grounded) {
    state.jumpVelocity -= 20 * delta;
    state.playerY += state.jumpVelocity * delta;
    const roof=ceilingHeight(state.x,state.z,state.groundY)-.24;
    if (state.playerY>roof) { state.playerY=Math.max(floor,roof); state.jumpVelocity=Math.min(0,state.jumpVelocity); }
    if (state.playerY <= floor) {
      state.jumpVelocity = 0;
      state.grounded = true;
    }
  }
  if (state.grounded) state.playerY = floor;
}

function nearby(distance) {
  return scheduler.woodland.obstacles(scheduler.tiles,state,distance,scheduler.wheat.effectiveQuality(quality));
}

function setCameraFromState() {
  if (state.overview) {
    traveler.mesh.visible=false;
    camera.position.set(0, overviewHeight(), 1);
    camera.lookAt(0, 0, 0);
    return;
  }
  const dt=state.delta??0;
  const distance=follow.update(camera,state,dt,(x,z,y)=>Math.max(groundAt(x,z),cameraFloor(x,z,y,state.groundY)),nearby);
  const feet=state.grounded ? floorHeight(state.x,state.z,state.groundY) : state.playerY-EYE_HEIGHT;
  traveler.update(state,dt,distance,feet);
}

function perspective() {
  changeSetting('thirdPerson',!state.thirdPerson);
}

function syncSettings() {
  settings.sync(scheduler.wheat.effectiveQuality(quality).id);
  viewButton.setAttribute('aria-pressed',String(state.thirdPerson));
  viewButton.textContent=state.thirdPerson ? '切到第一人称' : '切到第三人称';
}

function changeSetting(name,value) {
  preferences[name]=value;
  if (name==='thirdPerson') {
    if (state.overview) setOverview(false);
    if (state.thirdPerson!==value) follow.reset();
    state.thirdPerson=value;
  } else if (name==='quality') {
    quality=fixedQuality=QUALITY_PRESETS[value];
    scheduler.wheat.tier=2;
    onResize();
  } else if (name==='sensitivity') {
    state.sensitivity=value;
  } else {
    fpsStart=performance.now();
    fpsFrames=0;
    settings.fps.textContent='— FPS';
    meter?.reset();
  }
  syncSettings();
  settings.save();
}

function overviewHeight() {
  const halfFov = camera.fov * Math.PI / 360;
  return 300 + HALF_WORLD * 1.07 / (Math.tan(halfFov) * Math.min(1, camera.aspect));
}

function updateViewRange() {
  // A portrait overview can sit above the normal far plane.
  camera.far = state.overview ? Math.max(VIEW.far, overviewHeight() + 500) : VIEW.far;
  scene.fog.near = state.overview ? camera.far : VIEW.fogNear;
  scene.fog.far = state.overview ? camera.far + 1 : VIEW.fogFar;
  camera.updateProjectionMatrix();
}

function setOverview(enabled) {
  follow.reset();
  controls.reset();
  meter?.reset();
  state.overview = enabled;
  scheduler.setOverview(enabled);
  updateViewRange();
  document.querySelector('[data-action="overview"]').textContent = enabled ? '返回漫游' : '俯瞰布局';
}

function resetToSpawn() {
  setOverview(false);
  Object.assign(state, SPAWN);
  follow.reset();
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
    Object.assign(state,waterLanding(state));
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
  jump, perspective, overview: () => setOverview(!state.overview), reset: resetToSpawn,
  creative: toggleCreative, speed: nextSpeed,
});
creativeButton.hidden=speedButton.hidden=!SHOW_DEV_CONTROLS;
const settings=installSettings(preferences,changeSetting,controls.reset);
syncSettings();

function updateHud() {
  if (meter) readings.textContent = meter.quality ? meter.label(water.uniforms.useMirror.value) : '';
  const stats = scheduler.stats;
  chunkElement.textContent = `活跃区块 ${stats.loaded} / ${CHUNK_COUNT}`;
  lodElement.textContent = `LOD ${stats.lodCounts.join(' · ')}`;
  const region=regionAt(state.x,state.z,state.groundY);
  const place=region==='waterbed' ? '山泉与湖溪' : region;
  statusElement.textContent = state.overview ? `${WORLD_SIZE/1000}×${WORLD_SIZE/1000}km 俯瞰布局 · ${GRID_SIZE}×${GRID_SIZE} 分块` :
    `${state.creative ? '自由飞行' : '地面漫游'} · ${place} · 海拔 ${state.playerY.toFixed(1)} m`;
}

function onResize() {
  meter?.reset();
  const {pixelRatioCap,renderScale}=scheduler.wheat.effectiveQuality(quality);
  // Bound fill cost on dense tablet displays, including the shadow march.
  const tabletCap=touchDevice ? Math.sqrt(2_100_000/(innerWidth*Math.max(1,innerHeight))) : Infinity;
  renderer.setPixelRatio(Math.min((devicePixelRatio || 1)*renderScale, pixelRatioCap, tabletCap*renderScale));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / Math.max(1, innerHeight);
  updateViewRange();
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
  chunkGrid: `${GRID_SIZE}x${GRID_SIZE}`,
  spawn: { ...SPAWN, y: sampleTerrainHeight(SPAWN.x, SPAWN.z) },
  loadedChunks: scheduler.stats.loaded,
  pending: scheduler.stats.pending,
  lodCounts: [...scheduler.stats.lodCounts],
  assetStreamer: { ...assetStreamer.stats },
  wheat: scheduler.wheat.stats(),
  quality:scheduler.quality.id, pixelRatio:renderer.getPixelRatio(), limit:preferences.limit,
  water: {depth:waterDepth(state.x,state.z,state.groundY), reflection:!!water.uniforms.useMirror.value,
    pebbles:water.ecology.pebbles.count},
  vegetation: { coverBatches: scheduler.cover.blocks.size, pending: scheduler.woodland.queue.length + scheduler.woodland.assets.pending, errors:scheduler.woodland.assets.errors, shadowRadius: shadows.radius, cascades: shadows.lights.filter(light=>light.castShadow).length },
  gpu: { ...renderer.info.memory, calls:renderer.info.render.calls, programs: renderer.info.programs.length, triangles: renderer.info.render.triangles },
  coverage: coverage ??= coverageSummary(),
  season: season.season,
  ...state,
  keys: [...state.keys],
  moveInput: { ...state.moveInput },
  pointers: controls.pointers(),
  eyeHeight: EYE_HEIGHT,
  followDistance: follow.distance, travelerVisible: traveler.mesh.visible,
  camera: { ...camera.position, near: camera.near, far: camera.far, fov: camera.fov, matrix: camera.matrixWorld.toArray() },
});

let lastFrame = performance.now();
let fpsStart=lastFrame, fpsFrames=0;
let lastHud = 0;
let lastUpdate;
function frame(now) {
  requestAnimationFrame(frame);
  if (!pacer.due(now,preferences.limit)) return;
  const elapsed = (now - lastFrame) / 1000;
  const delta = Math.min(.05, Math.max(0, elapsed));
  if (!fixedQuality) scheduler.wheat.adapt(elapsed,preferences.limit);
  if (scheduler.quality!==scheduler.wheat.effectiveQuality(quality)) syncSettings();
  const effective = scheduler.wheat.effectiveQuality(quality);
  lastFrame = now;
  state.delta = delta;
  controls.applyLook();
  if (!state.overview) move(delta);
  // Even at 20×, replace coarse ground well before the camera reaches it.
  if (!lastUpdate || scheduler.stats.pending || scheduler.quality !== effective ||
    state.overview !== lastUpdate.overview || Math.hypot(state.x - lastUpdate.x, state.z - lastUpdate.z) >= 15) {
    scheduler.setQuality(effective);
    scheduler.update(state.x, state.z);
    lastUpdate = { x: state.x, z: state.z, overview: state.overview };
  }
  scheduler.animate(state, delta);
  updateShadows();
  season.update(delta);
  setCameraFromState();
  water.update(state,effective,lighting,camera);
  renderer.render(scene, camera);
  if (meter && !state.overview && !document.hidden) {
    const ready = !scheduler.stats.pending && !scheduler.wheat.pending && !scheduler.woodland.queue.length &&
      !assetStreamer.pending && !assetStreamer.dirty.size && scheduler.material.userData.textures.every(t=>t.image);
    meter.sample(now,effective.id,ready);
  }
  if (now - lastHud > 200) {
    updateHud();
    lastHud = now;
  }
  if (preferences.showFps) fpsFrames++;
  if (preferences.showFps && now-fpsStart>=500) {
    settings.fps.textContent=Math.round(fpsFrames*1000/(now-fpsStart))+' FPS';
    fpsFrames=0;
    fpsStart=now;
  }
}
requestAnimationFrame(frame);
