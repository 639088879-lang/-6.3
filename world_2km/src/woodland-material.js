import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { ASSET_MANIFEST } from './config.js?v=20261228-8';
import { wheatWindGLSL } from './wheat-material.js?v=20261228-8';
import { heightFog } from './atmosphere.js?v=20261228-8';

import { seasonalLeaves } from './tree-assets.js?v=20261228-8';

export function woodlandMaterials(breeze) {
  const loader = typeof document === 'undefined' ? null : new T.T();
  // These filenames predate the change in atlas layout. Keep cached images
  // on the same revision as the UVs even on a repeat visit to the site.
  const revision=new URL(import.meta.url).search;
  const texture = name=>loader ? loader.load(new URL('../assets/'+name+revision,import.meta.url).href) : new T.aw();
  const [map,normalMap,roughnessMap] = ASSET_MANIFEST.woodland.atlas.map(texture);
  const skyline=texture('grove/skyline.webp');
  map.colorSpace=skyline.colorSpace=T.S;
  map.anisotropy=4;
  const uniforms = {breeze,seasonIndex:{value:2},crownSnow:{value:0}};
  const materials = [false,true].map(far=>{
    const m=new T.x({map:far?skyline:map,normalMap:far?null:normalMap,roughnessMap:far?null:roughnessMap,
      roughness:far?.87:1,metalness:0,alphaTest:far ? .18 : .31,side:T.X,shadowSide:T.X});
    m.normalScale.set(.42,.42);
    m.customProgramCacheKey=()=>far?'grove-views':'meadow';
    m.onBeforeCompile=shader=>{
      heightFog(shader);
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=wheatWindGLSL+'varying vec3 vPlant;\n'+shader.vertexShader
        .replace('#include <uv_vertex>',`
          #include <uv_vertex>
          vPlant=instanceColor;
          ${far?`
            float first=instanceColor.r;
            float side=first>=14. ? 0. : floor(uv.x);
            if (first==12.) side=step(2.,side);
            float cell=first+side;
            vMapUv=(vec2(fract(uv.x),uv.y)+vec2(mod(cell,4.),3.-floor(cell/4.)))*.25;
          `:''}
        `)
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec3 root=instanceMatrix[3].xyz;
          if (vPlant.x==15.) {
            float rise=smoothstep(175.,245.,distance(cameraPosition,root));
            transformed.y*=rise*(1.+.07*wheatGust(root.xz));
            transformed.x+=.012*position.y*wheatGust(root.xz);
          } else {
            transformed.x+=sin(dot(root.xz,vec2(.17,.09))-breeze*1.63+position.x*2.)
              * (vPlant.x==14. ? .068 : .009)*position.y*position.y;
          }
        `);
      shader.fragmentShader=seasonalLeaves+'varying vec3 vPlant;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
          float slot=floor(vPlant.x+.5);
          if (slot < 14.) {
            float t=fract(vPlant.y);
            vec3 hue=vPlant.y>=2. ? vec3(.68+t*.65,1.05+t*.34,.49+t*.18) : autumnTint(t);
            if (slot==12.) hue=vec3(.63,1.04,.46);
            vec3 base=diffuseColor.rgb;
            float leaf=smoothstep(.00,.035,base.g-base.b);
            diffuseColor.rgb=mix(base,foliage(base,hue,.61),leaf)*vPlant.z;
          } else {
            if (slot==15.) diffuseColor.rgb*=vec3(1.32,1.02,.64);
            diffuseColor.rgb=mix(diffuseColor.rgb*vPlant.z,vec3(.79,.86,.91),crownSnow*.63);
          }
        `)
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          normal=normalize(mix(normalize(vNormal),normal*faceDirection,.26));
        `);
    };
    return m;
  });
  return {
    materials,uniforms,
    update(season) {
      uniforms.seasonIndex.value=season.supported.indexOf(season.season);
      uniforms.crownSnow.value=season.snowEnabled?.92:0;
    },
    dispose() {
      materials.forEach(m=>m.dispose());
      for (const texture of [map,normalMap,roughnessMap,skyline]) texture.dispose();
    },
  };
}
