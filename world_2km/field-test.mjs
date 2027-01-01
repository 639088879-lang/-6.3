import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { CHUNK_COUNT } from './src/config.js';
import { server } from './dev-server.mjs';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const page = await browser.newPage({ viewport: { width: 160, height: 100 } });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || /WebGL: INVALID|context lost/i.test(m.text())) {
    if (errors.length < 3) console.error(m.text());
    errors.push(m.text());
  } });
  page.on('pageerror', e => { console.error(e); errors.push(e.message); });
  page.on('requestfailed', r => errors.push(r.url()));
  page.on('response', r => { if (!r.ok()) errors.push(r.url()); });
  page.setDefaultTimeout(150000);
  // Inject test-only navigation. No teleport or renderer access shipped in the app.
  await page.route('**/src/main.js*', async route => {
    const response = await route.fetch();
    // Drive the real frame function at fixed intervals. SwiftShader renders
    // checkpoints only, without racing a background loop during screenshots.
    const main = (await response.text()).replaceAll('requestAnimationFrame(frame);', '')
      .replace('renderer.render(scene, camera);', 'if (window.present) renderer.render(scene, camera);');
    await route.fulfill({ response, body: main + `
      window.visit = (x,z,yaw,pitch) => {
        Object.assign(state,{x,z,yaw,pitch});
        land();
        lastUpdate = null;
      };
      window.step = (count, settle = false) => {
        for (let i = 0; i < count; i++) {
          window.present = !settle && i === count - 1;
          frame(lastFrame + 50);
        }
        if (settle) {
          while (scheduler.stats.pending) scheduler.update(state.x, state.z);
          scheduler.animate(state,0);
          while (scheduler.wheat.pending) scheduler.animate(state,0);
          setCameraFromState();
        }
      };
      window.readyForComparison = () => {
        const grove=scheduler.woodland;
        do scheduler.animate(state,0); while (scheduler.wheat.pending || grove.dirty.size || grove.queue.length);
        if (grove.assets.errors.length) throw Error(grove.assets.errors.join(','));
        if (grove.assets.pending || scheduler.material.userData.textures.some(t=>!t.image)) return false;
        for (let i=0;i<91;i++) grove.assets.collect();
        return !scheduler.wheat.material || scheduler.wheat.stats().ready;
      };
      window.draw = () => {
        onResize();
        renderer.render(scene,camera);
        return canvas.toDataURL();
      };
      window.graphics = renderer;
      window.contactDifference = () => {
        // Hold time, location and camera fixed. Suppress only stem contact
        // for the comparison frame, then restore the real trail.
        onResize();
        const gl = renderer.getContext();
        function readPixels() {
          renderer.render(scene,camera);
          const pixels = new Uint8Array(canvas.width * canvas.height * 4);
          gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          return pixels;
        }
        const { player, trail } = scheduler.wheat.wind;
        const samples = [player.value, ...trail.value];
        const saved = samples.map(v => v.clone());
        const walking = readPixels();
        player.value.z = 0;
        for (const v of trail.value) v.w = 0;
        const untouched = readPixels();
        samples.forEach((v,i) => v.copy(saved[i]));
        let changed = 0;
        for (let i = 0; i < walking.length; i += 4) {
          if (Math.abs(walking[i] - untouched[i]) > 12) changed++;
        }
        return changed;
      };
      window.scan = () => {
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.canvas.width = canvas.width;
        ctx.canvas.height = canvas.height;
        ctx.drawImage(canvas,0,0);
        const { data } = ctx.getImageData(0,400,canvas.width,400);
        let white = 0, sky = 0, black = 0, golden = 0;
        for (let i = 0; i < data.length; i+=4) {
          const r=data[i],g=data[i+1],b=data[i+2];
          if (Math.min(r,g,b) > 245) white++;
          if (Math.max(r,g,b) < 12) black++;
          if (r===167 && g===193 && b===207) sky++;
          if (r>175 && g-b>45) golden++;
        }
        return {white,sky,black,golden};
      };
    ` });
  });
  await page.goto('http://127.0.0.1:' + server.address().port + '/world_2km/?quality=high');
  await page.addStyleTag({ content: '.hud,.dev-controls,.touch-controls{display:none!important}' });
  const read = () => page.evaluate(() => window.__QINGYE_WORLD_DEBUG__());
  const frames = n => page.evaluate(n => window.step(n), n);
  const visit = async (...location) => {
    await page.evaluate(coords => { window.visit(...coords); window.step(1,true); }, location);
    // Compare stable GPU counts after asynchronous trees and grass have settled.
    await page.waitForFunction(()=>window.readyForComparison());
  };
  const waitForField = async () => {
    await page.waitForFunction(() => window.__QINGYE_WORLD_DEBUG__().wheat.ready);
    await frames(1);
    const {wheat} = await read();
    assert.equal(wheat.pending, 0);
    assert.ok(wheat.instances.every(n => n > 0));
  };
  const shot = async name => {
    await page.setViewportSize({width: 1280, height: 800});
    const [data,pixels] = await page.evaluate(() => [window.draw(),window.scan()]);
    console.log('Lower half',pixels);
    if (name !== 'overview') {
      assert.equal(pixels.white + pixels.sky + pixels.black, 0);
      assert.ok(pixels.golden > 10000);
    }
    await writeFile('screenshots/qingye_world_2km_' + name + '.png',Buffer.from(data.split(',')[1],'base64'));
    console.log('Rendered',name);
    await page.setViewportSize({width: 160, height: 100});
    assert.deepEqual(errors.slice(0,1), []);
  };
  const road = [-315, 370, Math.atan2(58,-7), -.16];
  await visit(...road);
  await waitForField();
  const first = await read();
  console.log('Field',first.wheat,first.gpu);
  await shot('wheat');
  await visit(-315, 370, -.08, -.52);
  await shot('ears');
  await page.keyboard.down('w');
  await frames(8);
  await page.keyboard.up('w');
  const walk = await page.evaluate(() => {
    const gl = window.graphics.getContext();
    for (const {program} of window.graphics.info.programs) {
      const location = gl.getUniformLocation(program,'player');
      if (!location) continue;
      return { gpu: [...gl.getUniform(program,location)], state: window.__QINGYE_WORLD_DEBUG__() };
    }
  });
  assert.ok(walk);
  const {x, z, wheat} = walk.state;
  assert.deepEqual(wheat.player, [x,z,1]);
  assert.ok(Math.hypot(x-walk.gpu[0], z-walk.gpu[1]) < .0001 && walk.gpu[2] === 1);
  assert.ok(z < road[1] - 2 && wheat.time > first.wheat.time);
  assert.ok(wheat.trail.some(([px,pz,t,w]) => w && Math.hypot(px-x,pz-z)>1 && wheat.time-t<.91));
  const changedPixels = await page.evaluate(() => window.contactDifference());
  assert.ok(changedPixels > 100);
  console.log('Walk',walk.gpu,wheat.trail, { changedPixels });
  await frames(22);
  assert.ok(await page.evaluate(() => {
    const {x, z, wheat} = window.__QINGYE_WORLD_DEBUG__();
    return wheat.trail.every(([px,pz]) => px === x && pz === z);
  }));
  let baseline;
  const outside = [0, -900, 0, -.4]; // Beyond the last wheat cells.
  for (let i = 0; i < 3; i++) {
    if (i) {
      await visit(...road);
      await waitForField();
      assert.deepEqual((await read()).wheat.instances, first.wheat.instances);
    }
    await visit(...outside);
    await frames(1);
    const empty = await read();
    console.log('Unloaded',i,empty.gpu,empty.wheat.disposed);
    assert.equal(empty.wheat.batches, 0);
    assert.deepEqual(empty.wheat.instances,[0,0,0,0]);
    if (!i) baseline = empty.gpu;
    else assert.deepEqual(empty.gpu, baseline);
  }
  await page.keyboard.press('o');
  await page.evaluate(() => window.step(1,true));
  assert.equal((await read()).loadedChunks, CHUNK_COUNT);
  await page.waitForFunction(()=>window.readyForComparison());
  await shot('overview');
  assert.deepEqual(errors, []);
  console.log('Wheat rendering, GPU player position, trail decay and streaming passed');
} finally {
  server.close();
  await browser.close();
}
