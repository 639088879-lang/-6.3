import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';

const TAU = Math.PI * 2;
const vec = (x,y,z) => new T.V(x,y,z);
const offset = (p,a,r,h) => vec(p.x + Math.cos(a)*r, p.y+h, p.z + Math.sin(a)*r);

// Each template is a single indexed mesh. The atlas lets bark, fine
// branchlets and fruit share one PBR material and one instanced draw.
class Plant {
  constructor(seed) {
    this.seed = seed;
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.indices = [];
  }

  random() {
    this.seed = (Math.imul(this.seed,1664525)+1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  vertex(p,n,tile,u,v) {
    this.positions.push(p.x,p.y,p.z);
    this.normals.push(n.x,n.y,n.z);
    const inset = tile === 0 || tile === 4 ? .012 : .015;
    this.uvs.push((tile%4 + inset + u*(1-2*inset))*.25,
      (3 - Math.floor(tile/4) + inset + v*(1-2*inset))*.25);
  }

  // Follow the limb centreline with fluted cross sections. The first
  // ring flares into buttresses and successive rings follow the local tangent.
  limb(points,radii,sides,tile=0) {
    let axis = vec(1,0,0);
    for (let i=0; i<points.length; i++) {
      const tangent = points[Math.min(i+1,points.length-1)].clone()
        .sub(points[Math.max(0,i-1)]).normalize();
      if (Math.abs(axis.dot(tangent))>.97) axis = vec(0,0,1);
      const cross = vec().crossVectors(tangent,axis).normalize();
      axis = vec().crossVectors(cross,tangent).normalize();
      const start = this.positions.length/3;
      for (let j=0; j<=sides; j++) {
        const a = TAU*j/sides;
        const normal = axis.clone().multiplyScalar(Math.cos(a)).addScaledVector(cross,Math.sin(a));
        const r = radii[i]*(tile===4 ? 1 : 1+.10*Math.cos(5*a+i*.54)+.05*Math.sin(3*a-i*.2));
        const v = tile===4 ? (i%2) : i/(points.length-1);
        this.vertex(points[i].clone().addScaledVector(normal,r),normal,tile,j/sides,v);
        if (!i || !j) continue;
        const k = start+j, prev = k-sides-1;
        this.indices.push(prev-1,prev,k, prev-1,k,k-1);
      }
    }
  }

  // A leaf spray grows out from a twig. Tilt and a soft upward normal
  // give depth and even skylight on the underside of a crown.
  spray(p,a,w,h,tilt,tile) {
    const i = this.positions.length/3;
    const top = offset(p,a,Math.sin(tilt)*h,Math.cos(tilt)*h);
    for (const [base,v] of [[p,0],[top,1]]) for (const side of [-1,1]) {
      const point = offset(base,a+Math.PI/2,side*w/2,0);
      const normal = vec(Math.cos(a+side*.64)*.52,.72+.18*v,Math.sin(a+side*.64)*.52).normalize();
      this.vertex(point,normal,tile,(side+1)*.5,v);
    }
    this.indices.push(i,i+1,i+2, i+2,i+1,i+3);
  }

  tree(kind,near) {
    const old = kind === 'ancient', fruit = kind === 'orchard';
    const crown = fruit ? .24 : old ? .29 : .39;
    const foot = vec(0,-.045,0);
    const fork = vec(.035,crown,.022);
    const r = old ? .047 : fruit ? .032 : .024;
    if (!near) {
      this.limb([foot,vec(-.012,crown*.55,.012),fork,vec(.06,.68,-.02)],
        [r*1.45,r,r*.76,r*.22],5);
      for (let j=0;j<8;j++) {
        const a = j*2.4;
        const end = offset(fork,a,.26+.08*this.random(),.12+.17*this.random());
        if (j%2===0) this.limb([fork,end],[r*.54,.004],3);
        this.spray(end,a,.5,.34,.46,fruit ? 3 : 14);
        this.spray(end,a+1.58,.44,.32,.28,fruit ? 3 : 14);
      }
      for (let j=0;j<3;j++) this.spray(vec(0,.53,0),j*2.09,.66,.48,.3,fruit ? 3 : 14);
      return;
    }
    this.limb([foot,vec(0,.024,0),vec(-.016,crown*.38,.012),vec(.014,crown*.75,-.011),
      fork,vec(.017,crown+.18,.056),vec(-.047,crown+.33,.075),vec(-.08,.86,.03)],
      [r*2.45,r*1.55,r*1.19,r*1.03,r,.69*r,.45*r,.15*r],old ? 15 : 9);
    if (old) for (let j=0;j<9;j++) {
      const a=j*2.4;
      this.limb([vec(0,.105,0),offset(foot,a,.084,.072),offset(foot,a+.24,.19,.024)],
        [.024,.032,.005],7);
    }
    const arms = old ? 15 : fruit ? 8 : 10;
    for (let j=0; j<arms; j++) {
      const a = j*2.4 + this.random()*.51;
      const t = j/arms;
      const base = t<.5 ? fork : vec(.017,crown+.18,.056);
      const lateral = (.26+.09*this.random())*(1-.52*t);
      const climb = .08 + .21*t + .06*this.random();
      const elbow = offset(base,a+.24,lateral*.44,climb*.37);
      const end = offset(base,a,lateral,climb);
      this.limb([base,elbow,offset(base,a-.1,lateral*.74,climb*.61),end],
        [r*.73,r*.55,r*.36,r*.19],old ? 8 : 5);
      for (let k=-1;k<=1;k++) {
        const yaw = a+k*1.02;
        const tip = offset(end,yaw,.055+.068*this.random(),.055+.073*this.random());
        this.limb([end,offset(end,yaw+.31,.048,.032),tip],[r*.24,r*.13,.0015],4);
        for (let m=0;m<(old ? 7 : 4);m++) {
          const angle = yaw+m*2.4;
          const tile = fruit ? 3 : (m===0 ? 14 : 1+(m%2));
          this.spray(m ? tip : end,angle,.21+.12*this.random(),.17+.10*this.random(),
            .28+this.random()*1.44,tile);
        }
      }
    }
  }

  bamboo(near) {
    for (let j=0;j<(near ? 8 : 5);j++) {
      const a = j*2.4, h = .72+.30*this.random();
      const root = offset(vec(0,-.05,0),a,.27*this.random(),0);
      const point = t => offset(root,a,.14*t*t+.04*t,h*t);
      const steps = near ? 18 : 4;
      const points = [], radii = [];
      for (let k=0;k<=steps;k++) {
        const t=k/steps;
        points.push(point(t));
        radii.push((near ? .009 : .013)*(1-.75*t)*(k%2 ? .94 : 1.04));
      }
      this.limb(points,radii,near ? 5 : 3,4);
      for (let k=0;k<(near ? 13 : 5);k++) {
        const yaw = a+k*2.4, p = point(.35+.63*this.random());
        const end = offset(p,yaw,.13,.06);
        if (near) this.limb([p,end],[.0026,.0007],3,4);
        this.spray(near ? end : p,yaw,near ? .29 : .51,near ? .16 : .25,.85+this.random()*.85,5);
      }
    }
  }

  finish() {
    const geometry = new T.k();
    geometry.setAttribute('position',new T.F(this.positions,3));
    geometry.setAttribute('normal',new T.F(this.normals,3));
    geometry.setAttribute('uv',new T.F(this.uvs,2));
    geometry.setIndex(this.indices);
    geometry.computeBoundingSphere();
    return geometry;
  }
}

export function woodlandGeometry(kind,level,variant) {
  const plant = new Plant(7123 + variant*385);
  const near = level===0;
  if (level===2) {
    // The far batch remaps tile zero to the species' silhouette per instance.
    for (let i=0;i<2;i++) plant.spray(vec(0,0,0),i*Math.PI/2,1,1,0,0);
    // A slanted crown keeps the silhouette visible from the mountain above.
    plant.spray(vec(-.44,.56,0),0,.88,.94,1.29,0);
  } else if (kind==='meadow') {
    for (let i=0;i<(near ? 5 : 3);i++) {
      const a = i*2.4;
      plant.spray(offset(vec(0,-.08,0),a,.14,0),a,.87,.80+.24*plant.random(),.19,
        near ? (variant && i===0 ? 7 : 6) : 12);
    }
  } else if (kind==='bamboo') plant.bamboo(near);
  else plant.tree(kind,near);
  return plant.finish();
}
