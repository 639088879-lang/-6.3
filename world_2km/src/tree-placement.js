import { hash2 } from './noise.js?v=20261228-10';
import { EYE_HEIGHT } from './config.js?v=20261228-10';

// [x,z,radius,height] in the wood primitive's local metres. Keep the
// low trunk and first forks only. A high crown does not block the path.
const sections = {
  poplar:[[0,.025,.52,.31],[0,0,.37,.72],[0,-.02,.36,1.35],[.02,-.01,.34,2.1]],
  orchid:[[0,0,.10,.15],[-.01,0,.083,.8],[-.02,0,.076,1.45]],
  orange:[[0,0,.11,.13],[-.01,0,.085,.73],[-.02,0,.09,1.32]],
  bamboo:[[0,0,.071,.16],[0,0,.072,1.04],[0,0,.07,1.9],[0,0,.068,2.6]],
  elder:[[0,-.31,1.07,.28],[.10,-.52,.93,.74],[-.28,-.76,.49,1.25],[.83,-.21,.52,1.3]],
};

export function treePlacement({x,z,kind},detail=true) {
  const seed = hash2(x,z), type=hash2(x+3,z-74);
  const model = kind==='ancient' ? 'elder' : kind==='bamboo' ? 'bamboo' :
    kind==='orchard' ? 'orange' : type<.69 ? 'poplar' : 'orchid';
  const form={model,stems:[]};
  if (!detail) return form;
  const {stems}=form;
  const yaw=6.283*hash2(x-6,z+51);
  const sy = model==='elder' ? (x>0?1.37:1.18) : model==='poplar' ? .64+.30*seed :
    model==='orchid' ? 1.23+.42*seed : model==='orange' ? 1.12+.31*seed : .73+.25*seed;
  const sx=sy*(model==='elder'?1.1:model==='orchid'?.86:1)*(.91+.17*hash2(z,x));
  const base={x,z,yaw,sx,sy,lean:(hash2(x,z-90)-.5)*.13};
  if (model==='bamboo') {
    const count=5+Math.floor(type*5);
    for (let i=0;i<count;i++) {
      const theta=yaw+i*2.39996, r=(1.24+.58*hash2(z+17,x))*Math.sqrt(i/count);
      const k=.81+.37*hash2(x+i,z-7);
      stems.push({x:x+r*Math.cos(theta),z:z+r*Math.sin(theta),yaw:theta+hash2(x,z+i)*1.9,
        sy:sy*k,sx:sx*(.94+k*.16),lean:(hash2(z,x+i)-.7)*.11});
    }
  } else stems.push(base);
  return form;
}

export function rootSink(model,slope) {
  if (model==='elder') return .48;
  if (model==='bamboo') return .13;
  return model==='poplar' ? .16+.32*slope : .055+.14*slope;
}

export function trunkCircles(root) {
  const circles=[];
  const {model,stems}=treePlacement(root);
  for (const stem of stems) {
    const a=Math.cos(stem.yaw),b=Math.sin(stem.yaw);
    // Account for the buried root and allow for the near plane at eye height.
    const top=EYE_HEIGHT+(model==='elder' ? .65 : model==='bamboo' ? .25 : .41);
    for (const [u,v,r,h] of sections[model]) {
      // Section offsets follow the same yaw and shear as the GPU matrix.
      const y=h*stem.sy;
      if (y>top) continue;
      const offset=u*stem.sx+stem.lean*y;
      circles.push({x:stem.x+a*offset-b*v*stem.sx,z:stem.z+b*offset+a*v*stem.sx,r:r*stem.sx+.055});
    }
  }
  return circles;
}

// Sweep the player's disc to the first impact, then retain only the tangent
// part of the untravelled displacement. This also handles the 20x debug speed.
export function slide(x,z,dx,dz,circles,radius=.32) {
  const skin=.002;
  const free=(px,pz)=>circles.every(c=>(px-c.x)**2+(pz-c.z)**2 >= (c.r+radius)**2);
  const startX=x, startZ=z;
  // Resolve a landing inside a trunk when leaving free flight.
  for (let pass=0;pass<12;pass++) {
    let moved=false;
    for (const c of circles) {
      const a=x-c.x,b=z-c.z,r=c.r+radius;
      if (a*a+b*b>=r*r) continue;
      const length=Math.hypot(a,b);
      x=c.x+(length?a/length:1)*(r+skin);
      z=c.z+(length?b/length:0)*(r+skin);
      moved=true;
    }
    if (!moved) break;
  }
  // In dense overlapping culms, opposing projections can oscillate. On
  // landing only, find the first free ring around the requested position.
  if (!free(x,z)) {
    search: for (let r=.1;r<=4;r+=.1) for (let i=0;i<32;i++) {
      const px=startX+r*Math.cos(i*Math.PI/16),pz=startZ+r*Math.sin(i*Math.PI/16);
      if (free(px,pz)) { x=px; z=pz; break search; }
    }
  }
  for (let i=0;i<6;i++) {
    const speed2=dx*dx+dz*dz;
    if (speed2<1e-10) break;
    let time=1,hit;
    for (const c of circles) {
      const a=x-c.x,b=z-c.z,r=radius+c.r;
      const dot=a*dx+b*dz;
      if (dot>=0) continue;
      const det=dot*dot-speed2*(a*a+b*b-r*r);
      if (det<=0) continue;
      const t=Math.max(0,(-dot-Math.sqrt(det))/speed2);
      if (t<time) {time=t; hit=c;}
    }
    x+=dx*time; z+=dz*time;
    if (!hit) break;
    const length=Math.hypot(x-hit.x,z-hit.z)||1;
    const nx=(x-hit.x)/length,nz=(z-hit.z)/length;
    const into=Math.min(0,dx*nx+dz*nz);
    dx=(dx-into*nx)*(1-time); dz=(dz-into*nz)*(1-time);
    if (free(x+skin*nx,z+skin*nz)) { x+=skin*nx; z+=skin*nz; }
  }
  return {x,z};
}
