// Indexed batches in world metres. Shared vertices soften the chipped arrises,
// while the faces retain independent UV directions for the stone scans.
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { hash2 } from './noise.js?v=20261228-14';

export class Surface {
  p=[]; uv=[]; color=[]; indices=[];
  grid(nx,ny,point,omit=null,flip=false) {
    const start=this.p.length/3;
    for (let j=0;j<=ny;j++) for (let i=0;i<=nx;i++) {
      const [x,y,z,u,v,tint]=point(i/nx,j/ny,i,j);
      this.p.push(x,y,z);
      this.uv.push(u,v);
      this.color.push(...tint);
      if (!i || !j || omit?.(i-1,j-1)) continue;
      const d=start+j*(nx+1)+i, a=d-nx-2,b=a+1,c=d-1;
      if (flip) this.indices.push(a,c,b,b,c,d);
      else this.indices.push(a,b,c,b,d,c);
    }
  }

  // A hexahedron in a curvilinear frame. The inner and outer edge rings
  // are shared across face bevels in parameter space, including voussoirs.
  block(point,tint,seed,bevel=.045,wood=false) {
    const stops=[0,bevel,1-bevel,1];
    for (let axis=0;axis<3;axis++) for (const side of [0,1]) {
      this.grid(3,3,(u,v,i,j)=>{
        const q=[];
        q[axis]=side;
        q[(axis+1)%3]=stops[i]; q[(axis+2)%3]=stops[j];
        const n=q.filter(t=>t===0 || t===1).length;
        const chip=bevel*(.45+.36*hash2(seed,q[0]+3*q[1]+7*q[2]));
        const [x,y,z]=point(...q.map(t=>n<2?t:t===0?chip:t===1?1-chip:t));
        const grain=wood?[q[0],q[2]+q[1]*.15]:[(axis===0?z:x)*.61+seed,(axis===1?z:y)*.58];
        return [x,y,z,...grain,tint.map(c=>c*(1-.082*(n-1)))];
      },null,!side);
    }
  }

  geometry() {
    const g=new T.k();
    g.setAttribute('position',new T.F(this.p,3));
    g.setAttribute('uv',new T.F(this.uv,2));
    g.setAttribute('color',new T.F(this.color,3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

export function addMesh(group,name,geometry,material,shadow=true) {
  const mesh=new T.M(geometry,material);
  mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=shadow;
  group.add(mesh);
  return mesh;
}
