import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { hash2, valueNoise } from './noise.js?v=20270102-21';
import { LAKE, clearOutlet, lakeMargin, riverAt, waterLevel, intersectsChannel } from './hydrology.js?v=20270102-21';
import { sampleTerrainHeight } from './height.js?v=20270102-21';
import { mineralMaterial } from './river-landmarks.js?v=20270102-21';
function instance(mesh,x,y,z,w,h,d,angle,tint) {
  if (mesh.count>=mesh.instanceMatrix.count) return;
  const a=Math.cos(angle),b=Math.sin(angle);
  const m=new T.e().set(w*a,0,-d*b,x, 0,h,0,y, w*b,0,d*a,z, 0,0,0,1);
  mesh.setMatrixAt(mesh.count,m);
  mesh.setColorAt(mesh.count++,new T.C(...tint));
}

export class BankLife {
  constructor(group,maps,season) {
    const stone=new T.c(1,10,7);
    const p=stone.attributes.position;
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i),z=p.getZ(i);
      p.setXYZ(i,x*(1+.11*z),p.getY(i)*(.94+.12*x),z*(.89+.15*x));
    }
    stone.computeVertexNormals();
    const material=mineralMaterial(maps,season);
    material.vertexColors=false;
    this.pebbles=new T.I(stone,material,1700);
    this.pebbles.name='WaterWornGravel';
    this.pebbles.setColorAt(0,new T.C());
    this.pebbles.count=0;
    this.pebbles.receiveShadow=true;
    group.add(this.pebbles);
  }

  update({x,z,overview},quality) {
    const key=[Math.floor(x/7),Math.floor(z/7),quality.id,overview].join();
    if (key===this.key) return;
    this.key=key;
    const nearLake=Math.abs(lakeMargin(x,z))<54;
    const river=intersectsChannel(x,z,36);
    const {pebbles}=this;
    pebbles.visible=!overview && (nearLake || river);
    pebbles.count=0;
    if (!pebbles.visible) return;
    const low=quality.id==='low';
    // Stable world cells. Only the narrow belt near a moving observer
    // requires individual rounded stones.
    const radius=low?12:18;
    for (let i=Math.floor(x)-radius;i<x+radius;i++) for (let j=Math.floor(z)-radius;j<z+radius;j++) {
      const a=i+hash2(i,j),b=j+hash2(j,i);
      if (low && hash2(i+4,j)<.38 || (a-x)**2+(b-z)**2>radius*radius) continue;
      const lake=nearLake && lakeMargin(a,b)>-2;
      const r=lake ? null : riverAt(a,b);
      if (!lake && (!r || r.d>8)) continue;
      const y=sampleTerrainHeight(a,b),depth=(lake ? LAKE : waterLevel(a,b,r))-y;
      if (depth<-.34 || depth>.85) continue;
      const count=1+Math.floor(5*valueNoise(a*.36,b*.43));
      for (let k=0;k<count;k++) {
        const px=a+.52*(hash2(i+k,j)-.5),pz=b+.52*(hash2(j-k,i)-.5);
        const width=.038+.122*hash2(i+15,j+k)**2;
        if (!clearOutlet(px,pz,1.15*width)) continue;
        const light=.46+.89*hash2(j+31,i+k);
        instance(pebbles,px,sampleTerrainHeight(px,pz),pz,width,width*.59,width*.75,
          6.28*hash2(i-64,j+k),[light,light*(.82+.17*hash2(i,j)),light*.79]);
      }
    }
    if (pebbles.count) {
      pebbles.instanceMatrix.needsUpdate=pebbles.instanceColor.needsUpdate=true;
      pebbles.computeBoundingSphere();
    }
  }
}
