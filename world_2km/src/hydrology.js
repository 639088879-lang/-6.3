// Shared world-space profiles for the river bed, free surface, cavern and crossings.
import { WATER_NODES, WATER_PATH } from './config.js?v=20261228-13';
import { clamp, fbm, hash2, lerp, smoothstep, distanceToSegment } from './noise.js?v=20261228-13';

export const LAKE=28.4, POOL=49.6, LIP=66;
export const [fallX,fallZ]=WATER_NODES.waterfall;
const [bx,bz]=WATER_NODES.bridge;
const cos=.96, sin=.28;
export function bridgePoint(s,u=0) { return [bx-s*sin+u*cos,bz+s*cos+u*sin]; }
export function bridgeLocal(x,z) { return {s:(z-bz)*cos-(x-bx)*sin,u:(x-bx)*cos+(z-bz)*sin}; }
// Two-metre vertical easements at both abutments and the crown. The
// integral of the grade is continuous and never steeper than 0.68/9.
export function bridgeDeck(s) {
  const a=Math.min(Math.abs(s),11);
  const run=a<2 ? a*a*.25 : a>9 ? 9-(11-a)**2*.25 : a-1;
  return 32.13-.68*run/9;
}
export const soffit=s=>29.32+2.14*Math.sqrt(Math.max(0,1-(s/4.8)**2));
export const BRIDGE_ROAD=[[-530,-325],[-388,-294],[-215,-305],[-150,-328],
  bridgePoint(32),bridgePoint(-32),[-75,-452],[-38,-485]];
export const DOCK={x:-520,z:-346,y:29.06,length:19,width:2.55};

export function lakeMargin(x,z) {
  const [lx,lz]=WATER_NODES.lake;
  const r=Math.hypot((x-lx)/480,(z-lz+79)/305);
  if (r>1.65) return (1-r)*305;
  return (1-r)*305+42*(fbm(x*.005+12,z*.006,3)-.5)+10*Math.sin(x*.024+z*.019);
}

// The gallery starts behind the curtain, turns around a shoulder of rock and
// follows the fault south to the reserved chamber. Distances are in metres.
const gallery=[[250,258],[250,262],[249,265],[247,267],[244,268],[231,268],
  [227,267],[224,265],[222,262],[221,257],[221,249],[219,238],[213,225],
  [211,216],[212,205],[210,196],WATER_NODES.cave,[207,186]];
const cumulative=[0];
for (let i=1;i<gallery.length;i++)
  cumulative.push(cumulative[i-1]+Math.hypot(gallery[i][0]-gallery[i-1][0],gallery[i][1]-gallery[i-1][1]));
export const caveLength=cumulative.at(-1);
export const caveWidth=s=>4.35+.28*Math.sin(s*.36)+1.75*smoothstep(caveLength-17,caveLength-6,s);
export const caveHeight=s=>5.9+.63*Math.sin(s*.24)+1.6*smoothstep(caveLength-20,caveLength,s);
export const fissures=[32,62,93];
export function cavePoint(s,u=0) {
  const i=Math.max(1,cumulative.findIndex(v=>v>=clamp(s,0,caveLength)));
  const [x,z]=gallery[i-1], [a,b]=gallery[i];
  const t=(s-cumulative[i-1])/(cumulative[i]-cumulative[i-1]);
  const angle=j=>{
    const p=gallery[Math.max(0,j-1)],q=gallery[Math.min(gallery.length-1,j+1)];
    return Math.atan2(q[1]-p[1],q[0]-p[0]);
  };
  const a0=angle(i-1),a1=angle(i);
  const yaw=a0+t*Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0));
  return [lerp(x,a,t)+u*Math.sin(yaw),lerp(z,b,t)-u*Math.cos(yaw)];
}

export function caveAt(x,z) {
  if (x<191 || x>266 || z<170 || z>284) return null;
  let best=Infinity, s=0;
  for (let i=1;i<gallery.length;i++) {
    const hit=distanceToSegment(x,z,...gallery[i-1],...gallery[i]);
    if (hit.distance>=best) continue;
    best=hit.distance;
    s=lerp(cumulative[i-1],cumulative[i],hit.t);
  }
  return {s,d:best,width:caveWidth(s),roof:POOL+caveHeight(s)};
}
export const puddles=[20,45,69,90,111].map((s,i)=>{
  const [x,z]=cavePoint(s,Math.sin(i*7)*1.25);
  return {x,z,y:POOL+.17+.008*s,r:1.8+.48*Math.sin(i*2)};
});

