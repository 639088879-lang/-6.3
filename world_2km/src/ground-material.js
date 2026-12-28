import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { PATH_RADIUS, roads } from './biomes.js?v=20261228-3';

// Store both ends of each segment once. The closest point on the segment
// gives a continuous distance, including at bends, forks and chunk seams.
const segments = roads.flatMap(route => route.slice(1).map(([x, z], i) => {
  const [ax, az] = route[i];
  return new T.z(ax, az, x - ax, z - az);
}));

const groundShader = `
  varying vec3 vSurface;
  uniform vec4 paths[${segments.length}];
  uniform sampler2D soilMap, soilNormal;
  uniform float snow;
  float pathDistance(vec2 p) {
    float nearest = 1600.;
    if (vSurface.z > 0.) {
      for (int i = 0; i < ${segments.length}; ++i) {
        vec2 d = paths[i].zw;
        vec2 a = p - paths[i].xy;
        vec2 q = a - d * clamp(dot(a,d)/dot(d,d), 0., 1.);
        nearest = min(nearest, dot(q,q));
      }
    }
    return sqrt(nearest);
  }
`;

const surface = `
  vec2 p = vMapUv * 5.;
  vec2 trailUv = vec2(p.x * .25, p.y * .5);
  vec3 grass = texture2D(map, vMapUv).rgb;
  float blades = dot(grass, vec3(.3,.6,.1));
  float broad = texture2D(map, p * .027).r;
  vec3 dirt = texture2D(soilMap, trailUv).rgb;
  float d = pathDistance(p);
  float aa = clamp(.55 * fwidth(d), .05, 1.3);
  float edge = ${PATH_RADIUS} + .45 * (broad - .31) + .38 * (blades - .24);
  float track = (1. - smoothstep(edge - .17 - aa, edge + .19 + aa, d)) * (1. - vSurface.x);
  float wheat = vSurface.y * (1. - vSurface.x);
  float gust = sin(.54*p.x + .28*p.y + 1.7*sin(p.y*.21) - breeze*1.9);
  float patchTint = clamp(.48 + 1.55 * blades + .44 * (broad - .30), .35, 1.85);
  vec3 field = vColor.rgb * patchTint * (1. + wheat * (.08*gust + .06 * sin(.12*p.y - breeze)));
  // Darker, worn soil under the canopy. Feather into the trampled margin.
  float nearby = 1. - smoothstep(12., 50., length(vViewPosition));
  field *= 1. - nearby * wheat * .58;
  float verge = 1. - smoothstep(.0, .64, abs(d - edge));
  field *= 1. - .24 * nearby * verge;
  vec3 clay = dirt * vec3(.94,.85,.83) * (.82 + .55*broad);
  diffuseColor.rgb = mix(field, clay, track);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.76,.8,.86) * patchTint, snow * .54 * (1. - .8 * track) * (1. - vSurface.x));
`;

export function terrainMaterial() {
  const loader = typeof document === 'undefined' ? null : new T.T();
  function tile(name, color = false) {
    const url = new URL('../../staging_inspect/assets/cc0/textures/' + name + '.jpg', import.meta.url);
    const texture = loader ? loader.load(url.href) : new T.aw();
    texture.wrapS = texture.wrapT = T.E;
    texture.anisotropy = 4;
    if (color) texture.colorSpace = T.S;
    return texture;
  }
  const map = tile('grass/diff', true), normalMap = tile('grass/nor_gl');
  const soil = tile('dirt_path_acg/diff', true), relief = tile('dirt_path_acg/nor_gl');
  const material = new T.x({ vertexColors: true, roughness: .94, map, normalMap });
  const snow = { value: 0 }, breeze = { value: 0 };
  material.userData = { snow, breeze };
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      paths: { value: segments }, soilMap: { value: soil }, soilNormal: { value: relief }, snow, breeze,
    });
    shader.vertexShader = 'attribute vec3 surface; varying vec3 vSurface;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vSurface = surface;');
    shader.fragmentShader = 'uniform float breeze;\n' + groundShader + shader.fragmentShader
      .replace('#include <map_fragment>', surface)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .76 + dirt.g * .2, track);')
      .replace('#include <normal_fragment_maps>', `
        vec3 grassN = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.;
        vec3 dirtN = texture2D(soilNormal, trailUv).xyz * 2. - 1.;
        vec3 micro = texture2D(normalMap, p * 1.14).xyz * 2. - 1.;
        vec3 N = mix(grassN, dirtN, track);
        N.xy = (N.xy * .95 + micro.xy * .19) * (1. - snow * .52);
        normal = normalize(tbn * N);
      `);
  };
  material.addEventListener('dispose', () => [map, normalMap, soil, relief].forEach(texture => texture.dispose()));
  return material;
}
