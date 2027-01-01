import { clamp } from './noise.js?v=20270102-21';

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
  const buttons = { jump: { pointerId: null }, rise: { pointerId: null }, descend: { pointerId: null } };
  const roles = [stick, look, ...Object.values(buttons)];
  function updateVertical() {
    state.vertical = Number(buttons.rise.pointerId !== null) - Number(buttons.descend.pointerId !== null);
  }
  const settings = document.querySelector('#settings-panel');
  let yawDelta = 0, pitchDelta = 0, mouseMoved = false;

  function clear(role) {
    const id = role.pointerId;
    role.pointerId = role.touchId = null;
    if (role === stick) {
      state.moveInput.x = state.moveInput.y = 0;
      knob.style.transform = 'translate3d(0, 0, 0)';
    }
    if (role === buttons.rise || role === buttons.descend) updateVertical();
    if (id !== null && role.element.hasPointerCapture?.(id)) {
      try { role.element.releasePointerCapture(id); } catch { /* already revoked */ }
    }
  }

  function reset() {
    roles.forEach(clear);
    state.keys.clear();
    mouseMoved = state.directLook = false;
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
    if (state.overview || settings.open || document.hidden) return;
    if (event.pointerType === 'mouse' && event.button !== 0 && event.button !== 2) return;
    if (event.pointerType === 'touch' && event.clientX < innerWidth * .45) return;
    if (!claim(look, event)) return;
    look.x = event.clientX;
    look.y = event.clientY;
  });
  // Capture belongs only to a drag that started on the canvas. A mouse
  // returning with no buttons held must never resume a previous drag.
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  window.addEventListener('lostpointercapture', event => {
    if (look.type === 'mouse' && event.pointerId === look.pointerId) clear(look);
  }, true);
  window.addEventListener('pointermove', event => {
    if (event.pointerId === stick.pointerId) moveStick(event);
    if (event.pointerId !== look.pointerId) return;
    const touch = look.type !== 'mouse';
    if (state.overview || settings.open || document.hidden || (!touch && !(event.buttons & 3))) {
      clear(look);
      return;
    }
    const sensitivity=state.sensitivity??1;
    const dx = sensitivity * (event.clientX - look.x) * (touch ? 150 * DEG / innerWidth : .003);
    const dy = sensitivity * (event.clientY - look.y) * (touch ? 90 * DEG / innerHeight : .0025);
    look.x = event.clientX;
    look.y = event.clientY;
    // A touch can claim the canvas after mouseup but before the next frame.
    // Keep the input source with the pending movement, not the new pointer.
    if (!touch && (dx || dy)) mouseMoved = true;
    yawDelta = clamp(yawDelta - clamp(dx, -12 * DEG, 12 * DEG), -FRAME_LIMIT, FRAME_LIMIT);
    pitchDelta = clamp(pitchDelta - clamp(dy, -10 * DEG, 10 * DEG), -FRAME_LIMIT, FRAME_LIMIT);
  }, true);
  for (const type of ['pointerup', 'pointercancel']) {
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
        if (Array.from(event.changedTouches).some(t => t.identifier === role.touchId)) clear(role);
      }
    }, { capture: true, passive: true });
  }
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);

  window.addEventListener('keydown', event => {
    const perspective = event.code === 'KeyV' || event.code === 'KeyE';
    if (!perspective && (settings.open || event.target.closest?.('#settings-panel') ||
        (event.code==='Space' && event.target.tagName==='BUTTON'))) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    state.keys.add(event.code);
    if (event.repeat) return;
    if (event.code === 'Space') actions.jump();
    if (perspective) actions.perspective();
    if (event.code === 'KeyO') actions.overview();
    if (event.code === 'KeyR') actions.reset();
  });
  window.addEventListener('keyup', event => state.keys.delete(event.code));

  for (const button of document.querySelectorAll('[data-action]')) {
    const action = button.dataset.action;
    if (action==='perspective') {
      // A non-primary finger on Safari need not generate a click. Pointer
      // activation must not cancel another finger steering the character.
      let pointer=null, clickedAt=-Infinity;
      button.addEventListener('pointerdown',event=>{
        if (event.button!==0) return;
        event.preventDefault();
        pointer=event.pointerId;
        clickedAt=event.timeStamp;
        actions.perspective();
      });
      window.addEventListener('pointerup',event=>{
        if (pointer===event.pointerId) clickedAt=event.timeStamp;
      },true);
      button.addEventListener('keydown',()=>{ pointer=null; });
      button.addEventListener('pointercancel',()=>{ pointer=null; });
      button.addEventListener('click',event=>{
        event.preventDefault();
        // WebKit can report detail=0 for a compatibility click. Consume
        // just the matching activation, leaving keyboard/AT clicks intact.
        // A touch and its synthetic mouse click can use different IDs.
        const paired=pointer!==null && event.timeStamp-clickedAt<450;
        pointer=null;
        if (!paired) actions.perspective();
      });
      continue;
    }
    const role = buttons[action];
    if (role) button.addEventListener('pointerdown', event => {
      // Non-primary fingers may never produce a click on mobile Safari.
      if (state.overview || (action === 'jump' ? state.creative : !state.creative)) return;
      if (!claim(role, event)) return;
      if (action === 'jump') actions.jump();
      else updateVertical();
    });
    button.addEventListener('click', event => {
      event.preventDefault();
      if (event.detail>0) button.blur();
      // Keyboard and accessibility activation still works without pointerdown.
      if (role && event.detail !== 0) return;
      actions[action]?.();
    });
  }

  return {
    reset,
    releaseButtons() { Object.values(buttons).forEach(clear); },
    applyLook() {
      state.directLook = mouseMoved && (yawDelta !== 0 || pitchDelta !== 0);
      mouseMoved = false;
      state.yaw += yawDelta;
      state.pitch = clamp(state.pitch + pitchDelta, -65 * DEG, 75 * DEG);
      yawDelta = pitchDelta = 0;
    },
    pointers: () => ({ joystick: stick.pointerId, look: look.pointerId,
      jump: buttons.jump.pointerId, rise: buttons.rise.pointerId, descend: buttons.descend.pointerId }),
  };
}
