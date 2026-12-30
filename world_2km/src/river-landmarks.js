import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { rockGeometry } from './rocks.js?v=20261230-17';
import { waterfallRockMaterial } from './ground-material.js?v=20261230-17';
import { fallBlocks, bridgePoint, bridgeDeck, soffit } from './hydrology.js?v=20261230-17';
import { interior, escarpment, fracture } from './karst.js?v=20261230-17';
import { hash2, lerp, smoothstep } from './noise.js?v=20261230-17';
import { sceneLighting } from './atmosphere.js?v=20261230-17';
import { Surface, addMesh } from './riparian-mesh.js?v=20261230-17';

// Dark wet seams contrast with the paler worn tops. Reuse the terrain's
// packed roughness maps.
export function mineralMaterial(maps,season) {
  const mat=new T.x({...maps.mountain_rock,side:T.X,vertexColors:true,roughness:1});
  mat.normalScale.setScalar(.71);
  mat.customProgramCacheKey=()=>'wet-stone';
  mat.onBeforeCompile=shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,{frost:season.snow,mossMap:{value:maps.mossy_rock.map}});
    shader.fragmentShader='uniform float frost; uniform sampler2D mossMap;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);
        float up=abs((normalize(vNormal)*mat3(viewMatrix)).y);
        float stain=texture2D(mossMap,wp.xz*.34+wp.y*vec2(.07,.12)).r;
        float damp=1.-smoothstep(.05,.46,stain);
        vec3 moss=texture2D(mossMap,vMapUv*.85).rgb;
        float growth=smoothstep(.63,1.09,damp+.31*up+.15*sin(wp.y*2.6));
        diffuseColor.rgb=mix(diffuseColor.rgb,moss*vec3(.62,.85,.46),growth)*(.97-.31*damp);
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

// Bake the woodland rock variants in world metres into a single PBR
// draw. Reproject each rotated facet at the same scale as the cave.
function outcrops() {
  const batch=new Surface();
  for (const [i,{x,r,front,back,bottom,top}] of fallBlocks.entries()) {
    const source=rockGeometry(i%4,true);
    source.rotateY(i*2.39996);
    source.computeBoundingBox();
    const {min,max}=source.boundingBox;
    const size=max.clone().sub(min);
    const p=source.attributes.position;
    const tint=.71+.25*hash2(i,13);
    for (let j=0;j<p.count;j+=3) {
      const points=[];
      for (let k=j;k<j+3;k++) {
        const q=new T.V().fromBufferAttribute(p,k).sub(min).divide(size);
        points.push(new T.V(x+(2*q.x-1)*r,lerp(bottom,top,q.y),lerp(front,back,q.z)));
      }
      const [a,b,c]=points;
      const n=b.clone().sub(a).cross(c.clone().sub(a));
      const up=Math.abs(n.y)>Math.max(Math.abs(n.x),Math.abs(n.z));
      for (const v of points) {
        batch.indices.push(batch.p.length/3);
        batch.p.push(v.x,v.y,v.z);
        batch.uv.push((!up && Math.abs(n.x)>Math.abs(n.z)?v.z:v.x)*.24,(up?v.z:v.y)*.24);
        batch.color.push(tint,tint,tint);
      }
    }
    source.dispose();
  }
  return batch.geometry();
}

export function landmarks(group,maps,season) {
  const stone=mineralMaterial(maps,season);
  addMesh(group,'BluestoneArch',bridge(),stone);
  addMesh(group,'BedrockInterior',interior(),stone);
  const bedrock=waterfallRockMaterial(maps);
  addMesh(group,'WaterfallBoulders',outcrops(),bedrock);
  addMesh(group,'WaterfallCliff',escarpment(),bedrock);
}
