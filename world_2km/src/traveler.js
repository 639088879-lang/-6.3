// A single skinned draw, in metres. Local forward is -Z. Cross sections
// describe the cut of the clothes and blend across elbows, knees and ankles.
import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { sceneLighting } from './atmosphere.js?v=20270101-19';
import { smoothstep } from './noise.js?v=20270101-19';

export const STATURE=1.72;
const coat=0x555840, canvas=0x707052, cuff=0x383c32, boot=0x4a3328, sole=0x271f1b;
const trousers=0x3f4646, skin=0x9a694e, hair=0x2e241e;

function tailoredMesh() {
  const points=[],colors=[],bindings=[],indices=[];
  // [height, lateral radius, depth radius, centre Z, centre X, joint blend]
  function piece(primary,color,rows,secondary=primary,sides=16,fold=.025) {
    const tint=new T.C(color);
    const start=points.length/3;
    for (const [j,[y,w,d,z=0,x=0,blend=0]] of rows.entries()) {
      for (let i=0;i<sides;i++) {
        const a=2*Math.PI*i/sides;
        const seam=Math.sin(a*5+y*8)+.45*Math.cos(a*7-y*12);
        const r=1+fold*seam;
        const shade=1+2*fold*seam-(j===0?.11:0);
        points.push(x+w*r*Math.cos(a),y,z+d*r*Math.sin(a));
        colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
        bindings.push(primary,secondary,blend);
        if (j) {
          const u=start+(j-1)*sides+i,v=start+(j-1)*sides+(i+1)%sides;
          indices.push(u,u+sides,v,v,u+sides,v+sides);
        }
      }
    }
    const top=start+(rows.length-1)*sides;
    for (let i=1;i<sides-1;i++) indices.push(start,start+i,start+i+1,top,top+i+1,top+i);
  }

  // Pelvis, fitted field jacket, hem, shoulder yoke, folded hood and collar.
  piece(0,trousers,[[.77,.125,.088],[.84,.174,.115],[.96,.158,.098]]);
  piece(0,coat,[[.825,.193,.135],[.86,.194,.138,0,0,.12],[.94,.168,.117,0,0,.4],
    [.986,.178,.131,0,0,.7],[1.045,.159,.117,0,0,.85],[1.19,.188,.132,0,0,1],
    [1.31,.214,.136,-.012,0,1],[1.392,.218,.103,0,0,1],[1.44,.095,.08,0,0,1]],1,24);
  piece(0,cuff,[[.82,.194,.138],[.845,.197,.14]]);
  piece(1,canvas,[[1.303,.218,.14,-.01],[1.37,.223,.126],[1.411,.18,.097],[1.444,.08,.08]]);
  piece(1,coat,[[1.205,.04,.027,.137],[1.24,.109,.055,.137],[1.32,.149,.081,.115],
    [1.365,.141,.073,.126],[1.395,.14,.075,.10],[1.438,.11,.068,.066]],1,20,.05);
  piece(1,cuff,[[1.383,.13,.118],[1.455,.105,.101],[1.48,.1,.094]]);
  piece(2,skin,[[1.427,.067,.065],[1.5,.063,.071,-.018],[1.53,.074,.09,-.045],
    [1.592,.085,.105,-.034],[1.66,.079,.09,-.026]],2,18,0);
  piece(2,hair,[[1.49,.076,.051,.02],[1.547,.092,.079,.016],[1.645,.094,.094,-.014]]);
  piece(2,cuff,[[1.585,.099,.119,-.021],[1.615,.102,.121,-.022],[1.635,.101,.118,-.021]],2,22);
  piece(2,coat,[[1.627,.101,.12,-.021],[1.674,.091,.101,-.019],
    [1.707,.061,.067,-.017],[STATURE,.018,.019,-.018]],2,22);
  for (const side of [-1,1]) {
    const thigh=side<0?3:8, calf=thigh+1, foot=thigh+2, arm=thigh+3, wrist=thigh+4;
    const leg=.096*side, shoulder=.213*side, elbow=.257*side;
    piece(calf,trousers,[[.135,.063,.07,.004,leg],[.18,.079,.076,.002,leg],
      [.21,.065,.065,0,leg],[.31,.08,.082,.012,leg],[.419,.065,.069,0,leg,.14],
      [.465,.078,.086,-.012,leg,.52],[.50,.079,.081,-.014,leg,.86],
      [.55,.075,.085,-.007,leg,1],[.69,.093,.098,0,leg,1],
      [.81,.103,.115,0,leg*.92,1],[.88,.091,.104,0,leg*.88,1]],thigh);
    piece(foot,sole,[[0,.064,.14,-.055,leg],[.036,.069,.145,-.055,leg]],foot,16,0);
    piece(foot,boot,[[.03,.068,.144,-.055,leg],[.065,.067,.14,-.055,leg],
      [.092,.065,.107,-.026,leg],[.121,.06,.081,0,leg,.54],[.166,.071,.083,.005,leg,1]],calf);
    piece(wrist,coat,[[.833,.046,.055,-.063,elbow],[.879,.053,.059,-.053,elbow],
      [.947,.058,.073,-.029,elbow],[1.018,.078,.077,0,elbow,.2],
      [1.065,.068,.072,.009,elbow,.56],[1.12,.075,.08,.009,elbow,.96],
      [1.24,.079,.087,0,shoulder*1.10,1],[1.338,.074,.087,0,shoulder,1],
      [1.389,.043,.054,0,shoulder*.92,1]],arm);
    piece(wrist,cuff,[[.815,.045,.051,-.068,elbow],[.85,.053,.06,-.061,elbow]]);
    piece(wrist,skin,[[.671,.019,.023,-.098,elbow],[.707,.029,.045,-.107,elbow],
      [.755,.031,.052,-.09,elbow],[.812,.027,.035,-.07,elbow],[.845,.031,.034,-.067,elbow]],wrist,12,0);
    piece(wrist,skin,[[.725,.012,.016,-.147,elbow*.95],[.789,.017,.022,-.119,elbow*.96]],wrist,8,0);
  }
  const g=new T.k();
  g.setAttribute('position',new T.F(points,3));
  g.setAttribute('color',new T.F(colors,3));
  g.setAttribute('binding',new T.F(bindings,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.boundingSphere.radius+=.5;
  return g;
}

export class Traveler {
  constructor() {
    this.pose=Array.from({length:13},()=>new T.e());
    this.fade={value:0};
    const jacket=new T.x({vertexColors:true,roughness:.92,metalness:0});
    const depth=new T.aE({depthPacking:T.aF});
    const skinShader=shader=>{
      shader.uniforms.joints={value:this.pose};
      shader.uniforms.showBody=this.fade;
      shader.vertexShader='attribute vec3 binding; uniform mat4 joints[13];\n'+shader.vertexShader
        .replace('void main() {',`void main() {
          mat4 joint=joints[int(binding.x)]*(1.-binding.z)+joints[int(binding.y)]*binding.z;
        `)
        .replace('#include <beginnormal_vertex>','vec3 objectNormal=mat3(joint)*normal;')
        .replace('#include <begin_vertex>','vec3 transformed=(joint*vec4(position,1.)).xyz;');
      shader.fragmentShader='uniform float showBody;\n'+shader.fragmentShader
        .replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          if (showBody<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>showBody) discard;
        `);
    };
    jacket.onBeforeCompile=shader=>{sceneLighting(shader);skinShader(shader);};
    depth.onBeforeCompile=skinShader;
    this.mesh=new T.M(tailoredMesh(),jacket);
    this.mesh.customDepthMaterial=depth;
    this.mesh.name='Traveler';
    this.mesh.visible=false;
    this.mesh.castShadow=this.mesh.receiveShadow=true;
    this.tmp=new T.e();
    this.phase=this.time=this.motion=this.run=this.air=this.strideYaw=0;
  }

  // All joint matrices transform from bind space into the current pose.
  joint(i,parent,x,y,z,bend,turn=0,roll=0) {
    const m=this.pose[i].copy(this.pose[parent]),t=this.tmp;
    m.multiply(t.makeTranslation(x,y,z)).multiply(t.makeRotationY(turn))
      .multiply(t.makeRotationZ(roll)).multiply(t.makeRotationX(bend)).multiply(t.makeTranslation(-x,-y,-z));
  }

  update(state,dt,distance,footY) {
    this.fade.value=smoothstep(.46,1.16,distance);
    this.mesh.visible=state.thirdPerson && !state.overview && this.fade.value>0;
    if (!this.mesh.visible) return;
    this.mesh.position.set(state.x,footY,state.z);
    this.mesh.rotation.y=state.yaw;
    const forward=state.forwardSpeed||0, lateral=state.strafeSpeed||0;
    const speed=Math.hypot(forward,lateral), blend=1-Math.exp(-13*dt);
    const direction=forward<0?-1:1;
    this.motion+=(smoothstep(.015,1.45,speed)-this.motion)*blend;
    this.run+=(smoothstep(2,4.1,speed)-this.run)*blend;
    this.air+=(Number(!state.grounded && !state.creative)-this.air)*(1-Math.exp(-18*dt));
    const turn=speed>.01 ? Math.atan2(-lateral*direction,Math.abs(forward)) : 0;
    this.strideYaw+=(turn-this.strideYaw)*blend;
    this.time+=dt;
    this.phase+=dt*6.283*direction*Math.min(1.82,speed/(1.45+this.run*1.36))*(1-this.air);
    const step=Math.sin(this.phase), gait=this.motion*(1-this.air);
    const breath=Math.sin(this.time*2.3);
    const bob=.003*breath+(.017+.017*this.run)*gait*Math.cos(2*this.phase)-.025*this.air;
    // Keep the supporting sole grounded as the hips move through the stride.
    const lift=1-Math.cos((.41+.23*this.run)*step*gait);
    this.pose[0].makeTranslation(0,bob-.61*lift,0);
    this.joint(1,0,0,.94,0,-.026-.13*this.run-.085*this.air+.009*breath,-.11*step*gait,.029*step*gait);
    this.joint(2,1,0,1.47,0,.025+.088*this.run,.066*step*gait+.03*Math.sin(this.time*.9));
    for (const side of [-1,1]) {
      const i=side<0?3:8, cycle=side*step, swing=side*Math.cos(this.phase);
      const flex=Math.max(0,direction*swing);
      const knee=(.09+(.72+.55*this.run)*flex*flex)*gait+(.85+side*.25)*this.air;
      const hip=(.41+.23*this.run)*cycle*gait+.45*knee+.29*this.air;
      this.joint(i,0,.096*side,.86,0,hip,this.strideYaw);
      this.joint(i+1,i,.096*side,.463,-.01,-knee);
      this.joint(i+2,i+1,.096*side,.108,0,knee-hip-.27*flex*gait);
      this.joint(i+3,1,.213*side,1.345,0,-cycle*(.34+.23*this.run)*gait-.15*this.run-.4*this.air,0,side*(.035+.24*this.air));
      this.joint(i+4,i+3,.257*side,1.064,.009,.08+.12*gait+.63*this.run+.45*this.air);
    }
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.customDepthMaterial.dispose();
  }
}
