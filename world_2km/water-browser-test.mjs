// Exercise the preview's own simulation and WebGL passes without capturing
// any pixels. Only the test page has manual control over frame scheduling.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium, webkit } from 'playwright';
import { server } from './dev-server.mjs';
import { cavePoint } from './src/hydrology.js';

const engine=process.argv.includes('--webkit') ? webkit : chromium;
const quality=process.argv.includes('--low') ? 'low' : 'high';
const browser=await engine.launch(engine===chromium ? {args:['--enable-unsafe-swiftshader']} : {});
try {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const page=await browser.newPage({viewport:{width:768,height:512},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{ if (!r.ok()) errors.push(r.status()+' '+r.url()); });
  page.on('console',m=>{
    if (m.type()==='error' || /WebGL: INVALID|context lost/i.test(m.text())) errors.push(m.text().slice(0,500));
  });
  await page.route('**/src/main.js*',async route=>{
    const response=await route.fetch();
    const source=(await response.text()).replaceAll('requestAnimationFrame(frame);','');
    await route.fulfill({response,body:source+`
      window.visit=name=>{
        if (name) {
          Object.assign(state,inspectionStart(name));
          follow.reset();
          land();
        }
        do scheduler.update(state.x,state.z); while (scheduler.stats.pending);
      };
      window.ready=()=>{
        scheduler.animate(state,.016);
        if (assetStreamer.errors.length) throw Error(assetStreamer.errors.join(','));
        return !scheduler.wheat.pending && !scheduler.woodland.queue.length &&
          !assetStreamer.dirty.size && !assetStreamer.pending && scheduler.material.userData.textures.every(t=>t.image);
      };
      window.draw=()=>{
        frame(performance.now());
        const gl=renderer.getContext();
        gl.finish();
        const {x,z,groundY,water,gpu}=window.__QINGYE_WORLD_DEBUG__();
        return {x,z,groundY,water,gpu,error:gl.getError()};
      };
      window.walkCave=(route,thirdPerson)=>{
        window.visit('waterfall');
        if (state.thirdPerson!==thirdPerson) perspective();
        state.delta=1/60;
        let jumps=0,steps=0;
        state.keys.add('KeyW');
        for (const [x,z] of route) {
          if (z===515 || z===540) jump();
          while (Math.hypot(x-state.x,z-state.z)>.14) {
            state.yaw=Math.atan2(state.x-x,state.z-z);
            const air=!state.grounded;
            move(state.delta);
            setCameraFromState();
            if (air && state.grounded) jumps++;
            if (++steps>4000 || Math.abs(state.groundY-112)>1.5 || camera.position.y<111 || camera.position.y>119)
              throw Error('Passage failure near '+[state.x,state.z,state.groundY,camera.position.y]);
          }
        }
        state.keys.clear();
        return {jumps,steps,visible:traveler.mesh.visible};
      };`});
  });
  const url='http://127.0.0.1:'+server.address().port+'/world_2km/?test=waterfall&quality='+quality;
  await page.goto(url,{timeout:90000});
  assert.deepEqual(errors,[]);
  const start=await page.evaluate(()=>{
    const {x,z}=window.__QINGYE_WORLD_DEBUG__();
    return [x,z,document.querySelectorAll('.hud-card p').length];
  });
  assert.deepEqual(start,[390,498,2]);
  const path=[[400,498],...Array.from({length:68},(_,i)=>cavePoint(i))];
  for (const third of [true,false]) {
    const result=await page.evaluate(([path,third])=>window.walkCave(path,third),[path,third]);
    assert.equal(result.jumps,2);
    assert.equal(result.visible,third);
    console.log(third?'Third person':'First person',result);
  }
  for (const name of ['waterfall','crest','cave','grotto','wheat','bridge','pier','forest']) {
    await page.evaluate(view=>window.visit(view),name);
    await page.waitForFunction(()=>window.ready(),null,{timeout:90000,polling:20});
    const stats=await page.evaluate(()=>window.draw());
    console.log(engine.name(),quality,name,stats.gpu.triangles,'triangles, mirror',stats.water.reflection);
    assert.deepEqual(errors,[]);
    assert.equal(stats.error,0);
    assert.ok(stats.gpu.triangles>0 && Number.isFinite(stats.groundY));
    assert.equal(stats.water.reflection,quality==='high' && !['cave','grotto','forest'].includes(name));
  }
} finally {
  server.close();
  await browser.close();
}
