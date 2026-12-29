import { clamp, smoothstep } from './noise.js?v=20261228-14';

const BOOM=3.55;
const damp=(current,target,rate,dt)=>target+(current-target)*Math.exp(-rate*dt);

// Sweep the near-plane footprint along the boom. Cylinder intersections
// are analytic, including thin trunks between terrain samples.
export function safeDistance(p,dir,length,terrain,obstacles,radius=.24) {
  let limit=length;
  const a=dir.x*dir.x+dir.z*dir.z;
  for (const c of obstacles) {
    const x=p.x-c.x,z=p.z-c.z;
    const b=x*dir.x+z*dir.z;
    const r=c.r+radius;
    const det=b*b-a*(x*x+z*z-r*r);
    if (det<0 || a<1e-8) continue;
    const start=Math.max(0,(-b-Math.sqrt(det))/a);
    const stop=Math.min(limit,(-b+Math.sqrt(det))/a);
    if (stop<start || start>=limit) continue;
    const bottom=(c.bottom??-Infinity)-radius,top=(c.top??Infinity)+radius;
    let entry=start;
    if (Math.abs(dir.y)<1e-7) {
      if (p.y<bottom || p.y>top) continue;
    } else {
      const t0=(bottom-p.y)/dir.y,t1=(top-p.y)/dir.y;
      entry=Math.max(start,Math.min(t0,t1));
      if (entry>Math.min(stop,Math.max(t0,t1))) continue;
    }
    limit=Math.max(0,entry-.035);
  }
  const clear=d=>p.y+dir.y*d>terrain(p.x+dir.x*d,p.z+dir.z*d,p.y+dir.y*d)+.17;
  const steps=Math.ceil(limit/.18);
  for (let i=1;i<=steps;i++) {
    let hi=i*limit/steps;
    if (clear(hi)) continue;
    let lo=(i-1)*limit/steps;
    for (let k=0;k<5;k++) {
      const mid=(hi+lo)*.5;
      if (clear(mid)) lo=mid;
      else hi=mid;
    }
    return lo;
  }
  return limit;
}

export class FollowCamera {
  constructor() { this.reset(); }

  reset() {
    this.distance=this.mix=0;
    this.yaw=this.pitch=this.height=undefined;
  }

  update(camera,state,dt,terrain,nearby) {
    const goal=Number(state.thirdPerson);
    this.mix=damp(this.mix,goal,10,dt);
    if (Math.abs(this.mix-goal)<.001) this.mix=goal;
    if (!this.mix) {
      this.reset();
      camera.position.set(state.x,state.playerY,state.z);
      camera.rotation.set(state.pitch,state.yaw,0,'YXZ');
      return 0;
    }
    const blend=smoothstep(0,1,this.mix);
    this.yaw=damp(this.yaw??state.yaw,state.yaw,17,dt);
    this.pitch=damp(this.pitch??state.pitch,state.pitch,14,dt);
    const yaw=state.yaw+(this.yaw-state.yaw)*blend;
    const pitch=state.pitch+(clamp(this.pitch-.077,-1.14,.83)-state.pitch)*blend;
    const dir={x:Math.sin(yaw)*Math.cos(pitch),y:-Math.sin(pitch),z:Math.cos(yaw)*Math.cos(pitch)};
    this.height=clamp(damp(this.height??state.playerY,state.playerY,17,dt),state.playerY-.16,state.playerY+.20);
    const pivot={x:state.x,y:state.playerY+(this.height-state.playerY-.21)*blend,z:state.z};
    const wanted=BOOM*blend;
    const allowed=safeDistance(pivot,dir,wanted,terrain,nearby(BOOM));
    // Retract immediately on impact. Damping is only safe on the return.
    this.distance=Math.min(allowed,damp(this.distance,wanted,13,dt));
    const d=this.distance;
    camera.position.set(pivot.x+dir.x*d,pivot.y+dir.y*d,pivot.z+dir.z*d);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    return d;
  }
}
