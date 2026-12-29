import { relief } from '../assets/karst-relief.js?v=20261228-15';
import { POOL, cavePoint, caveLength, caveWidth, caveHeight, caveFloor, fissures, opening } from './hydrology.js?v=20261228-15';
import { sampleTerrainHeight as ground } from './height.js?v=20261228-15';
import { lerp, smoothstep } from './noise.js?v=20261228-15';
import { Surface } from './riparian-mesh.js?v=20261228-15';

const cell=3.125, passage=56, wallRows=26, cliffRows=148, flank=20;
const slotWidth=6, slotLength=10;
// Split the terrain triangles on the same lattice as the replacement rock.
// The order follows TerrainChunk's west, +Z, east, -Z edge traversal.
export function rimDivisions(x,z) {
  if (x<375 || x>425 || z<500-cell || z>575) return null;
  const across=row=>row===500 ? (Math.abs(x+cell/2-400)<cell ? passage/2 : flank) : slotWidth;
  const along=z===500 ? wallRows+cliffRows : slotLength;
  return [
    opening(x-cell,z) ? along : 1,
    opening(x,z+cell) ? across(z+cell) : 1,
    opening(x+cell,z) ? along : 1,
    opening(x,z-cell) ? across(z-cell) : 1,
  ];
}

// The terrain height must be sampled at the same float32 coordinates as
// the adjoining mesh, particularly on the nearly vertical cliff edges.
function rim(x,z) {
  x=Math.fround(x);
  z=Math.fround(z);
  return [x,ground(x,z),z];
}

// A signed scan, sampled in rock metres at two scales. Use the same joints
// across ceiling, walls and cliff so there is no enclosing outer cave mesh.
function scan(x,y) {
  const u=x*14,v=y*14,i=Math.floor(u),j=Math.floor(v);
  const h=(a,b)=>relief.charCodeAt((a&127)+128*(b&127));
  return (lerp(lerp(h(i,j),h(i+1,j),u-i),lerp(h(i,j+1),h(i+1,j+1),u-i),v-j)-128)/126;
}
export const fracture=(x,y)=>.67*scan(x*.46,y*.37)+.31*scan(x*1.19,y*1.54)+.17*scan(x*2.83,y*3.31);
const tone=(s,u)=>{
  const light=Math.max(1-smoothstep(0,14,s),...fissures.map(f=>.51*(1-smoothstep(0,6,Math.abs(s-f.s)))));
  const k=.19+light*.49+.13*scan(s,u);
  return [.83*k,k,.89*k];
};

export function ceiling(s,u) {
  const [x,z]=cavePoint(s,u*caveWidth(s));
  const y=POOL+caveHeight(s)-1.26*u**4+.33*Math.sin(4.5*u+.71*s)+fracture(s,x)*.73;
  return [x,y,z,s*.29,x*.32,tone(s,u)];
}
function wall(s,sign,t) {
  const [x,y,z]=ceiling(s,sign);
  const base=caveFloor(x,z);
  const shift=Math.sin(t*Math.PI)*(.22*Math.sin(9.3*t+.42*s)+fracture(s*.77,t*6)*.81);
  return [x+shift,lerp(base,y,t),z,s*.24,t*1.74,tone(s,t)];
}

