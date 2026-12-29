import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { hash2, valueNoise } from './noise.js?v=20261228-13';
import { DOCK, LAKE, lakeMargin, riverAt, waterLevel, intersectsChannel } from './hydrology.js?v=20261228-13';
import { sampleTerrainHeight } from './height.js?v=20261228-13';
import { Surface } from './riparian-mesh.js?v=20261228-13';
import { mineralMaterial } from './river-landmarks.js?v=20261228-13';
import { sceneLighting } from './atmosphere.js?v=20261228-13';

function reedClump() {
  const mesh=new Surface();
  for (let i=0;i<5;i++) {
    const angle=i*2.4,h=1.16+.83*hash2(i,6);
    const c=Math.cos(angle),s=Math.sin(angle),r=.23*hash2(i,2);
    const stem=t=>r+.19*t*t;
    mesh.grid(4,3,(u,v)=>{
      const rad=.013*(1-.61*v);
      return [c*stem(v)+rad*Math.sin(u*6.283),h*v,s*stem(v)+rad*Math.cos(u*6.283),
        u,v,[.18,.22,.052]];
    });
    for (let j=0;j<5;j++) {
      const a=angle+j*2.27,dx=Math.cos(a),dz=Math.sin(a),start=.22+.14*j;
      mesh.grid(1,4,(u,v)=>{
        const d=v*(.52-.046*j),w=(u-.5)*.048*(1-v*v);
        return [c*stem(start)+d*dx-w*dz,h*start+d*(1.32-v*1.54),s*stem(start)+d*dz+w*dx,
          u,v,[.125+.08*v,.215+.05*v,.037]];
      });
    }
    if (i%3) for (let j=0;j<3;j++) {
      mesh.grid(4,5,(u,v)=>{
        const radius=.028*Math.sin((v+.04)*3.03);
        return [c*(stem(1)+.085*v)+radius*Math.cos(6.283*u),h+.244*v,
          s*stem(1)+radius*Math.sin(6.283*u)+.045*(j-1)*v,u,v,[.41,.311,.173]];
      });
    }
  }
  return mesh.geometry();
}

function reedMaterial(season,time) {
  const mat=new T.x({side:T.X,vertexColors:true,roughness:.84});
  mat.onBeforeCompile=shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,{seasonIndex:season.seasonIndex,seconds:time,snow:season.snow});
    shader.vertexShader='uniform float seconds;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=.024*position.y*position.y*sin(dot(instanceMatrix[3].xz,vec2(.44,.12))-seconds*2.);
    `);
    shader.fragmentShader='uniform float seasonIndex,snow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb*=mix(vec3(.73,1.,.82),vec3(1.74,1.12,1.3),step(1.5,seasonIndex));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.75,.78),snow*.39);
    `);
  };
  return mat;
}

function instance(mesh,x,y,z,w,h,d,angle,tint) {
  if (mesh.count>=mesh.instanceMatrix.count) return;
  const a=Math.cos(angle),b=Math.sin(angle);
  const m=new T.e().set(w*a,0,-d*b,x, 0,h,0,y, w*b,0,d*a,z, 0,0,0,1);
  mesh.setMatrixAt(mesh.count,m);
  mesh.setColorAt(mesh.count++,new T.C(...tint));
}

export class BankLife {
  constructor(group,maps,season,time) {
    const stone=new T.c(1,8,5);
    const p=stone.attributes.position;
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i),z=p.getZ(i);
      p.setXYZ(i,x*(1+.11*z),p.getY(i)*(.94+.12*x),z*(.89+.15*x));
    }
    stone.computeVertexNormals();
    const material=mineralMaterial(maps,season);
    material.vertexColors=false;
    this.pebbles=new T.I(stone,material,1700);
    this.reeds=new T.I(reedClump(),reedMaterial(season,time),336);
    this.pebbles.name='WaterWornGravel';
    this.reeds.name='LakesideReeds';
    for (const mesh of [this.pebbles,this.reeds]) {
      mesh.setColorAt(0,new T.C());
      mesh.count=0;
      mesh.receiveShadow=true;
      group.add(mesh);
    }
  }

  update({x,z,overview},quality) {
    const key=[Math.floor(x/7),Math.floor(z/7),quality.id,overview].join();
    if (key===this.key) return;
    this.key=key;
    const nearLake=x<68 && z< -212 && Math.abs(lakeMargin(x,z)-18)<119;
    const river=intersectsChannel(x,z,36);
    const {pebbles,reeds}=this;
    pebbles.visible=!overview && (nearLake || river);
    reeds.visible=!overview && nearLake;
    pebbles.count=reeds.count=0;
    if (!pebbles.visible) return;
    const low=quality.id==='low';
    // Stable world cells. Only the narrow belt near a moving observer
    // requires individual rounded stones and folded reed leaves.
    const radius=low?12:18;
    for (let i=Math.floor(x)-radius;i<x+radius;i++) for (let j=Math.floor(z)-radius;j<z+radius;j++) {
      const a=i+hash2(i,j),b=j+hash2(j,i);
      if (low && hash2(i+4,j)<.38 || (a-x)**2+(b-z)**2>radius*radius) continue;
      const lake=nearLake && a< -270;
      const r=lake ? null : riverAt(a,b);
      if (!nearLake && (!r || r.d>6)) continue;
      const y=sampleTerrainHeight(a,b),depth=(lake ? LAKE : waterLevel(a,b,r))-y;
      if (depth<-.34 || depth>.85) continue;
      const count=1+Math.floor(5*valueNoise(a*.36,b*.43));
      for (let k=0;k<count;k++) {
        const px=a+.52*(hash2(i+k,j)-.5),pz=b+.52*(hash2(j-k,i)-.5);
        const width=.038+.122*hash2(i+15,j+k)**2;
        const light=.46+.89*hash2(j+31,i+k);
        instance(pebbles,px,sampleTerrainHeight(px,pz),pz,width,width*.59,width*.75,
          6.28*hash2(i-64,j+k),[light,light*(.82+.17*hash2(i,j)),light*.79]);
      }
    }
    if (nearLake) {
      const radius=low?30:48,spacing=low?2:1.48;
      for (let i=Math.floor((x-radius)/spacing);i<(x+radius)/spacing;i++) for (let j=Math.floor((z-radius)/spacing);j<(z+radius)/spacing;j++) {
        const a=(i+hash2(i,j)*.8)*spacing,b=(j+hash2(j,i)*.8)*spacing;
        if (Math.abs(a-DOCK.x)<4 || valueNoise(a*.071,b*.084)<.45 || Math.abs(lakeMargin(a,b)-18)>9) continue;
        const y=sampleTerrainHeight(a,b);
        if (y<LAKE-.34 || y>LAKE+.26) continue;
        const size=.68+.51*hash2(i+14,j);
        const tone=.76+.38*hash2(i,j);
        instance(reeds,a,y-.16,b,size,size,size,hash2(i,j)*6.283,[tone,tone,tone]);
      }
    }
    for (const mesh of [pebbles,reeds]) if (mesh.count) {
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
  }
}
