import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { ASSET_MANIFEST } from './config.js?v=20261228-3';

const vertexShader = `
  uniform float breeze, horizon;
  uniform vec3 player;
  uniform vec2 heading;
  uniform vec4 trail[6];
  varying vec2 atlasUv;
  varying vec3 tint;
  varying float stalkHeight, depth;

  // Sweep the last metre-scale steps as segments so fast motion leaves
  // no isolated holes. The recorded time controls the spring-back.
  vec2 partStems(vec2 root) {
    vec2 a = player.xy;
    vec2 right = vec2(-heading.y, heading.x);
    vec2 offset = root - a;
    float strength = player.z * (1. - smoothstep(.12, 1.85, length(offset)));
    vec2 push = right * tanh(6. * dot(offset, right)) * strength;
    float startTime = breeze;
    for (int i = 0; i < 6; ++i) {
      vec4 b = trail[i];
      vec2 path = b.xy - a;
      float len2 = dot(path, path);
      float t = clamp(dot(root-a, path) / max(.001, len2), 0., 1.);
      vec2 delta = root - (a + path*t);
      float age = breeze - mix(startTime, b.z, t);
      float w = b.w * (1. - smoothstep(.0, .91, age)) * (1. - smoothstep(.12, 1.85, length(delta)));
      if (w > strength && len2 > .001) {
        vec2 side = vec2(-path.y, path.x) * inversesqrt(len2);
        push = side * tanh(6.*dot(side,delta)) * w;
        strength = w;
      }
      a = b.xy;
      startTime = b.z;
    }
    return .61 * push;
  }

  void main() {
    vec3 root = instanceMatrix[3].xyz;
    float index = instanceColor.x;
    bool closeGroup = index < 7.5;
    vec2 size = vec2(closeGroup ? .125 : .5, .5);
    vec2 origin = closeGroup ? vec2(index * .125, .5) : vec2((index - 8.) * .5, 0.);
    atlasUv = origin + .001 + uv * (size - .002);

    float h = uv.y;
    vec3 world = (instanceMatrix * vec4(position,1.)).xyz;
    float phase = dot(root.xz, vec2(.54,.28)) + 1.7*sin(root.z*.21) - breeze*1.9;
    float gust = sin(phase) + .44*sin(.18*root.x - .35*root.z - breeze*1.35);
    float flutter = sin(breeze * 3.5 + instanceColor.z * 95.);
    vec2 bend = vec2(.067 + .075*gust + .023*flutter, .036*sin(phase*.79) + .019*flutter);
    if (closeGroup && distance(root.xz, player.xy) < 17.) bend += partStems(root.xz);
    world.xz += bend * h*h;
    world.y -= (.39*dot(bend,bend) + .025*gust) * h*h;
    world.y -= smoothstep(horizon - 9., horizon, distance(root.xz, cameraPosition.xz)) * 1.45;
    tint = vec3(1., .98 + instanceColor.z*.10, .88 + instanceColor.z*.22)
      * instanceColor.y * (1. + .125*gust + .035*flutter);
    stalkHeight = h;
    vec4 view = viewMatrix * vec4(world,1.);
    depth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const fragmentShader = `
  uniform sampler2D albedo, relief;
  varying vec2 atlasUv;
  varying vec3 tint;
  varying float stalkHeight, depth;
  void main() {
    vec4 sampleColor = texture2D(albedo, atlasUv);
    if (sampleColor.a < mix(.36,.17, smoothstep(1.,9.,depth))) discard;
    vec3 n = texture2D(relief,atlasUv).rgb*2.-1.;
    float direct = max(0., dot(n, vec3(-.57,.68,.46)));
    float ao = mix(.21,1., smoothstep(.02,.92,stalkHeight));
    float rim = pow(1.-clamp(n.z,0.,1.),2.);
    vec3 light = vec3(.63,.62,.61) + vec3(1.12,.98,.73)*direct + vec3(.32,.24,.1)*rim;
    vec3 color = sampleColor.rgb * tint * light * ao;
    color += vec3(.068,.039,.007)*smoothstep(.6,.94,stalkHeight);
    gl_FragColor = vec4(mix(color, vec3(.37,.53,.63), smoothstep(3., 75., depth)*.11), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Segmented strips bend along the stem. Curve the near surfaces across
// their width as well so individual clumps have depth at grazing angles.
export function wheatGeometry(lod) {
  const cols = lod === 0 ? 2 : 1;
  const rows = [2, 2, 1][lod];
  const vertices = [], uvs = [], faces = [];
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) {
    const u = x / cols, h = y / rows;
    vertices.push(u - .5, h, lod ? 0 : .047 * Math.sin(u*Math.PI) + .035*h*h);
    uvs.push(u, h);
    if (y && x) {
      const i = y * (cols + 1) + x;
      faces.push(i-cols-2, i-cols-1, i-1, i-1, i-cols-1, i);
    }
  }
  const geometry = new T.k();
  geometry.setAttribute('position', new T.F(vertices, 3));
  geometry.setAttribute('uv', new T.F(uvs, 2));
  geometry.setIndex(faces);
  geometry.computeBoundingSphere();
  return geometry;
}

export function wheatMaterial(wind) {
  const loader = typeof document === 'undefined' ? null : new T.T();
  const [albedo, relief] = ASSET_MANIFEST.wheat_cluster_a.atlas.map(file =>
    loader ? loader.load(new URL('../assets/' + file, import.meta.url).href) : new T.aw());
  albedo.colorSpace = T.S;
  const material = new T.d({
    side: T.X, vertexShader, fragmentShader,
    uniforms: { ...wind, albedo: { value: albedo }, relief: { value: relief } },
  });
  material.addEventListener('dispose', () => { albedo.dispose(); relief.dispose(); });
  return material;
}
