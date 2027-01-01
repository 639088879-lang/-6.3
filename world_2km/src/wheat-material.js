import { sceneLighting } from './atmosphere.js?v=20270101-20';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { WHEAT } from './config.js?v=20270101-20';

// The same wave phase drives stems, crossed clumps and the distant canopy.
export const wheatWindGLSL = `
  uniform float breeze;
  float wheatGust(vec2 p) {
    float phase = dot(p, vec2(.54,.28)) + 1.7*sin(p.y*.21) - breeze*1.9;
    return sin(phase) + .44*sin(.18*p.x - .35*p.y - breeze*1.35);
  }
  float earLight(vec2 p,float gust) {
    float swell=sin(.056*p.x-.033*p.y-breeze*.83);
    return 1.+.085*gust+.048*swell;
  }
`;

// Mean linear albedo of the upper 20% of the shipped Wheat mask. Both
// representations share the same seasonal pigment and frost response.
export const wheatColorGLSL = `
  const vec3 wheatEar = vec3(.575,.285,.085);
  vec3 wheatColor(vec3 base, float tip, float season, float frost) {
    vec3 pigment = vec3(1.19,1.16,.61);
    vec3 grain = base * pigment * mix(.56,1.15,tip);
    // Growing wheat has green heads even when the source scan is mature.
    if (season<1.5) {
      vec3 green=mix(vec3(.63,1.25,.36),vec3(.96,1.14,.36),season);
      grain=dot(base,vec3(.34,.56,.1))*green*mix(.69,1.15,tip);
    }
    return mix(grain,vec3(.79,.83,.88),.77*frost*tip);
  }
`;

const wheatHeader = `
  ${wheatWindGLSL}
  uniform vec3 fieldEye;
  uniform vec3 player;
  uniform vec2 heading;
  uniform vec4 trail[6];
  varying vec3 tint;
  varying float stalkHeight, visibility, distanceFade;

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

`;

const projectWheat = `
    vec3 root = instanceMatrix[3].xyz;
    float band = instanceColor.x;
    float range = distance(root, fieldEye);
    float mid = smoothstep(${WHEAT.near-WHEAT.nearBlend}.0, ${WHEAT.near+WHEAT.nearBlend}.0, range);
    float farBand = smoothstep(${WHEAT.middle-WHEAT.middleBlend}.0, ${WHEAT.middle+WHEAT.middleBlend}.0, range);
    float sparse = smoothstep(${WHEAT.far-WHEAT.farBlend}.0, ${WHEAT.far+WHEAT.farBlend}.0, range);
    float surface = smoothstep(${WHEAT.horizon-WHEAT.horizonBlend}.0, ${WHEAT.horizon+WHEAT.horizonBlend}.0, range);
    float weight = band<.5 ? 1.-mid : band<1.5 ? mid*(1.-farBand)
                 : band<2.5 ? farBand*(1.-sparse) : sparse*(1.-surface);
    distanceFade = smoothstep(24.,112.,range);
    visibility = smoothstep(.55*instanceColor.z, .55*instanceColor.z + .45, weight);
    float h = clamp(position.y,0.,1.);
    vec3 world = (instanceMatrix * vec4(position,1.)).xyz;
    float gust = wheatGust(root.xz);
    float flutter = sin(breeze * 3.5 + instanceColor.z * 95.);
    vec2 bend = vec2(.067 + .075*gust, .036*gust) + vec2(.023,.019) * flutter;
    if (band<.5 && distance(root.xz,player.xy)<17.) {
      // Move the whole clump to one side of the track. Tighten the heads
      // slightly under pressure so opposite edges never stretch apart.
      vec2 contact = partStems(root.xz);
      world.xz = mix(world.xz,root.xz,.36*length(contact)*h);
      bend += contact;
    }
    world.xz += bend * h*h;
    world.y -= (.39*dot(bend,bend) + .025*gust) * h*h;
    world.y -= h*(.16*(1.-visibility) + surface*(.46+.23*instanceColor.z));
    tint = vec3(1., .98 + instanceColor.z*.10, .88 + instanceColor.z*.22)
      * instanceColor.y * (earLight(root.xz,gust) + .025*flutter);
    stalkHeight = h;
    vec4 mvPosition = modelViewMatrix * vec4(world,1.);
    gl_Position = visibility<=0. ? vec4(2.,2.,2.,1.) : projectionMatrix * mvPosition;
`;

export function wheatMaterial(material,wind) {
  material.normalScale.set(.52,.52);
  const depth = new T.aE({depthPacking:T.aF,map:material.map,alphaTest:material.alphaTest,side:T.X});
  material.userData.depth=depth;
  material.addEventListener('dispose',()=>depth.dispose());
  function bend(shader) {
    Object.assign(shader.uniforms,wind);
    shader.vertexShader = wheatHeader + shader.vertexShader
      .replace('#include <uv_vertex>', `
        #include <uv_vertex>
        float repeatHeads = instanceColor.x>2.5 ? 4. : instanceColor.x>1.5 ? 2. : 1.;
        vMapUv.x = (vMapUv.x-.5)*repeatHeads+.5;
        #ifdef USE_NORMALMAP
          vNormalMapUv.x = vMapUv.x;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv.x = vMapUv.x;
        #endif
      `)
      .replace('#include <project_vertex>', projectWheat)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = modelMatrix * vec4(world,1.);');
    shader.fragmentShader = 'varying vec3 tint; varying float stalkHeight, visibility, distanceFade;\n'+shader.fragmentShader
      .replace('#include <alphatest_fragment>', `
        // At the coarsest mip the original mask averages .16, below .21.
        float cutoff = mix(alphaTest,.105,distanceFade);
        if (diffuseColor.a * visibility < cutoff) discard;
      `);
  }
  depth.onBeforeCompile=bend;
  depth.customProgramCacheKey=()=> 'wheat-depth';
  material.onBeforeCompile = shader => {
    sceneLighting(shader);
    bend(shader);
    shader.fragmentShader = wheatColorGLSL + 'uniform float crownSnow, seasonIndex;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        float tip = smoothstep(.47,.93,stalkHeight);
        vec3 grain = mix(diffuseColor.rgb,wheatEar,distanceFade*(.50+.48*tip));
        diffuseColor.rgb = wheatColor(grain*tint,tip,seasonIndex,crownSnow);
      `)
      .replace('#include <opaque_fragment>', `
        // Backlit kernels respond to the incident light even at dusk.
        outgoingLight += reflectedLight.indirectDiffuse * (.18+.30*tip);
        #include <opaque_fragment>
      `)
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        normal = normalize(normal*.62 + mat3(viewMatrix)*vec3(0.,.88,0.));
      `);
  };
}
