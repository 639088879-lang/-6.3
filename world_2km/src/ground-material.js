import { sceneLighting } from './atmosphere.js?v=20261230-17';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { SeasonState } from './season.js?v=20261230-17';
import { WHEAT } from './config.js?v=20261230-17';
import { wheatWindGLSL, wheatColorGLSL } from './wheat-material.js?v=20261230-17';
import { PATH_RADIUS, roads } from './biomes.js?v=20261230-17';

// Store both ends of each segment once. The closest point on the segment
// gives a continuous distance, including at bends, forks and chunk seams.
const segments = roads.flatMap(route => route.slice(1).map(([x, z], i) => {
  const [ax, az] = route[i];
  return new T.z(ax, az, x - ax, z - az);
}));

// One world-space projection for the mountain, lip and individual boulders.
// Compute the gradients outside the branch to keep mip selection continuous.
const rockProjection = `
  vec4 projectRock(sampler2D cliffMap, sampler2D cliffNormal, vec3 face,
                   vec3 world, float amount, out vec3 stone) {
    vec3 uvw=world*vec3(.21,.27,.21);
    vec3 dx=dFdx(uvw), dy=dFdy(uvw);
    stone=vec3(0.);
    if (amount<=0.) return vec4(face,1.);
    vec3 w=face*face;
    w*=w;
    w/=w.x+w.y+w.z;
    stone=textureGrad(cliffMap,uvw.zy,dx.zy,dy.zy).rgb*w.x
         +textureGrad(cliffMap,uvw.xz,dx.xz,dy.xz).rgb*w.y
         +textureGrad(cliffMap,uvw.xy,dx.xy,dy.xy).rgb*w.z;
    stone*=vec3(.94,.91,.84);
    vec4 side=textureGrad(cliffNormal,uvw.zy,dx.zy,dy.zy);
    vec4 top=textureGrad(cliffNormal,uvw.xz,dx.xz,dy.xz);
    vec4 front=textureGrad(cliffNormal,uvw.xy,dx.xy,dy.xy);
    vec3 reliefX=vec3(0.,side.g-.5,side.r-.5);
    vec3 reliefY=vec3(top.r-.5,0.,top.g-.5);
    vec3 reliefZ=vec3(front.r-.5,front.g-.5,0.);
    vec3 bump=reliefX*w.x+reliefY*w.y+reliefZ*w.z;
    bump-=face*dot(bump,face);
    return vec4(normalize(face+1.7*bump),dot(vec3(side.a,top.a,front.a),w));
  }
`;

