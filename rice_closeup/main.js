import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';

const canvas = document.querySelector('#rice-canvas');
const warning = document.querySelector('#warning');
const fpsElement = document.querySelector('#fps');
const statsElement = document.querySelector('#clump-stats');
const lodBadge = document.querySelector('#lod-badge');
const toggleLodButton = document.querySelector('#toggle-lod');
const resetButton = document.querySelector('#reset-view');

const CLOSE = 0;
const MID = 1;
const FAR = 2;
const closeColor = [0.91, 0.55, 0.15];
const lightColor = [0.98, 0.78, 0.31];
const innerColor = [0.46, 0.20, 0.055];

function finite(value, fallback = 0) {
  return Number.isFinite(value) ? value : fallback;
}

function safeVector(x, y, z) {
  return [finite(x), finite(y), finite(z)];
}

function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function mul3(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function len3(a) { return Math.hypot(a[0], a[1], a[2]); }
function norm3(a) {
  const length = len3(a);
  return length > 1e-6 ? mul3(a, 1 / length) : [0, 1, 0];
}
function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

class GeometryBuilder {
  constructor() { this.positions = []; this.normals = []; this.colors = []; this.indices = []; }
  vertex(position, normal, color) {
    const p = safeVector(...position);
    const n = norm3(safeVector(...normal));
    const c = safeVector(...color);
    const index = this.positions.length / 3;
    this.positions.push(...p); this.normals.push(...n); this.colors.push(...c);
    return index;
  }
  tri(a, b, c) { this.indices.push(a, b, c); }
  toGeometry() {
    const geometry = new T.k();
    geometry.setAttribute('position', new T.w(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new T.w(new Float32Array(this.normals), 3));
    geometry.setAttribute('color', new T.w(new Float32Array(this.colors), 3));
    geometry.setIndex(new T.w(new Uint32Array(this.indices), 1));
    geometry.computeBoundingSphere();
    return geometry;
  }
  get triangleCount() { return this.indices.length / 3; }
}

function basisFor(direction) {
  const d = norm3(direction);
  const helper = Math.abs(d[1]) < .92 ? [0, 1, 0] : [1, 0, 0];
  const u = norm3(cross3(d, helper));
  return { d, u, v: norm3(cross3(d, u)) };
}

function addCylinder(builder, start, end, startRadius, endRadius, sides, color, options = {}) {
  const direction = sub3(end, start);
  const basis = basisFor(direction);
  const rings = options.rings || 1;
  const ringIndices = [];
  for (let ring = 0; ring <= rings; ring += 1) {
    const t = ring / rings;
    const center = add3(start, mul3(direction, t));
    const radius = startRadius + (endRadius - startRadius) * t;
    const row = [];
    for (let side = 0; side < sides; side += 1) {
      const angle = side / sides * Math.PI * 2;
      const radial = add3(mul3(basis.u, Math.cos(angle)), mul3(basis.v, Math.sin(angle)));
      row.push(builder.vertex(add3(center, mul3(radial, radius)), radial, color));
    }
    ringIndices.push(row);
  }
  for (let ring = 0; ring < rings; ring += 1) {
    for (let side = 0; side < sides; side += 1) {
      const next = (side + 1) % sides;
      const a = ringIndices[ring][side]; const b = ringIndices[ring][next];
      const c = ringIndices[ring + 1][next]; const d = ringIndices[ring + 1][side];
      builder.tri(a, b, c); builder.tri(a, c, d);
    }
  }
}

function addPointedGrain(builder, base, direction, length, width, color, sides = 3) {
  const basis = basisFor(direction);
  const rings = [
    { t: 0, radius: width * .42 },
    { t: .35, radius: width * .58 },
    { t: .78, radius: width * .36 },
    { t: 1, radius: 0 },
  ];
  const rows = [];
  for (const ring of rings) {
    const center = add3(base, mul3(basis.d, length * ring.t));
    const row = [];
    for (let side = 0; side < sides; side += 1) {
      const angle = side / sides * Math.PI * 2 + Math.PI / 6;
      const radial = add3(mul3(basis.u, Math.cos(angle)), mul3(basis.v, Math.sin(angle)));
      const ringColor = mix3(color, lightColor, ring.t * .18);
      row.push(builder.vertex(add3(center, mul3(radial, ring.radius)), radial, ringColor));
    }
    rows.push(row);
  }
  for (let ring = 0; ring < rows.length - 1; ring += 1) {
    for (let side = 0; side < sides; side += 1) {
      const next = (side + 1) % sides;
      const a = rows[ring][side]; const b = rows[ring][next];
      const c = rows[ring + 1][next]; const d = rows[ring + 1][side];
      if (ring === rows.length - 2) builder.tri(a, b, c);
      else { builder.tri(a, b, c); builder.tri(a, c, d); }
    }
  }
}

function panicle(builder, origin, yaw, lod, seed) {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rotate = (v) => [v[0] * Math.cos(yaw) - v[2] * Math.sin(yaw), v[1], v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw)];
  const point = (x, y, z) => add3(origin, rotate([x, y, z]));
  const stemColor = [0.36, 0.47, 0.15];
  const rachisColor = [0.56, 0.40, 0.10];
  const stemTop = point(0, 1.18 + random() * .09, 0);
  const stemSegments = lod === CLOSE ? 3 : 2;
  addCylinder(builder, point(0, 0, 0), stemTop, .026, .018, lod === CLOSE ? 5 : 4, stemColor, { rings: stemSegments });
  const tip = point((random() - .5) * .05, 2.26 + random() * .12, (random() - .5) * .05);
  const rachisSegments = lod === CLOSE ? 4 : 2;
  addCylinder(builder, stemTop, tip, .017, .009, lod === CLOSE ? 5 : 4, rachisColor, { rings: rachisSegments });
  const branchCount = lod === CLOSE ? 5 : 2;
  const grainCount = lod === CLOSE ? 2 : 1;
  for (let branch = 0; branch < branchCount; branch += 1) {
    const t = (branch + 1) / (branchCount + 1);
    const center = point((random() - .5) * .03, 1.35 + t * .72, (random() - .5) * .03);
    const side = branch % 2 === 0 ? 1 : -1;
    const spread = (.26 + random() * .09) * side;
    const end = point(spread, center[1] - origin[1] + .04 + random() * .10, (random() - .5) * .18);
    addCylinder(builder, center, end, .011, .004, lod === CLOSE ? 3 : 3, rachisColor, { rings: lod === CLOSE ? 3 : 2 });
    const direction = norm3(sub3(end, center));
    for (let grain = 0; grain < grainCount; grain += 1) {
      const offset = (grain + .3) / grainCount;
      const grainBase = add3(center, mul3(direction, len3(sub3(end, center)) * offset));
      const grainDirection = norm3(add3(direction, [side * .22, .72 + random() * .22, (random() - .5) * .5]));
      const shade = .42 + .28 * (grain / Math.max(1, grainCount - 1)) + random() * .13;
      const grainColor = mix3(innerColor, closeColor, shade);
      addPointedGrain(builder, grainBase, grainDirection, lod === CLOSE ? .18 + random() * .03 : .15, lod === CLOSE ? .045 : .04, grainColor, lod === CLOSE ? 3 : 3);
    }
  }
}

function makeClumpGeometry(lod, clumpIndex) {
  const builder = new GeometryBuilder();
  const count = 9;
  const offsets = [
    [-.28, 0, .02], [.04, .02, -.05], [.30, -.02, .03],
    [-.17, .07, -.22], [.17, .05, .22], [-.36, -.05, .30], [.34, .02, -.28],
    [-.06, .13, .38], [.08, .09, -.36],
  ];
  for (let i = 0; i < count; i += 1) {
    const o = offsets[i];
    const scale = lod === CLOSE ? 1 + ((i % 3) - 1) * .045 : .98 + (i % 2) * .04;
    const origin = [o[0] * scale, o[1], o[2] * scale];
    panicle(builder, origin, (i * 1.71 + clumpIndex * .45) % (Math.PI * 2), lod, 0x9e3779b9 ^ (clumpIndex * 0x10001 + i * 7919));
  }
  return { geometry: builder.toGeometry(), faces: builder.triangleCount, panicles: count };
}

function makeBillboardTexture() {
  const image = document.createElement('canvas');
  image.width = 128; image.height = 256;
  const context = image.getContext('2d');
  context.clearRect(0, 0, image.width, image.height);
  const gradient = context.createLinearGradient(0, 0, 0, image.height);
  gradient.addColorStop(0, '#f7d874'); gradient.addColorStop(.46, '#e9a83b'); gradient.addColorStop(1, '#9a5319');
  context.fillStyle = gradient;
  context.fillRect(58, 90, 12, 164);
  for (let i = 0; i < 13; i += 1) {
    const y = 22 + i * 15;
    const x = 64 + Math.sin(i * 1.6) * 8;
    context.beginPath(); context.ellipse(x - 10, y, 7, 15, -.35, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.ellipse(x + 10, y + 5, 7, 15, .35, 0, Math.PI * 2); context.fill();
  }
  const texture = new T.aD(image);
  texture.needsUpdate = true;
  return texture;
}

function makeFarGeometry(texture) {
  const geometry = new T.k();
  const positions = new Float32Array([
    -.7, 0, 0, .7, 0, 0, .7, 2.35, 0, -.7, 2.35, 0,
    0, 0, -.7, 0, 0, .7, 2.35, 0, .7, 2.35, 0, -.7,
  ]);
  const uv = new Float32Array([0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0]);
  const normals = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 1]);
  geometry.setAttribute('position', new T.w(positions, 3));
  geometry.setAttribute('normal', new T.w(normals, 3));
  geometry.setAttribute('uv', new T.w(uv, 2));
  geometry.setIndex(new T.w(new Uint16Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]), 1));
  geometry.computeBoundingSphere();
  return geometry;
}

