// Height, grading and drainage are upstream of all habitat decisions.
import { CHUNK_SIZE, GRID_SIZE, HALF_WORLD, MAIN_ROAD, MOUNTAIN_ROAD, SPAWN, TERRAIN_LOD, PEAK } from './config.js?v=20261228-15';
import { distanceToPolyline, fbm, lerp, smoothstep } from './noise.js?v=20261228-15';

// Keep the established grading corridor independent of the visible footpath.
export function roadGrading(x, z) {
  const main = distanceToPolyline(x, z, MAIN_ROAD, 7);
  const mountain = distanceToPolyline(x, z, MOUNTAIN_ROAD, 6);
  return Math.max(1 - smoothstep(3, 7, main.distance), 1 - smoothstep(2.5, 6, mountain.distance));
}

import { basinHeight, lakeMargin, riverAt, poolRadius, caveAt } from './hydrology.js?v=20261228-15';

function drainage(x,z,buffer) {
  const lake=lakeMargin(x,z);
  const river=riverAt(x,z);
  const cave=caveAt(x,z);
  const pool=poolRadius(x,z);
  const d=Math.min((river?.d??Infinity)-(z>500?5:7.05),
    pool-15,Math.hypot(x-544,z-639)-8,cave?cave.d-cave.width-1:Infinity,-lake-1.15);
  if (d>=buffer) return null;
  return {lake,kind:lake>0?'lake':pool<15?'pool':cave?'cave':'stream',
    depth:Math.max(cave?cave.roof-112:0,15*smoothstep(0,110,lake),.6),margin:-d};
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
const heights = new Float32Array(SIDE * SIDE).fill(NaN);

function terrainNode(x, z) {
  const edge = Math.max(Math.abs(x), Math.abs(z));
  // Continue the enclosing ridge beyond the walkable square, out into the fog.
  const broad=fbm(x*.0034+12,z*.0034-5,4);
  const detail=fbm(x*.012-7,z*.012+9,4)-.5;
  const crags=1-Math.abs(2*fbm(x*.0063,z*.0081,4)-1);
  const rimHeight=246+92*broad+35*crags+18*detail;
  if (edge>=1000) return rimHeight;
  const rim=smoothstep(661+69*(broad-.5),969,edge);
  const range=Math.hypot((x-PEAK[0])/442,(z-PEAK[1])/369);
  const shoulder=1-smoothstep(.03,1.21,range+.095*(.65-crags));
  const westPeak=1-smoothstep(.10,1.04,Math.hypot((x+485)/514,(z-795)/294));
  const rock=25*(crags-.72)+detail*18;
  const base=24+33*broad+rock+shoulder*(324+rock*.68)+westPeak*(165+rock*.5)
    +smoothstep(160,680,x)*54+smoothstep(360,820,-z)*46;
  const road=roadGrading(x,z);
  const west=730+(-80-z)*(32/166)-x;
  const drop=smoothstep(-334,-266,z)*(1-smoothstep(-155,-86,z))
    *smoothstep(3.5,17,west)*(1-smoothstep(21,108,west));
  // Two low terraces. Grade the north bank towards the stream, continuing
  // the same plane below the thalweg before cutting the actual channel.
  const benchWest = smoothstep(-970,-870,x);
  const north = benchWest*(1-smoothstep(180,285,x))*smoothstep(-360,-264,z)*(1-smoothstep(-18,86,z));
  const south = benchWest*(1-smoothstep(-118,48,x))*smoothstep(32,128,z)*(1-smoothstep(564,820,z));
  const bench = north+south;
  const floodplain = 34.2+.014*(z+180)-.019*(x-100);
  const valley = 46+.000024*(x+466)**2+.000022*(z-180)**2;
  const graded=lerp(lerp(base,valley,south),floodplain,north);
  const surface=graded+detail*(7-6.1*bench-road*1.5*(1-bench))-.12*road-36*drop;
  const clearing=smoothstep(36,96,Math.hypot(x-SPAWN.x,z-SPAWN.z));
  let y=lerp(220,lerp(surface,rimHeight,rim*(1-bench)),clearing);
  // The high track hugs a shoulder. Blend a continuous ridgeline grade
  // under the dry dirt ribbon and retain the open western precipice.
  const track=distanceToPolyline(x,z,MOUNTAIN_ROAD,42);
  if (track.distance<42) {
    const levels=[220,222,235,254,263,273,254,223,194,161,132,117];
    const grade=lerp(levels[track.index],levels[track.index+1],track.t);
    y=lerp(y,grade-35*drop,1-smoothstep(5,42,track.distance));
  }
  y=lerp(220,y,clearing);
  // The lower reach lies on a broad valley floor. Do not leave a vertical
  // trench at the limit of the fine bank profile.
  if (z>45 && z<634 && x>60 && x<660) {
    const path=z>500 ? [[544,639],[503,609],[448,569],[420,528],[400,503]] :
      [[400,489],[398,472],[372,420],[310,343],[314,262],[235,180],[196,121],[150,48]];
    const levels=z>500 ? [208,201,183,166,164] : [112,112,102,89,75,59,49,37];
    const v=distanceToPolyline(x,z,path,132);
    if (v.distance<132) {
      const base=lerp(levels[v.index],levels[v.index+1],v.t);
      const rise=Math.max(0,v.distance-6);
      const flank=base+1.1+rise*(.23+.13*crags)+detail*.19*rise;
      y=lerp(y,flank,(1-smoothstep(18,132,v.distance))*smoothstep(45,110,z));
    }
  }
  const margin=lakeMargin(x,z);
  return basinHeight(x,z,y,margin);
}

function nodeHeight(ix, iz) {
  const index = iz * SIDE + ix;
  if (Number.isNaN(heights[index])) heights[index] = terrainNode(ix * STEP - HALF_WORLD, iz * STEP - HALF_WORLD);
  return heights[index];
}

// Interpolate on the exact b–c diagonal drawn at LOD0, including at chunk borders.
// Coarser vertices are a subset of this lattice. The scheduler pins LOD0 underfoot.
export function sampleTerrainHeight(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) > HALF_WORLD) return terrainNode(x, z);
  const gx = (x + HALF_WORLD) / STEP;
  const gz = (z + HALF_WORLD) / STEP;
  const ix = Math.min(SIDE - 2, Math.floor(gx));
  const iz = Math.min(SIDE - 2, Math.floor(gz));
  const u = gx - ix, v = gz - iz;
  if (!u && !v) return nodeHeight(ix, iz);
  const b = nodeHeight(ix + 1, iz), c = nodeHeight(ix, iz + 1);
  if (u + v <= 1) return (1 - u - v) * nodeHeight(ix, iz) + u * b + v * c;
  return (u + v - 1) * nodeHeight(ix + 1, iz + 1) + (1 - v) * b + (1 - u) * c;
}

