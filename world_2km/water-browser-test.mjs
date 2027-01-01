// Exercise the preview's own simulation and WebGL passes without capturing
// any pixels. Only the test page has manual control over frame scheduling.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium, webkit } from 'playwright';
import { server } from './dev-server.mjs';
import { cavePoint, mouthX, mouthZ } from './src/hydrology.js';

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
      window.draw=(step=40)=>{
        frame(Math.max(performance.now(),lastFrame+step));
        const gl=renderer.getContext();
        gl.finish();
        const {x,z,groundY,water,gpu}=window.__QINGYE_WORLD_DEBUG__();
        return {x,z,groundY,water,gpu,error:gl.getError()};
      };
      // A query around the actual main-camera draw also checks clipping,
      // depth rejection and the shader's discard. No pixels are read.
      window.inspectTraveler=async()=>{
        const gl=renderer.getContext(), mesh=traveler.mesh;
        const query=gl.createQuery();
        let draws=0;
        mesh.onBeforeRender=(r,s,c)=>{
          if (c===camera) gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);
        };
        mesh.onAfterRender=(r,s,c)=>{
          if (c===camera) { gl.endQuery(gl.ANY_SAMPLES_PASSED); draws++; }
        };
        const {error}=window.draw();
        mesh.onBeforeRender=mesh.onAfterRender=()=>{};
        if (draws) {
          gl.flush();
          const start=performance.now();
          while (!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)) {
            if (performance.now()-start>30000) throw Error('Traveler query timed out');
            await new Promise(resolve=>setTimeout(resolve,10));
          }
        }
        const passed=draws && gl.getQueryParameter(query,gl.QUERY_RESULT);
        gl.deleteQuery(query);
        const {position:p,binding:b}=mesh.geometry.attributes;
        let extent=0,clipped=0;
        for (let i=0;i<p.count;i++) {
          const a=new T.V().fromBufferAttribute(p,i);
          const v=a.clone().applyMatrix4(traveler.pose[b.getX(i)])
            .lerp(a.applyMatrix4(traveler.pose[b.getY(i)]),b.getZ(i)).applyMatrix4(mesh.matrixWorld).project(camera);
          extent=Math.max(extent,Math.abs(v.x),Math.abs(v.y));
          if (Math.abs(v.z)>=1) clipped++;
        }
        return {draws,passed,error,extent,clipped,attached:mesh.parent===scene,fade:traveler.fade.value,
          creative:state.creative,feet:mesh.position.y,ground:floorHeight(state.x,state.z,state.groundY),
          yaw:mesh.rotation.y-state.yaw};
      };
      window.fly=()=>{ for (let i=0;i<80;i++) move(.05); };
      window.crossHill=()=>{
        // Cross the pool, cave entrance and the three skylights using
        // the same foot probes and motion as a player in free flight.
        Object.assign(state,{x:${mouthX},z:${mouthZ-3},playerY:205,yaw:Math.PI,pitch:0,delta:1/60});
        follow.reset();
        state.keys.add('KeyW');
        let closest=Infinity;
        for (let i=0;i<340;i++) {
          move(state.delta);
          setCameraFromState();
          closest=Math.min(closest,follow.distance);
        }
        resetToSpawn();
        return closest;
      };
      window.walkCave=(route,thirdPerson)=>{
        window.visit('pool');
        if (state.thirdPerson!==thirdPerson) perspective();
        state.delta=1/60;
        let jumps=0,steps=0;
        state.keys.add('KeyW');
        for (const [x,z] of route) {
          if (z===${mouthZ+15} || z===${mouthZ+40}) jump();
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
  const url='http://127.0.0.1:'+server.address().port+'/world_2km/?test=pool&quality='+quality;
  await page.goto(url,{timeout:90000});
  assert.deepEqual(errors,[]);
  const start=await page.evaluate(()=>{
    const {x,z}=window.__QINGYE_WORLD_DEBUG__();
    return [x,z,document.querySelectorAll('.hud-card p').length];
  });
  assert.deepEqual(start,[mouthX-10,mouthZ-2,2]);
  await page.evaluate(()=>window.visit(null));
  const panel=page.locator('#settings-panel');
  const open=page.locator('#settings-open');
  const view=page.locator('[data-action="perspective"]');
  const choice=(name,value)=>panel.locator('button[name="'+name+'"][value="'+value+'"]');
  const debug=()=>page.evaluate(()=>window.__QINGYE_WORLD_DEBUG__());
  const checkView=async third=>{
    assert.equal((await debug()).thirdPerson,third);
    assert.equal(await choice('thirdPerson',third).getAttribute('aria-pressed'),'true');
    assert.equal(await view.getAttribute('aria-pressed'),String(third));
  };
  await page.keyboard.press('r');
  await view.tap();
  await checkView(true);
  for (const creative of [false,true]) {
    if (creative) {
      await page.locator('[data-action="creative"]').tap();
      await page.waitForSelector('html.creative');
      await page.locator('canvas').focus();
      await page.keyboard.down('Space');
      await page.evaluate(()=>window.fly());
      await page.keyboard.up('Space');
      await page.keyboard.press('v');
      await checkView(false);
      await open.tap();
      await choice('thirdPerson',true).click();
      await checkView(true);
      await panel.getByText('关闭').click();
    }
    const body=await page.evaluate(()=>window.inspectTraveler());
    console.log('First draw',body);
    assert.ok(body.attached && body.draws===1 && body.passed && body.error===0);
    assert.ok(body.extent<.9 && body.clipped===0 && body.fade===1 && body.yaw===0);
    assert.equal(body.creative,creative);
    if (creative) assert.ok(body.feet>body.ground+40);
    else assert.equal(body.feet,body.ground);
  }
  await page.keyboard.down('Space');
  assert.ok((await debug()).keys.includes('Space'),'settings retained the flight shortcut');
  await page.keyboard.up('Space');
  assert.ok(await page.evaluate(()=>window.crossHill())>3);
  await open.click();
  assert.equal(await panel.locator('fieldset').count(),4);
  await page.keyboard.press('v');
  await checkView(false);
  await choice('thirdPerson',true).click();
  await checkView(true);
  const ratios=[],chunks=[];
  for (const [id,n] of [['high',3],['medium',2],['low',0]]) {
    await choice('quality',id).click();
    const frame=await page.evaluate(()=>window.draw());
    const info=await debug();
    assert.equal(frame.error,0);
    assert.equal(info.quality,id);
    assert.equal(info.vegetation.cascades,n);
    ratios.push(info.pixelRatio);
    chunks.push(info.loadedChunks+info.pending);
  }
  assert.ok(ratios[0]>ratios[1] && ratios[1]>ratios[2]);
  assert.ok(chunks[0]>chunks[1] && chunks[1]>chunks[2]);
  for (const limit of [60,0,30]) {
    await choice('limit',limit).click();
    assert.equal((await debug()).limit,limit);
  }
  await panel.locator('input[name="showFps"]').check();
  await panel.locator('input[type="range"]').press('End');
  assert.equal((await debug()).sensitivity,2);
  await page.mouse.click(30,150);
  assert.equal(await panel.isVisible(),false);
  await page.waitForFunction(()=>window.ready(),null,{timeout:90000,polling:20});
  await page.goto(url.split('?')[0],{timeout:90000});
  await checkView(true);
  const restored=await debug();
  assert.equal(restored.quality,'low');
  assert.equal(restored.limit,30);
  assert.equal(restored.sensitivity,2);
  assert.ok(await page.locator('#live-fps').isVisible());
  await page.evaluate(()=>window.draw(750));
  assert.match(await page.locator('#live-fps').textContent(),/^\d+ FPS$/);
  await page.waitForFunction(()=>window.ready(),null,{timeout:90000,polling:20});
  await page.evaluate(()=>localStorage.removeItem('qingye.settings.v1'));
  await page.goto(url,{timeout:90000});
  assert.deepEqual(errors,[]);
  const path=[[mouthX,mouthZ-2],...Array.from({length:68},(_,i)=>cavePoint(i))];
  for (const third of [true,false]) {
    const result=await page.evaluate(([path,third])=>window.walkCave(path,third),[path,third]);
    assert.equal(result.jumps,2);
    assert.equal(result.visible,third);
    console.log(third?'Third person':'First person',result);
  }
  const mirrored=new Set(['pool','waterfall','wheat','bridge','shore']);
  for (const name of [...mirrored,'meadow','switchback','planks','hillside','cave','grotto','forest']) {
    await page.evaluate(view=>window.visit(view),name);
    await page.waitForFunction(()=>window.ready(),null,{timeout:90000,polling:20});
    const stats=await page.evaluate(()=>window.draw());
    console.log(engine.name(),quality,name,stats.gpu.triangles,'triangles, mirror',stats.water.reflection);
    assert.deepEqual(errors,[]);
    assert.equal(stats.error,0);
    assert.ok(stats.gpu.triangles>0 && Number.isFinite(stats.groundY));
    assert.equal(stats.water.reflection,quality==='high' && mirrored.has(name));
  }
} finally {
  server.close();
  await browser.close();
}
