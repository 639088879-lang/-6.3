import { sampleTerrainHeight as terrain } from './height.js?v=20261228-15';
import { EYE_HEIGHT } from './config.js?v=20261228-15';
import { bridgeDeck, bridgeLocal, caveAt, caveLength, caveFloor, fissures, grotto, DOCK, POOL, soffit, waterLevel, puddles } from './hydrology.js?v=20261228-15';
import { ceiling } from './karst.js?v=20261228-15';

export const WADE_LIMIT=.92;
const nearBridge=(x,z)=>Math.abs(x+110)<14 && Math.abs(z+390)<15;
export const onPier=(x,z)=>z<=DOCK.z && z>=DOCK.z-DOCK.length && Math.abs(x-DOCK.x)<DOCK.width/2;
export function floorHeight(x,z,feet=Infinity) {
  const y=terrain(x,z);
  if (nearBridge(x,z)) {
    const {s,u}=bridgeLocal(x,z);
    if (Math.abs(u)<1.88 && Math.abs(s)<=11 && feet>=bridgeDeck(s)-.54) return bridgeDeck(s);
  }
  const c=caveAt(x,z);
  if (c && feet<POOL+10 && c.d<c.width+.6) return caveFloor(x,z);
  if (onPier(x,z) && feet>DOCK.y-.56) return Math.max(y,DOCK.y);
  return y;
}

export function waterDepth(x,z,feet) {
  const ground=floorHeight(x,z,feet);

  if (z>500 && ground<POOL+10 && caveAt(x,z)) {
    for (const p of [grotto,...puddles]) if ((p.x-x)**2+(p.z-z)**2<(p.r+.38)**2) return Math.max(0,p.y-ground);
    return 0;
  }
  return Math.max(0,waterLevel(x,z)-ground);
}

const gallery=caveAt;

export function ceilingHeight(x,z,feet) {
  if (nearBridge(x,z)) {
    const {s,u}=bridgeLocal(x,z);
    if (Math.abs(u)<2 && Math.abs(s)<11 && feet<bridgeDeck(s)-.54)
      return Math.abs(s)<7.65 ? soffit(s) : -Infinity;
  }
  const c=gallery(x,z);
  if (c && c.d<c.width+.4 && feet<POOL+5) return ceiling(c.s,c.offset/c.width)[1]-.16;
  return Infinity;
}

function blocked(x,z,feet,radius) {
  if (nearBridge(x,z)) {
    const {s,u}=bridgeLocal(x,z);
    if (Math.abs(s)<=11 && Math.abs(u)<2+radius) {
      if (feet>bridgeDeck(s)-.54) return Math.abs(u)>1.81-radius;
      if (Math.abs(s)+radius>7.65 || soffit(Math.abs(s)+radius)<terrain(x,z)+1.89) return true;
    }
  }
  // The old terrain ramp was removed between the cliff foot and crest.
  // Keep the whole footprint off it, including just outside the jambs.
  const c=caveAt(x,z);
  if (z>500-radius && z<503.125+radius && Math.abs(x-400)<18.75+radius) {
    if (feet>=POOL+10) return true;
    const mouth=c ?? caveAt(x,500);
    if (!mouth || mouth.d>mouth.width-.72-radius) return true;
  }
  if (c && feet<POOL+10) return c.d>c.width-radius-.72 || c.s>caveLength-.43-radius;
  if (feet>POOL+10 && z>500 && z<575 && Math.abs(x-400)<18 &&
      fissures.some(f=>x>f.x-radius && x<f.x+3.125+radius && z>f.z-radius && z<f.z+f.span+radius)) return true;
  if (onPier(x,z) && feet<DOCK.y-.56) return true;
  return false;
}

export function cameraFloor(x,z,y,feet) {
  if (blocked(x,z,feet,.22) || y+.24>=ceilingHeight(x,z,feet)) return Infinity;
  const floor=floorHeight(x,z,feet);
  return Math.max(floor,floor+waterDepth(x,z,feet));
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
      if (Math.abs(y-feet)>.55 && (gallery(a,b) || gallery(x,z) || nearBridge(a,b) || onPier(x,z))) return false;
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
    // Pick the layer from the flight height before sampling the landing.
    if (caveAt(a,b) && blocked(a,b,feet,.32)) return false;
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
