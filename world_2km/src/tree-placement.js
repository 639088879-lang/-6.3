import { clamp, hash2 } from './noise.js?v=20270101-20';
import { EYE_HEIGHT, WALK_LIMIT } from './config.js?v=20270101-20';

// [x,z,radius,height] in the wood primitive's local metres. Keep the
// low trunk and first forks only. A high crown does not block the path.
const sections = {
  poplar:[[0,.025,.52,.31],[0,0,.37,.72],[0,-.02,.36,1.35],[.02,-.01,.34,2.1]],
  orchid:[[0,0,.10,.15],[-.01,0,.083,.8],[-.02,0,.076,1.45]],
  fir:[[0,0,.15,.2],[0,0,.14,.55],[0,0,.13,.85]],
  elder:[[0,-.31,1.07,.28],[.10,-.52,.93,.74],[-.28,-.76,.49,1.25],[.83,-.21,.52,1.3]],
};

export function treePlacement({x,z,kind,edge=0},detail=true) {
  const seed = hash2(x,z), type=hash2(x+3,z-74);
  const model=kind==='ancient' ? 'elder' : kind==='conifer' ? 'fir' :
    kind==='solitary' || type<.68 ? 'poplar' : 'orchid';
  // Slender, pale-barked forms use the poplar scaffold with a tighter crown.
  const birch=kind==='deciduous' && type<.32;
  const form={model,birch,stems:[]};
  if (!detail) return form;
  const yaw=6.283*hash2(x-6,z+51);
  const mature=model==='elder' ? (x>0?1.37:1.18) : model==='fir' ? 2.04+.83*seed :
    model==='orchid' ? 1.23+.42*seed : kind==='solitary' ? .96 : .63+.29*seed;
  const sy=mature*(1-.24*edge*hash2(x+60,z));
  const width=kind==='solitary' ? 1.39 : birch ? .72+.10*hash2(x+55,z) : model==='elder' ? 1.1 :
    model==='fir' ? .51 : model==='orchid' ? .86 : 1;
  const sx=sy*width*(.91+.17*hash2(z,x));
  form.stems.push({x,z,yaw,sx,sy,lean:(hash2(x,z-90)-.5)*(model==='fir'?.06:.13)});
  return form;
}

export function rootSink(model,slope) {
  if (model==='elder') return .48;
  if (model==='fir') return .16+.2*slope;
  return model==='poplar' ? .16+.32*slope : .055+.14*slope;
}

export function trunkCircles(root) {
  const circles=[];
  const {model,stems}=treePlacement(root);
  for (const stem of stems) {
    const a=Math.cos(stem.yaw),b=Math.sin(stem.yaw);
    // Account for the buried root and allow for the near plane at eye height.
    const top=EYE_HEIGHT+(model==='elder' ? .65 : .41);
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
  const free=(px,pz)=>Math.max(Math.abs(px),Math.abs(pz))<=WALK_LIMIT &&
    circles.every(c=>(px-c.x)**2+(pz-c.z)**2 >= (c.r+radius)**2);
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
  // An outward push at the boundary can be just as invalid as an
  // overlapping root. Search in bounds instead of snapping into the trunk.
  if (!free(x,z)) {
    search: for (let r=.1;r<=4;r+=.1) for (let i=0;i<32;i++) {
      const px=startX+r*Math.cos(i*Math.PI/16),pz=startZ+r*Math.sin(i*Math.PI/16);
      if (free(px,pz)) { x=px; z=pz; break search; }
    }
  }
  for (let i=0;i<6;i++) {
    // Clip each displacement before sweeping, including the new tangent
    // after an impact. Clipping only the final point can cross a trunk.
    dx=clamp(x+dx,-WALK_LIMIT,WALK_LIMIT)-x;
    dz=clamp(z+dz,-WALK_LIMIT,WALK_LIMIT)-z;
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