// Round the corners without moving the narrow cereal-field reach or bridge.
function reaches(points) {
  const path=[points[0]];
  const mix=(p,q,t)=>p.map((v,i)=>lerp(v,q[i],t));
  for (let i=1;i<points.length-1;i++) {
    const p=points[i], fraction=q=>Math.min(.24,7/Math.hypot(q[0]-p[0],q[1]-p[1]));
    const a=mix(p,points[i-1],fraction(points[i-1]));
    const b=mix(p,points[i+1],fraction(points[i+1]));
    for (let j=0;j<=4;j++) {
      const t=j/4;
      path.push(mix(mix(a,p,t),mix(p,b,t),t));
    }
  }
  path.push(points.at(-1));
  return path.slice(1).map(([x,z,y],i)=>{
    const [a,b,h]=path[i], len=Math.hypot(x-a,z-b);
    return {x,z,y,a,b,h,dx:(x-a)/len,dz:(z-b)/len,
      left:Math.min(a,x)-24,right:Math.max(a,x)+24,top:Math.min(b,z)-24,bottom:Math.max(b,z)+24};
  });
}
const upper=reaches([[330,500,119.6],[293,443,111.8],[300,392,97.4],[280,350,87],
  [259,307,73],[250,289,LIP],[250,260,LIP]]);
const lower=reaches([[250,249,POOL],[244,234,POOL],[236,216,48],[230,199,46],
  [220,169,44.8],[196,121,41.25],
  ...[34.65,33.45,32.5,31.82,31.08,30.42].map((y,i)=>[...WATER_PATH[7+i],y]),
  [...bridgePoint(0,22),29.89],[bx,bz,29.7],[...bridgePoint(0,-22),29.52],
  [-209,-402,28.84],[-243,-429,LAKE],[-270,-460,LAKE]]);
export const riverSegments=[...upper,...lower];

function closest(x,z,segments) {
  let best=24, river=null;
  for (const r of segments) {
    if (x<r.left || x>r.right || z<r.top || z>r.bottom) continue;
    const hit=distanceToSegment(x,z,r.a,r.b,r.x,r.z);
    if (hit.distance>=best) continue;
    best=hit.distance;
    river={d:best,y:lerp(r.h,r.y,hit.t),dx:r.dx,dz:r.dz};
  }
  return river;
}

export function riverAt(x,z) {
  if (x< -294 || x>354 || z< -484 || z>524) return null;
  const river=closest(x,z,z>=260?upper:lower);
  if (river && z>=260 && z<282) river.d=Math.abs(x-fallX);
  return river;
}
const poolRadius=(x,z)=>Math.hypot(x-250,(z-249)*.92);
const springRadius=(x,z)=>Math.hypot(x-330,(z-500)*.87);

