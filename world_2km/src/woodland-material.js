import { brushContact } from './brush-contact.js?v=20270101-20';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { SeasonState } from './season.js?v=20270101-20';
import { sceneLighting } from './atmosphere.js?v=20270101-20';

export function woodlandMaterials(breeze,season=new SeasonState()) {
  const loader = typeof document === 'undefined' ? null : new T.T();
  const textures = ['woodland.webp','woodland-normal.webp','woodland-roughness.webp'].map(name=>
    loader ? loader.load(new URL('../assets/'+name,import.meta.url).href) : new T.aw());
  const [map,normalMap,roughnessMap] = textures;
  map.colorSpace=T.S;
  map.anisotropy=4;
  const uniforms = {breeze,seasonIndex:season.seasonIndex,crownSnow:season.crownSnow};
  const material=new T.x({map,normalMap,roughnessMap,roughness:1,metalness:0,alphaTest:.31,side:T.X,shadowSide:T.X});
  material.normalScale.set(.42,.42);
  material.onBeforeCompile=shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,uniforms);
    brushContact(shader,uniforms,'.46*smoothstep(.04,.80,position.y)');
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      transformed.x+=sin(dot(root.xz,vec2(.17,.09))-breeze*1.63+position.x*2.)*.068*position.y*position.y;
    `);
    shader.fragmentShader='uniform float seasonIndex, crownSnow;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float light=dot(diffuseColor.rgb,vec3(.29,.62,.09));
        vec3 tint=seasonIndex<.5 ? vec3(.68,1.23,.37) : seasonIndex<1.5 ? vec3(.55,1.08,.36)
          : seasonIndex<2.5 ? vec3(1.28,.92,.38) : vec3(.81,.75,.60);
        float petal=smoothstep(.15,.35,diffuseColor.b)*step(.5,light);
        diffuseColor.rgb=mix(tint*light,diffuseColor.rgb,.12+.68*petal*(1.-step(1.5,seasonIndex)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.86,.91),crownSnow*.77);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normalize(vNormal),normal*faceDirection,.26));
      `);
  };
  return {
    material,uniforms,
    dispose() {
      material.dispose();
      textures.forEach(texture=>texture.dispose());
    },
  };
}
