// Height, grading and drainage are upstream of all habitat decisions.
import { CHUNK_SIZE, GRID_SIZE, HALF_WORLD, MAIN_ROAD, MOUNTAIN_ROAD, SPAWN, TERRAIN_LOD, PEAK } from './config.js?v=20270102-21';
import { distanceToPolyline, fbm, lerp, smoothstep } from './noise.js?v=20270102-21';
import { ditchInfo, gradeDitch } from './irrigation.js?v=20270102-21';
import { valleyPath, springX, springZ, lakeX, lakeZ, mouthX, mouthZ, portal, POOL, basinHeight, lakeMargin, riverAt, poolRadius, caveAt } from './hydrology.js?v=20270102-21';

// Keep the established grading corridor independent of the visible footpath.
export function roadGrading(x, z) {
  const main = distanceToPolyline(x, z, MAIN_ROAD, 7);
  const mountain = distanceToPolyline(x, z, MOUNTAIN_ROAD, 6);
  return Math.max(1 - smoothstep(3, 7, main.distance), 1 - smoothstep(2.5, 6, mountain.distance));
}

function drainage(x,z,buffer) {
  const lake=lakeMargin(x,z);
  const ditch=ditchInfo(x,z,buffer);
  if (ditch) return {lake,...ditch};
  const river=riverAt(x,z);
  const cave=caveAt(x,z);
  const pool=poolRadius(x,z);
  const d=Math.min((river?.d??Infinity)-(z>mouthZ?5:7.05),
    pool-15,Math.hypot(x-springX,z-springZ)-8,cave?cave.d-cave.width-1:Infinity,-lake-1.15);
  if (d>=buffer) return null;
  return {lake,kind:lake>0?'lake':pool<15?'pool':cave?'cave':'stream',
    depth:Math.max(cave?cave.roof-POOL:0,15*smoothstep(0,110,lake),.6),margin:-d};
}

export function waterNearby(x,z,radius) {
  if (radius>14 && (Math.hypot(x-lakeX,z-lakeZ)<165+radius ||
      (x>=lakeX-radius && x<=springX+25+radius && z>=lakeZ-radius && z<=springZ+25+radius))) return true;
  return !!drainage(x,z,radius);
}
export function streamBank(x,z,radius) {
  const bed=drainage(x,z,radius);
  return !!bed && bed.lake<=-radius && bed.margin<=0;
}
export function waterInfo(x,z) { return drainage(x,z,0); }

const FINE = TERRAIN_LOD[0].subdivisions;
const STEP = CHUNK_SIZE / FINE;
const SIDE = GRID_SIZE * FINE + 1;
const heights = new Float32Array(SIDE * SIDE);
const trackLevels=[220,207,213,226,238,247,238,209,178,156,143,136,125,115];

