// Shared world-space profiles for the river bed, free surface, cavern and crossings.
import { WATER_NODES, WATER_PATH } from './config.js?v=20270102-21';
import { irrigationLevel, intersectsIrrigation } from './irrigation.js?v=20270102-21';
import { fbm, lerp, smoothstep, distanceToSegment } from './noise.js?v=20270102-21';

export const LAKE=28.4, POOL=112, SPRING=193;
export const [mouthX,mouthZ]=WATER_NODES.mouth;
export const [lakeX,lakeZ]=WATER_NODES.lake;
export const [springX,springZ]=WATER_NODES.spring;
export const poolZ=mouthZ-11;
// A perched spring emerges through a joint in the existing arch. Its
// splash line lies in the wadeable apron, separate from the eastern inlet.
export const plungeZ=mouthZ-2.65;
const [inletX,inletZ]=WATER_PATH[4];
const outletX=mouthX-2,outletZ=mouthZ-28;

// Keep the whole footprint of loose gravel and outcrops clear of the
// spring, cascade and the pool's inlet and outlet.
export function clearOutlet(x,z,radius=0) {
  return Math.hypot(x-mouthX,z-mouthZ)>18+radius &&
    Math.hypot(x-inletX,z-inletZ)>10+radius &&
    Math.hypot(x-outletX,z-outletZ)>7+radius &&
    Math.hypot(x-springX,z-springZ)>9+radius;
}
export const caveLength=75;
const entranceFloor=POOL+.08;
// Feet below this height belong to the passage, not the roof above it.
export const CAVE_LAYER_MAX=POOL+4;
export const aboveCave=(x,z)=>z>mouthZ && z<=mouthZ+caveLength && Math.abs(x-mouthX)<15;
export const portal={left:mouthX-12.5,right:mouthX+12.5,back:mouthZ+3.125};

// Spring water follows the east side of the hill into the pool.
// The river mesh and the valley grade use these same stations.
const levels=[SPRING,175,149,131,POOL,POOL,105,96,88,77,68,60,53,46,42,37,34.53,
  34.17,33.37,32.69,30.72,29.7,29.46,29.24,29.05,28.89,28.78,28.62];
const stations=levels.map((level,i)=>[...WATER_PATH[i],level]);
// Extend the last spring grade into a horizontal tangent at the pool.
// Nearest-segment elevation jumps across the inside of this tight bend.
// The bed, water mesh and wading tests must all see the same smooth profile.
const [upX,upZ,upY]=stations[3];
const run=Math.hypot(upX-inletX,upZ-inletZ);
const [downX,downZ]=stations[5];
const downRun=Math.hypot(downX-inletX,downZ-inletZ);
const ux=(upX-inletX)/run, uz=(upZ-inletZ)/run;
const vx=(inletX-downX)/downRun, vz=(inletZ-downZ)/downRun;
function inletLevel(x,z,level) {
  const dx=x-inletX,dz=z-inletZ,r=Math.hypot(dx,dz);
  if (r>=16) return level;
  // Use the bisector through the bend and return to the upstream axis
  // gradually. Projecting across the turn floods the inside bank.
  const along=dx*ux+dz*uz;
  const bisector=(along+dx*vx+dz*vz)/(1+ux*vx+uz*vz);
  const s=lerp(bisector,along,smoothstep(0,12,bisector));
  const blend=6.3;
  const rise=s<=-blend ? 0 : s>=blend ? s : (s+blend)**2/(4*blend);
  return lerp(POOL+rise*(upY-POOL)/run,level,smoothstep(9,16,r));
}
export const valleyPath=[...stations.slice(0,6),[outletX,outletZ,POOL],...stations.slice(6,16)];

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
// The passage sits below the ordinary hillside, west of the spring channel.
export const caveCenter=s=>mouthX+2.85*Math.sin(s*.107)-2.15*Math.sin(s*.19);
export const caveWidth=s=>3.125+smoothstep(0,5,s)*(.72+.46*Math.sin(.34*s)+1.75*smoothstep(60,69,s));
export const caveHeight=s=>5.34+.74*Math.sin(.247*s)+1.83*smoothstep(58,72,s);
export function cavePoint(s,u=0) { return [caveCenter(s)+u,mouthZ+s]; }
export function caveAt(x,z) {
  const s=z-mouthZ;
  if (s<0 || s>caveLength || Math.abs(x-mouthX)>13) return null;
  const offset=x-caveCenter(s);
  return {s,offset,d:Math.abs(offset),width:caveWidth(s),roof:POOL+caveHeight(s)};
}
export const fissures=[
  {s:21.875,x:mouthX+3.125,z:mouthZ+21.875,span:3.125,width:1.31},
  {s:46.875,x:mouthX-3.125,z:mouthZ+46.875,span:6.25,width:1.02},
  {s:62.5,x:mouthX,z:mouthZ+62.5,span:3.125,width:.84},
];
export const puddles=[14,34,53].map((s,i)=>{
  const [x,z]=cavePoint(s,Math.sin(i*7)*1.25);
  return {x,z,y:POOL+.19+.007*s,r:1.38+.45*Math.sin(i*2)};
});
export const grotto={x:caveCenter(70),z:mouthZ+70,y:POOL+.53,r:3.58};
export function caveFloor(x,z) {
  const s=z-mouthZ;
  let y=POOL+.26+s*.007+.035*Math.sin(x*2.7+z)*Math.cos(z*1.4);
  for (const p of puddles)
    y-=.16*(1-smoothstep(.25,p.r*1.24,Math.hypot(p.x-x,p.z-z)));
  const d=Math.hypot(x-grotto.x,(z-grotto.z)*.91);
  y-=1.75*(1-smoothstep(0,4.44,d));
  return lerp(entranceFloor,y,smoothstep(0,5,s));
}

