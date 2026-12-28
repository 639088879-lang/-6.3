import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { sceneLighting } from './atmosphere.js?v=20261228-10';

export function woodlandMaterials(breeze) {
  const loader = typeof document === 'undefined' ? null : new T.T();
  const textures = ['woodland.webp','woodland-normal.webp','woodland-roughness.webp'].map(name=>
    loader ? loader.load(new URL('../assets/'+name,import.meta.url).href) : new T.aw());
  const [map,normalMap,roughnessMap] = textures;
  map.colorSpace=T.S;
  map.anisotropy=4;
  const uniforms = {breeze,seasonIndex:{value:2},crownSnow:{value:0}};
  const material=new T.x({map,normalMap,roughnessMap,roughness:1,metalness:0,alphaTest:.31,side:T.X,shadowSide:T.X});
  material.normalScale.set(.42,.42);
  material.onBeforeCompile=shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      transformed.x+=sin(dot(root.xz,vec2(.17,.09))-breeze*1.63+position.x*2.)*.068*position.y*position.y;
    `);
    shader.fragmentShader='uniform float crownSnow;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.86,.91),crownSnow*.63);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normalize(vNormal),normal*faceDirection,.26));
      `);
  };
  return {
    material,uniforms,
    update(season) {
      uniforms.seasonIndex.value=season.supported.indexOf(season.season);
      uniforms.crownSnow.value=season.snowEnabled?.92:0;
    },
    dispose() {
      material.dispose();
      textures.forEach(texture=>texture.dispose());
    },
  };
}
