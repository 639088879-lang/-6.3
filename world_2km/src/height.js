// Height, grading and drainage are upstream of all habitat decisions.
import { CHUNK_SIZE, GRID_SIZE, HALF_WORLD, MAIN_ROAD, MOUNTAIN_ROAD, SPAWN, TERRAIN_LOD, PEAK } from './config.js?v=20261230-17';
import { distanceToPolyline, fbm, lerp, smoothstep } from './noise.js?v=20261230-17';
import { ledge, fallZ, SPRING, LIP, POOL, basinHeight, lakeMargin, riverAt, poolRadius, caveAt } from './hydrology.js?v=20261230-17';

// Keep the established grading corridor independent of the visible footpath.
export function roadGrading(x, z) {
  const main = distanceToPolyline(x, z, MAIN_ROAD, 7);
  const mountain = distanceToPolyline(x, z, MOUNTAIN_ROAD, 6);
  return Math.max(1 - smoothstep(3, 7, main.distance), 1 - smoothstep(2.5, 6, mountain.distance));
}

function drainage(x,z,buffer) {
  const lake=lakeMargin(x,z);
  const river=riverAt(x,z);
  const cave=caveAt(x,z);
  const pool=poolRadius(x,z);
  const d=Math.min((river?.d??Infinity)-(z>fallZ?5:7.05),
    pool-15,Math.hypot(x-544,z-639)-8,cave?cave.d-cave.width-1:Infinity,-lake-1.15);
  if (d>=buffer) return null;
  return {lake,kind:lake>0?'lake':pool<15?'pool':cave?'cave':'stream',
    depth:Math.max(cave?cave.roof-POOL:0,15*smoothstep(0,110,lake),.6),margin:-d};
}

