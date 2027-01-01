import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { server } from './dev-server.mjs';

const landscape = { width: 1180, height: 820 };
const errors = [];
const DEG = Math.PI / 180;
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/world_2km/';
  const page = await browser.newPage({ viewport: landscape, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  page.setDefaultTimeout(90000);
  const cdp = await page.context().newCDPSession(page);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('requestfailed', request => errors.push(request.url()));
  await page.goto(url + '?quality=low');
  await page.waitForFunction(() => window.__QINGYE_WORLD_DEBUG__?.().pending === 0, null, { timeout: 90000 });

  const read = () => page.evaluate(() => window.__QINGYE_WORLD_DEBUG__());
  const frames = (n = 1) => page.evaluate(async n => {
    for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame);
    return window.__QINGYE_WORLD_DEBUG__();
  }, n);
  const tap = action => page.locator('[data-action="' + action + '"]').tap();
  const center = async selector => {
    const box = await page.locator(selector).boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  };
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const pitchSwipe = steps => page.evaluate(async steps => {
    const canvas = document.querySelector('canvas');
    let clientY = steps < 0 ? innerHeight * .9 : innerHeight * .1;
    const send = type => canvas.dispatchEvent(new PointerEvent(type, {
      pointerType: 'touch', pointerId: 88, bubbles: true, clientX: innerWidth * .6, clientY,
    }));
    send('pointerdown');
    for (let i = 0; i < Math.abs(steps); i++) {
      clientY += innerHeight * .12 * Math.sign(steps);
      send('pointermove');
      await new Promise(requestAnimationFrame);
    }
    send('pointerup');
  }, steps);
  const stopped = async () => {
    const before = await read();
    assert.equal(before.pointers.joystick, null);
    assert.deepEqual(before.moveInput, { x: 0, y: 0 });
    const after = await frames(3);
    assert.equal(after.x, before.x);
    assert.equal(after.z, before.z);
    const knob = await center('#joystick-knob'), base = await center('#joystick-base');
    assert.ok(Math.hypot(knob.x - base.x, knob.y - base.y) < .1);
  };

  // Use the actual camera transform and check the four corners of the near
  // plane on every rendered walking frame, including takeoff and landing.
  await page.evaluate(async () => {
    const terrain = performance.getEntriesByType('resource').find(r => r.name.includes('/src/terrain.js'));
    const { sampleTerrainHeight } = await import(terrain.name);
    window.metrics = { frames: 0, minClearance: Infinity, minEye: Infinity, maxY: -Infinity, minY: Infinity, violations: [] };
    function monitor() {
      const s = window.__QINGYE_WORLD_DEBUG__();
      const m = window.metrics, c = s.camera;
      if (!s.creative && !s.overview) {
        const floor = sampleTerrainHeight(s.x, s.z);
        m.frames++;
        m.minY = Math.min(m.minY, floor);
        m.maxY = Math.max(m.maxY, floor);
        m.minEye = Math.min(m.minEye, Math.min(s.playerY, c.y) - floor);
        if (Math.min(s.playerY, c.y) < s.groundY + s.eyeHeight - 1e-6 || s.groundY < floor - 1e-6) m.violations.push('eye');
        const half = c.near * Math.tan(c.fov * Math.PI / 360);
        const a = c.matrix;
        for (const x of [-half, half]) for (const y of [-half, half]) {
          const corner = i => a[12 + i] + a[i] * x * innerWidth / innerHeight + a[4 + i] * y - a[8 + i] * c.near;
          const clearance = corner(1) - sampleTerrainHeight(corner(0), corner(2));
          m.minClearance = Math.min(m.minClearance, clearance);
          if (clearance <= 0) m.violations.push('near');
        }
      }
      requestAnimationFrame(monitor);
    }
    requestAnimationFrame(monitor);
  });
  const layout = async () => {
    const problems = await page.evaluate(() => {
      const problems = [];
      if (document.querySelector('.help').getClientRects().length) problems.push('desktop hint');
      const boxes = [...document.querySelectorAll('button,.hud-card,.joystick-area')].filter(el => el.getClientRects().length);
      for (const el of boxes) {
        const a = el.getBoundingClientRect();
        if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) problems.push('offscreen ' + el.textContent);
        for (const other of boxes) {
          if (el === other) continue;
          const b = other.getBoundingClientRect();
          if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) problems.push(el.textContent + '/' + other.textContent);
        }
      }
      return problems;
    });
    assert.deepEqual(problems, []);
  };
  const screenshot = async name => {
    await layout();
    const pixels = await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => {
      const canvas = document.querySelector('canvas');
      const temp = document.createElement('canvas');
      temp.width = canvas.width;
      temp.height = canvas.height;
      const ctx = temp.getContext('2d');
      ctx.drawImage(canvas, 0, 0);
      const { data } = ctx.getImageData(0, 0, temp.width, temp.height);
      let black = 0, white = 0, skyBelow = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (Math.max(r, g, b) < 12) black++;
        if (Math.min(r, g, b) > 245) white++;
        if (i > data.length * .65 && r === 167 && g === 193 && b === 207) skyBelow++;
      }
      resolve({ black, white, skyBelow });
    })));
    await page.screenshot({ path: 'screenshots/qingye_world_2km_' + name + '.png', scale: 'css' });
    console.log(name, pixels);
    assert.deepEqual(pixels, { black: 0, white: 0, skyBelow: 0 });
  };

  const initial = await read();
  assert.equal(initial.creative, false);
  assert.equal(initial.speed, 1);
  assert.ok(initial.camera.fov >= 55 && initial.camera.fov <= 65);
  await screenshot('spawn');
  await page.setViewportSize({ width: 820, height: 600 });
  await frames();
  const stick = await center('#joystick-base');
  const out = { ...stick, x: stick.x + 200, y: stick.y - 160 };
  await touch('touchStart', stick);
  await touch('touchMove', { ...stick, x: stick.x + 2 });
  assert.deepEqual((await read()).moveInput, { x: 0, y: 0 });
  await touch('touchMove', out);
  const moving = await frames(2);
  assert.ok(Math.hypot(moving.x - initial.x, moving.z - initial.z) > 0);
  await touch('touchEnd');
  await stopped();

  await touch('touchStart', stick);
  await touch('touchMove', out);
  const finger = { x: 790, y: 220, id: 2 };
  await touch('touchStart', out, finger);
  const both = await read();
  assert.ok(both.pointers.joystick && both.pointers.look && both.pointers.joystick !== both.pointers.look);
  await touch('touchMove', out, { ...finger, x: 750 });
  await touch('touchEnd', finger);
  assert.equal((await read()).pointers.joystick, both.pointers.joystick);
  await touch('touchCancel');
  await stopped();
  console.log('Release outside, dead zone, concurrent touch and cancellation passed');

  // Real CDP contacts, including a non-primary finger (no synthesized click).
  const forward = { ...stick, y: stick.y - 49 };
  const buttonPoint = async (action, id) => ({ ...await center('[data-action="' + action + '"]'), id });
  const stillMoving = (a, b) => {
    assert.ok(a.pointers.joystick && a.pointers.joystick === b.pointers.joystick);
    assert.deepEqual(a.moveInput, b.moveInput);
    assert.ok(b.z < a.z);
  };
  await tap('reset');
  await touch('touchStart', forward);
  const walking = await frames();
  const jumpButton = await buttonPoint('jump', 3);
  await touch('touchStart', forward, finger, jumpButton);
  const airborne = await frames(2);
  assert.equal(new Set([airborne.pointers.joystick, airborne.pointers.look, airborne.pointers.jump]).size, 3);
  assert.ok(airborne.pointers.look && airborne.pointers.jump && airborne.playerY > airborne.groundY + airborne.eyeHeight);
  stillMoving(walking, airborne);
  await touch('touchEnd', jumpButton);
  const released = await frames(2);
  assert.equal(released.pointers.jump, null);
  assert.equal(released.pointers.look, airborne.pointers.look);
  stillMoving(airborne, released);
  await touch('touchEnd');
  await stopped();

  await tap('creative');
  await touch('touchStart', forward);
  const flying = await frames();
  const up = await buttonPoint('rise', 2), down = await buttonPoint('descend', 3);
  await touch('touchStart', forward, up);
  const rising = await frames(2);
  stillMoving(flying, rising);
  assert.ok(rising.pointers.rise && rising.playerY > flying.playerY && rising.vertical === 1);
  await touch('touchStart', forward, up, down);
  const balanced = await frames();
  assert.ok(balanced.pointers.descend && balanced.pointers.descend !== balanced.pointers.rise);
  assert.equal(balanced.vertical, 0);
  await touch('touchEnd', up);
  const descending = await frames(2);
  stillMoving(balanced, descending);
  assert.ok(descending.vertical === -1 && descending.playerY < balanced.playerY);
  await touch('touchEnd', down);
  const horizontal = await frames(2);
  stillMoving(descending, horizontal);
  assert.equal(horizontal.vertical, 0);
  await touch('touchEnd');
  await stopped();
  await tap('creative');
  console.log('Concurrent stick, look, jump, rise and descend passed');

  await page.evaluate(() => {
    const area = document.querySelector('#joystick-area');
    const base = document.querySelector('#joystick-base').getBoundingClientRect();
    const params = { pointerType: 'touch', pointerId: 73, clientX: base.right, clientY: base.top, bubbles: true };
    const moving = () => window.__QINGYE_WORLD_DEBUG__().moveInput.x;
    for (const type of ['pointercancel', 'blur', 'visibilitychange', 'overview', 'reset']) {
      area.dispatchEvent(new PointerEvent('pointerdown', params));
      window.dispatchEvent(new PointerEvent('lostpointercapture', params));
      window.dispatchEvent(new PointerEvent('contextmenu', params));
      if (type === 'pointercancel') document.querySelector('[data-action="speed"]').click();
      if (!moving()) throw new Error('premature stop before ' + type);
      if (type === 'overview' || type === 'reset') document.querySelector('[data-action="' + type + '"]').click();
      else if (type === 'visibilitychange') document.dispatchEvent(new Event(type));
      else window.dispatchEvent(new PointerEvent(type, params));
      if (moving()) throw new Error('stuck on ' + type);
      if (type === 'overview') document.querySelector('[data-action="overview"]').click();
    }
  });
  await stopped();
  await tap('reset');
  const start = await read();
  await touch('touchStart', finger);
  for (let i = 1; i <= 10; i++) {
    await touch('touchMove', { ...finger, x: finger.x - i * 41 });
    await frames();
  }
  await touch('touchEnd');
  const turned = await frames();
  const yaw = (turned.yaw - start.yaw) / DEG;
  assert.ok(Math.abs(yaw - 75) < 2, 'half-screen yaw ' + yaw);
  for (const down of [true, false]) {
    for (let i = 0; i < (down ? 7 : 15); i++) {
      const previous = await read();
      await touch('touchStart', { ...finger, x: 510, y: down ? 30 : 570 });
      await touch('touchMove', { ...finger, x: 510, y: down ? 570 : 30 });
      await touch('touchEnd');
      const next = await frames();
      const change = (next.pitch - previous.pitch) / DEG;
      assert.ok(Math.abs(change) <= 10.01 && (down ? change <= 0 : change >= 0));
      assert.ok(next.pitch >= -65 * DEG && next.pitch <= 75 * DEG);
    }
    assert.equal((await read()).pitch, (down ? -65 : 75) * DEG);
  }
  console.log('Half-screen yaw', yaw.toFixed(2), 'pitch limits and direction passed');

  // A smaller viewport keeps software rendering fast during the long walk.
  await page.setViewportSize({ width: 540, height: 390 });
  await tap('reset');
  await tap('jump');
  const jump = await frames(2);
  assert.ok(jump.playerY > jump.groundY + jump.eyeHeight);
  await page.waitForFunction(() => window.__QINGYE_WORLD_DEBUG__().grounded);
  const testSpeeds = async () => {
    const speeds = [];
    for (let i = 0; i < 4; i++) {
      const speed = (await read()).speed;
      speeds.push(speed);
      await page.keyboard.down('w');
      const [before, after] = await page.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        const a = window.__QINGYE_WORLD_DEBUG__();
        await new Promise(requestAnimationFrame);
        return [a, window.__QINGYE_WORLD_DEBUG__()];
      });
      await page.keyboard.up('w');
      assert.ok(Math.abs(Math.hypot(after.x - before.x, after.z - before.z) - 13 * speed * after.delta) < 1e-5);
      await tap('speed');
    }
    assert.deepEqual(speeds.sort((a, b) => a - b), [1, 3, 8, 20]);
  };
  await testSpeeds();
  await tap('speed');
  await tap('speed');
  assert.equal((await read()).speed, 20);
  // Keep the camera at its lower stop on both slopes, including LOD changes.
  // Each swipe step is capped at 10 degrees. Start at the current spawn tilt.
  await pitchSwipe(Math.ceil(((await read()).pitch / DEG + 65) / 10));
  assert.equal((await read()).pitch, -65 * DEG);
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.__QINGYE_WORLD_DEBUG__().z < 415);
  await page.keyboard.up('w');
  await page.keyboard.down('s');
  await page.waitForFunction(() => window.__QINGYE_WORLD_DEBUG__().z > 520);
  await page.keyboard.up('s');
  console.log('Walking, jumping and both slope directions passed');

  await tap('creative');
  assert.equal((await read()).creative, true);
  await testSpeeds();
  for (const [action, sign] of [['rise', 1], ['descend', -1]]) {
    const button = await center('[data-action="' + action + '"]');
    const from = await read();
    await touch('touchStart', button);
    const to = await frames(3);
    await touch('touchEnd');
    assert.ok(sign * (to.playerY - from.playerY) > 0);
    assert.equal((await read()).vertical, 0);
  }
  for (const key of ['c', 'Shift', 'Space']) {
    const before = await read();
    await page.keyboard.down(key);
    const after = await frames(2);
    await page.keyboard.up(key);
    assert.ok((key === 'Space' ? 1 : -1) * (after.playerY - before.playerY) > 0);
  }
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.__QINGYE_WORLD_DEBUG__().playerY > 340);
  await page.keyboard.up('Space');
  await page.setViewportSize(landscape);
  await pitchSwipe(-5);
  await frames(2);
  await screenshot('ridges');
  await page.setViewportSize({ width: 820, height: 1180 });
  await frames();
  await layout();
  const high = await read();
  await tap('creative');
  const landed = await frames(2);
  assert.equal(landed.creative, false);
  assert.equal(landed.x, high.x);
  assert.equal(landed.z, high.z);
  assert.equal(landed.playerY, landed.groundY + landed.eyeHeight);
  assert.equal(landed.camera.y, landed.playerY);
  await layout();
  const metrics = await page.evaluate(() => window.metrics);
  assert.deepEqual(metrics.violations, []);
  assert.ok(metrics.maxY - metrics.minY > 90);
  assert.deepEqual(errors, []);
  console.log('Flight, speed steps, landing and touch layouts passed', metrics);
} finally {
  server.close();
  await browser.close();
}
