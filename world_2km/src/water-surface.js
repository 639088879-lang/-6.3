import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { sampleTerrainHeight } from './height.js?v=20261228-13';
import { LAKE, LIP, POOL, waterLevel, riverAt, intersectsChannel, puddles } from './hydrology.js?v=20261228-13';
import { ledgeHeight } from './water-contact.js?v=20261228-13';
import { sceneLighting, skyLight } from './atmosphere.js?v=20261228-13';
import { addMesh, Surface } from './riparian-mesh.js?v=20261228-13';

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
    vertices.push([x,y,z,x,z,[depth,stream?r.dx:0,stream?r.dz:0]]);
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
  for (let z=-1000;z<600;z+=200) for (let x=-1000;x<400;x+=200) {
    const river=intersectsChannel(x+100,z+100,100);
    if (river || (x<0 && z<=-400)) attach('Water_'+x+'_'+z,sheet(x,z,river?3.125:6.25));
  }
  const lip=new Surface();
  lip.grid(18,26,(u,v)=>{
    const x=250+(u-.5)*6.25,z=260+21.25*v;
    return [x,LIP,z,x,z,[LIP-ledgeHeight(x,z),0,-1]];
  },null,true);
  attach('LipCurrent',lip.geometry());
  const pools=new Surface();
  for (const p of puddles) pools.grid(22,5,(u,v)=>{
    const radius=v*p.r*(.91+.095*Math.sin(19*u)+.067*Math.cos(31*u));
    const x=p.x+radius*Math.cos(6.283*u),z=p.z+radius*Math.sin(6.283*u);
    return [x,p.y,z,x,z,[Math.min(.11*(1-v),p.y-sampleTerrainHeight(x,z)),0,0]];
  });
  attach('CavePuddles',pools.geometry());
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
  const mat=new T.x({transparent:true,depthWrite:false,roughness:.143,metalness:0});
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
        float depth=max(0.,column.x);
        float path=length(vViewPosition);
        vec2 flow=column.yz;
        vec2 p=wetPoint.xz;
        vec2 advect=p-flow*mod(seconds,120.)*.42;
        float a=dot(p,vec2(2.4,1.73))-seconds*1.64;
        float b=dot(p,vec2(-4.27,5.6))+seconds*2.55+sin(a)*.67;
        vec2 slope=vec2(.027*cos(a),.019*cos(b));
        if (path<165.) {
          vec2 q=advect*3.3+seconds*vec2(-.32,.17);
          slope+=(vec2(turbulence(q),turbulence(q.yx*2.12-.51*seconds))-.5)*.094;
          vec2 wake=p-wader.xy;
          float radius=length(wake);
          slope+=wake/max(.03,radius)*wader.z*.068*sin(16.*radius-8.*seconds)*exp(-1.51*radius);
        }
        float splash=length((p-vec2(250.,256.86))*vec2(.58,1.));
        float foam=(1.-smoothstep(.37,2.43,splash))*(.53+.47*turbulence(p*5.+seconds));
        slope*=1.+2.3*foam;
        vec3 worldN=normalize(vec3(slope.x,1.,slope.y));
        normal=mat3(viewMatrix)*worldN;
        float facing=clamp(dot(normal,normalize(vViewPosition)),.045,1.);
        float fresnel=.021+.979*pow(1.-facing,5.);
        vec3 reflectRay=reflect(-normalize(vViewPosition)*mat3(viewMatrix),worldN);
        vec3 env=skyLight(reflectRay,sunRay)*irradiance;
        float chamber=step(179.,p.y)*step(p.y,272.)*step(192.,p.x)*step(p.x,255.)
          *step(${POOL+.29},wetPoint.y)*step(wetPoint.y,53.);
        env*=1.-chamber*.93;
        if (useMirror>.5 && abs(wetPoint.y-mirrorLevel)<.85) {
          vec4 coord=mirrorVP*vec4(wetPoint,1.);
          vec2 uv=.5+.5*coord.xy/coord.w+slope*.072;
          vec2 border=min(uv,1.-uv);
          float weight=smoothstep(.003,.065,min(border.x,border.y))*step(0.,coord.w);
          env=mix(env,texture2D(reflection,clamp(uv,0.,1.)).rgb,weight);
        }
        vec3 transmissionRGB=exp(-depth*vec3(.61,.245,.19)/max(.28,facing));
        float opacity=clamp(1.-transmissionRGB.g,.075,.99);
        float lakeMist=snow*(1.-smoothstep(${LAKE+.1},29.4,wetPoint.y))*smoothstep(14.,135.,path)*.24;
        if (lakeMist>0.) {
          lakeMist*=.43+.96*turbulence(p*.033+vec2(seconds*.014,0.));
        }
        float edge=snow*(1.-smoothstep(.02,.22,depth))*.47;
        vec3 scatter=mix(vec3(.049,.155,.136),vec3(.012,.061,.069),smoothstep(.2,4.,depth));
        diffuseColor.rgb=mix(scatter,vec3(.77,.86,.88),min(1.,foam+lakeMist+edge));
        diffuseColor.a=clamp(opacity+fresnel+foam+edge+lakeMist,0.,1.);
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight+=env*(fresnel/max(diffuseColor.a,.04))*(1.-foam);
        #include <opaque_fragment>
      `);
    // Framebuffer colour has already passed through ACES and output encoding.
    // Refract after those operations so the bottom isn't tone-mapped twice.
    shader.fragmentShader=shader.fragmentShader.replace(/}\s*$/,`
      if (refraction>.5 && gl_FragColor.a<.995) {
        vec2 off=slope*min(.16,.033*depth)*smoothstep(0.,.22,depth);
        vec3 bed=texture2D(sceneColor,clamp(gl_FragCoord.xy/resolution+off,0.,1.)).rgb;
        bed*=mix(vec3(1.),transmissionRGB,.37);
        gl_FragColor=vec4(mix(bed,gl_FragColor.rgb,gl_FragColor.a),1.);
      }
    }`);
  };
  return mat;
}
