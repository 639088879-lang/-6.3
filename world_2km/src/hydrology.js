// Shared world-space profiles for the river bed, free surface, cavern and crossings.
import { WATER_NODES } from './config.js?v=20261230-17';
import { fbm, lerp, smoothstep, distanceToSegment } from './noise.js?v=20261230-17';

export const LAKE=28.4, POOL=112, LIP=139, SPRING=193;
export const [fallX,fallZ]=WATER_NODES.waterfall;
export const caveLength=75;
export const ledge={left:356.25,right:443.75,crest:fallZ+3.125,back:fallZ+caveLength};
// Carry the outcrop past the mesh boundary, including the feet of the
// projecting blocks. Only the outer scree belt can support vegetation.
export function bedrockWeight(x,z) {
  const dx=Math.max(ledge.left-x,0,x-ledge.right);
  const dz=Math.max(fallZ-8-z,0,z-ledge.back);
  if (dx>26 || dz>26) return 0;
  const extent=20+4*Math.sin(x*.13+z*.09)+2*Math.cos(z*.24-x*.08);
  return 1-smoothstep(5,extent,Math.hypot(dx,dz));
}

// Bounds of the overlapping outcrops, from the banks towards the lip.
// Every block ends in the underlying rock, clear of the lower passage.
export const fallBlocks=[
  // centre X, half width, front Z, bottom, top, optional rear Z
  [367,8,494,121,135], [376,6.5,495,114,128], [384,4.2,499.6,110,121],
  [392,3.6,499.6,111,123], [408,3.5,499.6,111,121], [416,6,499.6,112,126],
  [425,7,492,115,133], [433,7,496,122,137],
  [371,6.5,497,129,141], [380,8,496,123,138], [389,5,497,120,131],
  [411,7,496,118,133], [422,7.5,497,128,139], [429,5,498,131,142],
  [382,7,498,132,143], [391,5.7,499,128,140], [409,5.3,498,130,140],
  [416,5,499,132,142],
  [399,6.8,499.5,118.9,126], [401,5.4,501,123,132], [399,5,502.1,130,137],
  // These caps straddle the crest and sink into both shoulders. Keep
  // the full width of the stream clear between the two innermost stones.
  [379.5,6.3,499,134,148.6,509.3], [393,3.8,499.8,134,144.8,508],
  [407.5,4,500.5,134,145.4,509], [422,7.4,497.8,134,147.9,511],
].map(([x,r,front,bottom,top,back=ledge.crest-.025])=>({x,r,front,back,bottom,top}));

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
export const soffit=s=>29.32+2.14*Math.sqrt(Math.max(0,1-(s/7.65)**2));
export const BRIDGE_ROAD=[[-530,-325],[-388,-294],[-215,-305],[-150,-328],
  bridgePoint(32),bridgePoint(-32),[-75,-452],[-38,-485]];
export function lakeMargin(x,z) {
  const [lx,lz]=WATER_NODES.lake;
  const m=148-Math.hypot(x-lx,z-lz);
  if (m< -100) return m;
  return m+13*(fbm(x*.022,z*.018,3)-.5)+4*Math.sin(.047*(x-lx)+.016*(z-lz));
}

// Station is measured along +Z. The centre line bends around bedding faults.
// The stream and its bed run above this passage on the rock shelf.
export const caveCenter=s=>400+2.85*Math.sin(s*.107)-2.15*Math.sin(s*.19);
export const caveWidth=s=>3.125+smoothstep(0,5,s)*(.72+.46*Math.sin(.34*s)+1.75*smoothstep(60,69,s));
export const caveHeight=s=>5.34+.74*Math.sin(.247*s)+1.83*smoothstep(58,72,s);
export function cavePoint(s,u=0) { return [caveCenter(s)+u,fallZ+s]; }
export function caveAt(x,z) {
  const s=z-fallZ;
  if (s<0 || s>caveLength || Math.abs(x-fallX)>13) return null;
  const offset=x-caveCenter(s);
  return {s,offset,d:Math.abs(offset),width:caveWidth(s),roof:POOL+caveHeight(s)};
}
export const fissures=[
  {s:21.875,x:403.125,z:521.875,span:3.125,width:1.31},
  {s:46.875,x:396.875,z:546.875,span:6.25,width:1.02},
  {s:62.5,x:400,z:562.5,span:3.125,width:.84},
];
export const puddles=[14,34,53].map((s,i)=>{
  const [x,z]=cavePoint(s,Math.sin(i*7)*1.25);
  return {x,z,y:POOL+.19+.007*s,r:1.38+.45*Math.sin(i*2)};
});
export const grotto={x:caveCenter(70),z:570,y:POOL+.53,r:3.58};
export function caveFloor(x,z) {
  const s=z-fallZ;
  let y=POOL+.26+s*.007+.035*Math.sin(x*2.7+z)*Math.cos(z*1.4);
  for (const p of puddles)
    y-=.16*(1-smoothstep(.25,p.r*1.24,Math.hypot(p.x-x,p.z-z)));
  const d=Math.hypot(x-grotto.x,(z-grotto.z)*.91);
  y-=1.75*(1-smoothstep(0,4.44,d));
  return lerp(POOL-.24,y,smoothstep(0,5,s));
}

