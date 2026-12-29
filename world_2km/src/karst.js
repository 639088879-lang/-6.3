import { relief } from '../assets/karst-relief.js?v=20261228-14';
import { POOL, cavePoint, caveLength, caveWidth, caveHeight, caveFloor, fissures } from './hydrology.js?v=20261228-14';
import { sampleTerrainHeight as ground } from './height.js?v=20261228-14';
import { lerp, smoothstep } from './noise.js?v=20261228-14';
import { Surface } from './riparian-mesh.js?v=20261228-14';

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
  const g=new Surface(),n=240;
  // Every 31.25 cm down the passage, every 12–20 cm across it.
  const station=j=>j*caveLength/n;
  g.grid(56,n,(u,v,i,j)=>{
    const s=station(j),[x,z]=cavePoint(s,(2*u-1)*caveWidth(s));
    return [x,caveFloor(x,z),z,x*.37,z*.33,tone(s,u)];
  },null,true);
  for (const side of [-1,1]) g.grid(26,n,(t,v,i,j)=>wall(station(j),side,t));
  const slot=(i,j)=>fissures.some(f=>i>=25 && i<31 && station(j)>=f.s && station(j)<f.s+f.span);
  g.grid(56,n,(u,v,i,j)=>ceiling(station(j),2*u-1),slot);
  g.grid(56,26,(u,v)=>{
    const sign=u<.5?-1:1;
    const [x,y,z]=ceiling(caveLength,2*u-1);
    const edge=wall(caveLength,sign,v);
    const edgeOffset=edge[0]-ceiling(caveLength,sign)[0];
    return [x+edgeOffset*(2*u-1)**4,lerp(caveFloor(x,z),y,v),
      z-.31*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)*(1+fracture(x,v*6)),u*3,v*2,tone(caveLength,u)];
  });
  // Cut through the mountain to real surface openings. The throat narrows
  // irregularly between the cave roof and the four surveyed rim edges.
  for (const f of fissures) {
    for (let face=0;face<4;face++) g.grid(face<2?Math.round(f.span/.3125):6,84,(u,t)=>{
      const across=face<2?face:u, along=face<2?u:face-2;
      const s=f.s+along*f.span;
      const [a,h,b]=ceiling(s,(25+6*across)/28-1);
      const x=f.x+3.125*across,z=500+s;
      const top=ground(x,z);
      const q=Math.sin(Math.PI*t);
      const neck=(.5-across)*f.width+.35*fracture(3*t,along*6);
      return [lerp(a,x,t)+q*neck,lerp(h,top,t),lerp(b,z,t)+q*.31*fracture(across*4,t*9),
        u,t*13,tone(s,t)];
    });
  }
  return g.geometry();
}

// Span the cut terrain strip. Its foot and crest share the exact terrain
// vertices. The two jambs follow the displaced stone at the first station.
export function escarpment() {
  const g=new Surface();
  for (let section=-1;section<=1;section++) {
    const start=[381.25,396.875,403.125][section+1],span=section?15.625:6.25;
    const columns=section?100:56;
    if (section) g.grid(columns,22,(u,v)=>{
      const x=start+u*span,side=section || 1;
      const blend=section ? (section<0?u:1-u)**3 : 0;
      const [jamb,head]=wall(0,side,v);
      const y=lerp(ground(x,500),POOL+5.13,v);
      return [x+(jamb-400-3.125*side)*blend,lerp(y,head,blend),500,
        x*.25,y*.26,[.68,.76,.71]];
    });
    g.grid(columns,148,(u,t)=>{
      const x=start+span*u;
      const shoulder=section ? (section<0?u:1-u)**3 : 0;
      const y0=section?lerp(POOL+5.13,ceiling(0,section)[1],shoulder):ceiling(0,2*u-1)[1];
      const y=lerp(y0,ground(x,503.125),t);
      const fade=smoothstep(0,3,18.75-Math.abs(x-400));
      const shift=fade*Math.sin(t*Math.PI)*(.63+fracture(x,y)*1.25);
      return [x,y,500+3.125*t+shift,x*.227,y*.23,[.84,.91,.89]];
    });
  }
  return g.geometry();
}