export function basinHeight(x,z,h,margin) {
  if (margin> -14) {
    // A gently shelving pebble beach, closed inside the walkable square.
    const m=Math.min(margin, -x+20, (973-Math.abs(x))*1.5,(973-Math.abs(z))*1.5);
    const noise=(fbm(x*.09,z*.09,3)-.5);
    const beach=LAKE+(18-m)*.084-3.2*smoothstep(45,115,m)+noise*(.33+smoothstep(22,110,m)*3);
    h=lerp(h,Math.max(15.6+noise*4,beach),smoothstep(-14,7,m));
  }
  if (Math.abs(x-DOCK.x)<7 && Math.abs(z-DOCK.z)<16) {
    const w=(1-smoothstep(2,7,Math.abs(x-DOCK.x)))*(1-smoothstep(7,16,Math.abs(z-DOCK.z)));
    h=lerp(h,DOCK.y-.06+(z-DOCK.z)*.098,w);
  }
  const r=riverAt(x,z);
  if (r) {
    const grit=fbm(.33*x,.32*z,2)-.5;
    const d=r.d+grit*.58;
    const bed=r.y-.49+.12*grit+1.04*smoothstep(1.05,5.35,d)+.38*smoothstep(5,9,d);
    // Leave the surveyed wheat bank intact. Only raise submerged
    // shoulders where the former broad floodplain reaches the bends.
    const field=smoothstep(-246,-232,z)*(1-smoothstep(-64,-44,z));
    const limit=(z< -225 || z> -93) && d>3 && h<r.y+.07 && bed>h ? 0 : field;
    h=lerp(h,bed,(1-smoothstep(4.9,15,d))*(1-limit));
    if (z>=260) {
      const source=springRadius(x,z);
      h=lerp(h,Math.min(h,119.6-.84+1.6*smoothstep(2,7,source)+grit*.19),1-smoothstep(5,10,source));
    }
  }
  if (Math.abs(x-bx)<24 && Math.abs(z-bz)<29) {
    const {s,u}=bridgeLocal(x,z);
    const a=Math.abs(s);
    const bank=lerp(29.21+.043*fbm(x,z),31.45,smoothstep(2.8,8.5,a));
    h=lerp(h,bank,(1-smoothstep(5,14,Math.abs(u)))*(1-smoothstep(17,28,a)));
  }
  const pool=poolRadius(x,z);
  if (pool<23 && z<268) {
    const shelf=smoothstep(251,256,z);
    const side=1-smoothstep(3.6,7.5,Math.abs(x-250));
    const bowl=POOL-4.8+5.42*smoothstep(1.2,13,pool);
    const base=lerp(bowl,POOL-.23+.04*Math.sin(x),shelf*side);
    const outlet=smoothstep(6,10,pool)*(1-smoothstep(238,244,z));
    h=lerp(h,base,(1-smoothstep(13,22,pool))*(1-outlet));
  }
  const cave=caveAt(x,z);
  if (cave && cave.d<15 && z<276) {
    let floor=POOL+.26+cave.s*.008+.065*Math.sin(x*.85)*Math.cos(z*.49);
    for (const p of puddles) floor-=.24*(1-smoothstep(.6,p.r*1.65,Math.hypot(p.x-x,p.z-z)));
    floor=lerp(POOL-.22,floor,smoothstep(0,6,cave.s));
    const apron=cave.s===0 ? smoothstep(251,256,z) : 1;
    h=lerp(h,floor,(1-smoothstep(cave.width+.8,cave.width+8,cave.d))*apron);
  }
  return h;
}

// Nominal free surface. The rendered depth is interpolated on the very same
// triangular grid as the terrain, so exposed banks do not form vertical skirts.
export function waterLevel(x,z,river=riverAt(x,z)) {
  if (z< -300 && x< -10 && lakeMargin(x,z)>-6 && (!river || river.d>=9)) return LAKE;
  if (z<263 && poolRadius(x,z)<16) return POOL;
  if (springRadius(x,z)<6.5 && z>=498) return 119.6;
  if (river && river.d<9 && (z<260 || z>=281)) return river.y;
  return -Infinity;
}

// Preserve the 3.125 m channel cross-section even across a coarse LOD seam.
// Inland chunks retain the normal scheduler limits.
export function intersectsChannel(x,z,half=50) {
  return riverSegments.some(r=>x+half>=r.left && x-half<=r.right && z+half>=r.top && z-half<=r.bottom)
    || (Math.abs(x-230)<half+36 && Math.abs(z-226)<half+58);
}

// Keep the same fractured buttresses in the renderer and collision queries.
// The western tunnel bend occupies the rock outside x=232.
export const gorgeRocks=[];
for (let i=0;i<38;i++) {
  const x=212+i*1.16;
  if (x<232 || Math.abs(x-250)<6.7) continue;
  const z=260+3*hash2(i,49);
  gorgeRocks.push([x,55+3*hash2(i,7),z,1.9+hash2(i,4),8+3*hash2(i,8),3.4,i]);
}
for (let i=0;i<24;i++) {
  const a=2*Math.PI*i/24;
  const x=250+13.2*Math.cos(a), z=249+14*Math.sin(a);
  if (z>254 && x<251 || z<240 && x<248) continue;
  gorgeRocks.push([x,49.19,z,1.35+hash2(i,4),1.3+hash2(i,5)*2.4,1.64,i]);
}