function terrainNode(x, z) {
  const edge = Math.max(Math.abs(x), Math.abs(z));
  // Long wavelengths shape the new basin. Use the smaller terms for
  // shoulders, not a second set of tightly spaced peaks.
  const broad=fbm(x*.00172+12,z*.00172-5,3);
  const detail=.55*(fbm(x*.0061-7,z*.0061+9,2)-.5);
  const ridge=2*fbm(x*.0034,z*.0041,3)-1;
  const crags=1-Math.hypot(ridge,.14);
  const rimHeight=122+63*broad+17*crags+6*detail;
  if (edge>=HALF_WORLD) return rimHeight;
  const rim=smoothstep(.58*HALF_WORLD+205*(broad-.5),HALF_WORLD-35,edge);
  const range=Math.hypot((x-PEAK[0])/915,(z-PEAK[1])/775);
  const shoulder=1-smoothstep(.025,1.15,range+.068*(.7-crags));
  const westPeak=1-smoothstep(.05,1.09,Math.hypot((x+907)/860,(z-1400)/665));
  const foothills=1-smoothstep(.06,1,Math.hypot((x-1210)/670,(z+815)/755));
  const rock=10*(crags-.72)+detail*6;
  const base=19+39*broad+rock+shoulder*(176+rock*.48)+westPeak*(180+rock*.42)
    +foothills*(92+29*crags)+smoothstep(310,1100,x)*33+smoothstep(650,1490,-z)*23;
  const road=roadGrading(x,z);
  const west=730+(-80-z)*(32/166)-x;
  const drop=smoothstep(-354,-263,z)*(1-smoothstep(-153,-66,z))
    *smoothstep(2,54,west)*(1-smoothstep(60,160,west));
  // Two low terraces. Grade the north bank towards the stream, continuing
  // the same plane below the thalweg before cutting the actual channel.
  const benchWest = smoothstep(-1020,-825,x);
  const north = benchWest*(1-smoothstep(180,285,x))*smoothstep(-360,-264,z)*(1-smoothstep(-18,86,z));
  const south = benchWest*(1-smoothstep(-118,48,x))*smoothstep(32,128,z)*(1-smoothstep(554,810,z));
  const bench = north+south;
  const floodplain = 34.2+.014*(z+180)-.019*(x-100);
  const valley = 46+.000024*(x+466)**2+.000022*(z-180)**2;
  const graded=lerp(lerp(base,valley,south),floodplain,north);
  const surface=graded+detail*(4-3.1*bench-road*(1-bench))-.12*road-24*drop;
  const clearing=smoothstep(36,161,Math.hypot(x-SPAWN.x,z-SPAWN.z));
  let y=lerp(220,lerp(surface,rimHeight,lerp(rim*(1-bench)*(1-.96*shoulder)*(1-.64*westPeak),1,smoothstep(.86*HALF_WORLD,HALF_WORLD-25,edge))),clearing);
  // The high track hugs a shoulder. Blend a continuous ridgeline grade
  // under the dry dirt ribbon and retain the open western precipice.
  const track=distanceToPolyline(x,z,MOUNTAIN_ROAD,146);
  if (track.distance<146) {
    const grade=lerp(trackLevels[track.index],trackLevels[track.index+1],track.t);
    y=lerp(y,grade-24*drop,1-smoothstep(5,146,track.distance));
  }
  y=lerp(220,y,clearing);
  // The lower reach lies on a broad valley floor. Do not leave a vertical
  // trench at the limit of the fine bank profile.
  if (z>45 && z<springZ+190 && x>0 && x<springX+190) {
    const v=distanceToPolyline(x,z,valleyPath,190);
    if (v.distance<190) {
      const floor=lerp(valleyPath[v.index][2],valleyPath[v.index+1][2],v.t);
      const rise=Math.max(0,v.distance-6);
      const flank=floor+1+rise*(.31+.09*crags)+detail*.07*rise;
      y=lerp(y,flank,(1-smoothstep(22,190,v.distance))*smoothstep(45,110,z));
    }
  }
  const margin=lakeMargin(x,z);
  return basinHeight(x,z,y,margin);
}

// The lower envelope of linear grades widens steep cuts without filling
// the channel. Two separable sweeps bound BOTH partial derivatives on
// every triangle of the continuous terrain.
function gradeGrid(grid,width,depth) {
  const rise=STEP*.695;
  for (let j=0;j<grid.length;j+=width) {
    for (let i=j+1;i<j+width;i++) grid[i]=Math.min(grid[i],grid[i-1]+rise);
    for (let i=j+width-2;i>=j;i--) grid[i]=Math.min(grid[i],grid[i+1]+rise);
  }
  for (let i=width;i<width*depth;i++) grid[i]=Math.min(grid[i],grid[i-width]+rise);
  for (let i=width*(depth-1)-1;i>=0;i--) grid[i]=Math.min(grid[i],grid[i+width]+rise);
}

// Jacobi relaxation on one shared grid. The wider first passes round off
// grade changes over several cells, then a one-cell stencil removes steps.
// Keep water cross-sections, bridge abutments, the cave and spawn intact.
function smoothSlopes(grid,width,depth,x0,z0) {
  const weights=new Float32Array(grid.length);
  for (let j=2;j<depth-2;j++) for (let i=2;i<width-2;i++) {
    const k=j*width+i, x=x0+i*STEP, z=z0+j*STEP;
    const river=riverAt(x,z);
    const channel=river ? smoothstep(z>mouthZ?6:11,23,river.d) : 1;
    const margin=Math.min(i,width-1-i,depth-1-j,j);
    weights[k]=.76*smoothstep(1,7,margin)*channel
      *smoothstep(38,69,Math.hypot(x-SPAWN.x,z-SPAWN.z))
      *smoothstep(17,34,poolRadius(x,z))
      *smoothstep(10,42,-lakeMargin(x,z))
      *smoothstep(17,35,Math.hypot(x+110,z+390));
  }
  const prev=new Float32Array(grid.length);
  for (let pass=0;pass<15;pass++) {
    prev.set(grid);
    const s=pass<4?2:1, row=s*width;
    for (let k=2*width;k<grid.length-2*width;k++) {
      if (!weights[k]) continue;
      const mean=(prev[k-s]+prev[k+s]+prev[k-row]+prev[k+row])*.25;
      grid[k]=lerp(prev[k],mean,weights[k]);
    }
  }
}

