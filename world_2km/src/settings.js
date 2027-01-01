import { QUALITY_PRESETS } from './config.js?v=20270101-19';

const storageKey='qingye.settings.v1';
const validQuality=id=>typeof id==='string' && Object.hasOwn(QUALITY_PRESETS,id);

export function loadSettings() {
  let saved;
  try { saved=JSON.parse(localStorage.getItem(storageKey)); } catch { /* Optional storage. */ }
  return {
    quality:validQuality(saved?.quality)?saved.quality:null,
    limit:[0,30,60].includes(saved?.limit)?saved.limit:60,
    showFps:saved?.showFps===true,
    thirdPerson:saved?.thirdPerson===true,
    sensitivity:Number.isFinite(saved?.sensitivity) && saved.sensitivity>=.25 && saved.sensitivity<=2 ? saved.sensitivity : 1,
  };
}

export function installSettings(settings,change,reset) {
  const panel=document.querySelector('#settings-panel'), open=document.querySelector('#settings-open');
  const {showFps,sensitivity}=panel.querySelector('form').elements;
  const value=panel.querySelector('output'), choices=panel.querySelectorAll('.choices button');
  const fps=document.querySelector('#live-fps');
  function sync(quality) {
    for (const button of choices) {
      const active=button.name==='quality'?quality:settings[button.name];
      button.setAttribute('aria-pressed',String(String(active)===button.value));
    }
    showFps.checked=settings.showFps;
    fps.hidden=!settings.showFps;
    if (!fps.textContent) fps.textContent='— FPS';
    sensitivity.value=settings.sensitivity;
    value.value=Math.round(settings.sensitivity*100)+'%';
  }
  function save() {
    try { localStorage.setItem(storageKey,JSON.stringify(settings)); } catch { /* Keep session settings. */ }
  }
  open.addEventListener('click',event=>{
    reset();
    // A mouse or touch dismissal should return Space to jump/flight.
    // Keyboard users keep the native dialog focus restoration.
    if (event.detail>0) open.blur();
    panel.showModal();
    open.setAttribute('aria-expanded','true');
  });
  panel.addEventListener('click',event=>{
    if (event.target===panel) panel.close();
  });
  panel.addEventListener('close',()=>open.setAttribute('aria-expanded','false'));
  for (const button of choices) button.addEventListener('click',()=>{
    const {name,value}=button;
    change(name,name==='quality'?value:JSON.parse(value));
  });
  showFps.addEventListener('change',()=>change('showFps',showFps.checked));
  sensitivity.addEventListener('input',()=>change('sensitivity',sensitivity.valueAsNumber));
  return {sync,save,fps};
}

// Advance from the last deadline so fractional vsync intervals don't
// accumulate drift. A long stall must not cause a burst of catch-up frames.
export class FramePacer {
  due(now,limit) {
    if (this.limit!==limit || !limit) {
      this.limit=limit;
      this.next=now;
    }
    if (now+.5<this.next) return false;
    if (limit) {
      const period=1000/limit;
      this.next=(now-this.next>=period?now:this.next)+period;
    }
    return true;
  }
}
