import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { sceneLighting } from './atmosphere.js?v=20261228-10';

// Multipliers are applied to scanned leaf luminance in linear colour space.
const autumn = [
  [ .38,.67,.29 ], [ .90,1.06,.37 ], [ 1.96,1.21,.31 ], [ 1.42,.56,.27 ], [ 1.29,.88,.53 ],
];
export function canopyTint(t,orchard=false) {
  if (orchard) return [.68+t*.65,1.05+t*.34,.49+t*.18];
  const u=t*(autumn.length-1), i=Math.min(autumn.length-2,Math.floor(u));
  return autumn[i].map((c,j)=>c+(autumn[i+1][j]-c)*(u-i));
}

// The packed LOD1 leaves are disconnected components. Restore their projected
// area around each leaf's own centre, without widening the whole crown.
function fillLeaves(geometry,scale) {
  const p=geometry.attributes.position, ids=geometry.index.array;
  const parent=Uint32Array.from({length:p.count},(_,i)=>i);
  const centers=new Float32Array(p.count*4);
  function root(i) {
    while (parent[i]!==i) i=parent[i]=parent[parent[i]];
    return i;
  }
  for (let i=0;i<ids.length;i+=3) {
    const a=root(ids[i]);
    parent[root(ids[i+1])]=parent[root(ids[i+2])]=a;
  }
  for (let i=0;i<p.count;i++) {
    const j=root(i)*4;
    centers[j]+=p.getX(i); centers[j+1]+=p.getY(i); centers[j+2]+=p.getZ(i); centers[j+3]++;
  }
  for (let i=0;i<p.count;i++) {
    const j=root(i)*4;
    for (let k=0;k<3;k++) {
      const c=centers[j+k]/centers[j+3];
      p.array[3*i+k]=c+(p.array[3*i+k]-c)*scale;
    }
  }
  p.needsUpdate=true;
  geometry.computeBoundingSphere();
}

// The aggressively pruned wood loses whole trunk sections. Keep the rooted
// LOD1 forks through the first crown layer, with their original bark UVs.
export function prepareBroadleaf(entry) {
  if (entry.branches) return;
  const {levels,key}=entry;
  fillLeaves(levels[1].find(item=>item.part==='leaf').geometry,key==='orange'?1.68:1.21);
  const wood=levels[1].find(item=>item.part==='wood');
  const limit={poplar:12,orchid:3.5,orange:1.8}[key];
  const p=wood.geometry.attributes.position, ids=wood.geometry.index.array;
  const keep=[];
  for (let i=0;i<ids.length;i+=3) {
    const a=p.getY(ids[i]), b=p.getY(ids[i+1]), c=p.getY(ids[i+2]);
    if (Math.max(a,b,c)>-.04 && Math.min(a,b,c)<limit) keep.push(ids[i],ids[i+1],ids[i+2]);
  }
  const geometry=new T.k().setIndex(keep);
  for (const [name,attr] of Object.entries(wood.geometry.attributes)) geometry.setAttribute(name,attr);
  geometry.computeBoundingSphere();
  entry.geometry.push(geometry);
  entry.branches={...wood,geometry};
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

// Bound the atlas footprint before neighbouring views start bleeding together.
// The depth pass uses the same gradients and cutoffs as the colour pass.
function coverage(shader,crown,fill) {
  if (fill) {
    // Atlas-anchored dithering gradually fills the gaps between real leaves.
    shader.vertexShader='uniform vec4 crownView; varying float crownFill;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float range = distance(instanceMatrix[3].xyz,crownView.xyz);
        crownFill = crownView.w>0. ? smoothstep(.7,1.24,range/crownView.w) : 1.;
      `);
    shader.fragmentShader='varying float crownFill;\n'+shader.fragmentShader;
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 dx=dFdx(vMapUv), dy=dFdy(vMapUv);
    float footprint=max(length(dx),length(dy));
    ${crown ? `
      float scale=min(1.,.039/max(.00001,footprint));
      dx*=scale; dy*=scale;
      diffuseColor*=textureGrad(map,vMapUv,dx,dy);
      diffuseColor.rgb/=max(diffuseColor.a,.12);
    ` : '#include <map_fragment>'}
  `).replace('#include <alphatest_fragment>',`
    float cutoff=mix(alphaTest,.17,smoothstep(.003,.045,footprint));
    if (diffuseColor.a<cutoff) discard;
    ${fill ? `
      if (crownFill<1.) {
        vec2 cell=floor(vMapUv*512.);
        float grain=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
        if (grain>=crownFill) discard;
      }
    ` : ''}
  `);
}

const crownSurface=`
  vec4 detail=textureGrad(normalMap,vMapUv,dx,dy);
  float leafy=clamp((detail.a*255.-128.)/(127.*diffuseColor.a),0.,1.);
  vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
  vec3 relief=detail.xyz*2.-1.;
  vec3 branchNormal=normalize(tbn*relief);
  float facing=dot(branchNormal,up);
  normal=normalize(branchNormal*.66+up*(.28+.48*leafy));
  vec3 bark=mix(diffuseColor.rgb,vec3(.74,.8,.86),crownSnow*smoothstep(.46,.91,facing));
  diffuseColor.rgb=mix(bark,foliage(diffuseColor.rgb,vColor.rgb,facing),leafy);
`;

export function treeMaterial(material,part,key,uniforms) {
  const leaves=part==='leaf', fill=part==='crownFill', bamboo=key==='bamboo';
  const crown=fill || part==='crown';
  const moving=leaves || crown || part==='flower' || bamboo;
  material.roughness=part==='fruit' ? .56 : leaves || crown ? .82 : .91;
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
    if (fill) shader.uniforms.crownView=uniforms.crownView;
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',sway);
    if (leaves || crown) coverage(shader,crown,fill);
  }
  if (moving) {
    const depth = new T.aE({depthPacking:T.aF,map:material.map,alphaTest:material.alphaTest,side:T.X});
    depth.onBeforeCompile=wind;
    depth.customProgramCacheKey=()=> 'twig-depth-'+part+'-'+bamboo;
    material.userData.depth=depth;
    material.addEventListener('dispose',()=>depth.dispose());
  }
  material.onBeforeCompile = shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,uniforms);
    if (moving) wind(shader);
    shader.fragmentShader = seasonalLeaves+shader.fragmentShader
      .replace('#include <color_fragment>',crown ? '' : leaves ? `
        // Transparent texels in the GLB leaf atlases contain near-black RGB.
        diffuseColor.rgb /= mix(1.,max(.48,diffuseColor.a),smoothstep(.008,.11,footprint));
        diffuseColor.rgb = foliage(diffuseColor.rgb,vColor.rgb,(normalize(vNormal)*mat3(viewMatrix)).y);
      ` : `
        #include <color_fragment>
        diffuseColor.rgb = max(diffuseColor.rgb, vec3(.018,.013,.009));
        float up = (normalize(vNormal)*mat3(viewMatrix)).y;
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.74,.8,.86),crownSnow*smoothstep(.46,.91,up));
      `)
      .replace('#include <normal_fragment_maps>',crown ? crownSurface : `
        #include <normal_fragment_maps>
        ${leaves ? 'normal = normalize(normal*faceDirection*.66 + mat3(viewMatrix)*vec3(0.,.76,0.));' : ''}
      `)
      .replace('#include <opaque_fragment>',`
        ${leaves || crown ? 'outgoingLight += reflectedLight.indirectDiffuse * .23;' : ''}
        #include <opaque_fragment>
      `);
  };
}
