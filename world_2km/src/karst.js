import { relief } from '../assets/karst-relief.js?v=20261230-17';
import { fallZ, ledge, POOL, cavePoint, caveLength, caveWidth, caveHeight, caveFloor, fissures, opening } from './hydrology.js?v=20261230-17';
import { surfaceHeight as ground } from './height.js?v=20261230-17';
import { lerp, smoothstep } from './noise.js?v=20261230-17';
import { Surface } from './riparian-mesh.js?v=20261230-17';
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';

const cell=3.125, passage=56, wallRows=26, cliffRows=72, flank=7;
const slotWidth=6, slotLength=10;
// Split the terrain triangles on the same lattice as the replacement rock.
// The order follows TerrainChunk's west, +Z, east, -Z edge traversal.
export function rimDivisions(x,z) {
  if (x<ledge.left-cell || x>ledge.right || z<fallZ-cell || z>ledge.back) return null;
  const across=Math.abs(x+cell/2-400)<cell ? passage/2 : flank;
  const along=z===fallZ ? wallRows+cliffRows : 1;
  return [
    opening(x-cell,z) ? along : 1,
    z+cell===fallZ && opening(x,z+cell) ? across : 1,
    opening(x+cell,z) ? along : 1,
    1,
  ];
}

// The terrain height must be sampled at the same float32 coordinates as
// the adjoining mesh, including the joints around the cave entrance.
function rim(x,z) {
  x=Math.fround(x);
  z=Math.fround(z);
  return [x,ground(x,z),z];
}

// On the two side seams follow the lower slope up to the crest. Avoid
// sampling the plunge pool when estimating a slope on the upper layer.
export function rimNormal(x,z,target) {
  const near=z<ledge.crest ? z-cell : Math.max(ledge.crest,z-cell);
  const dx=(ground(x-cell,z)-ground(x+cell,z))/(2*cell);
  const dz=(ground(x,near)-ground(x,z+cell))/(z+cell-near);
  return target.set(dx,1,dz).normalize();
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
      const [x,top,z]=rim(f.x+cell*across,fallZ+s);
      const q=Math.sin(Math.PI*t);
      const neck=(.5-across)*f.width+.35*fracture(3*t,along*6);
      return [lerp(a,x,t)+q*neck,lerp(h,top,t),lerp(b,z,t)+q*.31*fracture(across*4,t*9),
        u,t*13,tone(s,t)];
    },null,face===0 || face===3);
  }
  return g.geometry();
}

// The projecting rock carries the upstream bed above the lower grade.
// Only the lip and light wells need finer edge splits than the mountain.
function rockShelf(g) {
  const point=(x,z)=>{
    const [a,h,b]=rim(x,z);
    const id=g.p.length/3;
    g.p.push(a,h,b);
    g.uv.push(a*.23,b*.23);
    g.color.push(1,1,1);
    return id;
  };
  const hole=(x,z)=>fissures.some(f=>x===f.x && z>=f.z && z<f.z+f.span);
  for (let z=ledge.crest;z<ledge.back;z+=cell) for (let x=ledge.left;x<ledge.right;x+=cell) {
    if (hole(x,z)) continue;
    const lip=Math.abs(x+cell/2-400)<cell ? passage/2 : flank;
    const center=point(x+cell/2,z+cell/2),ring=[];
    function edge(a,b,dx,dz,count) {
      for (let i=0;i<count;i++) ring.push(point(a+dx*i/count,b+dz*i/count));
    }
    edge(x,z,0,cell,hole(x-cell,z)?slotLength:1);
    edge(x,z+cell,cell,0,hole(x,z+cell)?slotWidth:1);
    edge(x+cell,z+cell,0,-cell,hole(x+cell,z)?slotLength:1);
    edge(x+cell,z,-cell,0,z===ledge.crest?lip:hole(x,z-cell)?slotWidth:1);
    for (let i=0;i<ring.length;i++) g.indices.push(center,ring[i],ring[(i+1)%ring.length]);
  }
}

// Span the cut terrain strip. Its foot and crest share the exact terrain
// vertices. The two jambs follow the displaced stone at the first station.
export function escarpment() {
  const g=new Surface();
  rockShelf(g);
  const shelfCount=g.p.length/3;
  for (let section=-1;section<=1;section++) {
    const start=[ledge.left,400-cell,400+cell][section+1],span=section?ledge.right-400-cell:2*cell;
    const columns=section ? span/cell*flank : passage;
    const profiles=Array.from({length:columns+1},(_,i)=>{
      const u=i/columns,x=Math.fround(start+span*u);
      const foot=ground(x,fallZ),crest=ground(x,ledge.crest);
      const blend=section ? (section<0?u:1-u)**3 : 0;
      const fade=smoothstep(0,9,ledge.right-400-Math.abs(x-400));
      // Meet the uncut slope at both ends, then ease into the vertical
      // jambs. Both grids share the entire joint, including its depth.
      const t=(1-fade)*wallRows/(wallRows+cliffRows);
      const head=section ? lerp(lerp(foot+Math.min(5.37,(crest-foot)*.4),ceiling(0,section)[1],blend),
        lerp(foot,crest,wallRows/(wallRows+cliffRows)),1-fade) : ceiling(0,2*u-1)[1];
      return {x,foot,crest,head,blend,fade,z:fallZ+cell*t};
    });
    if (section) g.grid(columns,wallRows,(u,v,i)=>{
      const {x,foot,head,blend,fade,z}=profiles[i];
      const [jamb,jambY]=wall(0,section,v);
      const y=blend===1 ? jambY : lerp(foot,head,v),depth=lerp(fallZ,z,v);
      const point=fade ? [x+(jamb-400-cell*section)*blend,y,depth] : rim(x,depth);
      const light=1-.16*fade;
      return [...point,x*.25,y*.26,[light,light,light]];
    },null,true);
    g.grid(columns,cliffRows,(u,t,i)=>{
      const {x,head,crest,fade,z}=profiles[i];
      // Round the upper beds into the shelf and project broad buttresses
      // towards the pool on either side of the recessed watercourse.
      const round=fade*smoothstep(.71,1,t);
      const y=lerp(head,crest,t+.88*(1-t)*round);
      const buttress=smoothstep(3,12,Math.abs(x-400))*(1.24+.67*Math.sin(x*.37));
      const shift=fade*Math.sin(t*Math.PI)*(.63-buttress+fracture(x,y)*1.25);
      const base=lerp(z,ledge.crest,t);
      // Taper inward displacement as the rock joins the stream bed.
      // Otherwise the last fractured rows fold behind the walkable rim.
      const room=ledge.crest-base;
      const depth=base+(shift>0 ? shift*room/Math.hypot(shift,room) : shift);
      const point=fade ? [x,y,depth] : rim(x,depth);
      const light=1-.16*fade*(1-round);
      return [...point,x*.227,y*.23,[light,light,light]];
    },null,true);
  }
  const geometry=g.geometry();
  const {position,normal}=geometry.attributes,n=new T.V();
  // The triangulated shelf has duplicated UV vertices at each fan.
  // Match them, the upper lip and the mountain along the three shared sides.
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i),z=position.getZ(i);
    if (i>=shelfCount && z!==ledge.crest && x!==ledge.left && x!==ledge.right) continue;
    rimNormal(x,z,n);
    normal.setXYZ(i,n.x,n.y,n.z);
  }
  return geometry;
}
