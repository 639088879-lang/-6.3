import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { bridgePoint, bridgeDeck, soffit, DOCK, POOL, cavePoint, caveLength, caveWidth, caveHeight, fissures, gorgeRocks } from './hydrology.js?v=20261228-13';
import { ledgeHeight } from './water-contact.js?v=20261228-13';
import { fbm, hash2, lerp, smoothstep } from './noise.js?v=20261228-13';
import { sceneLighting } from './atmosphere.js?v=20261228-13';
import { Surface, addMesh } from './riparian-mesh.js?v=20261228-13';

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
          diffuseColor.rgb=vec3(.32,.227,.152)*fiber*mix(.64,1.,smoothstep(28.36,29.1,wp.y));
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
  // Continuous mortar core and the intrados of a single elliptical vault.
  const lower=s=>Math.abs(s)<4.8 ? soffit(s) : 28.7;
  mesh.grid(100,3,(t,v)=>{
    const s=22*t-11;
    return [...at(s,lower(s)-.008,3.53*(v-.5)),s*.48,v*2,tint(2,.43)];
  });
  for (const side of [-1,1]) {
    mesh.grid(100,2,(t,v)=>{
      const s=22*t-11;
      return [...at(s,lerp(lower(s),bridgeDeck(s)-.12,v),side*1.75),s*.46,v,tint(1,.45)];
    });
    // Staggered, cut spandrel courses between the ring stones and the coping.
    for (let row=0;row<10;row++) for (let j=0;j<=26;j++) {
      const a=Math.max(-11,-11+(j-(row%2)*.5)*.85);
      const b=Math.min(11,a+.837-(row%2 && !j?.425:0));
      const base=28.67+.338*row;
      if (a>=b || base>bridgeDeck((a+b)/2)-.16 || base+.33<lower((a+b)/2)+.23) continue;
      mesh.block((x,y,z)=>{
        const s=lerp(a,b,x);
        const top=Math.min(base+.33,bridgeDeck(s)-.146);
        const bottom=Math.max(base,lower(s)+.19);
        return at(s,lerp(Math.min(bottom,top-.015),Math.max(top,bottom),y),side*(1.71+.115*z));
      },tint(j+row*13),row+j);
    }
    for (let i=0;i<33;i++) {
      mesh.block((x,y,z)=>{
        const angle=(i+x*.988)*Math.PI/33;
        const bevel=.39*y;
        return at((4.8+bevel)*Math.cos(angle),29.32+(2.14+bevel)*Math.sin(angle),side*(1.69+.213*z));
      },tint(i,.87),i);
    }
    for (let i=0;i<27;i++) mesh.block((x,y,z)=>{
      const s=-11+22*(i+.987*x)/27;
      const rise=.14+.29*(1-smoothstep(7,11,Math.abs(s)));
      return at(s,bridgeDeck(s)-.06+rise*y,side*(1.64+.27*z));
    },tint(i,1.13),i);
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
  for (let i=0;i<92;i++) {
    const offset=.042*(hash2(i,14)-.5);
    mesh.block((a,b,c)=>[x+(a-.5)*width+offset,y-.11+b*.11+.009*Math.sin(a*5+i*7),
      z-length*(i+.95*c)/92+offset*(a-.5)],tint(i),i,.024,true);
  }
  for (const sign of [-1,1]) {
    mesh.block((a,b,c)=>[x+sign*.91+.16*c,y-.34+b*.24,z-length*a],tint(sign),8,.012,true);
    for (let i=0;i<8;i++) {
      const px=x+sign*1.13,pz=z-.46-i*2.55;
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

function cavern() {
  const mesh=new Surface();
  const rows=Math.ceil(caveLength*2), cols=28;
  const crack=(i,j)=>i>=13 && i<=14 && fissures.some(s=>Math.abs((j+.5)*caveLength/rows-s)<1.82);
  // A double shell with actual through-slots. Keep the entrance and floor
  // open, join the slot edges and cap the chamber behind its last turn.
  function wall(i,j,outside) {
    const s=j/rows*caveLength,angle=Math.PI*(i/cols-.5);
    const seam=fbm(Math.sin(angle)*4+s*.13,s*.54,3)-.5;
    const relief=.31*Math.sin(s*2+angle*4)+.44*seam;
    const u=Math.sin(angle)*(caveWidth(s)+relief+outside*2.7);
    const [x,z]=cavePoint(s,u);
    const y=POOL-1+Math.pow(Math.max(0,Math.cos(angle)),.62)*(caveHeight(s)+1+relief+outside*2.4);
    const opening=Math.max(...fissures.map(k=>1-smoothstep(1.5,7,Math.abs(s-k))));
    const light=outside ? 1 : .23+.21*opening+.37*(1-smoothstep(0,12,s))+.11*seam;
    return [x,y,z,i*.154,s*.27,[light*.84,light,light*.93]];
  }
  for (const outside of [0,1]) mesh.grid(cols,rows,(_,v,i,j)=>wall(i,j,outside),crack,!outside);
  for (let j=0;j<rows;j++) for (let i=13;i<=14;i++) if (crack(i,j)) {
    for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) if (!crack(i+a,j+b)) {
      mesh.grid(1,1,(u,v)=>wall(i+(a?(a+1)/2:u),j+(b?(b+1)/2:u),v));
    }
  }
  mesh.grid(cols,2,(u,v,i)=>wall(i,0,v));
  mesh.grid(cols,3,(u,v,i)=>{
    const p=wall(i,rows,0);
    p[1]=lerp(POOL-1,p[1],v);
    p[4]=v*2;
    return p;
  });
  // Rock ledge feeding the lip, continued up to the last regular bed row.
  mesh.grid(44,38,(u,v)=>{
    const x=241+18*u,z=260+21.25*v;
    return [x,ledgeHeight(x,z),z,x*.25,z*.25,[.81,.98,.95]];
  });
  for (const side of [241,259]) {
    mesh.grid(21,9,(u,v)=>{
      const z=260+21.25*u;
      return [side,lerp(POOL+4.65,ledgeHeight(side,z),v),z,z*.28,v*3,[.68,.72,.64]];
    });
  }
  mesh.grid(44,19,(u,v)=>{
    const x=241+18*u,edge=POOL+4.6+.86*Math.cos((u-.5)*5);
    const y=lerp(edge,ledgeHeight(x,260),v);
    return [x,y,260+.8*Math.sin(v*Math.PI)*Math.sin(u*19+v*6),x*.21,y*.27,[.79,.88,.8]];
  });
  return mesh.geometry();
}

// Weathered, bedding-plane fractures in overlapping rock masses. Smaller
// stones on the gallery margins stay outside the walkable corridor.
function outcrops() {
  const rock=new Surface();
  function stone(x,y,z,w,h,d,k,light=1) {
    rock.grid(14,10,(u,v)=>{
      const a=u*Math.PI*2,b=(v-.5)*Math.PI;
      const shape=t=>Math.sign(t)*Math.abs(t)**.64;
      const r=shape(Math.cos(b))*(1+.17*Math.sin(3*a+v*4+k)+.1*Math.cos(7*a+k));
      const px=x+w*(shape(Math.cos(a))*r+.16*(v-.5));
      const pz=z+d*(shape(Math.sin(a))*r+.13*(v-.5));
      const py=y+h*(shape(Math.sin(b))+.08*Math.sin(a*4+k)*r);
      return [px,py,pz,(u*3+.12)*w,v*h*.69,[light*.79,light*.88,light*.75]];
    },null,true);
  }
  for (const rock of gorgeRocks) stone(...rock);
  for (let i=0;i<81;i++) {
    const s=6+hash2(i,7)*(caveLength-8);
    const [x,z]=cavePoint(s,(i%2?1:-1)*(caveWidth(s)-.06));
    stone(x,POOL+.23+.008*s,z,.35+.41*hash2(i,2),.29+hash2(i,9),.61,i,.42);
  }
  return rock.geometry();
}

export function landmarks(group,maps,season) {
  const stone=mineralMaterial(maps,season);
  addMesh(group,'BluestoneArch',bridge(),stone);
  addMesh(group,'TimberPier',jetty(),mineralMaterial(maps,season,true));
  addMesh(group,'CaveAndLedge',cavern(),stone);
  addMesh(group,'GorgeRock',outcrops(),stone);
}
