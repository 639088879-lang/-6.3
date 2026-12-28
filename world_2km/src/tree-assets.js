import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { sceneLighting } from './atmosphere.js?v=20261228-9';

// Multipliers are applied to scanned leaf luminance in linear colour space.
const autumn = [
  [ .38,.67,.29 ], [ .90,1.06,.37 ], [ 1.96,1.21,.31 ], [ 1.42,.56,.27 ], [ 1.29,.88,.53 ],
];
export function canopyTint(t,orchard=false) {
  if (orchard) return [.68+t*.65,1.05+t*.34,.49+t*.18];
  const u=t*(autumn.length-1), i=Math.min(autumn.length-2,Math.floor(u));
  return autumn[i].map((c,j)=>c+(autumn[i+1][j]-c)*(u-i));
}

// Share one palette and snow cover across mesh levels.
export const seasonalLeaves = `
  uniform float seasonIndex, crownSnow;
  vec3 foliage(vec3 base, vec3 tint, float up) {
    float pigment = dot(base,vec3(.36,.54,.10));
    if (seasonIndex < 1.5) tint = mix(vec3(.64,1.32,.34),vec3(.37,.94,.39),seasonIndex);
    if (seasonIndex > 2.5) tint = vec3(.67,.66,.48);
    vec3 col = mix(base,tint*max(.026,pigment)*1.51,.87);
    return mix(col,vec3(.80,.86,.90),crownSnow*smoothstep(-.18,.82,up));
  }
`;

export function treeMaterial(material,part,key,uniforms) {
  const leaves=part==='leaf', bamboo=key==='bamboo', moving=leaves || part==='flower' || bamboo;
  material.roughness=part==='fruit' ? .56 : leaves ? .82 : .91;
  material.normalScale.setScalar(leaves?.32:.7);
  material.customProgramCacheKey=()=> 'natural-'+part+'-'+bamboo;
  const sway = `
    #include <begin_vertex>
    vec2 root = instanceMatrix[3].xz;
    float wobble = sin(dot(root,vec2(.17,.07)) + position.y*.83 - breeze*1.68);
    transformed.x += wobble * ${bamboo ? '.00086*position.y*position.y' : '.015*min(1.,position.y)'};
  `;
  function wind(shader) {
    shader.uniforms.breeze=uniforms.breeze;
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',sway);
  }
  if (moving) {
    const depth = new T.aE({depthPacking:T.aF,map:material.map,alphaTest:material.alphaTest,side:T.X});
    depth.onBeforeCompile=wind;
    depth.customProgramCacheKey=()=> 'twig-depth-'+bamboo;
    material.userData.depth=depth;
    material.addEventListener('dispose',()=>depth.dispose());
  }
  material.onBeforeCompile = shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,uniforms);
    if (moving) wind(shader);
    shader.fragmentShader = seasonalLeaves+shader.fragmentShader
      .replace('#include <color_fragment>',leaves ? `
        diffuseColor.rgb = foliage(diffuseColor.rgb,vColor.rgb,(normalize(vNormal)*mat3(viewMatrix)).y);
      ` : `
        #include <color_fragment>
        diffuseColor.rgb = max(diffuseColor.rgb, vec3(.018,.013,.009));
        float up = (normalize(vNormal)*mat3(viewMatrix)).y;
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.74,.8,.86),crownSnow*smoothstep(.46,.91,up));
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        ${leaves ? 'normal = normalize(normal*faceDirection*.66 + mat3(viewMatrix)*vec3(0.,.76,0.));' : ''}
      `)
      .replace('#include <opaque_fragment>',`
        ${leaves ? 'outgoingLight += reflectedLight.indirectDiffuse * .23;' : ''}
        #include <opaque_fragment>
      `);
  };
}
