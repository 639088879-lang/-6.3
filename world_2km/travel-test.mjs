import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';
import { installControls } from './src/controls.js';
import { Traveler, STATURE } from './src/traveler.js';
import { FollowCamera, safeDistance } from './src/follow-camera.js';
import { sampleTerrainHeight } from './src/height.js';
import { EYE_HEIGHT, SPAWN } from './src/config.js';

const page=await readFile(new URL('index.html',import.meta.url),'utf8');
assert.match(page,/<button [^>]*data-action="perspective"[^>]*aria-pressed="false"/);
assert.equal(page.match(/<fieldset>/g)?.length,4);
assert.match(page,/按住鼠标左键或右键拖动/);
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
const canvas=new EventTarget(),button=new EventTarget(),stick=new EventTarget(),jump=new EventTarget();
button.dataset={action:'perspective'};
jump.dataset={action:'jump'};
const captured=new Set();
canvas.setPointerCapture=id=>captured.add(id);
canvas.hasPointerCapture=id=>captured.has(id);
canvas.releasePointerCapture=id=>captured.delete(id);
const elements={'#settings-panel':{open:false},'#joystick-area':stick,'#joystick-knob':{style:{}},
  '#joystick-base':{getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})}};
globalThis.window=new EventTarget();
globalThis.document=Object.assign(new EventTarget(),{
  querySelector:id=>elements[id],querySelectorAll:()=>[button,jump],
});
globalThis.innerWidth=1024;
globalThis.innerHeight=768;
try {
  let jumps=0;
  const controls=installControls(canvas,state,{
    perspective:()=>{state.thirdPerson=!state.thirdPerson;},jump:()=>jumps++,
  });
  const finger=(id,x,y)=>({pointerType:'touch',pointerId:id,button:0,clientX:x,clientY:y});
  event(stick,'pointerdown',finger(1,50,3));
  event(canvas,'pointerdown',finger(2,700,300));
  event(button,'pointerdown',finger(3,990,710));
  event(window,'pointerup',{pointerId:3});
  event(button,'click',{detail:1,pointerId:1});
  assert.ok(state.thirdPerson && state.moveInput.y>.95);
  event(button,'pointerdown',finger(4,990,710));
  event(button,'click',{detail:0});
  assert.equal(state.thirdPerson,false,'one tap toggled twice');
  event(button,'click',{detail:0});
  assert.equal(state.thirdPerson,true,'standalone accessibility click');
  event(button,'keydown',{code:'Enter'});
  event(button,'click',{detail:0});
  assert.equal(state.thirdPerson,false,'keyboard click');
  event(button,'click',{detail:0});
  assert.equal(controls.pointers().joystick,1);
  assert.equal(controls.pointers().look,2);
  event(jump,'pointerdown',finger(6,950,450));
  event(window,'pointerup',{pointerId:6});
  assert.equal(jumps,1);
  assert.ok(state.moveInput.y>.95 && controls.pointers().look===2);
  event(window,'pointermove',finger(2,710,310));
  controls.applyLook();
  assert.ok(state.yaw<0 && state.pitch<-.16);
  for (const code of ['KeyV','KeyE']) {
    for (const repeat of [false,true]) event(window,'keydown',{code,repeat});
    assert.equal(state.thirdPerson,false);
    event(window,'keyup',{code});
    event(window,'keydown',{code,repeat:false});
    assert.equal(state.thirdPerson,true);
    event(window,'keyup',{code});
  }
  for (const code of ['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space']) {
    event(window,'keydown',{code});
    assert.ok(state.keys.has(code));
    event(window,'keyup',{code});
    assert.ok(!state.keys.has(code));
  }
  assert.equal(jumps,2);
  for (const pointerType of ['mouse','touch']) {
    controls.reset();
    const move=x=>({...finger(5,x,300),pointerType,buttons:1});
    event(canvas,'pointerdown',move(650));
    assert.equal(controls.pointers().look,5);
    const turns=[];
    for (const sensitivity of [.5,2]) {
      const yaw=state.yaw;
      state.sensitivity=sensitivity;
      event(window,'pointermove',move(sensitivity===2?670:660));
      controls.applyLook();
      turns.push(yaw-state.yaw);
    }
    assert.ok(Math.abs(turns[1]/turns[0]-4)<1e-6);
  }
  controls.reset();
  const mouse=(x,buttons=0,y=300)=>({...finger(7,x,y),pointerType:'mouse',
    buttons,button:buttons===2?2:buttons===4?1:0});
  state.sensitivity=1;
  const {yaw,pitch}=state;
  assert.equal(event(canvas,'contextmenu',{}),false);
  event(canvas,'pointerenter',mouse(80));
  // Node's EventTarget does not bubble from the canvas to the window.
  // Exercise both so a canvas-only hover handler cannot slip back in.
  event(canvas,'pointermove',mouse(100,0,280));
  event(window,'pointermove',mouse(100,0,280));
  event(canvas,'pointerdown',mouse(100,4));
  event(window,'pointermove',mouse(150,4));
  event(window,'pointermove',mouse(200,1)); // drag that started outside the canvas
  controls.applyLook();
  assert.deepEqual([state.yaw,state.pitch],[yaw,pitch]);
  assert.equal(controls.pointers().look,null);
  tick();
  for (const buttons of [1,2]) {
    const {yaw,pitch}=state;
    event(canvas,'pointerdown',mouse(80,buttons));
    assert.ok(captured.has(7));
    event(window,'pointermove',mouse(100,buttons,280));
    controls.applyLook();
    tick();
    assert.ok(Math.abs(state.yaw-yaw+.06)<1e-6 && Math.abs(state.pitch-pitch-.05)<1e-6);
    event(window,'pointerup',mouse(100));
    assert.equal(captured.size,0);
    const frozen=[state.yaw,state.pitch,camera.rotation.y,camera.rotation.x];
    event(canvas,'pointermove',mouse(950,0,32));
    event(window,'pointermove',mouse(950,0,32));
    controls.applyLook();
    tick();
    assert.deepEqual([state.yaw,state.pitch,camera.rotation.y,camera.rotation.x],frozen);
  }
  // A fast drag may finish between two frames. Render its movement once,
  // then leave both the target and the third-person camera at rest.
  const beforeDrag=state.yaw;
  event(canvas,'pointerdown',mouse(80,1));
  event(window,'pointermove',mouse(90,1));
  event(window,'pointerup',mouse(90));
  event(window,'pointermove',mouse(610));
  event(canvas,'pointerdown',finger(9,800,350)); // touch takes over before the next frame
  controls.applyLook();
  tick();
  assert.ok(Math.abs(state.yaw-beforeDrag+.03)<1e-6);
  assert.equal(camera.rotation.y,state.yaw);
  assert.equal(controls.pointers().look,9);
  event(window,'pointerup',{pointerId:9});
  const held=[state.yaw,state.pitch];
  controls.applyLook();
  tick();
  assert.equal(state.directLook,false);
  assert.deepEqual([state.yaw,state.pitch],held);
  assert.equal(camera.rotation.y,state.yaw);
  for (const mode of ['lostpointercapture','pointercancel','blur','visibilitychange','buttons','settings','overview']) {
    elements['#settings-panel'].open=mode==='settings';
    state.overview=mode==='overview';
    event(canvas,'pointerdown',mouse(200,1));
    if (mode==='visibilitychange') event(document,mode,{});
    else if (mode==='buttons') event(window,'pointermove',mouse(240));
    else if (mode==='blur' || mode==='lostpointercapture' || mode==='pointercancel') event(window,mode,mouse(240,1));
    assert.equal(controls.pointers().look,null,mode);
    assert.equal(captured.size,0);
    if (mode==='settings') {
      for (const code of ['KeyW','ArrowUp','ShiftLeft','Space']) event(window,'keydown',{code});
      assert.equal(state.keys.size,0);
      assert.equal(jumps,2);
    }
    elements['#settings-panel'].open=state.overview=false;
    event(window,'pointermove',mouse(900,1));
    controls.applyLook();
    assert.deepEqual([state.yaw,state.pitch],held);
    controls.reset();
  }
} finally {
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.innerWidth;
  delete globalThis.innerHeight;
}

