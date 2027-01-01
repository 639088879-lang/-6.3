import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { sampleTerrainHeight } from './height.js?v=20270102-21';
import { HALF_WORLD } from './config.js?v=20270102-21';
import { LAKE, lakeX, lakeZ, mouthX, mouthZ, plungeZ, grotto, caveFloor, waterLevel, riverAt, intersectsChannel, puddles } from './hydrology.js?v=20270102-21';
import { sceneLighting, skyLight } from './atmosphere.js?v=20270102-21';
import { addMesh, Surface } from './riparian-mesh.js?v=20270102-21';
import { intersectsIrrigation } from './irrigation.js?v=20270102-21';

// Keep wet triangles and one dry edge vertex for sub-cell shorelines.
// colour stores water column and the signed downstream tangent.
function sheet(x0,z0,step) {
  const n=200/step;
  const vertices=[],wet=new Set();
  for (let j=0;j<=n;j++) for (let i=0;i<=n;i++) {
    const x=x0+i*step,z=z0+j*step;
    const r=riverAt(x,z), y=waterLevel(x,z,r);
    const depth=Number.isFinite(y) ? y-sampleTerrainHeight(x,z) : -Infinity;
    const stream=r && r.d<9 && y>LAKE+.001;
    const flowZ=stream ? r.dz : intersectsIrrigation(x,z,0) ? -.28 : 0;
    vertices.push([x,y,z,x,z,[depth,stream?r.dx:0,flowZ]]);
    if (depth>0) wet.add(vertices.length-1);
  }
  if (!wet.size) return null;
  const g=new Surface(), ids=new Map();
  function emit(a,b,c) {
    if (!wet.has(a) && !wet.has(b) && !wet.has(c)) return;
    if (![a,b,c].every(i=>Number.isFinite(vertices[i][1]))) return;
    for (const idx of [a,b,c]) {
      if (!ids.has(idx)) {
        ids.set(idx,g.p.length/3);
        const [x,y,z,u,v,color]=vertices[idx];
        g.p.push(x,y,z); g.uv.push(u,v); g.color.push(...color);
      }
      g.indices.push(ids.get(idx));
    }
  }
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
    emit(a,c,b); emit(b,c,d);
  }
  return g.indices.length ? g.geometry() : null;
}

export function waterSheets(group,material) {
  const surfaces=[];
  function attach(name,g) {
    if (!g) return;
    const surface=addMesh(group,name,g,material,false);
    surface.receiveShadow=true;
    surface.renderOrder=2;
    surfaces.push(surface);
  }
  for (let z=-HALF_WORLD;z<HALF_WORLD;z+=200) for (let x=-HALF_WORLD;x<HALF_WORLD;x+=200) {
    const river=intersectsChannel(x+100,z+100,100);
    if (river || Math.hypot(x+100-lakeX,z+100-lakeZ)<300) attach('Water_'+x+'_'+z,sheet(x,z,river?3.125:6.25));
  }
  for (const p of [...puddles,grotto]) {
    const pool=new Surface();
    pool.grid(52,16,(u,v)=>{
      const radius=v*(p.r+.38);
      const x=p.x+radius*Math.cos(2*Math.PI*u),z=p.z+radius*Math.sin(2*Math.PI*u);
      return [x,p.y,z,x,z,[p.y-caveFloor(x,z),0,0]];
    });
    attach(p===grotto?'GrottoPool':'CavePuddle',pool.geometry());
  }
  return surfaces;
}

export const ripples=`
  float hashWater(vec2 p) {
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
  }
  float turbulence(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hashWater(i),hashWater(i+vec2(1.,0.)),f.x),
               mix(hashWater(i+vec2(0.,1.)),hashWater(i+1.),f.x),f.y);
  }
`;

