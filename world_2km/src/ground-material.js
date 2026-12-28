import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { WHEAT } from './config.js?v=20261228-5';
import { wheatWindGLSL } from './wheat-material.js?v=20261228-5';
import { PATH_RADIUS, roads } from './biomes.js?v=20261228-5';

// Store both ends of each segment once. The closest point on the segment
// gives a continuous distance, including at bends, forks and chunk seams.
const segments = roads.flatMap(route => route.slice(1).map(([x, z], i) => {
  const [ax, az] = route[i];
  return new T.z(ax, az, x - ax, z - az);
}));

// All 400 tiles keep a surface, including tiles outside the streaming radius.
// Lift their wheat vertices into a continuous canopy without another draw call.
// Shared edge vertices use exactly the same world-space displacement.
const canopyVertex = `
  #include <begin_vertex>
  vSurface = surface;
  vMeadow = meadow;
  if (surface.y > 0.) {
    float range = distance(cameraPosition, position);
    float cover = smoothstep(${WHEAT.middle - WHEAT.middleBlend}.0, ${WHEAT.middle + WHEAT.middleBlend}.0, range);
    float verge = smoothstep(${PATH_RADIUS}, 4., (1. - surface.z) * 40.);
    float field = smoothstep(.16, .76, surface.y) * (1. - surface.x) * verge;
    float swell = sin(dot(position.xz, vec2(.056, -.033)) - breeze*.83);
    transformed.y += cover * field * (.86 + .10*swell + .05*wheatGust(position.xz));
  }
`;

const groundShader = `
  varying vec3 vSurface;
  varying float vMeadow;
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
  float gust = wheatGust(p);
  float patchTint = clamp(.48 + 1.55 * blades + .44 * (broad - .30), .35, 1.85);
  vec3 field = vColor.rgb * patchTint * (1. + wheat * (.08*gust + .06 * sin(.12*p.y - breeze)));
  // Texture the gaps between distant clumps and continue the waves through
  // the scene fog. Broader swells stay legible from the mountain and overhead.
  float range = length(vViewPosition);
  float cover = smoothstep(38., 145., range) * smoothstep(.08, .87, wheat);
  if (cover > 0.) {
    float swell = sin(.056*p.x - .033*p.y - breeze*.83 + 2.8*broad);
    float ripple = sin(.84*p.x + .41*p.y + 2.4*gust - breeze*1.25);
    float glint = .94 + .115*gust + .09*swell + .055*ripple + .4*(broad - .3);
    vec3 heads = mix(vec3(.44,.232,.041), vec3(.79,.535,.152), clamp(blades*1.9 + .12*swell, 0., 1.));
    field = mix(field, heads * glint, cover);
  }
  // Low herbaceous cover continues beyond the last individual grass blades.
  if (vMeadow > .08 && range > 30.) {
    float seedheads = smoothstep(.33,.51,blades+.05*gust);
    vec3 herbs = mix(vec3(.16,.245,.071),vec3(.49,.43,.175),seedheads);
    herbs += vec3(.27,.18,.18) * smoothstep(.48,.61,broad+.22*blades);
    field = mix(field, herbs*(.91+.09*gust), vMeadow*smoothstep(30.,155.,range)*.78);
  }
  // Darker, worn soil under the canopy. Feather into the trampled margin.
  float nearby = 1. - smoothstep(12., 50., range);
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
    shader.vertexShader = wheatWindGLSL + 'attribute vec3 surface; varying vec3 vSurface; attribute float meadow; varying float vMeadow;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', canopyVertex);
    shader.fragmentShader = wheatWindGLSL + groundShader + shader.fragmentShader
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