const vertexShader = `
  attribute vec3 color;
  varying vec3 vColor;
  varying vec3 vNormal;
  varying vec3 vWorld;
  uniform float uTime;
  void main() {
    vec3 safePosition = position;
    if (any(notEqual(safePosition, safePosition))) safePosition = vec3(0.0);
    vec4 world = modelMatrix * vec4(safePosition, 1.0);
    float wind = sin(uTime * 1.35 + world.y * 2.1 + world.x * .7) * .012 * smoothstep(.2, 2.2, world.y);
    world.x += wind;
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vColor = clamp(color, vec3(0.0), vec3(1.0));
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying vec3 vNormal;
  varying vec3 vWorld;
  uniform vec3 uLightDirection;
  uniform float uInnerDark;
  void main() {
    vec3 N = normalize(vNormal);
    float direct = .52 + .58 * max(dot(N, normalize(uLightDirection)), 0.0);
    float inner = mix(1.0, .73, uInnerDark * smoothstep(-.8, .8, vWorld.x));
    vec3 color = vColor * direct * inner;
    color = pow(max(color, vec3(0.0)), vec3(.92));
    gl_FragColor = vec4(color, 1.0);
  }
`;

const billboardVertex = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const billboardFragment = `
  varying vec2 vUv;
  uniform sampler2D uMap;
  void main() { vec4 c = texture2D(uMap, vUv); if (c.a < .04) discard; gl_FragColor = vec4(c.rgb * vec3(1.0, .86, .58), c.a); }
`;

