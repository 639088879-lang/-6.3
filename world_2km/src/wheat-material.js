import { sceneLighting } from './atmosphere.js?v=20261228-9';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { WHEAT } from './config.js?v=20261228-9';

// The same wave phase drives stems, crossed clumps and the distant canopy.
export const wheatWindGLSL = `
  uniform float breeze;
  float wheatGust(vec2 p) {
    float phase = dot(p, vec2(.54,.28)) + 1.7*sin(p.y*.21) - breeze*1.9;
    return sin(phase) + .44*sin(.18*p.x - .35*p.y - breeze*1.35);
  }
`;

const wheatHeader = `
  ${wheatWindGLSL}
  uniform vec3 fieldEye;
  uniform vec3 player;
  uniform vec2 heading;
  uniform vec4 trail[6];
  varying vec3 tint;
  varying float stalkHeight, visibility;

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
    float soil = smoothstep(${WHEAT.far-WHEAT.farBlend}.0, ${WHEAT.far+WHEAT.farBlend}.0, range);
    float weight = band<.5 ? 1.-mid : band<1.5 ? mid*(1.-farBand) : farBand*(1.-soil);
    visibility = smoothstep(.75*instanceColor.z, .75*instanceColor.z + .25, weight);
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
    tint = vec3(1., .98 + instanceColor.z*.10, .88 + instanceColor.z*.22)
      * instanceColor.y * (1. + .105*gust + .035*flutter);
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
      .replace('#include <project_vertex>', projectWheat)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = modelMatrix * vec4(world,1.);');
    shader.fragmentShader = 'varying vec3 tint; varying float stalkHeight, visibility;\n'+shader.fragmentShader
      .replace('#include <alphatest_fragment>', `
        if (diffuseColor.a < mix(1.01,alphaTest,visibility)) discard;
      `);
  }
  depth.onBeforeCompile=bend;
  depth.customProgramCacheKey=()=> 'wheat-depth';
  material.onBeforeCompile = shader => {
    sceneLighting(shader);
    bend(shader);
    shader.fragmentShader = 'uniform float crownSnow, seasonIndex;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        float tip = smoothstep(.47,.93,stalkHeight);
        vec3 pigment = seasonIndex<.5 ? vec3(.57,1.34,.62) : seasonIndex<1.5 ? vec3(.91,1.22,.71) : vec3(1.19,1.16,.61);
        diffuseColor.rgb *= tint * pigment * mix(.56,1.15,tip);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.79,.83,.88), .77*crownSnow*tip);
      `)
      .replace('#include <opaque_fragment>', `
        // Backlit kernels respond to the incident light even at dusk.
        outgoingLight += reflectedLight.indirectDiffuse * (.18+.38*tip);
        #include <opaque_fragment>
      `)
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        normal = normalize(normal*.62 + mat3(viewMatrix)*vec3(0.,.88,0.));
      `);
  };
}