// The waterfall never binds a grass, path, sediment or moss texture.
export function waterfallRockMaterial(maps) {
  const material=new T.x({...maps.mountain_rock,side:T.X,vertexColors:true,roughness:1});
  material.customProgramCacheKey=()=>'waterfall-rock';
  material.onBeforeCompile=shader=>{
    sceneLighting(shader);
    shader.fragmentShader=rockProjection+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);
        vec3 face=normalize(vNormal)*mat3(viewMatrix);
        vec3 stone;
        vec4 stoneDetail=projectRock(map,normalMap,face,wp,1.,stone);
        diffuseColor.rgb=stone;
      `)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(stoneDetail.a,.45,1.);')
      .replace('#include <normal_fragment_maps>',`
        normal=mat3(viewMatrix)*stoneDetail.xyz*(gl_FrontFacing?1.:-1.);
      `);
  };
  return material;
}

// All layers use world coordinates on the original terrain triangles.
const groundShader = `
  varying vec3 vSurface;
  varying vec2 vBank;
  varying float vMeadow;
  varying vec2 vUnderstory;
  uniform vec4 paths[${segments.length}];
  uniform sampler2D soilMap, soilNormal, dryMap, dryNormal, leafMap, leafNormal, rockMap, rockNormal, cliffMap, cliffNormal;
  uniform float snow, seasonIndex;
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
  vec2 trailUv = p*vec2(.26,.48);
  vec2 dryUv = p*.36;
  vec2 leafUv = p*.44;
  vec2 rockUv = p*.31;
  vec3 grass = texture2D(map,vMapUv).rgb;
  vec3 hay = texture2D(dryMap,dryUv).rgb;
  vec3 humus = texture2D(leafMap,leafUv).rgb;
  vec3 rock = texture2D(rockMap,rockUv).rgb;
  vec3 dirt = texture2D(soilMap,trailUv).rgb;
  float blades = dot(grass,vec3(.3,.6,.1));
  float broad = texture2D(map,p*.027).r;
  float d = pathDistance(p);
  float aa = clamp(.55*fwidth(d),.05,1.3);
  float edge = ${PATH_RADIUS} + .45*(broad-.31) + .38*(blades-.24);
  float track = (1.-smoothstep(edge-.17-aa,edge+.19+aa,d))*(1.-vSurface.x);
  float wheat = vSurface.y*(1.-vSurface.x);
  float under = smoothstep(.04,.94,vUnderstory.x)*(1.-wheat)*(1.-vSurface.x);
  vec3 face = normalize(vNormal)*mat3(viewMatrix);
  float altitude = cameraPosition.y-(vViewPosition*mat3(viewMatrix)).y;
  float ridge = smoothstep(75.,187.,altitude);
  float slope = 1.-abs(face.y);
  float mineral = max(smoothstep(.026,.18,slope),vSurface.x*.84);
  mineral = clamp(mineral + under*smoothstep(.23,.55,broad+.13*vUnderstory.y)*.44,0.,1.);
  float cliff = smoothstep(.09,.29,slope+ridge*.084+.10*(broad-.32))*(1.-wheat);
  // Smooth vertex normals can hide the steep side of a triangle at
  // a break in grade. Preserve exposed rock even under a forest canopy.
  vec3 geometric=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)))*mat3(viewMatrix);
  // Pure rock from ~36 degrees, and at every grade around the waterfall.
  // Use geometric slope only for coverage, never for faceted lighting.
  float bare=smoothstep(.095,.19,max(slope,1.-abs(geometric.y)));
  cliff=max(cliff*(1.-.93*under),max(bare,vBank.y));
  vec3 stone;
  vec4 stoneDetail=projectRock(cliffMap,cliffNormal,face,vec3(p.x,altitude,p.y),cliff,stone);
  float autumn = step(1.5,seasonIndex);
  float dry = clamp(.14+.44*autumn+.56*wheat-.22*vMeadow+.7*(broad-.29),0.,1.);
  vec3 herbs = grass*mix(vec3(.52,1.12,.49),vec3(.81,1.04,.74),autumn);
  vec3 field = mix(herbs,hay*vec3(.89,.92,.58),dry);
  field = mix(field,humus*vec3(1.21,1.29,1.12),under);
  field *= 1.-.25*vUnderstory.y;
  field=mix(field,humus*vec3(.48,.68,.46),under*ridge*.66);
  field = mix(field,rock*vec3(.9,1.02,.87),mineral);
  field *= .77+.81*vColor.rgb;
  float range = length(vViewPosition);
  // Establish continuous ear colour beneath the crossed clumps before their
  // density falls. The same world-space phase survives chunk LOD and overview.
  float cover = smoothstep(${WHEAT.near-WHEAT.nearBlend}.0,${WHEAT.middle+WHEAT.middleBlend}.0,range)
              * smoothstep(.12,.84,wheat)*(1.-cliff);
  vec2 waveSlope = vec2(0.);
  if (cover>0.) {
    float gust = wheatGust(p);
    float swell = sin(.056*p.x-.033*p.y-breeze*.83+2.8*broad);
    float ripple = sin(.84*p.x+.41*p.y+2.4*gust-breeze*1.25);
    float grain = clamp(.62*(hay.r-.34)+.5*(blades-.24)+.46*(broad-.3),-.23,.23);
    float light = earLight(p,gust)+.024*ripple+grain;
    vec3 heads = wheatColor(wheatEar*light,.84,seasonIndex,.92*snow);
    field = mix(field,heads,cover);
    waveSlope = vec2(.092*gust+.04*ripple,.055*swell+.04*gust);
  }
  field *= 1.-.5*wheat*(1.-smoothstep(12.,52.,range))*(1.-cover);
  cover *= 1.-track;
  diffuseColor.rgb = mix(field,dirt*vec3(1.49,1.31,1.16)*(.86+.59*broad),track);
  float snowCover = snow*(1.-.8*track)*(1.-vSurface.x)*(1.-.6*mineral)*(1.-cliff);
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.76,.81,.86)*(.66+1.23*blades),snowCover*.79*(1.-cover));

  float bedCover=vSurface.x*smoothstep(-.86,-.16,vBank.x);
  float wet=bedCover*smoothstep(-.24,.12,vBank.x);
  float frost=snow*bedCover*(1.-smoothstep(-.07,.13,vBank.x));
  vec3 sand=dirt*vec3(1.08,.99,.83)*(.87+.63*broad);
  diffuseColor.rgb=mix(diffuseColor.rgb,sand*(1.-wet*.37),bedCover*.86);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.73,.78),frost*.68);
  // Apply the rock last so neither trails nor the riverbed can paint it.
  diffuseColor.rgb=mix(diffuseColor.rgb,stone,cliff);

  // Each WebP normal map carries its own linear roughness in alpha.
  vec4 relief = mix(texture2D(normalMap,vNormalMapUv),texture2D(dryNormal,dryUv),dry);
  relief = mix(relief,texture2D(leafNormal,leafUv),under);
  relief = mix(relief,texture2D(rockNormal,rockUv),mineral);
  relief = mix(relief,texture2D(soilNormal,trailUv),track);
  relief.xy = mix(relief.xy,vec2(.5)+.28*(relief.xy-.5)+waveSlope,cover);
  relief.a = mix(relief.a,.84,cover);
  relief=mix(relief,texture2D(soilNormal,trailUv),bedCover*.84);
  relief.a=mix(relief.a*(1.-.34*wet),stoneDetail.a,cliff);
