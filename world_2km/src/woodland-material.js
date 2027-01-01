import { brushContact } from './brush-contact.js?v=20270102-21';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { SeasonState } from './season.js?v=20270102-21';
import { sceneLighting } from './atmosphere.js?v=20270102-21';

export function woodlandMaterials(breeze,season=new SeasonState(),grass) {
  const loader = typeof document === 'undefined' ? null : new T.T();
  const textures = ['woodland.webp','woodland-normal.webp','woodland-roughness.webp'].map(name=>
    loader ? loader.load(new URL('../assets/'+name,import.meta.url).href) : new T.aw());
  const [map,normalMap,roughnessMap] = textures;
  map.colorSpace=T.S;
  map.anisotropy=4;
  const uniforms = {breeze,seasonIndex:season.seasonIndex,crownSnow:season.crownSnow};
  const material=new T.x({map,normalMap,roughnessMap,roughness:1,metalness:0,alphaTest:.31,side:T.X,shadowSide:T.X});
  material.normalScale.set(.42,.42);
  const movingGrass=shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,uniforms);
    brushContact(shader,uniforms,'.46*smoothstep(.04,.80,position.y)');
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      transformed.x+=sin(dot(root.xz,vec2(.17,.09))-breeze*1.63+position.x*2.)*.068*position.y*position.y;
    `);
    shader.fragmentShader='uniform float seasonIndex, crownSnow;\n'+shader.fragmentShader;
  };
  material.onBeforeCompile=shader=>{
    movingGrass(shader);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float light=dot(diffuseColor.rgb,vec3(.29,.62,.09));
        vec3 tint=seasonIndex<.5 ? vec3(.68,1.23,.37) : seasonIndex<1.5 ? vec3(.55,1.08,.36)
          : seasonIndex<2.5 ? vec3(1.28,.92,.38) : vec3(.81,.75,.60);
        float petal=max(smoothstep(.15,.35,diffuseColor.b),
                        smoothstep(.09,.3,diffuseColor.r-diffuseColor.g))*smoothstep(.32,.56,light);
        diffuseColor.rgb=mix(tint*light,diffuseColor.rgb,.12+.68*petal*(1.-step(1.5,seasonIndex)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.86,.91),crownSnow*.77);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normalize(vNormal),normal*faceDirection,.26));
      `);
  };
  // Use the terrain's existing Leafy Grass colour, normal and packed
  // roughness maps. Only the close roadside batch uses this shader.
  const foxtail=new T.x({...grass,roughness:1,side:T.X});
  foxtail.normalScale.setScalar(.36);
  foxtail.onBeforeCompile=shader=>{
    movingGrass(shader);
    shader.vertexShader='attribute vec2 plume; varying vec2 vPlume;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vPlume=plume;');
    shader.fragmentShader='varying vec2 vPlume;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float grain=dot(diffuseColor.rgb,vec3(.27,.65,.08));
        float tip=vPlume.x;
        float rim=tip*smoothstep(.35,.98,abs(vPlume.y));
        // Break the silhouette into fine bristles only at close range.
        float hairs=sin(vMapUv.y*645.+vPlume.y*4.);
        if (rim>.68+.29*hairs+smoothstep(.002,.01,fwidth(vMapUv.y))) discard;
        vec3 olive=vec3(.61,.95,.28), straw=vec3(1.18,1.06,.43);
        diffuseColor.rgb=(.085+.79*grain+.09*tip+.065*rim)*mix(olive,straw,tip);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.86,.91),crownSnow*.77);
      `)
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=texture2D(normalMap,vNormalMapUv).a;
      `);
  };
  return {
    material,foxtail,uniforms,
    dispose() {
      material.dispose();
      foxtail.dispose();
      textures.forEach(texture=>texture.dispose());
    },
  };
}