let renderer;
let scene;
let camera;
let root;
let clumps = [];
let autoLod = true;
let startTime = performance.now();
let frameCount = 0;
let lastFpsUpdate = startTime;
let yaw = 0;
let pitch = .04;
let distance = 3.75;
let dragging = false;
let lastPointer = [0, 0];

function materialFor() {
  return new T.d({
    vertexShader,
    fragmentShader,
    // The shader declares the custom `color` attribute itself. Setting
    // vertexColors here makes Three.js inject a second declaration and
    // causes WebGL compilation to fail on Safari/WebGL2.
    vertexColors: false,
    uniforms: {
      uTime: { value: 0 },
      uLightDirection: { value: new T.V(-.38, .82, .25).normalize() },
      uInnerDark: { value: .92 },
    },
  });
}

function createClump(index) {
  const group = new T.G();
  group.position.set((index - 1) * 1.65, 0, 0);
  const close = makeClumpGeometry(CLOSE, index);
  const mid = makeClumpGeometry(MID, index + 11);
  const material = materialFor();
  const closeMesh = new T.M(close.geometry, material);
  const midMesh = new T.M(mid.geometry, material);
  const farMaterial = new T.d({
    vertexShader: billboardVertex,
    fragmentShader: billboardFragment,
    transparent: true,
    depthWrite: false,
    uniforms: { uMap: { value: billboardTexture } },
  });
  const farMesh = new T.M(makeFarGeometry(billboardTexture), farMaterial);
  farMesh.rotation.y = Math.PI * .25;
  group.add(closeMesh, midMesh, farMesh);
  root.add(group);
  return { group, meshes: [closeMesh, midMesh, farMesh], faces: [close.faces, mid.faces, 4], panicles: 9, active: CLOSE };
}

function setLod(clump, lod) {
  if (clump.active === lod) return;
  clump.active = lod;
  clump.meshes.forEach((mesh, index) => { mesh.visible = index === lod; });
}

function updateLod() {
  const cameraPosition = camera.position;
  let nearest = FAR;
  for (const clump of clumps) {
    const world = clump.group.position;
    const distanceToClump = Math.hypot(cameraPosition.x - world.x, cameraPosition.y - 1.1, cameraPosition.z - world.z);
    const lod = autoLod ? (distanceToClump <= 4 ? CLOSE : distanceToClump <= 12 ? MID : FAR) : CLOSE;
    setLod(clump, lod);
    nearest = Math.min(nearest, lod);
  }
  const labels = ['LOD0 · 近景', 'LOD1 · 中景', 'LOD2 · 贴图面片'];
  lodBadge.textContent = autoLod ? labels[nearest] : 'LOD0 · 手动近景';
}

