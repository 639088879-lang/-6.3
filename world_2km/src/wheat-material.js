import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { ASSET_MANIFEST, WHEAT } from './config.js?v=20261228-4';

// The same wave phase drives stems, crossed clumps and the distant canopy.
export const wheatWindGLSL = `
  uniform float breeze;
  float wheatGust(vec2 p) {
    float phase = dot(p, vec2(.54,.28)) + 1.7*sin(p.y*.21) - breeze*1.9;
    return sin(phase) + .44*sin(.18*p.x - .35*p.y - breeze*1.35);
  }
`;

const vertexShader = `
  ${wheatWindGLSL}
  // First visible row of each 1024 px tile, excluding transparent headroom.
  const float tipRow[10] = float[10](40.,23.,48.,34.,46.,112.,2.,2.,33.,20.);
  uniform vec3 player;
  uniform vec2 heading;
  uniform vec4 trail[6];
  varying vec2 atlasUv;
  varying vec3 tint;
  varying float stalkHeight, depth, visibility;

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
    bool crossed = index > 8.5;
    float range = distance(root, cameraPosition);
    float grouped = smoothstep(6., 11., range);
    float middle = smoothstep(${WHEAT.near - WHEAT.nearBlend}.0, ${WHEAT.near + WHEAT.nearBlend}.0, range);
    float canopy = smoothstep(${WHEAT.middle - WHEAT.middleBlend}.0, ${WHEAT.middle + WHEAT.middleBlend}.0, range);
    float weight = crossed ? middle * (1. - canopy) : (1. - middle) * (closeGroup ? 1. - grouped : grouped);
    // Stagger the fades per clump. No alpha sorting or blended depth writes.
    visibility = smoothstep(.75*instanceColor.z, .75*instanceColor.z + .25, weight);
    if (visibility <= 0.) {
      gl_Position = vec4(2.,2.,2.,1.);
      return;
    }
    float width = closeGroup ? .125 : .5;
    vec2 origin = closeGroup ? vec2(index * .125, .5) : vec2((index - 8.) * .5, 0.);
    atlasUv = origin + vec2(.001 + uv.x * (width - .002),
      mix(.001, .5 - tipRow[int(index)] / 2048., uv.y));

    float h = uv.y;
    vec3 world = (instanceMatrix * vec4(position,1.)).xyz;
    float gust = wheatGust(root.xz);
    float flutter = 0.;
    vec2 bend = vec2(.067 + .075*gust, .036*gust);
    if (!crossed) {
      flutter = sin(breeze * 3.5 + instanceColor.z * 95.);
      bend += vec2(.023,.019) * flutter;
      if (distance(root.xz, player.xy) < 17.) bend += partStems(root.xz);
    }
    world.xz += bend * h*h;
    world.y -= (.39*dot(bend,bend) + .025*gust) * h*h;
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
  varying float stalkHeight, depth, visibility;
  void main() {
    vec4 sampleColor = texture2D(albedo, atlasUv);
    float cutoff = mix(.36, .14, smoothstep(1., 12., depth));
    if (sampleColor.a < mix(1.01, cutoff, visibility)) discard;
    // The lower-right atlas tile is used only by the crossed mid-field mesh.
    vec3 light = vec3(1.14, 1.07, .95);
    if (atlasUv.y > .5 || atlasUv.x < .5) {
      vec3 n = texture2D(relief,atlasUv).rgb*2.-1.;
      float direct = max(0., dot(n, vec3(-.57,.68,.46)));
      float rim = pow(1.-clamp(n.z,0.,1.),2.);
      light = vec3(.63,.62,.61) + vec3(1.12,.98,.73)*direct + vec3(.32,.24,.1)*rim;
    }
    float ao = mix(.21,1., smoothstep(.02,.92,stalkHeight));
    vec3 color = sampleColor.rgb * tint * light * ao;
    color += vec3(.068,.039,.007)*smoothstep(.6,.94,stalkHeight);
    gl_FragColor = vec4(mix(color, vec3(.37,.53,.63), smoothstep(3., 75., depth)*.11), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Segmented strips bend along the stem. Curve the near surfaces across
// their width as well so individual clumps have depth at grazing angles.
export function wheatGeometry(crossed) {
  const vertices = [], uvs = [], faces = [];
  if (crossed) {
    // Two perpendicular quads, four triangles total. Both share one root.
    for (const [x, z] of [[.5, 0], [0, .5]]) {
      const i = vertices.length / 3;
      vertices.push(-x,0,-z, x,0,z, -x,1,-z, x,1,z);
      uvs.push(0,0, 1,0, 0,1, 1,1);
      faces.push(i,i+1,i+2, i+2,i+1,i+3);
    }
  } else {
    for (let y = 0; y <= 2; y++) for (let x = 0; x <= 2; x++) {
      const u = x / 2, h = y / 2;
      vertices.push(u - .5, h, .047 * Math.sin(u*Math.PI) + .035*h*h);
      uvs.push(u, h);
      if (y && x) {
        const i = y * 3 + x;
        faces.push(i-4, i-3, i-1, i-1, i-3, i);
      }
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