export function interior() {
  const g=new Surface(),n=caveLength/cell*slotLength;
  // Every 31.25 cm down the passage, every 12–20 cm across it.
  const station=j=>j*caveLength/n;
  g.grid(passage,n,(u,v,i,j)=>{
    const s=station(j),[x,z]=cavePoint(s,(2*u-1)*caveWidth(s));
    return [x,caveFloor(x,z),z,x*.37,z*.33,tone(s,u)];
  },null,true);
  for (const side of [-1,1]) g.grid(wallRows,n,(t,v,i,j)=>wall(station(j),side,t),null,side>0);
  const start=(passage-slotWidth)/2;
  const slot=(i,j)=>i>=start && i<start+slotWidth && fissures.some(f=>station(j)>=f.s && station(j)<f.s+f.span);
  g.grid(passage,n,(u,v,i,j)=>ceiling(station(j),2*u-1),slot);
  g.grid(passage,wallRows,(u,v)=>{
    const sign=u<.5?-1:1;
    const [x,y,z]=ceiling(caveLength,2*u-1);
    const edge=wall(caveLength,sign,v);
    const edgeOffset=edge[0]-ceiling(caveLength,sign)[0];
    return [x+edgeOffset*(2*u-1)**4,lerp(caveFloor(x,z),y,v),
      z-.31*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)*(1+fracture(x,v*6)),u*3,v*2,tone(caveLength,u)];
  },null,true);
  // Cut through the mountain to real surface openings. The throat narrows
  // irregularly between the cave roof and the four surveyed rim edges.
  for (const f of fissures) {
    for (let face=0;face<4;face++) g.grid(face<2?f.span/cell*slotLength:slotWidth,84,(u,t)=>{
      const across=face<2?face:u, along=face<2?u:face-2;
      const s=f.s+along*f.span;
      const [a,h,b]=ceiling(s,2*(start+slotWidth*across)/passage-1);
      const [x,top,z]=rim(f.x+cell*across,500+s);
      const q=Math.sin(Math.PI*t);
      const neck=(.5-across)*f.width+.35*fracture(3*t,along*6);
      return [lerp(a,x,t)+q*neck,lerp(h,top,t),lerp(b,z,t)+q*.31*fracture(across*4,t*9),
        u,t*13,tone(s,t)];
    },null,face===0 || face===3);
  }
  return g.geometry();
}

// Span the cut terrain strip. Its foot and crest share the exact terrain
// vertices. The two jambs follow the displaced stone at the first station.
export function escarpment() {
  const g=new Surface();
  for (let section=-1;section<=1;section++) {
    const start=[381.25,396.875,403.125][section+1],span=section?15.625:6.25;
    const columns=section ? span/cell*flank : passage;
    const profiles=Array.from({length:columns+1},(_,i)=>{
      const u=i/columns,x=Math.fround(start+span*u);
      const foot=ground(x,500),crest=ground(x,500+cell);
      const blend=section ? (section<0?u:1-u)**3 : 0;
      const fade=smoothstep(0,3,18.75-Math.abs(x-400));
      // Meet the uncut slope at both ends, then ease into the vertical
      // jambs. Both grids share the entire joint, including its depth.
      const t=(1-fade)*wallRows/(wallRows+cliffRows);
      const head=section ? lerp(lerp(POOL+5.13,ceiling(0,section)[1],blend),
        lerp(foot,crest,wallRows/(wallRows+cliffRows)),1-fade) : ceiling(0,2*u-1)[1];
      return {x,foot,crest,head,blend,fade,z:500+cell*t};
    });
    if (section) g.grid(columns,wallRows,(u,v,i)=>{
      const {x,foot,head,blend,fade,z}=profiles[i];
      const [jamb,jambY]=wall(0,section,v);
      const y=blend===1 ? jambY : lerp(foot,head,v),depth=lerp(500,z,v);
      const point=fade ? [x+(jamb-400-cell*section)*blend,y,depth] : rim(x,depth);
      return [...point,x*.25,y*.26,[.68,.76,.71]];
    },null,true);
    g.grid(columns,cliffRows,(u,t,i)=>{
      const {x,head,crest,fade,z}=profiles[i];
      const y=lerp(head,crest,t);
      const shift=fade*Math.sin(t*Math.PI)*(.63+fracture(x,y)*1.25);
      const depth=lerp(z,500+cell,t)+shift;
      const point=fade ? [x,y,depth] : rim(x,depth);
      return [...point,x*.227,y*.23,[.84,.91,.89]];
    },null,true);
  }
  return g.geometry();
}
