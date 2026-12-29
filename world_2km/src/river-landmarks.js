import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { bridgePoint, bridgeDeck, soffit, DOCK } from './hydrology.js?v=20261228-14';
import { interior, escarpment, fracture } from './karst.js?v=20261228-14';
import { fbm, hash2, lerp, smoothstep } from './noise.js?v=20261228-14';
import { sceneLighting } from './atmosphere.js?v=20261228-14';
import { Surface, addMesh } from './riparian-mesh.js?v=20261228-14';

// Dark wet seams contrast with the paler worn tops. Reuse the terrain's
// packed roughness maps and derive plank growth rings in board-local UVs.
export function mineralMaterial(maps,season,wood=false) {
  const mat=new T.x({...maps.mountain_rock,side:T.X,vertexColors:true,roughness:1});
  mat.normalScale.setScalar(wood?.16:.71);
  mat.customProgramCacheKey=()=>wood?'driftwood':'wet-stone';
  mat.onBeforeCompile=shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,{frost:season.snow,mossMap:{value:maps.mossy_rock.map}});
    shader.fragmentShader='uniform float frost; uniform sampler2D mossMap;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);
        float up=abs((normalize(vNormal)*mat3(viewMatrix)).y);
        float stain=texture2D(mossMap,wp.xz*.34+wp.y*vec2(.07,.12)).r;
        float damp=1.-smoothstep(.05,.46,stain);
        ${wood?`
          vec2 board=vMapUv;
          float knot=length((board-vec2(.61,.23))*vec2(7.,1.1));
          float ring=board.y*83.+sin(board.x*14.+board.y*5.)*.68+3.6*exp(-3.7*knot);
          float fiber=.76+.14*sin(ring)+.07*sin(ring*4.+stain*6.)+.25*diffuseColor.r;
          diffuseColor.rgb=vec3(.175,.108,.064)*fiber*mix(.64,1.,smoothstep(28.36,29.1,wp.y));
        `:`
          vec3 moss=texture2D(mossMap,vMapUv*.85).rgb;
          float growth=smoothstep(.63,1.09,damp+.31*up+.15*sin(wp.y*2.6));
          diffuseColor.rgb=mix(diffuseColor.rgb,moss*vec3(.62,.85,.46),growth)*(.97-.31*damp);
        `}
        diffuseColor.rgb*=vColor.rgb;
        float crust=frost*smoothstep(.52,.94,up)*smoothstep(.3,.8,vColor.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.75,.8),crust*.75);
      `)
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=mix(.39,.92,texture2D(normalMap,vNormalMapUv).a)-.21*damp+.1*crust;
      `);
  };
  return mat;
}

function bridge() {
  const mesh=new Surface();
  // The road tangent and deck derivative both approach zero at the abutments.
  const at=(s,y,u)=>{
    const [x,z]=bridgePoint(s,u);
    return [x,y,z];
  };
  const tint=(i,m=1)=>{
    const c=m*(.85+.32*hash2(i,6));
    return [.65*c,.82*c,.86*c];
  };
  mesh.grid(44,1,(t,v)=>{
    const s=22*t-11;
    return [...at(s,bridgeDeck(s)-.035,3.55*(v-.5)),s*.46,v,tint(1,.48)];
  });
  // A continuous weathered vault, with recessed joints and broad irregular
  // coping slabs. Both faces terminate on the same single intrados curve.
  const bottom=s=>Math.abs(s)<7.65 ? soffit(s) : 28.86;
  mesh.grid(220,18,(t,v)=>{
    const s=22*t-11;
    return [...at(s,bottom(s)+.046*fracture(s,v*4),3.68*(v-.5)),s*.45,v*2,tint(2,.5)];
  });
  for (const side of [-1,1]) {
    mesh.grid(220,24,(t,v)=>{
      const s=22*t-11;
      const y=lerp(bottom(s),bridgeDeck(s)-.044,v);
      const chip=.13*fracture(s*2,y*3);
      return [...at(s,y,side*(1.84+chip)),s*.46,y*.53,tint(1,.87)];
    });
    for (let i=0;i<23;i++) mesh.block((x,y,z)=>{
      const s=-11+22*(i+.995*x)/23;
      const rise=.115*(1-smoothstep(8,11,Math.abs(s)));
      return at(s,bridgeDeck(s)-.075+(.075+rise)*y,side*(1.69+.20*z));
    },tint(i,1.03),i,.073);
  }
  for (let i=0;i<39;i++) for (let j=0;j<3;j++) {
    mesh.block((x,y,z)=>{
      const s=-11+22*(i+x)/39;
      return at(s,bridgeDeck(s)-.17*(1-y),-1.84+3.68*(j+z)/3);
    },tint(i*3+j,1.15),i+j,.027);
  }
  return mesh.geometry();
}

function jetty() {
  const mesh=new Surface();
  const {x,z,width,length,y}=DOCK;
  const tint=i=>{
    const c=.65+.48*hash2(i,49);
    return [c,c*1.04,c*1.08];
  };
  for (let i=0;i<54;i++) {
    const offset=.042*(hash2(i,14)-.5);
    mesh.block((a,b,c)=>[x+(a-.5)*width+offset,y-.11+b*.11+.009*Math.sin(a*5+i*7),
      z-length*(i+.95*c)/54+offset*(a-.5)],tint(i),i,.024,true);
  }
  for (const sign of [-1,1]) {
    mesh.block((a,b,c)=>[x+sign*.91+.16*c,y-.34+b*.24,z-length*a],tint(sign),8,.012,true);
    for (let i=0;i<5;i++) {
      const px=x+sign*1.13,pz=z-.46-i*2.49;
      mesh.grid(14,4,(u,v)=>{
        const angle=u*Math.PI*2,r=.125+.009*Math.sin(5*angle+i);
        return [px+r*Math.cos(angle),26+v*(3.19+.12*hash2(sign,i)),pz+r*Math.sin(angle),v,3*u,tint(i)];
      });
      mesh.grid(14,1,(u,v)=>[px+.13*v*Math.cos(6.283*u),29.19+.12*hash2(sign,i),
        pz+.13*v*Math.sin(6.283*u),v,u,tint(i)]);
    }
  }
  return mesh.geometry();
}

export function landmarks(group,maps,season) {
  const stone=mineralMaterial(maps,season);
  addMesh(group,'BluestoneArch',bridge(),stone);
  addMesh(group,'TimberPier',jetty(),mineralMaterial(maps,season,true));
  addMesh(group,'BedrockInterior',interior(),stone);
  addMesh(group,'WaterfallCliff',escarpment(),stone);
}