`;

export const groundMaps = ['leafy_grass','withered_grass','forest_ground_06','mossy_rock','stony_dirt_path','mountain_rock'];

export function terrainMaterial(season=new SeasonState()) {
  const loader = typeof document === 'undefined' ? null : new T.T();
  const textures = groundMaps.flatMap(name=>['.webp','-n.webp'].map((suffix,index)=>{
    const url = new URL('../assets/ground/'+name+suffix,import.meta.url);
    const texture = loader ? loader.load(url.href) : new T.aw();
    texture.wrapS = texture.wrapT = T.E;
    texture.anisotropy = 4;
    if (!index) texture.colorSpace = T.S;
    return texture;
  }));
  const [map,normalMap,...pairs] = textures;
  const material = new T.x({vertexColors:true,roughness:1,map,normalMap});
  const {snow,seasonIndex}=season, breeze={value:0};
  const maps=Object.fromEntries(groundMaps.map((name,i)=>[name,{map:textures[i*2],normalMap:textures[i*2+1]}]));
  material.userData = {snow,seasonIndex,breeze,textures,maps};
  material.onBeforeCompile = shader => {
    sceneLighting(shader);
    Object.assign(shader.uniforms,{paths:{value:segments},snow,seasonIndex,breeze});
    ['dry','leaf','rock','soil','cliff'].forEach((prefix,i)=>{
      shader.uniforms[prefix+'Map']={value:pairs[2*i]};
      shader.uniforms[prefix+'Normal']={value:pairs[2*i+1]};
    });
    shader.vertexShader = 'attribute vec2 bank; varying vec2 vBank; attribute vec3 surface; varying vec3 vSurface; attribute float meadow; varying float vMeadow; attribute vec2 understory; varying vec2 vUnderstory;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vBank=bank; vSurface=surface;
        vMeadow=meadow;
        vUnderstory=understory;
      `);
    shader.fragmentShader = wheatWindGLSL + wheatColorGLSL + rockProjection + groundShader + shader.fragmentShader
      .replace('#include <map_fragment>',surface)
      .replace('#include <color_fragment>','')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(clamp(relief.a,.45,1.),.96,snowCover);')
      .replace('#include <opaque_fragment>',`
        outgoingLight += reflectedLight.indirectDiffuse * (.43*cover);
        #include <opaque_fragment>
      `)
      .replace('#include <normal_fragment_maps>',`
        vec3 N = relief.rgb*2.-1.;
        N.xy *= 1.-snowCover*.52;
        vec3 wallNormal=mat3(viewMatrix)*stoneDetail.xyz;
        normal = normalize(mix(tbn*N,wallNormal,cliff));
      `);
  };
  material.addEventListener('dispose',()=>textures.forEach(texture=>texture.dispose()));
  return material;
}