function updateCamera() {
  const target = new T.V(0, 1.08, 0);
  const horizontal = Math.cos(pitch) * distance;
  camera.position.set(Math.sin(yaw) * horizontal, target.y + Math.sin(pitch) * distance, Math.cos(yaw) * horizontal);
  camera.lookAt(target);
  updateLod();
}

function updateStats() {
  const byLod = clumps.reduce((summary, clump) => { summary[clump.active] += clump.faces[clump.active]; return summary; }, [0, 0, 0]);
  const visibleLod = clumps.map((clump) => clump.active).sort().join('、');
  statsElement.innerHTML = `<strong>每丛 9 穗</strong><br>当前 ${visibleLod === '0、0、0' ? '全近景' : '自动 LOD'} · 可见 ${byLod.reduce((a, b) => a + b, 0).toLocaleString()} 面<br>单丛 ${clumps[0].faces[0].toLocaleString()} / ${clumps[0].faces[1].toLocaleString()} / ${clumps[0].faces[2]} 面`;
}

function onResize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height, false);
}

function showWarning(message) {
  warning.hidden = false;
  warning.textContent = message;
}

function resetView() { yaw = 0; pitch = .04; distance = 3.75; updateCamera(); }

try {
  renderer = new T.W({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x101a14, 1);
  renderer.outputColorSpace = T.r;
  scene = new T.a();
  camera = new T.b(42, window.innerWidth / Math.max(1, window.innerHeight), .05, 100);
  root = new T.G();
  scene.add(root);
  const hemi = new T.H(0xf9df9d, 0x263a27, 1.7); scene.add(hemi);
  const sun = new T.D(0xffd074, 2.7); sun.position.set(-3, 5, 4); scene.add(sun);
  const ground = new T.M(new T.K(20, .08, 12), new T.x({ color: 0x192b1b, roughness: 1 }));
  ground.position.y = -.08; scene.add(ground);
  const billboardTexture = makeBillboardTexture();
  window.billboardTexture = billboardTexture;
  clumps = [0, 1, 2].map(createClump);
  clumps.forEach((clump) => { clump.meshes.forEach((mesh, index) => { mesh.visible = index === CLOSE; }); });
  updateCamera(); updateStats(); onResize();
  window.__RICE_DEBUG__ = () => ({
    camera: { position: camera.position.toArray(), target: [0, 1.08, 0], distance },
    clumps: clumps.map((clump) => ({
      position: clump.group.position.toArray(),
      active: clump.active,
      visible: clump.meshes.map((mesh) => mesh.visible),
      faces: clump.faces,
      boundingSphere: clump.meshes.map((mesh) => mesh.geometry.boundingSphere ? {
        center: mesh.geometry.boundingSphere.center.toArray(),
        radius: mesh.geometry.boundingSphere.radius,
      } : null),
    })),
    renderer: renderer.info.render,
  });

  canvas.addEventListener('pointerdown', (event) => { dragging = true; lastPointer = [event.clientX, event.clientY]; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    yaw -= (event.clientX - lastPointer[0]) * .006; pitch = Math.max(-.24, Math.min(.38, pitch + (event.clientY - lastPointer[1]) * .004));
    lastPointer = [event.clientX, event.clientY]; updateCamera();
  });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('wheel', (event) => { event.preventDefault(); distance = Math.max(2.35, Math.min(18, distance + event.deltaY * .004)); updateCamera(); }, { passive: false });
  resetButton.addEventListener('click', resetView);
  toggleLodButton.addEventListener('click', () => { autoLod = !autoLod; toggleLodButton.textContent = `自动 LOD：${autoLod ? '开' : '关'}`; updateCamera(); updateStats(); });
  window.addEventListener('resize', onResize);
  canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); showWarning('WebGL 上下文已丢失。请等待系统恢复，或刷新页面重试。'); });
  canvas.addEventListener('webglcontextrestored', () => { warning.hidden = true; onResize(); });

  function animate(now) {
    const elapsed = Math.min(.1, Math.max(0, (now - startTime) / 1000));
    startTime = now;
    frameCount += 1;
    if (now - lastFpsUpdate > 500) {
      const fps = frameCount * 1000 / (now - lastFpsUpdate);
      fpsElement.textContent = `${Math.round(fps)} FPS`;
      frameCount = 0; lastFpsUpdate = now;
      updateStats();
    }
    root.traverse((object) => {
      if (object.material?.uniforms?.uTime) object.material.uniforms.uTime.value += elapsed;
    });
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
} catch (error) {
  console.error(error);
  showWarning(`无法初始化 WebGL 特写页。${error instanceof Error ? error.message : String(error)}`);
}

