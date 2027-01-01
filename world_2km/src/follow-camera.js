import { clamp } from './noise.js?v=20270102-21';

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
    this.distance=0;
    this.yaw=this.pitch=this.height=undefined;
  }

  update(camera,state,dt,terrain,nearby) {
    if (!state.thirdPerson) {
      this.reset();
      camera.position.set(state.x,state.playerY,state.z);
      camera.rotation.set(state.pitch,state.yaw,0,'YXZ');
      return 0;
    }
    // Start behind the shoulders even on a zero-delta first frame. Aim
    // below eye height so both boots stay in view while looking uphill.
    const entering=this.yaw===undefined;
    // Apply the mouse drag in its own frame, so no turn is left to play
    // after release. Touch smoothing and the obstacle sweep stay independent.
    const yaw=this.yaw=state.directLook ? state.yaw : damp(this.yaw??state.yaw,state.yaw,17,dt);
    const target=clamp(state.pitch-.077,-1.14,.19);
    this.height=clamp(damp(this.height??state.playerY,state.playerY,17,dt),state.playerY-.16,state.playerY+.20);
    const pivot={x:state.x,y:this.height-.51,z:state.z};
    const obstacles=nearby(BOOM);
    const direction=pitch=>({x:Math.sin(yaw)*Math.cos(pitch),y:-Math.sin(pitch),z:Math.cos(yaw)*Math.cos(pitch)});
    // Choose a safe target before damping. Feeding the previous lift back
    // into the slope test repeatedly drops and raises a stationary camera.
    let pitch=target;
    let dir=direction(pitch);
    let allowed=safeDistance(pivot,dir,BOOM,terrain,obstacles);
    // If the ground rises behind the player, lift the boom before
    // sacrificing framing. Every alternative needs its own full sweep.
    if (allowed<2.35) {
      for (const angle of [-.42,-.86]) {
        if (pitch<=angle) continue;
        const candidate=direction(angle);
        const space=safeDistance(pivot,candidate,BOOM,terrain,obstacles);
        if (space<2.35) continue;
        pitch=angle;
        dir=candidate;
        allowed=space;
        break;
      }
    }
    const eased=state.directLook ? pitch : damp(this.pitch??pitch,pitch,14,dt);
    if (Math.abs(eased-pitch)>.0001) {
      const candidate=direction(eased);
      const space=safeDistance(pivot,candidate,BOOM,terrain,obstacles);
      if (space>=Math.min(allowed,2.35)) {
        pitch=eased;
        dir=candidate;
        allowed=space;
      }
    }
    this.pitch=pitch;
    const d=this.distance=Math.min(allowed,entering?BOOM:damp(this.distance,BOOM,13,dt));
    camera.position.set(pivot.x+dir.x*d,pivot.y+dir.y*d,pivot.z+dir.z*d);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    return d;
  }
}
