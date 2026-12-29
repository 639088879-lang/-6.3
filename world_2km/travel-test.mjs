import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';
import { installControls } from './src/controls.js';
import { Traveler, STATURE } from './src/traveler.js';
import { FollowCamera, safeDistance } from './src/follow-camera.js';
import { EYE_HEIGHT } from './src/config.js';

const page=await readFile(new URL('index.html',import.meta.url),'utf8');
assert.match(page,/<button [^>]*data-action="perspective"[^>]*aria-pressed="false"/);
const rig=new FollowCamera(), camera=new T.b(60,4/3,.08,5000);
const body=new Traveler();
const state={x:0,z:0,playerY:EYE_HEIGHT,grounded:true,yaw:0,pitch:-.16,thirdPerson:false,
  keys:new Set(),moveInput:{x:0,y:0}};
const flat=()=>0;
const dt=1/60;
function tick(obstacles=[],terrain=flat) {
  const distance=rig.update(camera,state,dt,terrain,()=>obstacles);
  body.update(state,dt,distance,state.playerY-EYE_HEIGHT);
  return distance;
}
assert.equal(tick(),0);
assert.equal(camera.position.y,EYE_HEIGHT);
const mesh=body.mesh;
mesh.geometry.computeBoundingBox();
assert.ok(Math.abs(mesh.geometry.boundingBox.max.y-STATURE)<.00001);
assert.ok(mesh.geometry.index.count/3<4000);
assert.equal(mesh.visible,false);
for (const [mat,source] of [[mesh.material,T.f.meshphysical_vert],[mesh.customDepthMaterial,T.f.depth_vert]]) {
  const shader={uniforms:{},vertexShader:source,fragmentShader:''};
  mat.onBeforeCompile(shader);
  assert.equal(shader.uniforms.joints.value,body.pose);
  assert.ok(shader.vertexShader.indexOf('mat4 joint=')<shader.vertexShader.indexOf('joint*vec4(position'));
}

// Exercise the actual control module with simultaneous pointer identities.
// No page, screenshot renderer or browser driver is used.
const event=(target,type,data)=>target.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),data));
const canvas=new EventTarget(),button=new EventTarget(),stick=new EventTarget();
button.dataset={action:'perspective'};
const elements={'#joystick-area':stick,'#joystick-knob':{style:{}},
  '#joystick-base':{getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})}};
globalThis.window=new EventTarget();
globalThis.document=Object.assign(new EventTarget(),{
  querySelector:id=>elements[id],querySelectorAll:()=>[button],
});
globalThis.innerWidth=1024;
globalThis.innerHeight=768;
try {
  const controls=installControls(canvas,state,{perspective:()=>{state.thirdPerson=!state.thirdPerson;}});
  const finger=(id,x,y)=>({pointerType:'touch',pointerId:id,button:0,clientX:x,clientY:y});
  event(stick,'pointerdown',finger(1,50,3));
  event(canvas,'pointerdown',finger(2,700,300));
  event(button,'pointerdown',finger(3,990,710));
  event(button,'click',{detail:1});
  assert.ok(state.thirdPerson && state.moveInput.y>.95);
  assert.equal(controls.pointers().joystick,1);
  assert.equal(controls.pointers().look,2);
  event(window,'pointermove',finger(2,710,310));
  controls.applyLook();
  assert.ok(state.yaw<0 && state.pitch<-.16);
  for (const repeat of [false,true,true]) event(window,'keydown',{code:'KeyV',repeat});
  assert.equal(state.thirdPerson,false);
  event(window,'keyup',{code:'KeyV'});
  event(window,'keydown',{code:'KeyV',repeat:false});
  assert.equal(state.thirdPerson,true);
  controls.reset();
} finally {
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.innerWidth;
  delete globalThis.innerHeight;
}

state.yaw=0;
const initial=tick();
assert.ok(initial>0 && initial<.5);
for (let i=0;i<65;i++) tick();
assert.ok(mesh.visible && rig.distance>3.4);
const trunk={x:0,z:1.7,r:.13,bottom:0,top:8};
const stop=tick([trunk]);
assert.ok(stop>1 && camera.position.z<1.34);
assert.ok(tick()>stop && rig.distance<2);
const wall=(x,z)=>Math.max(0,z*2.7);
for (let i=0;i<40;i++) {
  state.pitch=-1.05+i*.055;
  tick([],wall);
  assert.ok(camera.position.y>wall(camera.position.x,camera.position.z)+.15);
}
assert.equal(safeDistance({x:0,y:5,z:0},{x:0,y:0,z:1},3,flat,[{...trunk,top:3}]),3);
const snapshot=()=>body.pose.flatMap(m=>m.elements);
state.pitch=-.16;
for (let i=0;i<50;i++) tick();
let before=snapshot();
for (const [speed,grounded] of [[0,true],[1.65,true],[4.35,true],[4.35,false]]) {
  Object.assign(state,{forwardSpeed:speed,grounded});
  for (let i=0;i<22;i++) tick();
  const after=snapshot();
  assert.ok(after.every(Number.isFinite));
  assert.notDeepEqual(after,before);
  before=after;
}
assert.ok(body.air>.98 && body.run>.98);
state.thirdPerson=false;
for (let i=0;i<55;i++) tick();
assert.equal(mesh.visible,false);
assert.deepEqual(camera.position.toArray(),[0,EYE_HEIGHT,0]);
body.dispose();
console.log('Perspective controls, contact camera and 13-joint poses passed');
