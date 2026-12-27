import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_COUNT, HALF_WORLD, QUALITY_PRESETS, SPAWN, WATER_NODES, WATER_PATH } from './config.js';
import { coverageSummary, regionAt } from './biomes.js';
import { SeasonState } from './season.js';
import { TerrainSampler } from './terrain.js';
import { ChunkScheduler, LocalAssetStreamer } from './streaming.js';

const canvas = document.querySelector('#world-canvas');
const statusElement = document.querySelector('#world-status');
const chunkElement = document.querySelector('#chunk-stat');
const lodElement = document.querySelector('#lod-stat');
const seasonElement = document.querySelector('#season-stat');
const params = new URLSearchParams(location.search);
const overviewOnStart = params.get('overview') === '1' || params.get('test') === 'overview';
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

const renderer = new T.W({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.outputColorSpace = T.S;
renderer.toneMapping = T.A;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.P;

const scene = new T.a();
scene.background = new T.R(0x071522);
const camera = new T.b(54, innerWidth / Math.max(1, innerHeight), .2, 3600);
const hemi = new T.H(0x8fb9db, 0x1b2519, 1.35);
const ambient = new T.j(0x283a45, .42);
const sun = new T.D(0xf0c17b, 2.2);
sun.position.set(-260, 420, 260);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 1000;
sun.shadow.camera.left = -450;
sun.shadow.camera.right = 450;
sun.shadow.camera.top = 450;
sun.shadow.camera.bottom = -450;
scene.add(hemi, ambient, sun);

const worldRoot = new T.G();
worldRoot.name = 'QingyeWorld2km';
scene.add(worldRoot);
const sampler = new TerrainSampler();
const season = new SeasonState('autumn');
const quality = QUALITY_PRESETS[params.get('quality')] || QUALITY_PRESETS.high;
const assetStreamer = new LocalAssetStreamer('../../staging_inspect/assets/cc0');
const scheduler = new ChunkScheduler({ scene: worldRoot, sampler, season, quality, assetStreamer });

const state = {
  x: SPAWN.x,
  z: SPAWN.z,
  yaw: SPAWN.yaw,
  pitch: -.18,
  distance: 22,
  overview: overviewOnStart,
  dragging: false,
  lastX: 0,
  lastY: 0,
  keys: new Set(),
  fps: 0,
  lastFrame: performance.now(),
  frameSamples: [],
};

function createFlatGeometry(points, y) {
  const positions = []; const indices = [];
  for (const [x, z] of points) positions.push(x, y, z);
  for (let i = 1; i < points.length - 1; i += 1) indices.push(0, i, i + 1);
  const geometry = new T.k();
  geometry.setAttribute('position', new T.w(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addWaterReservation() {
  const group = new T.G();
  group.name = 'Stage3WaterReservations';
  const lakePoints = [];
  for (let i = 0; i < 32; i += 1) {
    const angle = i / 32 * Math.PI * 2;
    lakePoints.push([-520 + Math.cos(angle) * 185, -560 + Math.sin(angle) * 125]);
  }
  const lake = new T.M(createFlatGeometry(lakePoints, sampler.heightAt(-520, -560) + .9), new T.x({ color: 0x224f6b, roughness: .16, metalness: .05, transparent: true, opacity: .78 }));
  lake.renderOrder = 2;
  group.add(lake);
  const streamPoints = [];
  for (let i = 0; i < WATER_PATH.length - 1; i += 1) {
    const [ax, az] = WATER_PATH[i]; const [bx, bz] = WATER_PATH[i + 1];
    const dx = bx - ax; const dz = bz - az; const length = Math.hypot(dx, dz) || 1;
    const nx = -dz / length * 2.4; const nz = dx / length * 2.4;
    if (i === 0) streamPoints.push([ax + nx, az + nz], [ax - nx, az - nz]);
    streamPoints.push([bx + nx, bz + nz], [bx - nx, bz - nz]);
  }
  const streamPositions = []; const streamIndices = [];
  for (const [x, z] of streamPoints) streamPositions.push(x, sampler.heightAt(x, z) + .55, z);
  for (let i = 0; i < streamPoints.length - 2; i += 2) streamIndices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  const streamGeometry = new T.k();
  streamGeometry.setAttribute('position', new T.w(new Float32Array(streamPositions), 3));
  streamGeometry.setIndex(streamIndices);
  streamGeometry.computeVertexNormals();
  const stream = new T.M(streamGeometry, lake.material.clone());
  stream.name = 'ShallowStreamBedReservation';
  group.add(stream);
  worldRoot.add(group);
}

function addWorldMarkers() {
  const markerGroup = new T.G(); markerGroup.name = 'FoundationMarkers';
  const warmLight = new T.a3(0xffc36e, 3.2, 28, 1.8);
  warmLight.position.set(SPAWN.x, sampler.heightAt(SPAWN.x, SPAWN.z) + 4.2, SPAWN.z);
  markerGroup.add(warmLight);
  const clearing = new T.M(new T.K(72, .12, 72), new T.x({ color: 0x8c815d, roughness: 1 }));
  clearing.position.set(SPAWN.x, sampler.heightAt(SPAWN.x, SPAWN.z) + .05, SPAWN.z);
  clearing.name = 'SummitCabinClearing';
  markerGroup.add(clearing);
  for (const [name, [x, z]] of Object.entries(WATER_NODES)) {
    const node = new T.M(new T.K(7, .35, 7), new T.x({ color: 0x5e9bb1, roughness: .7, transparent: true, opacity: .55 }));
    node.position.set(x, sampler.heightAt(x, z) + 1.5, z);
    node.name = `WaterNode_${name}`;
    markerGroup.add(node);
  }
  worldRoot.add(markerGroup);
}

function setCameraFromState() {
  if (state.overview) {
    camera.position.set(0, 1370, 35);
    camera.lookAt(0, 35, 0);
    return;
  }
  const eyeY = sampler.heightAt(state.x, state.z) + 4.6;
  const lookDistance = state.distance;
  const target = new T.V(state.x, eyeY - 1.3, state.z);
  const horizontal = Math.cos(state.pitch) * lookDistance;
  camera.position.set(state.x + Math.sin(state.yaw) * horizontal, eyeY + Math.sin(state.pitch) * lookDistance, state.z + Math.cos(state.yaw) * horizontal);
  camera.lookAt(target);
}

function updateInput(delta) {
  if (state.overview) return;
  const forward = (state.keys.has('KeyW') || state.keys.has('ArrowUp') ? 1 : 0) - (state.keys.has('KeyS') || state.keys.has('ArrowDown') ? 1 : 0);
  const strafe = (state.keys.has('KeyD') || state.keys.has('ArrowRight') ? 1 : 0) - (state.keys.has('KeyA') || state.keys.has('ArrowLeft') ? 1 : 0);
  const length = Math.hypot(forward, strafe) || 1;
  const speed = state.keys.has('ShiftLeft') || state.keys.has('ShiftRight') ? 26 : 13;
  state.x += ((-Math.sin(state.yaw) * forward + Math.cos(state.yaw) * strafe) / length) * speed * delta;
  state.z += ((-Math.cos(state.yaw) * forward - Math.sin(state.yaw) * strafe) / length) * speed * delta;
  state.x = Math.max(-HALF_WORLD + 12, Math.min(HALF_WORLD - 12, state.x));
  state.z = Math.max(-HALF_WORLD + 12, Math.min(HALF_WORLD - 12, state.z));
}

function updateHud() {
  const stats = scheduler.stats;
  chunkElement.textContent = `区块 ${stats.loaded} / ${CHUNK_COUNT}`;
  lodElement.textContent = `LOD ${stats.lodCounts.join(' · ')}`;
  seasonElement.textContent = season.season === 'winter' ? '冬季接口 · 积雪预留' : '秋季接口 · 红黄叶预留';
  const region = regionAt(state.x, state.z);
  statusElement.textContent = state.overview ? '2×2km 俯瞰布局 · 20×20 分块与四周自然封边' : `山顶小屋出生点 · 当前地表 ${region} · 按需流式区块`;
}

function onResize() {
  const pixelRatio = Math.min(devicePixelRatio || 1, quality.pixelRatioCap);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / Math.max(1, innerHeight);
  camera.updateProjectionMatrix();
}

function onKeyDown(event) {
  state.keys.add(event.code);
  if (event.code === 'KeyO' && !event.repeat) { state.overview = !state.overview; scheduler.setOverview(state.overview); }
  if (event.code === 'KeyR' && !event.repeat) { state.overview = false; state.x = SPAWN.x; state.z = SPAWN.z; state.yaw = SPAWN.yaw; scheduler.setOverview(false); }
  if (event.code === 'Digit1') season.setSeason('autumn');
  if (event.code === 'Digit2') season.setSeason('winter');
}

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', (event) => state.keys.delete(event.code));
window.addEventListener('blur', () => state.keys.clear());
canvas.addEventListener('pointerdown', (event) => { state.dragging = true; state.lastX = event.clientX; state.lastY = event.clientY; canvas.setPointerCapture(event.pointerId); });
canvas.addEventListener('pointermove', (event) => {
  if (!state.dragging || state.overview) return;
  state.yaw -= (event.clientX - state.lastX) * .004;
  state.pitch = Math.max(-.9, Math.min(.5, state.pitch - (event.clientY - state.lastY) * .003));
  state.lastX = event.clientX; state.lastY = event.clientY;
});
canvas.addEventListener('pointerup', (event) => { state.dragging = false; canvas.releasePointerCapture?.(event.pointerId); });
canvas.addEventListener('pointercancel', () => { state.dragging = false; });
window.addEventListener('resize', onResize);

addWaterReservation();
addWorldMarkers();
onResize();
scheduler.setOverview(state.overview);
scheduler.update(state.x, state.z);
setCameraFromState();
updateHud();

window.__QINGYE_WORLD_DEBUG__ = () => ({
  worldSize: 2000,
  chunkGrid: '20x20',
  spawn: { ...SPAWN, y: sampler.heightAt(SPAWN.x, SPAWN.z) },
  loadedChunks: scheduler.stats.loaded,
  lodCounts: [...scheduler.stats.lodCounts],
  assetStreamer: { ...assetStreamer.stats },
  coverage: coverageSummary(),
  season: season.season,
});

let accumulator = 0;
function frame(now) {
  const delta = Math.min(.05, Math.max(.001, (now - state.lastFrame) / 1000));
  state.lastFrame = now;
  state.frameSamples.push(now);
  while (state.frameSamples.length && state.frameSamples[0] < now - 1000) state.frameSamples.shift();
  state.fps = state.frameSamples.length;
  accumulator += delta;
  updateInput(delta);
  if (accumulator > .12 || state.overview) {
    scheduler.update(state.x, state.z);
    accumulator = 0;
  }
  season.update(delta);
  setCameraFromState();
  renderer.render(scene, camera);
  updateHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
