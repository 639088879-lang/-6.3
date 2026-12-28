import { clamp } from './noise.js?v=20261227-2';

const DEG = Math.PI / 180;
const FRAME_LIMIT = 14 * DEG;

// Keep ownership through capture loss, cancellation and a second finger on
// the canvas. Safari's Touch.identifier and PointerEvent.pointerId differ.
export function installControls(canvas, state, actions) {
  const area = document.querySelector('#joystick-area');
  const base = document.querySelector('#joystick-base');
  const knob = document.querySelector('#joystick-knob');
  const stick = { element: area, pointerId: null };
  const look = { element: canvas, pointerId: null };
  const flight = { pointerId: null };
  const roles = [stick, look, flight];
  let yawDelta = 0, pitchDelta = 0;

  function clear(role) {
    const id = role.pointerId;
    role.pointerId = role.touchId = null;
    if (role === stick) {
      state.moveInput.x = state.moveInput.y = 0;
      knob.style.transform = 'translate3d(0, 0, 0)';
    }
    if (role === flight) state.vertical = 0;
    if (id !== null && role.element.hasPointerCapture?.(id)) {
      try { role.element.releasePointerCapture(id); } catch { /* already revoked */ }
    }
  }

  function reset() {
    roles.forEach(clear);
    state.keys.clear();
    yawDelta = pitchDelta = 0;
  }

  function claim(role, event) {
    if (role.pointerId !== null || roles.some(r => r.pointerId === event.pointerId)) return false;
    role.pointerId = event.pointerId;
    role.touchId = null;
    role.type = event.pointerType;
    role.element = event.currentTarget;
    // Window listeners also work if WebKit has already revoked capture.
    try { role.element.setPointerCapture?.(event.pointerId); } catch { /* pointer no longer active */ }
    return true;
  }

  function moveStick(event) {
    const rect = base.getBoundingClientRect();
    const radius = rect.width * .38;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(dx, dy);
    const magnitude = clamp((distance / radius - .12) / .88, 0, 1);
    const x = magnitude ? dx / distance * magnitude : 0;
    const y = magnitude ? -dy / distance * magnitude : 0;
    state.moveInput.x = x;
    state.moveInput.y = y;
    knob.style.transform = `translate3d(${x * radius}px, ${-y * radius}px, 0)`;
  }

  area.addEventListener('pointerdown', event => {
    event.preventDefault();
    if (!state.overview && claim(stick, event)) moveStick(event);
  });
  canvas.addEventListener('pointerdown', event => {
    if (state.overview || (event.pointerType === 'touch' && event.clientX < innerWidth * .45)) return;
    if (!claim(look, event)) return;
    look.x = event.clientX;
    look.y = event.clientY;
  });
  window.addEventListener('pointermove', event => {
    if (event.pointerId === stick.pointerId) moveStick(event);
    if (event.pointerId !== look.pointerId) return;
    // CSS pixels only. Half a screen is 75 degrees at any pixel ratio.
    const touch = look.type !== 'mouse';
    const dx = (event.clientX - look.x) * (touch ? 150 * DEG / innerWidth : .003);
    const dy = (event.clientY - look.y) * (touch ? 90 * DEG / innerHeight : .0025);
    look.x = event.clientX;
    look.y = event.clientY;
    yawDelta = clamp(yawDelta - clamp(dx, -12 * DEG, 12 * DEG), -FRAME_LIMIT, FRAME_LIMIT);
    pitchDelta = clamp(pitchDelta - clamp(dy, -10 * DEG, 10 * DEG), -FRAME_LIMIT, FRAME_LIMIT);
  }, true);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(type, event => {
      for (const role of roles) if (role.pointerId === event.pointerId) clear(role);
    }, true);
  }
  window.addEventListener('touchstart', event => {
    for (const touch of Array.from(event.changedTouches)) {
      const role = roles.find(r => r.pointerId !== null && r.type === 'touch' && r.element.contains(touch.target));
      if (role && role.touchId === null) role.touchId = touch.identifier;
    }
  }, { capture: true, passive: true });
  for (const type of ['touchend', 'touchcancel']) {
    window.addEventListener(type, event => {
      for (const role of roles) {
        if (role.pointerId === null || role.type !== 'touch') continue;
        if (!event.touches.length || Array.from(event.changedTouches).some(t => t.identifier === role.touchId)) clear(role);
      }
    }, { capture: true, passive: true });
  }
  for (const type of ['blur', 'pagehide', 'contextmenu']) window.addEventListener(type, reset, true);
  document.addEventListener('visibilitychange', reset);

  window.addEventListener('keydown', event => {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    state.keys.add(event.code);
    if (event.repeat) return;
    if (event.code === 'Space') actions.jump();
    if (event.code === 'KeyO') actions.overview();
    if (event.code === 'KeyR') actions.reset();
    if (event.code === 'Digit1') actions.autumn();
    if (event.code === 'Digit2') actions.winter();
  });
  window.addEventListener('keyup', event => state.keys.delete(event.code));

  for (const button of document.querySelectorAll('[data-action]')) {
    const action = button.dataset.action;
    button.addEventListener('pointerdown', event => {
      clear(stick);
      if (action === 'rise' || action === 'descend') {
        if (state.creative && !state.overview && claim(flight, event)) state.vertical = action === 'rise' ? 1 : -1;
      }
    });
    button.addEventListener('click', event => {
      event.preventDefault();
      clear(stick);
      actions[action]?.();
    });
  }

  return {
    reset,
    applyLook() {
      state.yaw += yawDelta;
      state.pitch = clamp(state.pitch + pitchDelta, -65 * DEG, 75 * DEG);
      yawDelta = pitchDelta = 0;
    },
    pointers: () => ({ joystick: stick.pointerId, look: look.pointerId, flight: flight.pointerId }),
  };
}
