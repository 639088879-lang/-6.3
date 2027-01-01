import { brushContact } from './brush-contact.js?v=20270102-21';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { sceneLighting } from './atmosphere.js?v=20270102-21';

// Multipliers are applied to scanned leaf luminance in linear colour space.
const autumn = [
  [ 1.16,.82,.30 ], [ 1.56,1.02,.33 ], [ 1.79,1.15,.37 ], [ 1.40,.68,.28 ], [ 1.27,.83,.40 ],
];
export function canopyTint(t) {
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
  fillLeaves(levels[1].find(item=>item.part==='leaf').geometry,1.065);
  const wood=levels[1].find(item=>item.part==='wood');
  const limit={poplar:9,orchid:3.5}[key];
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
    #ifdef EVERGREEN
      tint=seasonIndex<.5 ? vec3(.44,.80,.40) : seasonIndex<1.5 ? vec3(.33,.67,.36)
           : seasonIndex<2.5 ? vec3(.46,.62,.32) : vec3(.33,.46,.38);
    #endif
    #ifdef FIR_PROXY
      pigment=max(.042,pigment*1.16);
    #endif
    vec3 col = mix(base,tint*max(.026,pigment)*1.51,.92);
    return mix(col,vec3(.80,.86,.90),crownSnow*smoothstep(-.18,.82,up));
  }