function buildHeights() {
  for (let j=0;j<SIDE;j++) for (let i=0;i<SIDE;i++)
    heights[j*SIDE+i]=terrainNode(i*STEP-HALF_WORLD,j*STEP-HALF_WORLD);
  gradeGrid(heights,SIDE,SIDE);
  // The northwest summit has a level clearing. A long, elliptical
  // shoulder connects it to the fields without a retaining wall.
  for (let j=0;j<SIDE;j++) for (let i=0;i<SIDE;i++) {
    const dx=i*STEP-HALF_WORLD-SPAWN.x,dz=j*STEP-HALF_WORLD-SPAWN.z;
    if (Math.abs(dx)>455 || Math.abs(dz)>228) continue;
    const r=Math.max(0,Math.hypot(dx*.5,dz)-26);
    const grade=220-.99*(r<16?r*r/32:r-8);
    heights[j*SIDE+i]=Math.max(heights[j*SIDE+i],grade);
  }
  smoothSlopes(heights,SIDE,SIDE,-HALF_WORLD,-HALF_WORLD);
  const index=(x,z)=>(z+HALF_WORLD)/STEP*SIDE+(x+HALF_WORLD)/STEP;
  gradeDitch(heights,index);
  // Leave enough cover above the first few metres of the cave. Only the
  // open portal interrupts the slope. No second terrain mesh is needed.
  const crown=(x,z)=>POOL+8.4+.18*(z-portal.back)-.044*(x-mouthX)**2;
  for (let z=portal.back;z<=mouthZ+25;z+=STEP) for (let x=portal.left;x<=portal.right;x+=STEP) {
    const k=index(x,z);
    heights[k]=Math.max(heights[k],crown(x,z));
  }
  // The hard maximum above used to leave a V-shaped crease on each
  // shoulder. Relax those shoulders locally, keeping the roof supported
  // and the shoreline fixed. Never average across the entrance.
  const patch=[];
  for (let z=portal.back;z<mouthZ+7*STEP;z+=STEP) for (let x=portal.left-STEP;x<=portal.right+STEP;x+=STEP) {
    if (z===portal.back && (x<portal.left || x>portal.right)) continue;
    const k=index(x,z);
    const jamb=x===portal.left || x===portal.right;
    patch.push({k,base:heights[k],rim:z===portal.back,jamb});
  }
  for (let pass=0;pass<8;pass++) {
    for (const p of patch) {
      const {k,base,rim,jamb}=p;
      const across=(heights[k-1]+heights[k+1])*.5;
      const mean=rim ? across : .5*across+.25*(heights[k-SIDE]+heights[k+SIDE]);
      // Limit the rise along the outer jambs. The inner rim is above
      // the opening, so there is no terrain triangle down to the beach.
      const limit=jamb ? heights[k-SIDE]+STEP*(rim ? .88 : .85) : Infinity;
      p.y=Math.max(base,Math.min(limit,lerp(heights[k],mean,.75)));
    }
    for (const p of patch) heights[p.k]=p.y;
  }
}

function interpolate(grid,width,gx,gz) {
  const ix=Math.max(0,Math.min(width-2,Math.floor(gx)));
  const iz=Math.max(0,Math.min(grid.length/width-2,Math.floor(gz)));
  const i=iz*width+ix,u=gx-ix,v=gz-iz;
  if (!u && !v) return grid[i];
  const b=grid[i+1],c=grid[i+width];
  if (u+v<=1) return (1-u-v)*grid[i]+u*b+v*c;
  return (u+v-1)*grid[i+width+1]+(1-v)*b+(1-u)*c;
}

let built=false;
export function sampleTerrainHeight(x,z) {
  if (!built) { buildHeights(); built=true; }
  const edge=Math.max(Math.abs(x),Math.abs(z));
  if (edge>HALF_WORLD) {
    const mix=smoothstep(HALF_WORLD,HALF_WORLD+145,edge);
    if (mix===1) return terrainNode(x,z);
    const scale=HALF_WORLD/edge;
    const border=interpolate(heights,SIDE,(x*scale+HALF_WORLD)/STEP,(z*scale+HALF_WORLD)/STEP);
    return lerp(border,terrainNode(x,z),mix);
  }
  return interpolate(heights,SIDE,(x+HALF_WORLD)/STEP,(z+HALF_WORLD)/STEP);
}