for (const creative of [false,true]) for (const pitch of [-65,-7,0,75]) {
  const {x,z,yaw}=SPAWN;
  const foot=sampleTerrainHeight(x,z)+(creative?70:0);
  Object.assign(state,{x,z,yaw,playerY:foot+EYE_HEIGHT,creative,grounded:!creative,pitch:pitch*Math.PI/180});
  rig.reset();
  for (let i=0;i<100;i++) {
    const d=tick([],sampleTerrainHeight);
    assert.ok(d>3 && mesh.visible && body.fade.value===1,'body absent at frame '+i);
    assert.equal(mesh.position.y,foot);
    camera.updateMatrixWorld();
    for (const h of [0,STATURE]) {
      const ndc=new T.V(x,foot+h,z).project(camera);
      assert.ok(Math.abs(ndc.y)<.88 && Math.abs(ndc.x)<.01 && Math.abs(ndc.z)<1,'off screen '+ndc.toArray());
    }
  }
  state.thirdPerson=false;
  assert.equal(tick(),0);
  assert.equal(mesh.visible,false);
  state.thirdPerson=true;
}
Object.assign(state,{x:0,z:0,yaw:0,pitch:-.16,playerY:EYE_HEIGHT,creative:false,grounded:true});
// An automatic lift must stay steady when neither the camera input nor
// the ground changes. Test the return to an unobstructed view as well.
for (const slope of [.3,.5,.65,1]) {
  rig.reset();
  state.pitch=.5;
  const hill=(_x,z)=>slope*z;
  for (let i=0;i<100;i++) {
    const before=camera.position.clone();
    assert.ok(tick([],hill)>=2.35);
    assert.ok(camera.position.y>hill(0,camera.position.z)+.15);
    if (i>75) assert.ok(before.distanceTo(camera.position)<.001,'stationary camera oscillates on slope '+slope);
  }
  const lifted=camera.position.y;
  tick();
  assert.ok(camera.position.y<lifted && camera.position.y>lifted-1,'abrupt camera release');
  for (let i=0;i<60;i++) tick();
  assert.ok(camera.position.y<.6);
}
state.pitch=-.16;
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

const {FramePacer,loadSettings}=await import('./src/settings.js');
const pacer=new FramePacer();
for (const hz of [60,90,120,144]) for (const limit of [30,60,0]) {
  let rendered=0;
  for (let i=0;i<hz*10;i++) if (pacer.due(i*1000/hz,limit)) rendered++;
  assert.equal(rendered,10*(limit||hz));
}
assert.ok(pacer.due(0,30) && pacer.due(900,30) && !pacer.due(901,30));
const defaults={quality:null,limit:60,thirdPerson:false,showFps:false,sensitivity:1};
assert.deepEqual(loadSettings(),defaults);
try {
  for (const value of ['{invalid',JSON.stringify({quality:['low'],limit:90,showFps:1,thirdPerson:'false',sensitivity:25})]) {
    globalThis.localStorage={getItem:()=>value};
    assert.deepEqual(loadSettings(),defaults);
  }
} finally {
  delete globalThis.localStorage;
}