`;

// Bound the atlas footprint before neighbouring views start bleeding together.
// The depth pass uses the same gradients and cutoffs as the colour pass.
function coverage(shader,crown,fill,fadeLeaves,fir) {
  // Fade oblique projections instead of stacking three opaque side views
  // and the overhead view. Use the same observer for colour and shadow.
  if (crown && !fir) {
    shader.vertexShader='varying float aspectWeight;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 eye=crownView.w>0. ? normalize(crownView.xyz-instanceMatrix[3].xyz) : vec3(0.,1.,0.);
        float face=abs(dot(eye,normalize(mat3(instanceMatrix)*normal)));
        aspectWeight=smoothstep(.16,.90,face);
      `);
    if (!fill) shader.vertexShader='uniform vec4 crownView;\n'+shader.vertexShader;
    shader.fragmentShader='uniform sampler2D twigMask; varying float aspectWeight;\n'+shader.fragmentShader;
  }
  // Real leaves thin gradually over the lit proxy before the
  // final switch. The same mask is used for the depth and colour passes.
  if (fadeLeaves) {
    shader.vertexShader='uniform vec4 crownView; uniform bool crownReady; varying float meshFade;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float d=distance(instanceMatrix[3].xyz,crownView.xyz);
        meshFade=crownReady ? smoothstep(${fir?'1.82,3.26':'1.04,2.32'},d/max(.1,crownView.w)) : 0.;
      `);
    shader.fragmentShader='varying float meshFade;\n'+shader.fragmentShader;
  }
  if (fill) {
    // Atlas-anchored dithering gradually fills the gaps between real leaves.
    shader.vertexShader='uniform vec4 crownView; varying float crownFill;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float range = distance(instanceMatrix[3].xyz,crownView.xyz);
        crownFill = crownView.w>0. ? smoothstep(${fir?'1.32,2.07':'.82,1.58'},range/crownView.w) : 1.;
      `);
    shader.fragmentShader='varying float crownFill;\n'+shader.fragmentShader;
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 dx=dFdx(vMapUv), dy=dFdy(vMapUv);
    float footprint=max(length(dx),length(dy));
    ${crown ? `
      float scale=min(${fir?'.68,.006': '.76,.0095'}/max(.00001,footprint));
      dx*=scale; dy*=scale;
      diffuseColor*=textureGrad(map,vMapUv,dx,dy);
      diffuseColor.rgb/=max(diffuseColor.a,.12);
    ` : fir ? 'diffuseColor*=textureGrad(map,vMapUv,dx*.76,dy*.76);' : 'diffuseColor*=textureGrad(map,vMapUv,dx*.83,dy*.83);'}
  `).replace('#include <alphatest_fragment>',`
    float cutoff=mix(alphaTest,${fir ? '.245' : '.39'},smoothstep(.008,.05,footprint));
    // Keep gaps between twigs when several views overlap at coarse mips.
    ${crown ? `
      vec2 texel=floor(vMapUv*512.);
      float opening=fract(52.982*fract(dot(texel,vec2(.06711,.00584))));
      ${fir ? 'cutoff+=.067*opening*smoothstep(.004,.024,footprint);' : `
        vec4 detail=textureGrad(twigMask,vMapUv,dx,dy);
        float foliageAlpha=max(0.,(detail.a*255.-128.)/127.);
        float twig=diffuseColor.a-foliageAlpha;
        float leafCut=cutoff+.19*opening+.52*(1.-aspectWeight);
        cutoff=mix(leafCut,.115,smoothstep(.035,.18,twig));
        if (twig<.045 && opening>aspectWeight*.85+.14) discard;
      `}
    ` : ''}
    if (diffuseColor.a<cutoff) discard;
    ${fadeLeaves ? `
      if (meshFade>0. && fract(52.982*fract(dot(floor(vMapUv*512.),vec2(.06711,.00584))))<meshFade) discard;
    ` : ''}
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
  #ifdef FIR_PROXY
    vec4 detail=textureGrad(normalMap,vMapUv,dx,dy);
  #endif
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
  const leaves=part==='leaf', fill=part==='crownFill', fir=key==='fir' || key==='firCrown';
  const crown=fill || part==='crown';
  const fadeLeaves=leaves && key!=='elder';
  if (fadeLeaves) material.userData.crownReady={value:false};
  if (!fir && (fadeLeaves || crown)) material.alphaTest=crown ? .325 : .35;
  const flexible=leaves || part==='limb' || part==='flower' || part==='stalk' || (fir && part==='wood');
  const moving=flexible || crown;
  material.roughness=leaves || crown ? .82 : .91;
  material.normalScale.setScalar(leaves?.32:.7);
  material.customProgramCacheKey=()=> 'natural-'+part+'-'+fir+'-'+fadeLeaves;
  const sway = `
    #include <begin_vertex>
    vec2 root = instanceMatrix[3].xz;
    float wobble = sin(dot(root,vec2(.17,.07)) + position.y*.83 - breeze*1.68);
    transformed.x += wobble * ${fir ? '.0013*position.y' : '.015*min(1.,position.y)'};
  `;
  function wind(shader) {
    shader.uniforms.breeze=uniforms.breeze;
    if (fill || fadeLeaves || (crown && !fir)) shader.uniforms.crownView=uniforms.crownView;
    if (crown && !fir) shader.uniforms.twigMask={value:material.normalMap};
    if (fadeLeaves) shader.uniforms.crownReady=material.userData.crownReady;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',sway);
    if (flexible) {
      const flex='.30*smoothstep(.21,.78,length(position.xz)*length(instanceMatrix[0].xz))';
      brushContact(shader,uniforms,flex);
    }
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader;
    if (leaves || crown) coverage(shader,crown,fill,fadeLeaves,fir);
  }
  if (moving) {
    const depth = new T.aE({depthPacking:T.aF,map:material.map,alphaTest:material.alphaTest,side:T.X});
    depth.onBeforeCompile=wind;
    depth.customProgramCacheKey=()=> 'twig-depth-'+part+'-'+fir+'-'+fadeLeaves;
    material.userData.depth=depth;
    material.addEventListener('dispose',()=>depth.dispose());
  }
  material.onBeforeCompile = shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,uniforms);
    if (moving) wind(shader);
    if (!fir && (fadeLeaves || crown)) {
      shader.fragmentShader=shader.fragmentShader
        .replace('float travel = max(0.,vFogDepth-30.);','float travel = max(0.,vFogDepth-19.)*1.12;')
        .replace('#include <opaque_fragment>',`
          float haze=smoothstep(32.,190.,length(vViewPosition));
          outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.25,.65,.1))),.12*haze)*(1.-.085*haze);
          #include <opaque_fragment>
        `);
    }
    if (part==='wood') {
      shader.vertexShader='varying float barkHeight;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n barkHeight=position.y*instanceMatrix[1].y;');
      shader.fragmentShader='varying float barkHeight;\n'+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          if (vColor.r>1.5) roughnessFactor=mix(clamp(.96-.28*grain,.73,.98),.99,root);
        `);
    }
    shader.fragmentShader = (fir?'#define EVERGREEN\n':'')+(fir && crown?'#define FIR_PROXY\n':'')+seasonalLeaves+shader.fragmentShader
      .replace('#include <color_fragment>',crown ? '' : leaves ? `
        // Transparent texels in the GLB leaf atlases contain near-black RGB.
        diffuseColor.rgb /= mix(1.,max(.48,diffuseColor.a),smoothstep(.008,.11,footprint));
        diffuseColor.rgb = foliage(diffuseColor.rgb,vColor.rgb,(normalize(vNormal)*mat3(viewMatrix)).y);
      ` : `
        ${part==='wood' ? `
          // Preserve the registered albedo and independent bark normal UV.
          float grain=dot(diffuseColor.rgb,vec3(.30,.59,.11));
          float root=1.-smoothstep(.10,1.26,barkHeight+grain*.44);
          if (vColor.r>1.5) {
            vec3 pale=mix(diffuseColor.rgb,vec3(1.,.982,.92)*grain,.50)*1.29;
            diffuseColor.rgb=mix(pale,diffuseColor.rgb*vec3(.52,.46,.39),root);
          }
        ` : '#include <color_fragment>'}
        diffuseColor.rgb = max(diffuseColor.rgb, vec3(.018,.013,.009));
        float up = (normalize(vNormal)*mat3(viewMatrix)).y;
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.74,.8,.86),crownSnow*smoothstep(.46,.91,up));
      `)
      .replace('#include <normal_fragment_maps>',crown ? crownSurface : `
        #include <normal_fragment_maps>
        ${part==='wood'?'if (vColor.r>1.5) normal=normalize(mix(normalize(vNormal),normal,1.+.46*root));':''}
        ${leaves ? 'normal = normalize(normal*faceDirection*.66 + mat3(viewMatrix)*vec3(0.,.76,0.));' : ''}
      `)
      .replace('#include <opaque_fragment>',`
        ${leaves || crown ? 'outgoingLight += reflectedLight.indirectDiffuse * .23;' : ''}
        #include <opaque_fragment>
      `);
  };
}
