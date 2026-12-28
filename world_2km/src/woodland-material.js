import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { ASSET_MANIFEST } from './config.js?v=20261228-5';
import { wheatWindGLSL } from './wheat-material.js?v=20261228-5';

// Keep the standard material's direct/indirect lighting, shadow, ACES, colour
// management and fog chunks. The atlas only changes surface inputs and wind.
export function woodlandMaterials(breeze) {
  const loader = typeof document === 'undefined' ? null : new T.T();
  const [map,normalMap,roughnessMap] = ASSET_MANIFEST.woodland.atlas.map(name =>
    loader ? loader.load(new URL('../assets/'+name, import.meta.url).href) : new T.aw());
  map.colorSpace = T.S;
  map.anisotropy = 4;
  const uniforms = { breeze, seasonIndex: { value: 2 }, crownSnow: { value: 0 } };
  const materials = [false,true].map(far => {
    const material = new T.x({
      map, normalMap: far ? null : normalMap, roughnessMap: far ? null : roughnessMap,
      metalness: 0, roughness: far ? .85 : 1, alphaTest: far ? .19 : .33,
      side: T.X, shadowSide: T.X, toneMapped: true,
    });
    material.normalScale.set(.47,.47);
    material.customProgramCacheKey = () => far ? 'woodland-skyline' : 'woodland-branches';
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader = wheatWindGLSL + 'varying vec3 vPlant;\n' + shader.vertexShader
        .replace('#include <uv_vertex>', `
          #include <uv_vertex>
          float tile = floor(uv.x*4.) + 4.*(3.-floor(uv.y*4.));
          ${far ? `
            tile = instanceColor.r;
            vMapUv += vec2(mod(tile,4.),-floor(tile/4.))*.25;
          ` : ''}
          vPlant = vec3(tile,instanceColor.gb);
        `)
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vec3 root = instanceMatrix[3].xyz;
          float height = clamp(position.y,0.,1.);
          if (tile == 15.) {
            float rise = smoothstep(175.,245.,distance(cameraPosition,root));
            transformed.y *= rise * (1. + .07*wheatGust(root.xz));
            transformed.x += .012*height*wheatGust(root.xz);
          } else if (tile > .5) {
            float wind = sin(dot(root.xz,vec2(.17,.09)) - breeze*1.63 + position.x*2.);
            float flex = (tile == 6. || tile == 7. || tile == 12.) ? .073 : .016;
            transformed.x += wind*flex*height*height;
          }
        `);
      shader.fragmentShader = `
        varying vec3 vPlant;
        uniform float seasonIndex, crownSnow;
      ` + shader.fragmentShader
        .replace('#include <color_fragment>', `
          float plantTile = floor(vPlant.x+.5);
          bool bark = plantTile < .5 || plantTile == 4.;
          if (!bark) {
            bool deciduous = plantTile == 1. || plantTile == 2. || plantTile == 8. ||
              plantTile == 9. || plantTile == 13. || plantTile == 14.;
            float lum = dot(diffuseColor.rgb, vec3(.39,.53,.08));
            if (seasonIndex < 1.5 && (deciduous || plantTile == 3. || plantTile == 10.)) {
              diffuseColor.rgb = lum * mix(vec3(.83,1.45,.26),vec3(.32,1.03,.21),seasonIndex);
            } else if (deciduous) {
              diffuseColor.rgb *= mix(vec3(1.04,.33,.38),vec3(1.12,1.58,.76),vPlant.y);
            }
            if (seasonIndex > 2.5) {
              float dust = crownSnow*smoothstep(.26,.92,(normalize(vNormal)*mat3(viewMatrix)).y*.28 + .63*lum + .4);
              diffuseColor.rgb = mix(diffuseColor.rgb*vec3(.62,.74,.79),vec3(.82,.88,.92),dust);
            }
          }
          diffuseColor.rgb *= vPlant.z;
        `)
        .replace('#include <normal_fragment_maps>', `
          #include <normal_fragment_maps>
          if (!bark) {
            vec3 soft = normalize(vNormal);
            normal = normalize(mix(soft,normal * faceDirection,.29));
          }
        `);
    };
    return material;
  });
  return {
    materials,
    update(season) {
      uniforms.seasonIndex.value = season.supported.indexOf(season.season);
      uniforms.crownSnow.value = season.snowEnabled ? .92 : 0;
    },
    dispose() {
      materials.forEach(material => material.dispose());
      for (const texture of [map,normalMap,roughnessMap]) texture.dispose();
    },
  };
}
