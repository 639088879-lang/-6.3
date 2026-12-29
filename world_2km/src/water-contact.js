import { sampleTerrainHeight as terrain } from './height.js?v=20261228-13';
import { EYE_HEIGHT } from './config.js?v=20261228-13';
import { bridgeDeck, bridgeLocal, caveAt, caveLength, gorgeRocks, DOCK, LIP, POOL, soffit, waterLevel, puddles } from './hydrology.js?v=20261228-13';
import { smoothstep } from './noise.js?v=20261228-13';

export const WADE_LIMIT=.92;
const nearBridge=(x,z)=>Math.abs(x+110)<14 && Math.abs(z+390)<15;
const nearLedge=(x,z)=>z>=260 && z<=281.25 && Math.abs(x-250)<=9;
export const onPier=(x,z)=>z<=DOCK.z && z>=DOCK.z-DOCK.length && Math.abs(x-DOCK.x)<DOCK.width/2;
export const ledgeHeight=(x,z)=>LIP-.36+1.42*smoothstep(1,5,Math.abs(x-250))+.08*Math.sin(x*1.64+z*.86);

export function floorHeight(x,z,feet=Infinity) {
  const y=terrain(x,z);
  if (nearBridge(x,z)) {
    const {s,u}=bridgeLocal(x,z);
    if (Math.abs(u)<1.78 && Math.abs(s)<=11 && feet>=bridgeDeck(s)-.54) return bridgeDeck(s);
  }
  if (nearLedge(x,z) && feet>LIP-2) return Math.max(y,ledgeHeight(x,z));
  if (onPier(x,z) && feet>DOCK.y-.56) return Math.max(y,DOCK.y);
  return y;
}

export function waterDepth(x,z,feet) {
  const ground=floorHeight(x,z,feet);
  if (nearLedge(x,z) && ground>LIP-2) return Math.max(0,LIP-ground);
  if (x>190 && x<256 && z>180 && z<273) {
    for (const p of puddles) if ((p.x-x)**2+(p.z-z)**2<p.r**2) return Math.max(0,p.y-ground);
  }
  return Math.max(0,waterLevel(x,z)-ground);
}

function gallery(x,z) {
  const c=caveAt(x,z);
  if (!c || (c.s===0 && x>=244 && z<258)) return null;
  return c;
}

export function ceilingHeight(x,z,feet) {
  if (nearBridge(x,z)) {
    const {s,u}=bridgeLocal(x,z);
    if (Math.abs(u)<2 && Math.abs(s)<11 && feet<bridgeDeck(s)-.54)
      return Math.abs(s)<4.8 ? soffit(s) : -Infinity;
  }
  const c=gallery(x,z);
  if (c && c.d<c.width+.4 && feet<POOL+5) return c.roof-1.24;
  return Infinity;
}

function blocked(x,z,feet,radius) {
  if (nearBridge(x,z)) {
    const {s,u}=bridgeLocal(x,z);
    if (Math.abs(s)<=11 && Math.abs(u)<2+radius) {
      if (feet>bridgeDeck(s)-.54) return Math.abs(u)>1.71-radius;
      if (Math.abs(s)+radius>4.8 || soffit(Math.abs(s)+radius)<terrain(x,z)+1.89) return true;
    }
  }
  const c=gallery(x,z);
  if (c && feet<LIP-2) {
    const edge=c.width-c.d;
    if (edge<radius+.71 && edge> -radius-1.15) return true;
    if (edge>0 && c.s>caveLength-1.4-radius) return true;
  }
  if (x>226 && x<270 && z>230 && z<269) {
    for (const [a,y,b,w,h,d] of gorgeRocks) {
      if (feet>y+h+.1 || feet+1.82<y-h) continue;
      if (((x-a)/(w+radius))**2+((z-b)/(d+radius))**2<1) return true;
    }
  }
  if (onPier(x,z) && feet<DOCK.y-.56) return true;
  return false;
}

export function cameraFloor(x,z,y,feet) {
  if (blocked(x,z,feet,.22) || y+.24>=ceilingHeight(x,z,feet)) return Infinity;
  const floor=floorHeight(x,z,feet);
  return Math.max(floor,waterLevel(x,z));
}

// Subdivide even debug-speed strides. Each short step can slide along a
// shoreline or the tunnel wall without jumping over a thin parapet.
export function constrainWalk(state,target) {
  if (state.creative) return target;
  let {x,z,groundY:feet}=state;
  const dx=target.x-x,dz=target.z-z;
  if (!dx && !dz) return target;
  const steps=Math.ceil(Math.hypot(dx,dz)/.19);
  for (let i=0;i<steps;i++) {
    const can=(a,b)=>{
      if (blocked(a,b,feet,.31)) return false;
      const y=floorHeight(a,b,feet);
      if (Math.abs(y-feet)>.55 && (gallery(a,b) || nearLedge(x,z) || nearBridge(a,b) || onPier(x,z))) return false;
      return waterDepth(a,b,feet)<=WADE_LIMIT;
    };
    const a=x+dx/steps,b=z+dz/steps;
    if (can(a,b)) { x=a; z=b; }
    else if (dx && can(a,z)) x=a;
    else if (dz && can(x,b)) z=b;
    else break;
    feet=floorHeight(x,z,feet);
  }
  return {x,z};
}

// Leaving free flight above deep water should never strand the walker.
export function waterLanding({x,z,playerY}) {
  const feet=playerY-EYE_HEIGHT;
  function valid(a,b) {
    if (Math.max(Math.abs(a),Math.abs(b))>988) return false;
    const y=floorHeight(a,b,feet);
    return !blocked(a,b,y,.32) && waterDepth(a,b,y)<=WADE_LIMIT && ceilingHeight(a,b,y)>y+1.9;
  }
  if (!valid(x,z)) {
    search: for (let r=.5;r<=700;r+=Math.max(.5,r*.04)) for (let i=0;i<48;i++) {
      const a=x+r*Math.cos(i*Math.PI/24),b=z+r*Math.sin(i*Math.PI/24);
      if (valid(a,b)) { x=a; z=b; break search; }
    }
  }
  return {x,z,groundY:floorHeight(x,z,feet)};
}
