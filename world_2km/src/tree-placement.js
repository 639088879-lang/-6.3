import { hash2 } from './noise.js?v=20261228-8';
import { EYE_HEIGHT } from './config.js?v=20261228-8';

// World-space scales come from each source's measured trunk and crown bounds.
// Each [x,z,radius,height] approximates a horizontal section of the GLB's
// wood primitive. Low forks of a short fruit tree can be overhead on a tall
// broadleaf. Cull those sections after applying each stem's vertical scale.
export const forms = {
  island1: [5.14,5.7,0, [
    [.03,-.10,.37,.16],[-.10,-.31,.34,.57],[-.02,-.64,.24,1.04],
    [.56,-.72,.18,1.02],[.91,-.77,.19,1.1],[1.12,-1.14,.17,1.4],
    [-.21,.12,.28,1.2],[-.46,-.39,.19,1.42],[-.09,.53,.25,1.65],
    [.08,-1.03,.31,1.58],[-.85,-.73,.24,1.77],[.89,.28,.25,2.13],
  ]],
  island2: [3.56,6.32,3, [
    [.04,-.02,.32,.18],[-.09,.23,.28,.48],[-.21,.37,.25,.69],
    [.12,.49,.24,.77],[-.55,.43,.19,.94],[.25,.76,.18,1.12],
    [-.61,.72,.17,1.36],[-.37,.02,.16,1.18],[.36,.29,.13,1.38],
  ]],
  island3: [2.65,4.32,6, [
    [0,0,.38,.16],[.43,.04,.4,.2],[.35,.46,.31,.23],[.12,-.32,.29,.28],
    [.44,.77,.19,.58],[.77,.08,.24,.7],[.17,-.59,.17,.81],
    [.83,1.06,.31,.87],[1.2,.27,.19,.96],[1.15,-.22,.17,.96],
  ]],
  elder: [20.5,27.6,9, [
    [0,-.31,1.07,.28],[.10,-.52,.93,.74],[-.28,-.76,.49,1.25],[.83,-.21,.52,1.3],
  ]],
  bamboo: [10.9,6.4,12, [[0,0,.058,0],[.15,0,.065,1],[.29,0,.066,1.85],[.39,0,.06,2.4]]],
};

export function treePlacement({x,z,kind},detail=true) {
  const seed = hash2(x,z), type=hash2(x+3,z-74);
  const orchard=kind==='orchard';
  const model = kind==='ancient' ? 'elder' : kind==='bamboo' ? 'bamboo' :
    type < (orchard?.28:.48) ? 'island1' : type < (orchard?.66:.90) ? 'island2' : 'island3';
  const [height,span,slot]=forms[model];
  const yaw=6.283*hash2(x-6,z+51);
  const scale=.81+.37*seed;
  const sy=model==='elder' ? (x>0?1.37:1.18) : model==='bamboo' ? scale :
    (orchard ? 4.85 : model==='island3' ? 6.65 : 10.2)*scale/height;
  const sx=sy*(orchard?1.06:model==='elder'?1.1:model==='bamboo'?1:.82)*(.91+.17*hash2(z,x));
  const stems=[];
  const form={model,stems,slot,width:sx*span,height:sy*height,yaw,orchard};
  if (!detail) return form;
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

export function trunkCircles(root) {
  const circles=[];
  const {model,stems}=treePlacement(root);
  for (const stem of stems) {
    const a=Math.cos(stem.yaw),b=Math.sin(stem.yaw);
    // Account for the buried root and allow for the near plane at eye height.
    const top=EYE_HEIGHT+(model==='elder' ? .65 : model==='bamboo' ? .25 : .41);
    for (const [u,v,r,h] of forms[model][3]) {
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