export function waterMaterial(uniforms) {
  const mat=new T.x({transparent:true,depthWrite:false,roughness:.23,metalness:0});
  mat.customProgramCacheKey=()=> 'flowing-water';
  mat.onBeforeCompile=shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='attribute vec3 color; varying vec3 column,wetPoint;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        column=color;
        wetPoint=position;
      `);
    shader.fragmentShader=`
      uniform vec3 sunRay, irradiance;
      uniform float seconds, snow, mirrorLevel, useMirror, refraction;
      uniform mat4 mirrorVP;
      uniform sampler2D reflection, sceneColor;
      uniform vec2 resolution;
      uniform vec4 wader;
      varying vec3 column,wetPoint;
      ${skyLight}
      ${ripples}
    `+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        float depth=column.x;
        if (depth<=.001) discard;
        float path=length(vViewPosition);
        vec2 p=wetPoint.xz;
        float cave=step(${mouthZ+.1},p.y)*step(abs(p.x-${mouthX}.),15.);
        vec2 flow=column.yz;
        vec2 drift=mix(vec2(.085,.051),flow*.67,clamp(length(flow),0.,1.))*(1.-.93*cave);
        vec2 q=p-drift*seconds;
        // Superpose two independent travelling capillary wave slopes.
        float a=dot(q,vec2(2.49,1.71))+.42*sin(dot(q,vec2(.4,.8)));
        float b=dot(p-drift.yx*seconds*.37,vec2(-7.12,5.4))+seconds*(.97-.89*cave);
        vec2 swell=vec2(.032,.021)*cos(a);
        vec2 capillary=vec2(-.023,.019)*cos(b+.65*sin(a));
        vec2 slope=(swell+capillary)*(1.-.76*cave);
        // Local ripples at the line where the sheet strikes the shallows.
        // Disturb the existing water surface without a separate decal.
        vec2 splash=p-vec2(${mouthX.toFixed(1)},${plungeZ});
        if (dot(splash,splash)<64.) {
          splash.x-=clamp(splash.x,-2.68,2.68);
          float d=length(splash);
          slope+=splash/max(d,.07)*.19*sin(13.*d-8.*seconds)*exp(-.93*d);
        }
        if (path<126.) {
          slope+=(vec2(turbulence(q*4.1),turbulence(q.yx*6.1))-.5)*.043;
          vec2 wake=p-wader.xy;
          float r=length(wake);
          slope+=wake/max(.04,r)*wader.z*.075*sin(r*16.-seconds*8.)*exp(-1.7*r);
        }
        vec3 worldN=normalize(vec3(slope.x,1.,slope.y));
        normal=mat3(viewMatrix)*worldN;
        float facing=clamp(dot(normal,normalize(vViewPosition)),.015,1.);
        float fresnel=.0204+.9796*pow(1.-facing,5.);
        vec3 reflectRay=reflect(-normalize(vViewPosition)*mat3(viewMatrix),worldN);
        float narrow=step(.1,length(flow))*(1.-smoothstep(.74,1.74,depth));
        float distanceFade=smoothstep(36.,220.,path);
        vec3 sky=skyLight(reflectRay,sunRay)*irradiance;
        vec3 env=sky/(1.+sky*.76);
        env*=mix(vec3(.55,.77,.82),vec3(.14,.37,.28),narrow*distanceFade)*(1.-.93*cave);
        if (useMirror>.5 && abs(wetPoint.y-mirrorLevel)<.85) {
          vec4 coord=mirrorVP*vec4(wetPoint,1.);
          vec2 uv=.5+.5*coord.xy/coord.w+slope*.072;
          vec2 border=min(uv,1.-uv);
          float weight=smoothstep(.003,.065,min(border.x,border.y))*step(0.,coord.w)*(1.-cave);
          env=mix(env,texture2D(reflection,clamp(uv,0.,1.)).rgb,weight);
        }
        vec3 transmissionRGB=exp(-depth*vec3(.58,.176,.231)/max(.36,facing));
        float opacity=clamp(1.-dot(transmissionRGB,vec3(.19,.64,.17)),.014,.992);
        float lakeMist=snow*(1.-smoothstep(${LAKE+.1},29.4,wetPoint.y))*smoothstep(14.,135.,path)*.24;
        if (lakeMist>0.) {
          lakeMist*=.43+.96*turbulence(p*.033+vec2(seconds*.014,0.));
        }
        vec3 scatter=mix(vec3(.027,.133,.096),vec3(.004,.043,.039),smoothstep(.24,5.7,depth));
        float shoreline=smoothstep(.0,.096,depth);
        diffuseColor.rgb=mix(scatter,vec3(.67,.77,.81),lakeMist)*(1.-.64*cave);
        diffuseColor.a=shoreline*clamp(opacity+(1.-opacity)*fresnel+lakeMist,0.,1.);
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight=totalDiffuse*(1.-fresnel)+min(totalSpecular,vec3(1.14))*(1.-.83*narrow*distanceFade);
        outgoingLight+=env*(fresnel*shoreline/max(diffuseColor.a,.04));
        #include <opaque_fragment>
      `);
    // Framebuffer colour has already passed through ACES and output encoding.
    // Refract after those operations so the bottom isn't tone-mapped twice.
    shader.fragmentShader=shader.fragmentShader.replace(/}\s*$/,`
      if (refraction>.5 && gl_FragColor.a<.995) {
        vec2 off=slope*min(.13,.052*depth)*smoothstep(0.,.22,depth);
        vec3 bed=texture2D(sceneColor,clamp(gl_FragCoord.xy/resolution+off,0.,1.)).rgb;
        bed*=mix(vec3(1.),transmissionRGB,.32*shoreline);
        gl_FragColor=vec4(mix(bed,gl_FragColor.rgb,gl_FragColor.a),1.);
      }
    }`);
  };
  return mat;
}