// The rock shelf replaces this entire patch. Its own grid cuts the skylights.
export function opening(x,z) {
  return z>=fallZ && z<ledge.back && x>=ledge.left && x<ledge.right;
}

// Round the corners without moving the narrow cereal-field reach or bridge.
function reaches(points) {
  const path=[points[0]];
  const mix=(p,q,t)=>p.map((v,i)=>lerp(v,q[i],t));
  for (let i=1;i<points.length-1;i++) {
    const p=points[i], fraction=q=>Math.min(p[1]>0 && p[1]<480?.39:.24,(p[1]>0 && p[1]<480?32:7)/Math.hypot(q[0]-p[0],q[1]-p[1]));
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
const upper=reaches([[544,639,SPRING],[503,609,181],[448,569,159],[423,540,146],
  [420,523,141],[400,511,LIP],[400,ledge.crest,LIP]]);
const lower=reaches([[400,489,POOL],[398,472,POOL],[372,420,102],[310,343,89],
  [314,262,75],[235,180,59],[196,121,49],[150,48,37],[170,-40,34.53],
  [102,-144,34.17],[80,-230,33.37],[24,-268,32.69],[-30,-351,30.72],
  [...bridgePoint(0,22),29.91],[bx,bz,29.7],[...bridgePoint(0,-22),29.5],
  [-209,-402,29.14],[-306,-477,28.72],[-380,-509,LAKE],[-425,-526,LAKE]]);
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
  if (x< -452 || x>569 || z< -556 || z>664) return null;
  return closest(x,z,z>500?upper:lower);
}
export const poolRadius=(x,z)=>Math.hypot(x-fallX,(z-489)*.9);
export function basinHeight(x,z,h,margin) {
  if (margin> -96) {
    const noise=fbm(x*.076,z*.081,3)-.5;
    const steep=smoothstep(5,95,-z-560)+.18*smoothstep(40,135,Math.abs(x+520));
    const beach=LAKE-margin*(.105+.65*steep)+noise*(.36+smoothstep(5,38,Math.abs(margin))*6);
    const bed=Math.max(13.4+noise*4,beach-4*smoothstep(9,78,margin));
    h=lerp(h,bed,smoothstep(-96,-9,margin));
  }
  const r=riverAt(x,z);
  if (r) {
    const grit=fbm(.32*x,.28*z,2)-.5;
    const high=z>500;
    const width=high?2.93:5.99+.14*Math.sin(z*.062+x*.036)-.27*smoothstep(180,260,z)*(1-smoothstep(380,420,z));
    const d=r.d+.23*grit;
    const bankSlope=high?.21:.123;
    const bed=r.y+Math.max(-.58,bankSlope*(d-width))+.038*grit;
    const field=smoothstep(-269,-235,z)*(1-smoothstep(-76,-39,z));
    const limit=lerp(high?23:24,15,field);
    const valley=lerp(h,bed,1-smoothstep(high?5:9,limit,d));
    h=lerp(valley,h,smoothstep(-5,5,margin));
    if (high) {
      const spring=Math.hypot(x-544,z-639);
      h=lerp(h,Math.min(h,SPRING-.9+1.62*smoothstep(2,7,spring)+grit*.19),1-smoothstep(5,10,spring));
    }
  }
  if (Math.abs(x-bx)<24 && Math.abs(z-bz)<29) {
    const {s,u}=bridgeLocal(x,z),a=Math.abs(s);
    const bank=lerp(29.7+Math.max(-.51,.139*(a-6.25)),31.45,smoothstep(7.35,8.2,a));
    h=lerp(h,bank,(1-smoothstep(4,14,Math.abs(u)))*(1-smoothstep(17,28,a)));
  }
  const pool=poolRadius(x,z);
  if (pool<29 && z<=500) {
    const bowl=POOL-5.26+5.93*smoothstep(1.4,15,pool);
    const lip=POOL-.24+.023*Math.sin(x);
    const base=lerp(bowl,lip,smoothstep(492,496.88,z));
    const outlet=smoothstep(7,13,pool)*(1-smoothstep(475,482,z));
    h=lerp(h,base,(1-smoothstep(14,29,pool))*(1-outlet));
  }
  // A shallow approach to the water curtain, merging into the flanks.
  // The projecting rock above it is an independent walkable layer.
  if (z<=500 && z>488 && Math.abs(x-400)<34) {
    const width=Math.abs(x-400);
    const weight=(1-smoothstep(13,34,width))*smoothstep(492,497,z);
    h=lerp(h,POOL-.24+.025*Math.sin(x)*smoothstep(4,7,width)+.22*Math.max(0,width-9),weight);
  }
  return h;
}

export function waterLevel(x,z,river=riverAt(x,z)) {
  if (lakeMargin(x,z)>-10 && (!river || river.d>=11)) return LAKE;
  if (z<=500 && z>=478 && poolRadius(x,z)<20) return POOL;
  if (z>=638 && Math.hypot(x-544,z-639)<8) return SPRING;
  if (river && river.d<11) return river.y;
  return -Infinity;
}

export function intersectsChannel(x,z,half=50) {
  return riverSegments.some(r=>x+half>=r.left && x-half<=r.right && z+half>=r.top && z-half<=r.bottom)
    || (Math.abs(x-400)<half+32 && Math.abs(z-542)<half+46)
    || Math.abs(Math.hypot(x+520,z+560)-148)<half*1.45+14;
}