export function waterNearby(x,z,radius) {
  if (radius>14 && (Math.hypot(x+520,z+560)<165+radius ||
      (x>=-450-radius && x<=570+radius && z>=-556-radius && z<=664+radius))) return true;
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
const shelfWidth=(ledge.right-ledge.left)/STEP+1;
const shelfDepth=(ledge.back-ledge.crest)/STEP+1;
const shelf=new Float32Array(shelfWidth*shelfDepth);

function terrainNode(x, z) {
  const edge = Math.max(Math.abs(x), Math.abs(z));
  // Continue the enclosing ridge beyond the walkable square, out into the fog.
  const broad=fbm(x*.0034+12,z*.0034-5,4);
  const detail=.8*(fbm(x*.0095-7,z*.0095+9,3)-.5);
  const ridge=2*fbm(x*.0063,z*.0081,4)-1;
  const crags=1-Math.hypot(ridge,.055);
  const rimHeight=119+67*broad+19*crags+11*detail;
  if (edge>=1000) return rimHeight;
  const rim=smoothstep(536+105*(broad-.5),995,edge);
  const range=Math.hypot((x-PEAK[0])/625,(z-PEAK[1])/583);
  const shoulder=1-smoothstep(.025,1.15,range+.046*(.7-crags));
  const westPeak=1-smoothstep(.05,1.09,Math.hypot((x+485)/587,(z-805)/416));
  const rock=16*(crags-.72)+detail*10;
  const base=22+30*broad+rock+shoulder*(184+rock*.48)+westPeak*(166+rock*.42)
    +smoothstep(190,640,x)*43+smoothstep(344,820,-z)*34;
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
  const surface=graded+detail*(7-6.1*bench-road*1.5*(1-bench))-.12*road-24*drop;
  const clearing=smoothstep(36,161,Math.hypot(x-SPAWN.x,z-SPAWN.z));
  let y=lerp(220,lerp(surface,rimHeight,lerp(rim*(1-bench)*(1-.96*shoulder)*(1-.64*westPeak),1,smoothstep(862,990,edge))),clearing);
  // The high track hugs a shoulder. Blend a continuous ridgeline grade
  // under the dry dirt ribbon and retain the open western precipice.
  const track=distanceToPolyline(x,z,MOUNTAIN_ROAD,146);
  if (track.distance<146) {
    const levels=[220,209,217,226,238,247,238,209,178,145,125,115];
    const grade=lerp(levels[track.index],levels[track.index+1],track.t);
    y=lerp(y,grade-24*drop,1-smoothstep(5,146,track.distance));
  }
  y=lerp(220,y,clearing);
  // The lower reach lies on a broad valley floor. Do not leave a vertical
  // trench at the limit of the fine bank profile.
  if (z>45 && z<800 && x>0 && x<760) {
    const path=[[544,639],[503,609],[448,569],[423,540],[420,523],[400,ledge.crest],
      [400,489],[398,472],[372,420],[310,343],[314,262],[235,180],[196,121],[150,48]];
    const levels=[SPRING,181,159,146,141,LIP,POOL,POOL,102,89,75,59,49,37];
    const v=distanceToPolyline(x,z,path,190);
    if (v.distance<190) {
      const floor=lerp(levels[v.index],levels[v.index+1],v.t);
      const rise=Math.max(0,v.distance-6);
      const flank=floor+1+rise*(.31+.09*crags)+detail*.13*rise;
      y=lerp(y,flank,(1-smoothstep(22,190,v.distance))*smoothstep(45,110,z));
    }
  }
  const margin=lakeMargin(x,z);
  return basinHeight(x,z,y,margin);
}

// The lower envelope of linear grades widens steep cuts without filling
// the channel. Two separable sweeps bound BOTH partial derivatives on
// every triangle, including the half-cell under the rock shelf.
function gradeGrid(grid,width,depth) {
  const rise=STEP*.71;
  for (let j=0;j<grid.length;j+=width) {
    for (let i=j+1;i<j+width;i++) grid[i]=Math.min(grid[i],grid[i-1]+rise);
    for (let i=j+width-2;i>=j;i--) grid[i]=Math.min(grid[i],grid[i+1]+rise);
  }
  for (let i=width;i<width*depth;i++) grid[i]=Math.min(grid[i],grid[i-width]+rise);
  for (let i=width*(depth-1)-1;i>=0;i--) grid[i]=Math.min(grid[i],grid[i+width]+rise);
}

// Jacobi passes on the shared height field, before collision queries or LOD
// cuts. Fixed banks, boundaries and the clearing taper into the filtered slope.
function smoothSlopes(grid,width,depth,x0,z0) {
  const weights=new Float32Array(grid.length);
  const upper=grid===shelf;
  for (let j=upper?0:1;j<depth-1;j++) for (let i=1;i<width-1;i++) {
    const k=j*width+i, x=x0+i*STEP, z=z0+j*STEP;
    if (grid[k]<=66) continue;
    const river=riverAt(x,z);
    const channel=river ? smoothstep(z>fallZ?5:10,20,river.d) : 1;
    const margin=Math.min(i,width-1-i,depth-1-j,upper?Infinity:j);
    weights[k]=.62*smoothstep(0,5,margin)*smoothstep(66,100,grid[k])*channel
      *smoothstep(38,60,Math.hypot(x-SPAWN.x,z-SPAWN.z))
      *(upper?1:smoothstep(16,28,poolRadius(x,z)));
  }
  const prev=new Float32Array(grid.length);
  for (let pass=0;pass<5;pass++) {
    prev.set(grid);
    for (let k=0;k<grid.length-width;k++) {
      if (!weights[k]) continue;
      // At the lip the fourth neighbour would be in mid-air.
      const mean=(prev[k-1]+prev[k+1]+(k<width?prev[k]:prev[k-width])+prev[k+width])*.25;
      grid[k]=lerp(prev[k],mean,weights[k]);
    }
  }
}

function buildHeights() {
  for (let j=0;j<SIDE;j++) for (let i=0;i<SIDE;i++)
    heights[j*SIDE+i]=terrainNode(i*STEP-HALF_WORLD,j*STEP-HALF_WORLD);
  const start=(ledge.crest+HALF_WORLD)/STEP*SIDE+(ledge.left+HALF_WORLD)/STEP;
  for (let j=0;j<shelfDepth;j++)
    shelf.set(heights.subarray(start+j*SIDE,start+j*SIDE+shelfWidth),j*shelfWidth);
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
  // Ease the upstream shelf into the three adjoining slopes. Leave the
  // centreline submerged and raise two uneven rock shoulders at the outlet.
  for (let j=0;j<shelfDepth;j++) for (let i=0;i<shelfWidth;i++) {
    const x=ledge.left+i*STEP,z=ledge.crest+j*STEP;
    const k=j*shelfWidth+i,base=heights[start+j*SIDE+i];
    const edge=Math.min(x-ledge.left,ledge.right-x,ledge.back-z);
    const river=riverAt(x,z);
    if (river && z<ledge.crest+22) {
      const shoulder=smoothstep(3.2,9,river.d)*(1-smoothstep(10,21,river.d));
      const height=3.6+1.3*Math.sin(.29*x+.15*z);
      shelf[k]+=height*shoulder*(1-smoothstep(2,22,z-ledge.crest));
    }
    shelf[k]=lerp(base,shelf[k],smoothstep(0,18,edge));
  }
  gradeGrid(shelf,shelfWidth,shelfDepth);
  smoothSlopes(shelf,shelfWidth,shelfDepth,ledge.left,ledge.crest);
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

export function surfaceHeight(x,z) {
  if (x<=ledge.left || x>=ledge.right || z<ledge.crest || z>=ledge.back) return sampleTerrainHeight(x,z);
  if (!built) { buildHeights(); built=true; }
  return interpolate(shelf,shelfWidth,(x-ledge.left)/STEP,(z-ledge.crest)/STEP);
}
