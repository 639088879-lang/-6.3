import { MOUNTAIN_ROAD, WATER_NODES } from './config.js?v=20270102-21';
import { cavePoint, POOL, mouthX, mouthZ, lakeX, lakeZ } from './hydrology.js?v=20270102-21';
import { waterLanding } from './water-contact.js?v=20270102-21';

// Only named developer views can override the spawn. The last coordinate
// selects the underground layer when dropping onto a passage floor.
const bend=MOUNTAIN_ROAD.at(-2).map((v,i)=>(v+MOUNTAIN_ROAD.at(-1)[i])/2);
const views=new Map([
  ['meadow',[-325,85,Math.PI,-.07]],
  ['switchback',[...bend,Math.PI/2,-.22]],
  ['pool',[mouthX-10,mouthZ-2,-Math.PI/2,.15]],
  ['waterfall',[mouthX-3,mouthZ-27,Math.PI+.19,.11]],
  ['planks',[-459,374,-Math.PI/2,-.18]],
  ['hillside',[mouthX,mouthZ+10,0,-.48]],
  ['cave',[...cavePoint(18),Math.PI,.35,POOL+2]],
  ['grotto',[...cavePoint(65),Math.PI-.2,-.25,POOL+2]],
  ['wheat',[100,-155,Math.PI/2,-.15]],
  ['bridge',[...WATER_NODES.bridge,Math.PI-.284,-.22]],
  ['shore',[lakeX,lakeZ+156,0,-.23]],
  ['forest',[853,1304,.75,.025]],
]);

export function inspectionStart(name) {
  // Retain bookmarks from the earlier landscape.
  const view=views.get(name==='crest'?'hillside':name);
  if (!view) return null;
  const [x,z,yaw,pitch,playerY=Infinity]=view;
  return {...waterLanding({x,z,playerY}),yaw,pitch};
}

// Use actual animation frame intervals, including stalls. The simulation
// clamps its timestep to 50 ms, which would overstate FPS on slow devices.
export class FrameMeter {
  constructor() { this.reset(); }

  reset() {
    this.quality=this.readyAt=this.previous=this.result=null;
    this.intervals=[];
    this.duration=0;
  }

  sample(now,quality,ready) {
    if (quality!==this.quality) {
      this.reset();
      this.quality=quality;
    }
    if (this.previous===null) {
      if (!ready) { this.readyAt=null; return; }
      this.readyAt??=now;
      if (now-this.readyAt>=2000) this.previous=now;
      return;
    }
    const dt=now-this.previous;
    if (dt<=0) return;
    this.previous=now;
    this.intervals.push(dt);
    this.duration+=dt;
    if (this.duration<10000) return;
    const frames=this.intervals.length;
    this.intervals.sort((a,b)=>a-b);
    this.result={fps:frames*1000/this.duration,p95:this.intervals[Math.ceil(frames*.95)-1]};
    this.intervals.length=this.duration=0;
  }

  label(mirror) {
    const result=this.result;
    const sample=result ? result.fps.toFixed(1)+' fps · P95 '+result.p95.toFixed(1)+' ms' :
      this.previous===null ? '等待加载和预热' : '采样 '+Math.floor(this.duration/1000)+' / 10 秒';
    return this.quality+' · 镜面'+(mirror?'开':'关')+' · '+sample;
  }
}