// Cut only the cave entrance and its three open light wells.
export function opening(x,z) {
  if (z<mouthZ || z>=mouthZ+caveLength || x<portal.left || x>=portal.right) return false;
  return z<portal.back || fissures.some(f=>x===f.x && z>=f.z && z<f.z+f.span);
}

// Round the corners without moving the narrow cereal-field reach or bridge.
function reaches(points) {
  const path=[points[0]];
  const mix=(p,q,t)=>p.map((v,i)=>lerp(v,q[i],t));
  for (let i=1;i<points.length-1;i++) {
    const p=points[i], fraction=q=>Math.min(p[1]>0 && p[1]<mouthZ-20?.39:.24,(p[1]>0 && p[1]<mouthZ-20?32:7)/Math.hypot(q[0]-p[0],q[1]-p[1]));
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
export const riverSegments=reaches([...valleyPath,...stations.slice(16,21),
  [...bridgePoint(0,22),29.91],[bx,bz,29.7],[...bridgePoint(0,-22),29.5],
  ...stations.slice(22),[lakeX+140,lakeZ+51,LAKE],[lakeX+95,lakeZ+34,LAKE]]);

// Index the narrow channel by world cell. A full 4 km height field should
// only search the bends in its own neighbourhood, including bank margins.
const cells=new Map();
const cell=v=>Math.floor(v/64);
const cellKey=(i,j)=>i+256*j;
for (const r of riverSegments) {
  for (let j=cell(r.top);j<=cell(r.bottom);j++) for (let i=cell(r.left);i<=cell(r.right);i++) {
    const key=cellKey(i,j);
    if (!cells.has(key)) cells.set(key,[]);
    cells.get(key).push(r);
  }
}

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
  const local=cells.get(cellKey(cell(x),cell(z)));
  const river=local ? closest(x,z,local) : null;
  if (river && Math.abs(x-inletX)<16 && Math.abs(z-inletZ)<16)
    river.y=inletLevel(x,z,river.y);
  if (river && z<mouthZ-18 && z>mouthZ-37 && Math.abs(x-mouthX)<32)
    river.y=lerp(POOL,river.y,smoothstep(22,37,mouthZ-z));
  return river;
}
export const poolRadius=(x,z)=>Math.hypot(x-mouthX,(z-poolZ)*.9);
export function basinHeight(x,z,h,margin) {
  if (margin> -96) {
    const noise=fbm(x*.076,z*.081,3)-.5;
    const steep=smoothstep(5,95,lakeZ-z)+.18*smoothstep(40,135,Math.abs(x-lakeX));
    const beach=LAKE-margin*(.105+.65*steep)+noise*(.36+smoothstep(5,38,Math.abs(margin))*2.5);
    const bed=Math.max(13.4+noise*4,beach-4*smoothstep(9,78,margin));
    h=lerp(h,bed,smoothstep(-96,-9,margin));
  }
  const r=riverAt(x,z);
  if (r) {
    const grit=fbm(.32*x,.28*z,2)-.5;
    const high=z>mouthZ || (x>mouthX+20 && z>mouthZ-20);
    const width=high?2.93:5.99+.14*Math.sin(z*.062+x*.036)-.27*smoothstep(180,260,z)*(1-smoothstep(380,420,z));
    const d=r.d+.23*grit;
    const bankSlope=high?.21:.123;
    const bed=r.y+Math.max(-.58,bankSlope*(d-width))+.038*grit;
    const field=smoothstep(-269,-235,z)*(1-smoothstep(-76,-39,z));
    const limit=lerp(high?23:24,15,field);
    const valley=lerp(h,bed,1-smoothstep(high?5:9,limit,d));
    h=lerp(valley,h,smoothstep(-5,5,margin));
    if (high) {
      const spring=Math.hypot(x-springX,z-springZ);
      h=lerp(h,Math.min(h,SPRING-.9+1.62*smoothstep(2,7,spring)+grit*.19),1-smoothstep(5,10,spring));
    }
  }
  if (Math.abs(x-bx)<24 && Math.abs(z-bz)<29) {
    const {s,u}=bridgeLocal(x,z),a=Math.abs(s);
    const bank=lerp(29.7+Math.max(-.51,.139*(a-6.25)),31.45,smoothstep(7.35,8.2,a));
    h=lerp(h,bank,(1-smoothstep(4,14,Math.abs(u)))*(1-smoothstep(17,28,a)));
  }
  const pool=poolRadius(x,z);
  if (pool<29 && z<=mouthZ) {
    const bowl=POOL-5.26+5.93*smoothstep(1.4,15,pool);
    const lip=POOL-.24+.023*Math.sin(x);
    const base=lerp(bowl,lip,smoothstep(mouthZ-8,mouthZ-3.12,z));
    const outlet=smoothstep(7,13,pool)*(1-smoothstep(mouthZ-25,mouthZ-18,z));
    // Preserve the incoming channel where it crosses the eastern shore.
    const inlet=r ? smoothstep(5,12,x-mouthX)*(1-smoothstep(2.5,7,r.d)) : 0;
    h=lerp(h,base,(1-smoothstep(14,29,pool))*(1-outlet)*(1-inlet));
  }
  // Keep the shallow landing outside the tunnel level with the cave floor.
  if (z<=mouthZ && z>mouthZ-12 && Math.abs(x-mouthX)<22) {
    const width=Math.abs(x-mouthX);
    const weight=(1-smoothstep(10,22,width))*smoothstep(mouthZ-8,mouthZ-3,z);
    const shore=lerp(POOL-.24,entranceFloor,smoothstep(mouthZ-3.125,mouthZ,z));
    h=lerp(h,shore+.025*Math.sin(x)*smoothstep(4,7,width)+.22*Math.max(0,width-9),weight);
  }
  return h;
}

export function waterLevel(x,z,river=riverAt(x,z)) {
  const ditch=irrigationLevel(x,z);
  if (Number.isFinite(ditch)) return ditch;
  if (lakeMargin(x,z)>-10 && (!river || river.d>=11)) return LAKE;
  if (z<=mouthZ && z>=mouthZ-22 && poolRadius(x,z)<20 && (!river || river.y<=POOL)) return POOL;
  if (aboveCave(x,z)) return -Infinity;
  if (z>=springZ-1 && Math.hypot(x-springX,z-springZ)<8) return SPRING;
  if (river && river.d<11) return river.y;
  return -Infinity;
}

export function intersectsChannel(x,z,half=50) {
  if (intersectsIrrigation(x,z,half)) return true;
  return riverSegments.some(r=>x+half>=r.left && x-half<=r.right && z+half>=r.top && z-half<=r.bottom)
    || (Math.abs(x-mouthX)<half+32 && Math.abs(z-mouthZ-42)<half+46)
    || Math.abs(Math.hypot(x-lakeX,z-lakeZ)-148)<half*1.45+14;
}
