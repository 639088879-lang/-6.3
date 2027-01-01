import { relief } from '../assets/karst-relief.js?v=20270101-20';
import { mouthX, mouthZ, portal, POOL, cavePoint, caveLength, caveWidth, caveHeight, caveFloor, fissures, opening } from './hydrology.js?v=20270101-20';
import { sampleTerrainHeight as ground } from './height.js?v=20270101-20';
import { lerp, smoothstep } from './noise.js?v=20270101-20';
import { Surface } from './riparian-mesh.js?v=20270101-20';

const cell=3.125, passage=56, wallRows=26, archRows=12, flank=5;
const slotWidth=6, slotLength=10;
// Match the actual arch and skylights on each of the four terrain edges.
export function rimDivisions(x,z) {
  if (x<portal.left-cell || x>portal.right || z<mouthZ-cell || z>mouthZ+caveLength) return null;
  const across=Math.abs(x+cell/2-mouthX)<cell ? passage/2 : flank;
  const along=z===mouthZ ? wallRows+archRows : slotLength;
  return [
    opening(x-cell,z) ? along : 1,
    opening(x,z+cell) ? (z+cell===mouthZ?across:slotWidth) : 1,
    opening(x+cell,z) ? along : 1,
    opening(x,z-cell) ? (z===portal.back?across:slotWidth) : 1,
  ];
}

// The terrain height must be sampled at the same float32 coordinates as
// the adjoining mesh, including the joints around the cave entrance.
function rim(x,z) {
  x=Math.fround(x);
  z=Math.fround(z);
  return [x,ground(x,z),z];
}

// A signed scan, sampled in rock metres at two scales. Use the same joints
// across ceiling, walls and entrance so there is no enclosing outer cave mesh.
function scan(x,y) {
  const u=x*14,v=y*14,i=Math.floor(u),j=Math.floor(v);
  const h=(a,b)=>relief.charCodeAt((a&127)+128*(b&127));
  return (lerp(lerp(h(i,j),h(i+1,j),u-i),lerp(h(i,j+1),h(i+1,j+1),u-i),v-j)-128)/126;
}
export const fracture=(x,y)=>.67*scan(x*.46,y*.37)+.31*scan(x*1.19,y*1.54)+.17*scan(x*2.83,y*3.31);
const tone=(s,u)=>{
  // Centre the bounce on each opening, including the longer middle slot.
  // Keep a diffuse floor under the scan even where the sun is occluded.
  let light=1-smoothstep(0,16,s);
  for (const f of fissures) {
    const distance=Math.abs(s-f.s-f.span*.5);
    light=Math.max(light,.68*(1-smoothstep(f.span*.5,8+f.span*.5,distance)));
  }
  const k=.36+light*.36+.08*scan(s,u);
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
      const [x,top,z]=rim(f.x+cell*across,mouthZ+s);
      const q=Math.sin(Math.PI*t);
      const neck=(.5-across)*f.width+.35*fracture(3*t,along*6);
      return [lerp(a,x,t)+q*neck,lerp(h,top,t),lerp(b,z,t)+q*.31*fracture(across*4,t*9),
        u,t*13,tone(s,t)];
    },null,face===0 || face===3);
  }
  return g.geometry();
}

// One cell deep. The arch joins the cave's first row to the hill without
// covering any of the ordinary terrain or changing its material.
export function caveMouth() {
  const g=new Surface();
  for (const side of [-1,0,1]) {
    const start=[portal.left,mouthX-cell,mouthX+cell][side+1];
    const span=side ? portal.right-mouthX-cell : 2*cell;
    const columns=side ? span/cell*flank : passage;
    const profiles=Array.from({length:columns+1},(_,i)=>{
      const u=i/columns,x=Math.fround(start+span*u);
      const foot=ground(x,mouthZ),top=ground(x,portal.back);
      const blend=side ? (side<0 ? u : 1-u)**2 : 1;
      const t=wallRows/(wallRows+archRows);
      const head=lerp(lerp(foot,top,t),ceiling(0,side || 2*u-1)[1],blend);
      return {x,foot,head,top,blend,z:mouthZ+cell*t*(1-blend)};
    });
    if (side) g.grid(columns,wallRows,(u,v,i)=>{
      const {x,foot,head,blend,z}=profiles[i];
      const [jamb,jambY]=wall(0,side,v);
      const y=blend===1 ? jambY : lerp(foot,head,v),depth=lerp(mouthZ,z,v);
      const point=blend ? [x+(jamb-mouthX-cell*side)*blend,y,depth] : rim(x,depth);
      return [...point,x*.25,y*.26,tone(0,u)];
    },null,true);
    g.grid(columns,archRows,(u,t,i)=>{
      const {x,head,top,blend,z}=profiles[i];
      const y=lerp(head,top,t),depth=lerp(z,portal.back,t);
      const point=blend ? [x,y,depth] : rim(x,depth);
      return [...point,x*.25,y*.26,tone(0,u)];
    },null,true);
  }
  return g.geometry();
}
