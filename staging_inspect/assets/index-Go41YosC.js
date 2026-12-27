import{W as Js,S as re,A as Ns,P as ei,a as ti,b as ks,V as P,c as si,d as fe,B as ii,M as Ne,e as Se,f as Ct,D as Is,g as X,h as rt,i as j,C as R,H as oi,j as ni,O as zs,k as ae,F as ie,U as lt,l as Ze,m as Qe,N as ai,n as ri,o as li,p as Pe,R as ci,q as Rt,r as hi,L as ui,s as di,t as fi,u as mi,v as pi,G as be,T as Gt,w as W,x as ct,I as Le,y as Ie,z as gi,E as Je,J as vi,K as yi,Q as xi,X as Ft,Y as Hs,Z as wi,_ as $e,$ as Os,a0 as le,a1 as pe,a2 as bi,a3 as Mi,a4 as Bs,a5 as nt,a6 as Si,a7 as _i,a8 as Gs,a9 as Ti,aa as Di,ab as Ai,ac as Pt,ad as Us,ae as Li,af as Et,ag as Ci,ah as ft,ai as Ri,aj as et,ak as Fi,al as Pi,am as Ei,an as Ni,ao as ki,ap as Ii,aq as zi,ar as Hi,as as Oi,at as Bi,au as Ws,av as Gi,aw as ns,ax as as,ay as rs,az as ls,aA as Ui,aB as Wi,aC as Nt,aD as Vi,aE as ji,aF as Xi,aG as Yi,aH as qi,aI as Ki}from"./three-DXfBzlfD.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))o(s);new MutationObserver(s=>{for(const i of s)if(i.type==="childList")for(const n of i.addedNodes)n.tagName==="LINK"&&n.rel==="modulepreload"&&o(n)}).observe(document,{childList:!0,subtree:!0});function t(s){const i={};return s.integrity&&(i.integrity=s.integrity),s.referrerPolicy&&(i.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?i.credentials="include":s.crossOrigin==="anonymous"?i.credentials="omit":i.credentials="same-origin",i}function o(s){if(s.ep)return;s.ep=!0;const i=t(s);fetch(s.href,i)}})();const we={quality:{id:"quality",label:"画质模式",shortLabel:"画质",targetFps:60,description:"稳定 60fps · 高清画质 · 立体体积云 · 泛光与丁达尔光 · 高密稻田",pixelRatioCap:1.5,antialias:!0,viewDistance:1950,lodDistances:[200,480,1e3,2e3],maxChunksPerFrame:2,shadowCascades:2,shadowMapSize:1536,shadowMaxFar:210,cloudSteps:10,cloudMode:2,godRays:!0,bloom:!0,bloomStrength:.22,bloomRadius:.4,bloomThreshold:1.48,postProcessing:!0,detailNormal:!0,starDensity:1,cropViewDistance:235,cropLodDistances:[52,128,235],cropDensityScale:1,cropFarDensityScale:.85},smooth:{id:"smooth",label:"流畅模式",shortLabel:"流畅",targetFps:120,description:"目标 120fps / 低配流畅 · 轻量阴影与云层 · 降分辨率与远处稻穗密度",pixelRatioCap:1,antialias:!1,viewDistance:1350,lodDistances:[140,340,740,1400],maxChunksPerFrame:2,shadowCascades:1,shadowMapSize:1024,shadowMaxFar:95,cloudSteps:1,cloudMode:0,godRays:!1,bloom:!1,bloomStrength:0,bloomRadius:0,bloomThreshold:1.52,postProcessing:!1,detailNormal:!1,starDensity:.65,cropViewDistance:155,cropLodDistances:[38,86,155],cropDensityScale:.82,cropFarDensityScale:.42}},Vs="qingye_quality_preset_v2";function js(){const u=navigator.userAgent||"",e=/iPad/i.test(u)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1,t=typeof window<"u"&&window.matchMedia&&window.matchMedia("(pointer: coarse)").matches;return e||t||"ontouchstart"in window}function Zi(u){const e=navigator.userAgent||"",t=/iPad/i.test(e)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1,o=/iPhone|iPod/i.test(e);let s="";if(u)try{const a=u.getExtension("WEBGL_debug_renderer_info");a&&(s=String(u.getParameter(a.UNMASKED_RENDERER_WEBGL)||""))}catch{s=""}const i=s.toLowerCase();return t?"quality":o||/swiftshader|llvmpipe|software|basic render|microsoft basic|intel.*hd|intel.*uhd|intel\(r\) graphics|mali-4|adreno 5|powervr/i.test(i)?"smooth":/nvidia.*rtx|nvidia.*gtx 1[6-9]|nvidia.*gtx 2|radeon rx [56789]|apple m[1-9]|apple gpu/i.test(i)||(navigator.hardwareConcurrency||4)>=8?"quality":"smooth"}function Qi(u){try{const e=localStorage.getItem(Vs);if(e&&we[e])return e}catch{}return Zi(u)}function $i(u){try{localStorage.setItem(Vs,u)}catch{}}class Ji{constructor(e,t={}){this.canvas=e,this.stillMode=!!t.stillMode,this.renderer=new Js({canvas:e,antialias:!0,powerPreference:"high-performance",stencil:!1,preserveDrawingBuffer:this.stillMode}),this.renderer.outputColorSpace=re,this.renderer.toneMapping=Ns,this.renderer.toneMappingExposure=1.05,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=ei;const o=t.initialQualityId,s=o&&we[o]?o:Qi(this.renderer.getContext());this.qualityId=s,this.quality=we[s],this.scene=new ti,this.camera=new ks(58,window.innerWidth/window.innerHeight,.2,4200),this.dynamicResEnabled=!0,this._applyRendererQuality(),this._onResizeBound=()=>this.onResize(),window.addEventListener("resize",this._onResizeBound),window.addEventListener("orientationchange",()=>setTimeout(this._onResizeBound,120)),this._resizeListeners=new Set,this._qualityListeners=new Set,this.fps=0,this.frameTimeMs=16.7,this._frameTimestamps=[],this._lastTime=performance.now(),this._running=!1,this._updateCallback=null}_applyRendererQuality(){const e=this.dynamicResEnabled?this.quality.pixelRatioCap:1,t=Math.min(window.devicePixelRatio||1,e);this.renderer.setPixelRatio(t),this.renderer.setSize(window.innerWidth,window.innerHeight,!1)}setDynamicResEnabled(e){this.dynamicResEnabled=!!e,this._applyRendererQuality();const t=window.innerWidth,o=Math.max(1,window.innerHeight);for(const s of this._resizeListeners)s(t,o)}onResize(){if(!this.dynamicResEnabled)return;const e=window.innerWidth,t=Math.max(1,window.innerHeight);this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this._applyRendererQuality();for(const o of this._resizeListeners)o(e,t)}addResizeListener(e){this._resizeListeners.add(e)}addQualityListener(e){this._qualityListeners.add(e)}setQuality(e){if(!(!we[e]||e===this.qualityId)){this.qualityId=e,this.quality=we[e],$i(e),this._applyRendererQuality();for(const t of this._qualityListeners)t(this.quality)}}start(e,t={}){this._updateCallback=e,this._running=!0,this._lastTime=performance.now(),this._frameTimestamps.length=0;const o=t.isAssetsReady||(()=>!0),s=t.onStillComplete||null;let i=0,n=0;const a=r=>{if(!this._running)return;const c=r-this._lastTime;this._lastTime=r;const l=this.stillMode?.016:Math.min(Math.max(c/1e3,1e-4),.1);this._frameTimestamps.push(r);const h=r-1e3;for(;this._frameTimestamps.length>2&&this._frameTimestamps[0]<h;)this._frameTimestamps.shift();if(c>320)this.fps=Math.max(1,Math.round(1e3/c)),this.frameTimeMs=c;else if(this._frameTimestamps.length>=2){const d=r-this._frameTimestamps[0];if(d>120){const f=this._frameTimestamps.length-1;this.fps=Math.round(f*1e3/d),this.frameTimeMs=d/f}}if(this._updateCallback&&this._updateCallback(l),n++,this.stillMode&&((o()||n>90)&&i++,i>=6)){this._running=!1,s&&s();return}requestAnimationFrame(a)};requestAnimationFrame(a)}}const he=new Uint8Array(512),tt=[[1,1],[-1,1],[1,-1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1],[.7071,.7071],[-.7071,.7071],[.7071,-.7071],[-.7071,-.7071]];(function(e=133742){const t=new Uint8Array(256);for(let s=0;s<256;s++)t[s]=s;let o=e>>>0;for(let s=255;s>0;s--){o=Math.imul(o,1664525)+1013904223>>>0;const i=o%(s+1),n=t[s];t[s]=t[i],t[i]=n}for(let s=0;s<512;s++)he[s]=t[s&255]})();function B(u,e,t){return u<e?e:u>t?t:u}function E(u,e,t){return u+(e-u)*t}function G(u,e,t){const o=B((t-u)/(e-u),0,1);return o*o*(3-2*o)}function Me(u,e,t){const o=B((t-u)/(e-u),0,1);return o*o*o*(o*(o*6-15)+10)}function cs(u){return u*u*u*(u*(u*6-15)+10)}function me(u,e){const t=Math.floor(u),o=Math.floor(e),s=u-t,i=e-o,n=t&255,a=o&255,r=cs(s),c=cs(i),l=he[he[n]+a]%12,h=he[he[n]+a+1]%12,d=he[he[n+1]+a]%12,f=he[he[n+1]+a+1]%12,x=tt[l],g=tt[d],m=tt[h],p=tt[f],y=E(x[0]*s+x[1]*i,g[0]*(s-1)+g[1]*i,r),w=E(m[0]*s+m[1]*(i-1),p[0]*(s-1)+p[1]*(i-1),r);return E(y,w,c)}function mt(u,e,t=4,o=2.02,s=.5){let i=0,n=.5,a=1,r=0;for(let c=0;c<t;c++)i+=n*me(u*a,e*a),r+=n,a*=o,n*=s;return i/r}function hs(u,e,t=4,o=2.1,s=.52){let i=0,n=.5,a=1,r=1,c=0;for(let l=0;l<t;l++){let h=1-Math.abs(me(u*a,e*a));h=h*h*r,r=B(h*1.8,.25,1),i+=h*n,c+=n,a*=o,n*=s}return i/c}const eo=2400,to=[{id:"dawn",label:"晨曦",hour:6.25},{id:"noon",label:"晴昼",hour:12},{id:"sunset",label:"日落",hour:17.58},{id:"moon",label:"月夜",hour:22.6}];class so{constructor(e=17.55){this.timeOfDay=e,this.timeScale=1,this.paused=!1,this.elapsedSeconds=0,this.sunDir=new P(0,1,0),this.moonDir=new P(0,-1,0),this.sunElevation=0,this.sunAltitudeDeg=0,this.moonElevation=0,this.dayFactor=0,this.dawnFactor=0,this.goldenFactor=0,this.duskVioletFactor=0,this.morningTwilightFactor=0,this.twilightFactor=0,this.sunsetFactor=0,this.nightFactor=0,this._updateCelestials()}setTimeOfDay(e){this.timeOfDay=(e%24+24)%24,this._updateCelestials()}setTimeScale(e){this.timeScale=e}togglePause(){return this.paused=!this.paused,this.paused}update(e){if(this.elapsedSeconds+=e,!this.paused){const t=24/eo;this.timeOfDay=(this.timeOfDay+e*t*this.timeScale)%24}this._updateCelestials()}_updateCelestials(){const e=(this.timeOfDay-6)/24*Math.PI*2,t=.6632,o=Math.cos(e),s=Math.sin(e),i=-.32,n=o,a=s*Math.cos(t),r=s*Math.sin(t)+i*(1-Math.abs(s));this.sunDir.set(n,a,r).normalize(),this.sunElevation=this.sunDir.y,this.sunAltitudeDeg=Math.asin(B(this.sunElevation,-1,1))*180/Math.PI;const c=e+Math.PI+.14,l=Math.cos(c),h=Math.sin(c)*Math.cos(.32),d=-.38-Math.sin(c)*.28;this.moonDir.set(l,h,d).normalize(),this.moonElevation=this.moonDir.y;const f=G(12.8,14.5,this.timeOfDay)*(1-G(20.5,22,this.timeOfDay)),x=1-f;this.dayFactor=G(-.04,.24,this.sunElevation);const g=G(-.1,.015,this.sunElevation)*(1-G(.05,.3,this.sunElevation));this.dawnFactor=B(g*.92*x,0,1);const m=G(-.055,.02,this.sunElevation)*(1-G(.16,.44,this.sunElevation));this.goldenFactor=B(m*f,0,1);const p=G(.008,-.055,this.sunElevation)*(1-G(-.11,-.25,this.sunElevation));this.duskVioletFactor=B(p*f,0,1);const y=G(-.22,-.04,this.sunElevation)*(1-G(-.02,.09,this.sunElevation));this.morningTwilightFactor=B(y*x,0,1),this.twilightFactor=B(this.morningTwilightFactor+this.duskVioletFactor,0,1),this.sunsetFactor=B(this.dawnFactor+this.goldenFactor,0,1),this.nightFactor=G(.04,-.14,this.sunElevation)}getFormattedTime(){const e=Math.floor(this.timeOfDay*60),t=String(Math.floor(e/60)%24).padStart(2,"0"),o=String(e%60).padStart(2,"0");return`${t}:${o}`}getPhaseLabel(){const e=this.timeOfDay;return e>=5.2&&e<6.8?"晨曦":e>=6.8&&e<10.5?"清早":e>=10.5&&e<14.5?"晴昼":e>=14.5&&e<16.4?"午后":e>=16.4&&e<18.25?"金落":e>=18.25&&e<19.6?"蓝调":e>=19.6||e<4.2?"月夜":"微明"}}const io=`
varying vec3 vWorldDir;
void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldDir = normalize(position);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
  gl_Position.z = gl_Position.w * 0.999999; // Pin sky cleanly inside far plane on iOS Safari
}
`,oo=`
precision highp float;

varying vec3 vWorldDir;

uniform vec3 uSunDir;
uniform vec3 uMoonDir;
uniform float uTime;
uniform float uDayFactor;
uniform float uDawnFactor;
uniform float uGoldenFactor;
uniform float uDuskVioletFactor;
uniform float uMorningTwilightFactor;
uniform float uNightFactor;
uniform float uCloudMode;     // 0 = low 1-layer, 1 = medium 8-step, 2 = high 14-step
uniform float uCloudsEnabled; // 1 = on, 0 = off (debug isolation toggle)
uniform float uStarDensity;

const float PI = 3.14159265359;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.53);
  return fract(p.x * p.y);
}

float hash31(vec3 p) {
  p = fract(p * vec3(443.8975, 397.2973, 491.1871));
  p += dot(p, p.yxz + 19.19);
  return fract((p.x + p.y) * p.z);
}

float vnoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbmClouds(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise2(p);
    p = rot * p * 2.06 + vec2(7.3, 11.9);
    a *= 0.5;
  }
  return v;
}

float fbmClouds3(vec2 p) {
  float v = 0.0;
  float a = 0.5333;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise2(p);
    p = rot * p * 2.06 + vec2(7.3, 11.9);
    a *= 0.5;
  }
  return v;
}

float fbmClouds2(vec2 p) {
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  float v = 0.6667 * vnoise2(p);
  p = rot * p * 2.06 + vec2(7.3, 11.9);
  v += 0.3333 * vnoise2(p);
  return v;
}

float hgPhase(float cosTheta, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (4.0 * PI * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.001), 1.5));
}

// Unified atmosphere using TimeSystem phase weights:
// Day (crisp deep blue -> pale blue), Dawn (preserved), Golden Sunset (pure gold -> warm orange),
// Post-sunset Blue-Violet Dusk, and Moonlit Night (preserved).
vec3 computeAtmosphere(vec3 dir, vec3 sunDir, vec3 moonDir) {
  float y = dir.y;
  float up = clamp(y, 0.0, 0.9999);
  float invUp = max(1.0 - up, 0.0001);
  float horizonGrad = pow(invUp, 3.2);
  float midGrad = pow(invUp, 1.45);
  float horizonBand = exp(-abs(y) * 6.5);

  float sunCos = dot(dir, sunDir);
  float sunPos = max(sunCos, 0.0001);
  float moonCos = dot(dir, moonDir);
  float moonPos = max(moonCos, 0.0001);

  // 1. Crisp, luminous, clear daytime sky: deep azure zenith -> bright sky blue -> pale blue horizon
  vec3 dayZenith = vec3(0.042, 0.195, 0.66);
  vec3 dayMid    = vec3(0.155, 0.470, 0.88);
  vec3 dayHoriz  = vec3(0.500, 0.770, 0.97);
  vec3 daySky = mix(dayZenith, dayMid, midGrad);
  daySky = mix(daySky, dayHoriz, horizonGrad);
  // Crisp dazzling solar corona without washing out the sky
  daySky += vec3(1.0, 0.96, 0.86) * (
    pow(sunPos, 16.0) * 0.13 +
    pow(sunPos, 96.0) * 0.42 +
    pow(sunPos, 420.0) * 1.15
  );

  // 2. Dawn (晨曦) — preserved verbatim
  vec3 dawnZenith  = vec3(0.08, 0.14, 0.34);
  vec3 dawnMid     = vec3(0.56, 0.28, 0.36);
  vec3 dawnHoriz   = vec3(1.18, 0.47, 0.18);
  vec3 dawnAnti    = vec3(0.42, 0.30, 0.48);
  float towardSun = smoothstep(-0.35, 0.85, sunCos);
  vec3 dawnSky = mix(dawnZenith, dawnMid, pow(invUp, 1.25));
  dawnSky = mix(dawnSky, mix(dawnAnti, dawnHoriz, towardSun), pow(invUp, 2.75));
  dawnSky += vec3(1.45, 0.68, 0.22) * pow(sunPos, 4.0) * (0.35 + 0.85 * horizonBand);
  dawnSky += vec3(1.65, 0.95, 0.48) * pow(sunPos, 28.0) * 0.75;

  // 3. Golden Sunset (金黄日落) — PURE golden yellow to rich warm orange, ZERO grey-purple
  vec3 goldZenith  = vec3(0.10, 0.26, 0.54);
  vec3 goldMid     = vec3(0.86, 0.53, 0.17);
  vec3 goldHoriz   = vec3(1.26, 0.66, 0.13);
  vec3 goldAnti    = vec3(0.68, 0.46, 0.24);
  vec3 goldenSky = mix(goldZenith, goldMid, pow(invUp, 1.18));
  goldenSky = mix(goldenSky, mix(goldAnti, goldHoriz, towardSun), pow(invUp, 2.35));
  // Controlled golden solar halo (radiant around sun, no broad sky blowout)
  goldenSky += vec3(1.38, 0.82, 0.20) * pow(sunPos, 7.0) * (0.24 + 0.48 * horizonBand);
  goldenSky += vec3(1.85, 1.18, 0.34) * pow(sunPos, 56.0) * 0.65;

  // 4. Pre-dawn twilight (preserved) & Post-sunset Blue-Violet Dusk (only after golden sun sinks)
  vec3 morningTwiZenith = vec3(0.025, 0.055, 0.155);
  vec3 morningTwiHoriz  = vec3(0.14, 0.22, 0.38);
  vec3 morningTwiSky = mix(morningTwiZenith, morningTwiHoriz, pow(invUp, 2.4));
  morningTwiSky += vec3(0.45, 0.22, 0.18) * pow(sunPos, 3.0) * horizonBand * 0.55;

  vec3 duskZenith = vec3(0.038, 0.055, 0.185);
  vec3 duskMid    = vec3(0.145, 0.115, 0.275);
  vec3 duskHoriz  = vec3(0.32, 0.19, 0.34);
  vec3 duskSky = mix(duskZenith, duskMid, pow(invUp, 1.35));
  duskSky = mix(duskSky, duskHoriz, pow(invUp, 2.55));
  duskSky += vec3(0.72, 0.34, 0.14) * pow(sunPos, 4.0) * horizonBand * 0.52;

  // 5. Moonlit Night (月夜) — preserved verbatim
  vec3 nightZenith = vec3(0.012, 0.028, 0.068);
  vec3 nightMid    = vec3(0.028, 0.058, 0.125);
  vec3 nightHoriz  = vec3(0.072, 0.125, 0.215);
  vec3 nightSky = mix(nightZenith, nightMid, midGrad);
  nightSky = mix(nightSky, nightHoriz, horizonGrad);
  float moonVis = smoothstep(-0.08, 0.18, moonDir.y);
  nightSky += vec3(0.16, 0.29, 0.52) * pow(moonPos, 5.0) * 0.42 * moonVis;
  nightSky += vec3(0.48, 0.66, 0.94) * pow(moonPos, 36.0) * 0.52 * moonVis;

  // Blend smoothly across all unified phases
  vec3 sky = daySky * uDayFactor;
  sky = mix(sky, dawnSky, uDawnFactor * 0.92);
  sky = mix(sky, goldenSky, uGoldenFactor * 0.94);
  sky += morningTwiSky * uMorningTwilightFactor * 0.65;
  sky = mix(sky, duskSky, uDuskVioletFactor * 0.88);
  sky = mix(sky, nightSky, uNightFactor);

  // Soft below-horizon ground reflection
  if (y < 0.0) {
    vec3 groundFade = mix(vec3(0.24, 0.38, 0.52), vec3(0.025, 0.045, 0.085), uNightFactor);
    groundFade = mix(groundFade, vec3(0.42, 0.23, 0.16), uDawnFactor * 0.7);
    groundFade = mix(groundFade, vec3(0.54, 0.32, 0.11), uGoldenFactor * 0.8);
    groundFade = mix(groundFade, vec3(0.14, 0.10, 0.20), uDuskVioletFactor * 0.7);
    sky = mix(sky, groundFade, smoothstep(0.0, -0.25, y));
  }

  return max(sky, vec3(0.0));
}

// Stars & Milky Way (preserved verbatim)
vec3 computeStars(vec3 dir, vec3 moonDir) {
  if (uNightFactor < 0.05 || dir.y < 0.01) return vec3(0.0);

  float angle = uTime * 0.0025;
  float ca = cos(angle), sa = sin(angle);
  vec3 sDir = vec3(dir.x * ca - dir.z * sa, dir.y, dir.x * sa + dir.z * ca);

  vec3 galAxis = normalize(vec3(0.45, 0.62, -0.64));
  float galLat = abs(dot(sDir, galAxis));
  float mwMask = exp(-galLat * galLat * 14.0);
  float mwNoise = fbmClouds(sDir.xz / (abs(sDir.y) + 0.55) * 3.8 + vec2(4.2, -1.7));
  float mwDust = smoothstep(0.32, 0.78, mwNoise);
  vec3 milkyWay = vec3(0.11, 0.16, 0.28) * mwMask * mwDust * 0.42;

  vec3 grid = floor(sDir * 240.0);
  vec3 local = fract(sDir * 240.0) - 0.5;
  float h = hash31(grid);
  float starThresh = mix(0.9965, 0.9915, uStarDensity);
  vec3 stars = vec3(0.0);
  if (h > starThresh) {
    float d = length(local);
    float mag = (h - starThresh) / (1.0 - starThresh);
    float twinkle = 0.74 + 0.26 * sin(uTime * (2.2 + fract(h * 91.7) * 3.5) + h * 100.0);
    float spot = smoothstep(0.28, 0.02, d) * pow(max(mag, 0.0001), 1.4) * twinkle;
    vec3 starTint = mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.92, 0.78), fract(h * 37.3));
    stars = starTint * spot * 2.2;
  }

  float horizonFade = smoothstep(0.01, 0.24, dir.y);
  float moonGlare = 1.0 - smoothstep(0.92, 0.995, dot(dir, moonDir)) * 0.88;
  return (milkyWay + stars) * uNightFactor * horizonFade * moonGlare;
}

// Sculptural volumetric / layered clouds that rim-glow gold at sunset and never fully block the sun
vec4 computeClouds(vec3 dir, vec3 sunDir, vec3 moonDir, vec3 skyCol) {
  if (uCloudsEnabled < 0.5 || dir.y < 0.022) return vec4(0.0);

  float curvedY = max(dir.y + 0.11, 0.02);
  float baseAlt = 1.0 / curvedY;
  vec2 wind = vec2(uTime * 0.0085, uTime * 0.0032);

  float isNight = uNightFactor;
  vec3 lightDir = normalize(mix(sunDir, moonDir, smoothstep(0.35, 0.75, isNight)) + vec3(0.0, 0.0001, 0.0));
  float cosTheta = dot(dir, lightDir);
  float sunCos = dot(dir, sunDir);
  float forwardScatter = hgPhase(cosTheta, 0.66) * 1.45 + hgPhase(cosTheta, -0.22) * 0.22;

  // Keep a clear/translucent opening around the daytime & sunset sun so clouds never block the sun completely
  float sunVisible = smoothstep(-0.02, 0.06, sunDir.y) * (1.0 - uNightFactor);
  float sunParting = smoothstep(0.975, 0.9985, sunCos) * sunVisible;
  float sunCoreClear = smoothstep(0.994, 0.9993, sunCos) * sunVisible;

  // Cloud palettes per unified phase
  // Daytime: sculptural snowy-white tops + rich cool sky-blue shadowed bases
  vec3 dayLit    = vec3(1.26, 1.23, 1.17);
  vec3 dayAmb    = vec3(0.24, 0.42, 0.68);
  // Dawn (preserved)
  vec3 dawnLit   = vec3(1.75, 0.72, 0.34);
  vec3 dawnAmb   = vec3(0.34, 0.22, 0.32);
  // Golden Sunset: gleaming gold edges + warm honey-amber undersides (no grey-purple!)
  vec3 goldLit   = vec3(2.20, 1.38, 0.32);
  vec3 goldAmb   = vec3(0.56, 0.30, 0.12);
  // Post-sunset Blue-Violet Dusk
  vec3 duskLit   = vec3(0.75, 0.42, 0.38);
  vec3 duskAmb   = vec3(0.13, 0.12, 0.24);
  // Night (preserved)
  vec3 nightLit  = vec3(0.38, 0.56, 0.84);
  vec3 nightAmb  = vec3(0.035, 0.062, 0.12);

  vec3 litCol = mix(dayLit, dawnLit, uDawnFactor);
  litCol = mix(litCol, goldLit, uGoldenFactor);
  litCol = mix(litCol, duskLit, uDuskVioletFactor * 0.85);
  litCol = mix(litCol, nightLit, isNight);

  vec3 ambCol = mix(dayAmb, dawnAmb, uDawnFactor);
  ambCol = mix(ambCol, goldAmb, uGoldenFactor);
  ambCol = mix(ambCol, duskAmb, uDuskVioletFactor * 0.85);
  ambCol = mix(ambCol, nightAmb, isNight);

  float warmSunset = max(uDawnFactor, uGoldenFactor);
  float horizonFade = smoothstep(0.022, 0.18, dir.y);

  // Smooth mode: ultra-fast single-layer sculptural clouds
  if (uCloudMode < 0.5) {
    vec2 uv = dir.xz * baseAlt * 0.28 + wind;
    float n = fbmClouds3(uv * 1.6);
    float density = smoothstep(0.48, 0.78, n) * 0.74 * horizonFade;
    if (density < 0.002) return vec4(skyCol, 0.0);
    density *= (1.0 - sunParting * 0.65);
    float lightSample = fbmClouds2(uv * 1.6 + lightDir.xz * 0.13);
    float lit = clamp((n - lightSample) * 3.0 + 0.48, 0.0, 1.0);
    vec3 col = mix(ambCol, litCol, lit) + litCol * forwardScatter * (0.24 + uGoldenFactor * 0.22);
    float finalAlpha = density * (1.0 - sunCoreClear * 0.78);
    return vec4(col, finalAlpha);
  }

  // Quality mode: optimized 7-step volumetric raymarching with early empty-space skip
  int steps = uCloudMode > 1.5 ? 7 : 5;
  float fSteps = float(steps);
  float tStart = 0.84 * baseAlt;
  float tEnd   = 1.48 * baseAlt;
  float dt = (tEnd - tStart) / fSteps;

  float dither = hash21(gl_FragCoord.xy + fract(uTime) * 31.0);
  float t = tStart + dt * dither;

  float transmittance = 1.0;
  vec3 accumLight = vec3(0.0);
  float shadowStrength = mix(3.1, 2.25, max(warmSunset, isNight));

  for (int i = 0; i < 7; i++) {
    if (i >= steps) break;
    float hNorm = (float(i) + dither) / fSteps;
    vec2 p = dir.xz * t * 0.26 + wind * (1.0 + hNorm * 0.25);

    float baseN = fbmClouds3(p * 1.55);
    if (baseN > 0.44) {
      float heightShape = smoothstep(0.0, 0.20, hNorm) * (1.0 - smoothstep(0.56, 1.0, hNorm));
      float detailN = vnoise2(p * 4.8 - wind * 2.0);
      float density = (baseN - 0.455) * 2.35 - detailN * 0.28;
      density = max(density * heightShape, 0.0) * (1.0 - sunParting * 0.68);

      if (density > 0.003) {
        vec2 pSun = p + lightDir.xz * 0.15;
        float sunDens = max((fbmClouds2(pSun * 1.55) - 0.45) * 2.1, 0.0);
        float lightTrans = exp(-sunDens * shadowStrength);

        float powder = 1.0 - exp(-density * 3.0);
        float energy = mix(lightTrans, lightTrans * (0.62 + 0.58 * powder), 0.72);

        float verticalAmb = mix(0.22 + 0.88 * pow(max(hNorm, 0.0001), 0.85), 0.88 - 0.22 * hNorm, warmSunset);
        float edgeGold = pow(clamp(1.0 - density * 1.8, 0.0001, 1.0), 1.6) * forwardScatter * (0.35 + uGoldenFactor * 0.65);
        vec3 scatter = ambCol * verticalAmb + litCol * (energy * (0.78 + forwardScatter * 0.42) + edgeGold);

        float stepAlpha = 1.0 - exp(-density * 1.15);
        accumLight += transmittance * scatter * stepAlpha;
        transmittance *= (1.0 - stepAlpha);
        if (transmittance < 0.03) break;
      }
    }
    t += dt;
  }

  float alpha = clamp((1.0 - transmittance) * horizonFade, 0.0, 0.95);
  alpha *= (1.0 - sunCoreClear * 0.78);
  vec3 cloudColor = (1.0 - transmittance) > 0.001 ? accumLight / max(1.0 - transmittance, 0.001) : skyCol;
  cloudColor = mix(skyCol, cloudColor, smoothstep(0.022, 0.15, dir.y));
  return vec4(cloudColor, alpha);
}

void main() {
  vec3 dir = normalize(vWorldDir);
  vec3 sunDir = normalize(uSunDir);
  vec3 moonDir = normalize(uMoonDir);

  vec3 col = computeAtmosphere(dir, sunDir, moonDir);

  // Stars & Milky Way behind clouds
  col += computeStars(dir, moonDir);

  // Sun disc: bright dazzling daytime disc; expands into a low-hanging giant golden orb at sunset
  float sunDot = dot(dir, sunDir);
  float sunAngle = acos(clamp(sunDot, -1.0, 1.0));
  float lowSunBoost = smoothstep(0.26, 0.0, sunDir.y);
  float sunRadius = mix(0.024, 0.044, uGoldenFactor * (0.45 + 0.55 * lowSunBoost));
  sunRadius = mix(sunRadius, 0.028, uDawnFactor);

  float sunVis = smoothstep(-0.035, 0.035, sunDir.y) * smoothstep(-0.01, 0.025, dir.y);
  float discEdge = 1.0 - smoothstep(sunRadius * 0.84, sunRadius * 1.04, sunAngle);
  float limb = clamp(1.0 - (sunAngle / max(sunRadius, 0.001)), 0.0, 1.0);
  float limbProfile = 0.78 + 0.22 * sqrt(limb);

  // Daytime dazzling warm-white core; Golden Sunset rich molten-gold orb; Dawn preserved
  vec3 daySunCol  = vec3(6.8, 6.2, 5.1);
  vec3 goldSunCol = vec3(5.8, 3.15, 0.62);
  vec3 dawnSunCol = vec3(3.8, 1.45, 0.55);
  vec3 sunDiscCol = mix(daySunCol, goldSunCol, uGoldenFactor);
  sunDiscCol = mix(sunDiscCol, dawnSunCol, uDawnFactor);

  // Tight inner glare halo hugging the sun disc
  float innerHalo = exp(-sunAngle / (sunRadius * 1.65)) * mix(1.35, 1.10, uGoldenFactor);
  vec3 sunEmission = (sunDiscCol * discEdge * limbProfile + sunDiscCol * 0.22 * innerHalo) * sunVis;
  col += sunEmission;

  // Bright poetic Moon (preserved verbatim)
  float moonDot = dot(dir, moonDir);
  float moonVis = smoothstep(-0.04, 0.08, moonDir.y) * smoothstep(-0.01, 0.04, dir.y);
  float moonRadius = 0.034;
  float moonAngle = acos(clamp(moonDot, -1.0, 1.0));
  if (moonAngle < moonRadius * 1.4 && moonVis > 0.001) {
    vec3 mUp = abs(moonDir.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    vec3 mRight = normalize(cross(mUp, moonDir) + vec3(0.0001, 0.0, 0.0));
    vec3 mOrthoUp = cross(moonDir, mRight);
    vec2 mUV = vec2(dot(dir, mRight), dot(dir, mOrthoUp)) / moonRadius;
    float r2 = dot(mUV, mUV);
    if (r2 < 1.0) {
      float z = sqrt(1.0 - r2);
      float mLimb = smoothstep(0.0, 0.35, z);
      float maria = fbmClouds(mUV * 2.4 + vec2(1.9, -0.7));
      float albedo = mix(0.68, 1.06, smoothstep(0.32, 0.68, maria));
      vec3 moonSurf = vec3(1.55, 1.72, 2.05) * albedo * (0.72 + 0.28 * mLimb);
      float edgeAA = 1.0 - smoothstep(0.92, 1.0, sqrt(r2));
      col = mix(col, moonSurf, edgeAA * moonVis * (0.55 + 0.45 * uNightFactor));
    }
  }
  col += vec3(0.45, 0.64, 0.96) * exp(-moonAngle * 14.0) * 0.45 * moonVis * (0.2 + 0.8 * uNightFactor);

  // Volumetric / layered clouds blended over sky
  vec4 clouds = computeClouds(dir, sunDir, moonDir, col);
  col = mix(col, clouds.rgb, clouds.a);

  // Ensure sun disc always pierces faintly through any thin grazing cloud wisp
  col += sunDiscCol * discEdge * limbProfile * sunVis * clouds.a * 0.45;
  col = clamp(col, vec3(0.0), vec3(24.0));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;class no{constructor(e,t){this.scene=e,this.uniforms={uSunDir:{value:new P(0,1,0)},uMoonDir:{value:new P(0,-1,0)},uTime:{value:0},uDayFactor:{value:1},uDawnFactor:{value:0},uGoldenFactor:{value:0},uDuskVioletFactor:{value:0},uMorningTwilightFactor:{value:0},uNightFactor:{value:0},uCloudMode:{value:t.cloudMode},uCloudsEnabled:{value:1},uStarDensity:{value:t.starDensity}};const o=new si(3400,48,32),s=new fe({vertexShader:io,fragmentShader:oo,uniforms:this.uniforms,side:ii,depthWrite:!1,depthTest:!0,fog:!1});this.mesh=new Ne(o,s),this.mesh.frustumCulled=!1,this.mesh.renderOrder=10,this.mesh.name="PhysicalSkyDome",this.scene.add(this.mesh)}setCloudsEnabled(e){this.uniforms.uCloudsEnabled.value=e?1:0}setQuality(e){this.uniforms.uCloudMode.value=e.cloudMode,this.uniforms.uStarDensity.value=e.starDensity}update(e,t){this.mesh.position.set(t.x,t.y*.15,t.z),this.uniforms.uSunDir.value.copy(e.sunDir),this.uniforms.uMoonDir.value.copy(e.moonDir),this.uniforms.uTime.value=e.elapsedSeconds,this.uniforms.uDayFactor.value=e.dayFactor,this.uniforms.uDawnFactor.value=e.dawnFactor,this.uniforms.uGoldenFactor.value=e.goldenFactor,this.uniforms.uDuskVioletFactor.value=e.duskVioletFactor,this.uniforms.uMorningTwilightFactor.value=e.morningTwilightFactor,this.uniforms.uNightFactor.value=e.nightFactor}}const pt=new Se;class ht{constructor(e){e=e||{},this.zNear=e.webGL===!0?-1:0,this.vertices={near:[new P,new P,new P,new P],far:[new P,new P,new P,new P]},e.projectionMatrix!==void 0&&this.setFromProjectionMatrix(e.projectionMatrix,e.maxFar||1e4)}setFromProjectionMatrix(e,t){const o=this.zNear,s=e.elements[11]===0;return pt.copy(e).invert(),this.vertices.near[0].set(1,1,o),this.vertices.near[1].set(1,-1,o),this.vertices.near[2].set(-1,-1,o),this.vertices.near[3].set(-1,1,o),this.vertices.near.forEach(function(i){i.applyMatrix4(pt)}),this.vertices.far[0].set(1,1,1),this.vertices.far[1].set(1,-1,1),this.vertices.far[2].set(-1,-1,1),this.vertices.far[3].set(-1,1,1),this.vertices.far.forEach(function(i){i.applyMatrix4(pt);const n=Math.abs(i.z);s?i.z*=Math.min(t/n,1):i.multiplyScalar(Math.min(t/n,1))}),this.vertices}split(e,t){for(;e.length>t.length;)t.push(new ht);t.length=e.length;for(let o=0;o<e.length;o++){const s=t[o];if(o===0)for(let i=0;i<4;i++)s.vertices.near[i].copy(this.vertices.near[i]);else for(let i=0;i<4;i++)s.vertices.near[i].lerpVectors(this.vertices.near[i],this.vertices.far[i],e[o-1]);if(o===e.length-1)for(let i=0;i<4;i++)s.vertices.far[i].copy(this.vertices.far[i]);else for(let i=0;i<4;i++)s.vertices.far[i].lerpVectors(this.vertices.near[i],this.vertices.far[i],e[o])}}toSpace(e,t){for(let o=0;o<4;o++)t.vertices.near[o].copy(this.vertices.near[o]).applyMatrix4(e),t.vertices.far[o].copy(this.vertices.far[o]).applyMatrix4(e)}}const us={lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );

vec3 geometryClearcoatNormal = vec3( 0.0 );

#ifdef USE_CLEARCOAT

	geometryClearcoatNormal = clearcoatNormal;

#endif

#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		// Iridescence F0 approximation
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif

IncidentLight directLight;

#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )

	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {

		pointLight = pointLights[ i ];

		getPointLightInfo( pointLight, geometryPosition, directLight );

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )

	SpotLight spotLight;
 	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;

	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {

		spotLight = spotLights[ i ];

		getSpotLightInfo( spotLight, geometryPosition, directLight );

  		// spot lights are ordered [shadows with maps, shadows without maps, maps without shadows, none]
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;

		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct ) && defined( USE_CSM ) && defined( CSM_CASCADES )

	DirectionalLight directionalLight;
	float linearDepth = (vViewPosition.z) / (shadowFar - cameraNear);
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif

	#if defined( USE_SHADOWMAP ) && defined( CSM_FADE )
		vec2 cascade;
		float cascadeCenter;
		float closestEdge;
		float margin;
		float csmx;
		float csmy;

		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

			directionalLight = directionalLights[ i ];
			getDirectionalLightInfo( directionalLight, directLight );

			#if ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
				// NOTE: Depth gets larger away from the camera.
				// cascade.x is closer, cascade.y is further
				cascade = CSM_cascades[ i ];
				cascadeCenter = ( cascade.x + cascade.y ) / 2.0;
				closestEdge = linearDepth < cascadeCenter ? cascade.x : cascade.y;
				margin = 0.25 * pow( closestEdge, 2.0 );
				csmx = cascade.x - margin / 2.0;
				csmy = cascade.y + margin / 2.0;
				if( linearDepth >= csmx && ( linearDepth < csmy || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 ) ) {

					float dist = min( linearDepth - csmx, csmy - linearDepth );
					float ratio = clamp( dist / margin, 0.0, 1.0 );

					vec3 prevColor = directLight.color;
					directionalLightShadow = directionalLightShadows[ i ];
					directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;

					bool shouldFadeLastCascade = UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 && linearDepth > cascadeCenter;
					directLight.color = mix( prevColor, directLight.color, shouldFadeLastCascade ? ratio : 1.0 );

					ReflectedLight prevLight = reflectedLight;
					RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

					bool shouldBlend = UNROLLED_LOOP_INDEX != CSM_CASCADES - 1 || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 && linearDepth < cascadeCenter;
					float blendRatio = shouldBlend ? ratio : 1.0;

					reflectedLight.directDiffuse = mix( prevLight.directDiffuse, reflectedLight.directDiffuse, blendRatio );
					reflectedLight.directSpecular = mix( prevLight.directSpecular, reflectedLight.directSpecular, blendRatio );
					reflectedLight.indirectDiffuse = mix( prevLight.indirectDiffuse, reflectedLight.indirectDiffuse, blendRatio );
					reflectedLight.indirectSpecular = mix( prevLight.indirectSpecular, reflectedLight.indirectSpecular, blendRatio );

				}
			#endif

		}
		#pragma unroll_loop_end
	#elif defined (USE_SHADOWMAP)

		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

			directionalLight = directionalLights[ i ];
			getDirectionalLightInfo( directionalLight, directLight );

			#if ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )

				directionalLightShadow = directionalLightShadows[ i ];
				if(linearDepth >= CSM_cascades[UNROLLED_LOOP_INDEX].x && linearDepth < CSM_cascades[UNROLLED_LOOP_INDEX].y) directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;

				if(linearDepth >= CSM_cascades[UNROLLED_LOOP_INDEX].x && (linearDepth < CSM_cascades[UNROLLED_LOOP_INDEX].y || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1)) RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

			#endif

		}
		#pragma unroll_loop_end

	#elif ( NUM_DIR_LIGHT_SHADOWS > 0 )
		// note: no loop here - all CSM lights are in fact one light only
		getDirectionalLightInfo( directionalLights[0], directLight );
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	#endif

	#if ( NUM_DIR_LIGHTS > NUM_DIR_LIGHT_SHADOWS)
		// compute the lights not casting shadows (if any)

		#pragma unroll_loop_start
		for ( int i = NUM_DIR_LIGHT_SHADOWS; i < NUM_DIR_LIGHTS; i ++ ) {

			directionalLight = directionalLights[ i ];

			getDirectionalLightInfo( directionalLight, directLight );

			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

		}
		#pragma unroll_loop_end

	#endif

#endif


#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct ) && !defined( USE_CSM ) && !defined( CSM_CASCADES )

	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

		directionalLight = directionalLights[ i ];

		getDirectionalLightInfo( directionalLight, directLight );

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )

	RectAreaLight rectAreaLight;

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {

		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if defined( RE_IndirectDiffuse )

	vec3 iblIrradiance = vec3( 0.0 );

	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );

	#if defined( USE_LIGHT_PROBES )

		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );

	#endif

	#if ( NUM_HEMI_LIGHTS > 0 )

		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {

			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );

		}
		#pragma unroll_loop_end

	#endif

#endif

#if defined( RE_IndirectSpecular )

	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );

#endif
`,lights_pars_begin:`
#if defined( USE_CSM ) && defined( CSM_CASCADES )
uniform vec2 CSM_cascades[CSM_CASCADES];
uniform float cameraNear;
uniform float shadowFar;
#endif
	`+Ct.lights_pars_begin},ds=new Se,gt=new ht({webGL:!0}),ce=new P,Xe=new rt,vt=[],yt=[],xt=new Se,fs=new Se,ao=new P(0,1,0);class ro{constructor(e){this.camera=e.camera,this.parent=e.parent,this.cascades=e.cascades||3,this.maxFar=e.maxFar||1e5,this.mode=e.mode||"practical",this.shadowMapSize=e.shadowMapSize||2048,this.shadowBias=e.shadowBias||1e-6,this.lightDirection=e.lightDirection||new P(1,-1,1).normalize(),this.lightIntensity=e.lightIntensity||3,this.lightNear=e.lightNear||1,this.lightFar=e.lightFar||2e3,this.lightMargin=e.lightMargin||200,this.customSplitsCallback=e.customSplitsCallback,this.fade=!1,this.mainFrustum=new ht({webGL:!0}),this.frustums=[],this.breaks=[],this.lights=[],this.shaders=new Map,this.createLights(),this.updateFrustums(),this.injectInclude()}createLights(){for(let e=0;e<this.cascades;e++){const t=new Is(16777215,this.lightIntensity);t.castShadow=!0,t.shadow.mapSize.width=this.shadowMapSize,t.shadow.mapSize.height=this.shadowMapSize,t.shadow.camera.near=this.lightNear,t.shadow.camera.far=this.lightFar,t.shadow.bias=this.shadowBias,this.parent.add(t),this.parent.add(t.target),this.lights.push(t)}}initCascades(){const e=this.camera;e.updateProjectionMatrix(),this.mainFrustum.setFromProjectionMatrix(e.projectionMatrix,this.maxFar),this.mainFrustum.split(this.breaks,this.frustums)}updateShadowBounds(){const e=this.frustums;for(let t=0;t<e.length;t++){const s=this.lights[t].shadow.camera,i=this.frustums[t],n=i.vertices.near,a=i.vertices.far,r=a[0];let c;r.distanceTo(a[2])>r.distanceTo(n[2])?c=a[2]:c=n[2];let l=r.distanceTo(c);if(this.fade){const h=this.camera,d=Math.max(h.far,this.maxFar),f=i.vertices.far[0].z/(d-h.near),x=.25*Math.pow(f,2)*(d-h.near);l+=x}s.left=-l/2,s.right=l/2,s.top=l/2,s.bottom=-l/2,s.updateProjectionMatrix()}}getBreaks(){const e=this.camera,t=Math.min(e.far,this.maxFar);switch(this.breaks.length=0,this.mode){case"uniform":o(this.cascades,e.near,t,this.breaks);break;case"logarithmic":s(this.cascades,e.near,t,this.breaks);break;case"practical":i(this.cascades,e.near,t,.5,this.breaks);break;case"custom":this.customSplitsCallback===void 0&&console.error("CSM: Custom split scheme callback not defined."),this.customSplitsCallback(this.cascades,e.near,t,this.breaks);break}function o(n,a,r,c){for(let l=1;l<n;l++)c.push((a+(r-a)*l/n)/r);c.push(1)}function s(n,a,r,c){for(let l=1;l<n;l++)c.push(a*(r/a)**(l/n)/r);c.push(1)}function i(n,a,r,c,l){vt.length=0,yt.length=0,s(n,a,r,yt),o(n,a,r,vt);for(let h=1;h<n;h++)l.push(X.lerp(vt[h-1],yt[h-1],c));l.push(1)}}update(){const e=this.camera,t=this.frustums;xt.lookAt(new P,this.lightDirection,ao),fs.copy(xt).invert();for(let o=0;o<t.length;o++){const s=this.lights[o],i=s.shadow.camera,n=(i.right-i.left)/this.shadowMapSize,a=(i.top-i.bottom)/this.shadowMapSize;ds.multiplyMatrices(fs,e.matrixWorld),t[o].toSpace(ds,gt);const r=gt.vertices.near,c=gt.vertices.far;Xe.makeEmpty();for(let l=0;l<4;l++)Xe.expandByPoint(r[l]),Xe.expandByPoint(c[l]);Xe.getCenter(ce),ce.z=Xe.max.z+this.lightMargin,ce.x=Math.floor(ce.x/n)*n,ce.y=Math.floor(ce.y/a)*a,ce.applyMatrix4(xt),s.position.copy(ce),s.target.position.copy(ce),s.target.position.x+=this.lightDirection.x,s.target.position.y+=this.lightDirection.y,s.target.position.z+=this.lightDirection.z}}injectInclude(){Ct.lights_fragment_begin=us.lights_fragment_begin,Ct.lights_pars_begin=us.lights_pars_begin}setupMaterial(e){e.defines=e.defines||{},e.defines.USE_CSM=1,e.defines.CSM_CASCADES=this.cascades,this.fade&&(e.defines.CSM_FADE="");const t=[],o=this,s=this.shaders;e.onBeforeCompile=function(i){const n=Math.min(o.camera.far,o.maxFar);o.getExtendedBreaks(t),i.uniforms.CSM_cascades={value:t},i.uniforms.cameraNear={value:o.camera.near},i.uniforms.shadowFar={value:n},s.set(e,i)},s.set(e,null)}updateUniforms(){const e=Math.min(this.camera.far,this.maxFar);this.shaders.forEach(function(o,s){if(o!==null){const i=o.uniforms;this.getExtendedBreaks(i.CSM_cascades.value),i.cameraNear.value=this.camera.near,i.shadowFar.value=e}!this.fade&&"CSM_FADE"in s.defines?(delete s.defines.CSM_FADE,s.needsUpdate=!0):this.fade&&!("CSM_FADE"in s.defines)&&(s.defines.CSM_FADE="",s.needsUpdate=!0)},this)}getExtendedBreaks(e){for(;e.length<this.breaks.length;)e.push(new j);e.length=this.breaks.length;for(let t=0;t<this.cascades;t++){const o=this.breaks[t],s=this.breaks[t-1]||0;e[t].x=s,e[t].y=o}}updateFrustums(){this.getBreaks(),this.initCascades(),this.updateShadowBounds(),this.updateUniforms()}remove(){for(let e=0;e<this.lights.length;e++)this.parent.remove(this.lights[e].target),this.parent.remove(this.lights[e])}dispose(){const e=this.shaders;e.forEach(function(t,o){delete o.onBeforeCompile,delete o.defines.USE_CSM,delete o.defines.CSM_CASCADES,delete o.defines.CSM_FADE,t!==null&&(delete t.uniforms.CSM_cascades,delete t.uniforms.cameraNear,delete t.uniforms.shadowFar),o.needsUpdate=!0}),e.clear()}}const lo=new R(16775142),co=new R(16744246),ho=new R(16763222),uo=new R(14250056),fo=new R(10339071),mo=new R(6268661),po=new R(13199965),go=new R(7179192),vo=new R(4932213),yo=new R(2771844),xo=new R(3820840),wo=new R(3810592),bo=new R(2567742),Mo=new R(2301235),So=new R(989741),_o=new R(7057128),To=new R(10014456),Do=new R(14186318),Ao=new R(15898194),Lo=new R(9671848),Co=new R(14463100),Ro=new R(3945566),Fo=new R(5982325),Po=new R(1452102),Eo=new R(2375530),No=new R(16774358),ko=new R(16750146),Io=new R(16766571),wt=new R,ms=new R,ps=new R,gs=new R,vs=new R,ys=new R,Te=new P;class zo{constructor(e,t,o){this.scene=e,this.camera=t,this.quality=o,this.registeredMaterials=new Set,this.fogUniforms={uFogColor:{value:new R(7057128)},uFogHorizonColor:{value:new R(10014456)},uFogSunColor:{value:new R(16774358)},uSunDir:{value:new P(0,1,0)},uMoonDir:{value:new P(0,-1,0)},uFogDensity:{value:22e-5},uHeightFogDensity:{value:28e-5},uHeightFogBase:{value:6},uHeightFogFalloff:{value:.048},uNightFactor:{value:0},uSunsetFactor:{value:0},uGoldenFactor:{value:0},uDawnFactor:{value:0}},this.hemiLight=new oi(6268661,3820840,.46),this.scene.add(this.hemiLight),this.ambientFill=new ni(3822714,.04),this.scene.add(this.ambientFill),this.csm=null,this.shadowsEnabled=!0,this.activeExposure=.96,this._rebuildCSM(o)}_rebuildCSM(e){this.csm&&(this.csm.remove(),this.csm.dispose(),this.csm=null),this.csm=new ro({maxFar:e.shadowMaxFar,cascades:e.shadowCascades,mode:"practical",parent:this.scene,shadowMapSize:e.shadowMapSize,shadowBias:-28e-5,lightDirection:new P(-.5,-.7,-.4).normalize(),lightIntensity:4.1,lightMargin:180,lightNear:1,lightFar:1400,camera:this.camera}),this.csm.fade=e.shadowCascades>1;for(const t of this.csm.lights)t.castShadow=this.shadowsEnabled,t.shadow.normalBias=.038,t.shadow.radius=e.shadowCascades>=3?1.6:1.3;for(const t of this.registeredMaterials)this._applyCSMToMaterial(t)}_applyCSMToMaterial(e){e.userData._baseOnBeforeCompile===void 0&&(e.userData._baseOnBeforeCompile=e.onBeforeCompile||null,e.userData._baseCacheKey=typeof e.customProgramCacheKey=="function"?e.customProgramCacheKey():"");const t=e.userData._baseOnBeforeCompile,o=e.userData._baseCacheKey,s=!e.userData.isTerrain,i=this.fogUniforms;this.csm.setupMaterial(e);const n=e.onBeforeCompile;e.onBeforeCompile=(l,h)=>{n&&n.call(e,l,h),t&&t.call(e,l,h),s&&(l.uniforms.uSunDir=i.uSunDir,l.uniforms.uGoldenFactor=i.uGoldenFactor,l.vertexShader=l.vertexShader.replace("#include <common>",`#include <common>
            varying vec3 vRimWorldPos;
            varying vec3 vRimWorldNormal;
            `).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
            vRimWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
            vRimWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
            `),l.fragmentShader=l.fragmentShader.replace("#include <common>",`#include <common>
            varying vec3 vRimWorldPos;
            varying vec3 vRimWorldNormal;
            uniform vec3 uSunDir;
            uniform float uGoldenFactor;
            `).replace("#include <opaque_fragment>",`if (uGoldenFactor > 0.01) {
              vec3 rV = normalize(cameraPosition - vRimWorldPos);
              vec3 rN = normalize(vRimWorldNormal);
              vec3 rL = normalize(uSunDir);
              float fres = pow(max(1.0 - max(dot(rN, rV), 0.0), 0.0001), 2.75);
              float backFacing = pow(max(dot(-rV, rL), 0.0001), 1.5);
              float sunSide = smoothstep(-0.25, 0.7, dot(rN, rL));
              float rim = fres * (0.28 + 0.92 * backFacing) * (0.45 + 0.55 * sunSide) * uGoldenFactor;
              outgoingLight += vec3(1.65, 0.96, 0.24) * rim * 0.68;
            }
            #include <opaque_fragment>`))};const a=this.csm.cascades,r=this.csm.fade?"f1":"f0",c=s?"rim1":"rim0";e.customProgramCacheKey=()=>`${o}|csm-${a}-${r}-${c}`,e.needsUpdate=!0}registerMaterial(e){this.registeredMaterials.add(e),this._applyCSMToMaterial(e)}setQuality(e){const t=!this.csm||this.quality.shadowCascades!==e.shadowCascades||this.quality.shadowMapSize!==e.shadowMapSize||this.quality.shadowMaxFar!==e.shadowMaxFar;this.quality=e,t&&this._rebuildCSM(e)}setShadowsEnabled(e){if(this.shadowsEnabled=!!e,this.csm&&this.csm.lights)for(const t of this.csm.lights)t.castShadow=this.shadowsEnabled}onResize(){this.csm&&this.csm.updateFrustums()}update(e,t){const{dayFactor:o,dawnFactor:s,goldenFactor:i,duskVioletFactor:n,morningTwilightFactor:a,nightFactor:r,sunDir:c,moonDir:l}=e,h=r>.55&&l.y>.04,d=h?l:c,f=h?.14:E(.14,.095,i);Te.copy(d),Te.y<f&&(Te.y=f,Te.normalize()),this.csm.lightDirection.set(-Te.x,-Te.y,-Te.z);let x=0;if(h){wt.copy(fo);const M=B((l.y-.04)*2.2,.25,1);x=E(.25,1.08,r)*M}else{wt.copy(lo).lerp(co,s*.92).lerp(ho,i*.94).lerp(uo,n*.85);const M=B((c.y+.05)*3.4,0,1),T=4.15,D=2.55,L=3.55;let C=E(.15,T,o);C=E(C,D,s*.85),C=E(C,L,i*.92),x=C*M*(1-r*.8)}for(const M of this.csm.lights)M.color.copy(wt),M.intensity=x;ms.copy(mo).lerp(po,s*.88).lerp(go,i*.9).lerp(vo,n*.88).lerp(yo,r),ps.copy(xo).lerp(wo,s*.85).lerp(bo,i*.88).lerp(Mo,n*.85).lerp(So,r),this.hemiLight.color.copy(ms),this.hemiLight.groundColor.copy(ps);let m=o*.46;m=E(m,.56,s),m=E(m,.5,i),m+=a*.35+n*.28,m=E(m,.56,r),this.hemiLight.intensity=m,this.ambientFill.color.setRGB(E(.42,.18,r),E(.58,.31,r),E(.84,.56,r));let p=E(.04,.12,s);p=E(p,.11,i),p=E(p,.34,r),this.ambientFill.intensity=p,gs.copy(_o).lerp(Do,s*.92).lerp(Lo,i*.88).lerp(Ro,n*.9).lerp(Po,r),vs.copy(To).lerp(Ao,s*.92).lerp(Co,i*.86).lerp(Fo,n*.9).lerp(Eo,r),ys.copy(No).lerp(ko,s).lerp(Io,i);const y=this.fogUniforms;y.uFogColor.value.copy(gs),y.uFogHorizonColor.value.copy(vs),y.uFogSunColor.value.copy(ys),y.uSunDir.value.copy(c),y.uMoonDir.value.copy(l),y.uNightFactor.value=r,y.uSunsetFactor.value=B(s+i,0,1),y.uGoldenFactor.value=i,y.uDawnFactor.value=s;let w=22e-5;w=E(w,64e-5,s),w=E(w,27e-5,i),w=E(w,58e-5,n),w=E(w,68e-5,r),y.uFogDensity.value=w;let v=28e-5;v=E(v,.00215,s),v=E(v,54e-5,i),v=E(v,.00165,n),v=E(v,.00232,r),y.uHeightFogDensity.value=v,y.uHeightFogBase.value=8;let b=.052;b=E(b,.036,s),b=E(b,.034,i),b=E(b,.03,r),y.uHeightFogFalloff.value=b;let _=.96;_=E(_,1.14,s),_=E(_,1,i),_=E(_,1.06,n),_=E(_,1.12,r),this.activeExposure=_,t&&(t.toneMappingExposure=this.activeExposure),this.csm.update()}}const Xs={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class He{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const Ho=new zs(-1,1,1,-1,0,1);class Oo extends ae{constructor(){super(),this.setAttribute("position",new ie([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new ie([0,2,0,0,2,0],2))}}const Bo=new Oo;class Ut{constructor(e){this._mesh=new Ne(Bo,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,Ho)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class Ys extends He{constructor(e,t){super(),this.textureID=t!==void 0?t:"tDiffuse",e instanceof fe?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=lt.clone(e.uniforms),this.material=new fe({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this.fsQuad=new Ut(this.material)}render(e,t,o){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=o.texture),this.fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}class xs extends He{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,o){const s=e.getContext(),i=e.state;i.buffers.color.setMask(!1),i.buffers.depth.setMask(!1),i.buffers.color.setLocked(!0),i.buffers.depth.setLocked(!0);let n,a;this.inverse?(n=0,a=1):(n=1,a=0),i.buffers.stencil.setTest(!0),i.buffers.stencil.setOp(s.REPLACE,s.REPLACE,s.REPLACE),i.buffers.stencil.setFunc(s.ALWAYS,n,4294967295),i.buffers.stencil.setClear(a),i.buffers.stencil.setLocked(!0),e.setRenderTarget(o),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),i.buffers.color.setLocked(!1),i.buffers.depth.setLocked(!1),i.buffers.color.setMask(!0),i.buffers.depth.setMask(!0),i.buffers.stencil.setLocked(!1),i.buffers.stencil.setFunc(s.EQUAL,1,4294967295),i.buffers.stencil.setOp(s.KEEP,s.KEEP,s.KEEP),i.buffers.stencil.setLocked(!0)}}class Go extends He{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class Uo{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){const o=e.getSize(new j);this._width=o.width,this._height=o.height,t=new Ze(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:Qe}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new Ys(Xs),this.copyPass.material.blending=ai,this.clock=new ri}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());const t=this.renderer.getRenderTarget();let o=!1;for(let s=0,i=this.passes.length;s<i;s++){const n=this.passes[s];if(n.enabled!==!1){if(n.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(s),n.render(this.renderer,this.writeBuffer,this.readBuffer,e,o),n.needsSwap){if(o){const a=this.renderer.getContext(),r=this.renderer.state.buffers.stencil;r.setFunc(a.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),r.setFunc(a.EQUAL,1,4294967295)}this.swapBuffers()}xs!==void 0&&(n instanceof xs?o=!0:n instanceof Go&&(o=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){const t=this.renderer.getSize(new j);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;const o=this._width*this._pixelRatio,s=this._height*this._pixelRatio;this.renderTarget1.setSize(o,s),this.renderTarget2.setSize(o,s);for(let i=0;i<this.passes.length;i++)this.passes[i].setSize(o,s)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class Wo extends He{constructor(e,t,o=null,s=null,i=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=o,this.clearColor=s,this.clearAlpha=i,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new R}render(e,t,o){const s=e.autoClear;e.autoClear=!1;let i,n;this.overrideMaterial!==null&&(n=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(i=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:o),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(i),this.overrideMaterial!==null&&(this.scene.overrideMaterial=n),e.autoClear=s}}const Vo={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new R(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};class ze extends He{constructor(e,t,o,s){super(),this.strength=t!==void 0?t:1,this.radius=o,this.threshold=s,this.resolution=e!==void 0?new j(e.x,e.y):new j(256,256),this.clearColor=new R(0,0,0),this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let i=Math.round(this.resolution.x/2),n=Math.round(this.resolution.y/2);this.renderTargetBright=new Ze(i,n,{type:Qe}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){const d=new Ze(i,n,{type:Qe});d.texture.name="UnrealBloomPass.h"+h,d.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(d);const f=new Ze(i,n,{type:Qe});f.texture.name="UnrealBloomPass.v"+h,f.texture.generateMipmaps=!1,this.renderTargetsVertical.push(f),i=Math.round(i/2),n=Math.round(n/2)}const a=Vo;this.highPassUniforms=lt.clone(a.uniforms),this.highPassUniforms.luminosityThreshold.value=s,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new fe({uniforms:this.highPassUniforms,vertexShader:a.vertexShader,fragmentShader:a.fragmentShader}),this.separableBlurMaterials=[];const r=[3,5,7,9,11];i=Math.round(this.resolution.x/2),n=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this.getSeparableBlurMaterial(r[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new j(1/i,1/n),i=Math.round(i/2),n=Math.round(n/2);this.compositeMaterial=this.getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;const c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new P(1,1,1),new P(1,1,1),new P(1,1,1),new P(1,1,1),new P(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors;const l=Xs;this.copyUniforms=lt.clone(l.uniforms),this.blendMaterial=new fe({uniforms:this.copyUniforms,vertexShader:l.vertexShader,fragmentShader:l.fragmentShader,blending:li,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new R,this.oldClearAlpha=1,this.basic=new Pe,this.fsQuad=new Ut(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this.basic.dispose(),this.fsQuad.dispose()}setSize(e,t){let o=Math.round(e/2),s=Math.round(t/2);this.renderTargetBright.setSize(o,s);for(let i=0;i<this.nMips;i++)this.renderTargetsHorizontal[i].setSize(o,s),this.renderTargetsVertical[i].setSize(o,s),this.separableBlurMaterials[i].uniforms.invSize.value=new j(1/o,1/s),o=Math.round(o/2),s=Math.round(s/2)}render(e,t,o,s,i){e.getClearColor(this._oldClearColor),this.oldClearAlpha=e.getClearAlpha();const n=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),i&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this.fsQuad.material=this.basic,this.basic.map=o.texture,e.setRenderTarget(null),e.clear(),this.fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=o.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this.fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this.fsQuad.render(e);let a=this.renderTargetBright;for(let r=0;r<this.nMips;r++)this.fsQuad.material=this.separableBlurMaterials[r],this.separableBlurMaterials[r].uniforms.colorTexture.value=a.texture,this.separableBlurMaterials[r].uniforms.direction.value=ze.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[r]),e.clear(),this.fsQuad.render(e),this.separableBlurMaterials[r].uniforms.colorTexture.value=this.renderTargetsHorizontal[r].texture,this.separableBlurMaterials[r].uniforms.direction.value=ze.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[r]),e.clear(),this.fsQuad.render(e),a=this.renderTargetsVertical[r];this.fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,i&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(o),this.fsQuad.render(e)),e.setClearColor(this._oldClearColor,this.oldClearAlpha),e.autoClear=n}getSeparableBlurMaterial(e){const t=[];for(let o=0;o<e;o++)t.push(.39894*Math.exp(-.5*o*o/(e*e))/e);return new fe({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new j(.5,.5)},direction:{value:new j(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}getCompositeMaterial(e){return new fe({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}}ze.BlurDirectionX=new j(1,0);ze.BlurDirectionY=new j(0,1);const jo={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class Xo extends He{constructor(){super();const e=jo;this.uniforms=lt.clone(e.uniforms),this.material=new ci({name:e.name,uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader}),this.fsQuad=new Ut(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,o){this.uniforms.tDiffuse.value=o.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},Rt.getTransfer(this._outputColorSpace)===hi&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===ui?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===di?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===fi?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Ns?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===mi?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===pi&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}const Yo={uniforms:{tDiffuse:{value:null},uLightScreenPos:{value:new j(.5,.5)},uLightColor:{value:new R(1,.85,.6)},uGodRayIntensity:{value:0},uNightFactor:{value:0},uGoldenFactor:{value:0},uDawnFactor:{value:0},uAspect:{value:1.77}},vertexShader:`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    precision highp float;
    uniform sampler2D tDiffuse;
    uniform vec2 uLightScreenPos;
    uniform vec3 uLightColor;
    uniform float uGodRayIntensity;
    uniform float uNightFactor;
    uniform float uGoldenFactor;
    uniform float uDawnFactor;
    uniform float uAspect;

    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    float safeComp(float x) {
      return (x >= 0.0) ? min(x, 32.0) : 0.0;
    }

    vec3 safeRgb(vec3 c) {
      return vec3(safeComp(c.r), safeComp(c.g), safeComp(c.b));
    }

    void main() {
      vec4 baseSample = texture2D(tDiffuse, vUv);
      vec3 col = safeRgb(baseSample.rgb);

      // Controlled screen-space Tyndall rays: 6 jittered bilinear taps + tighter mask (~4x faster at sunset on iPad Metal)
      if (uGodRayIntensity > 0.002 && vUv.y > 0.20) {
        vec2 delta = (vUv - uLightScreenPos);
        vec2 aspectDelta = vec2(delta.x * uAspect, delta.y);
        float distToLight = length(aspectDelta);
        float radialMask = exp(-distToLight * 3.05);

        if (radialMask > 0.032) {
          const int SAMPLES = 6;
          float dither = hash12(gl_FragCoord.xy);
          vec2 stepUv = delta * (0.40 / float(SAMPLES));
          vec2 sampleUv = vUv - stepUv * dither;

          float decay = 1.0;
          float rayAccum = 0.0;

          for (int i = 0; i < SAMPLES; i++) {
            sampleUv -= stepUv;
            vec2 clampedUv = clamp(sampleUv, vec2(0.001), vec2(0.999));
            vec3 s = safeRgb(texture2D(tDiffuse, clampedUv).rgb);
            float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
            // Only true solar/lunar core & hottest rim pixels emit shafts, preventing broad sky haze
            float emitter = smoothstep(1.22, 2.50, lum);
            rayAccum += emitter * decay;
            decay *= 0.78;
          }

          rayAccum /= float(SAMPLES);
          col += uLightColor * rayAccum * radialMask * uGodRayIntensity;
        }
      }

      // Unified poetic color grading (golden sunset split-tone: warm golden highlights + cool shadows; dawn & night preserved)
      vec3 dawnTint = vec3(1.05, 0.98, 0.95);
      vec3 nightTint = vec3(0.92, 0.98, 1.08);
      col *= mix(vec3(1.0), dawnTint, uDawnFactor * 0.45);
      if (uGoldenFactor > 0.005) {
        float postLum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float hiMask = smoothstep(0.26, 0.92, postLum);
        float shMask = 1.0 - smoothstep(0.03, 0.34, postLum);
        col *= mix(vec3(1.0), vec3(1.05, 1.01, 0.91), hiMask * uGoldenFactor * 0.42);
        col *= mix(vec3(1.0), vec3(0.88, 0.94, 1.14), shMask * uGoldenFactor * 0.46);
      }
      col *= mix(vec3(1.0), nightTint, uNightFactor * 0.55);

      // Soft vignette (lighter in daytime so sky stays crisp and open)
      vec2 vc = vUv - 0.5;
      float vigStrength = mix(0.18, 0.28, max(uDawnFactor, uGoldenFactor)) + uNightFactor * 0.24;
      float vig = 1.0 - dot(vc, vc) * vigStrength;
      col *= clamp(vig, 0.70, 1.0);

      gl_FragColor = vec4(safeRgb(col), 1.0);
    }
  `},st=new P,ws=new P,qo=`
  uniform sampler2D tDiffuse;
  uniform vec3 defaultColor;
  uniform float defaultOpacity;
  uniform float luminosityThreshold;
  uniform float smoothWidth;
  varying vec2 vUv;

  float safeComp(float x) {
    return (x >= 0.0) ? min(x, 32.0) : 0.0;
  }

  void main() {
    vec4 texel = texture2D(tDiffuse, vUv);
    vec3 rgb = vec3(safeComp(texel.r), safeComp(texel.g), safeComp(texel.b));
    vec3 luma = vec3(0.299, 0.587, 0.114);
    float v = dot(rgb, luma);
    vec4 outputColor = vec4(defaultColor.rgb, defaultOpacity);
    float alpha = smoothstep(luminosityThreshold, luminosityThreshold + smoothWidth, v);
    gl_FragColor = mix(outputColor, vec4(rgb, 1.0), alpha);
  }
`;class Ko{constructor(e,t,o,s){this.renderer=e,this.scene=t,this.camera=o,this.quality=s,this.userEnabled=!0,this.enabled=!!(s.postProcessing&&this.userEnabled),this.composer=null,this.bloomPass=null,this.atmoPass=null,this.enabled&&this._buildComposer()}_buildComposer(){const e=new j;this.renderer.getSize(e);const t=this.renderer.getPixelRatio(),o=new Ze(Math.max(1,Math.floor(e.x*t)),Math.max(1,Math.floor(e.y*t)),{type:Qe,samples:0});this.composer=new Uo(this.renderer,o),this.composer.setPixelRatio(t),this.composer.setSize(e.x,e.y);const s=new Wo(this.scene,this.camera);this.composer.addPass(s),this.bloomPass=new ze(new j(Math.max(64,Math.floor(e.x*.5)),Math.max(64,Math.floor(e.y*.5))),this.quality.bloomStrength,this.quality.bloomRadius,this.quality.bloomThreshold),this.bloomPass.materialHighPassFilter.fragmentShader=qo,this.bloomPass.materialHighPassFilter.needsUpdate=!0,this.bloomPass.enabled=this.quality.bloom,this.composer.addPass(this.bloomPass),this.atmoPass=new Ys(Yo),this.atmoPass.uniforms.uAspect.value=e.x/Math.max(1,e.y),this.composer.addPass(this.atmoPass);const i=new Xo;this.composer.addPass(i)}_disposeComposer(){this.composer&&(this.composer.dispose(),this.composer=null,this.bloomPass=null,this.atmoPass=null)}setUserEnabled(e){this.userEnabled=!!e;const t=!!(this.quality.postProcessing&&this.userEnabled);t!==this.enabled&&(this.enabled=t,this.enabled?this.composer||this._buildComposer():this._disposeComposer())}setQuality(e){const t=!!(e.postProcessing&&this.userEnabled),o=this.enabled!==t||this.enabled&&this.quality.antialias!==e.antialias;this.quality=e,this.enabled=t,o?(this._disposeComposer(),this.enabled&&this._buildComposer()):this.enabled&&this.bloomPass&&(this.bloomPass.enabled=e.bloom,this.bloomPass.strength=e.bloomStrength,this.bloomPass.radius=e.bloomRadius,this.bloomPass.threshold=e.bloomThreshold,this.onResize())}onResize(){if(!this.composer)return;const e=new j;this.renderer.getSize(e),this.composer.setPixelRatio(this.renderer.getPixelRatio()),this.composer.setSize(e.x,e.y),this.bloomPass&&this.bloomPass.setSize(Math.max(64,Math.floor(e.x*.5)),Math.max(64,Math.floor(e.y*.5))),this.atmoPass&&(this.atmoPass.uniforms.uAspect.value=e.x/Math.max(1,e.y))}render(e){if(!this.enabled||!this.composer){this.renderer.render(this.scene,this.camera);return}if(this.atmoPass){const t=this.atmoPass.uniforms;if(t.uNightFactor.value=e.nightFactor,t.uGoldenFactor.value=e.goldenFactor,t.uDawnFactor.value=e.dawnFactor,this.quality.godRays){const o=e.nightFactor>.55,s=o?e.moonDir:e.sunDir;this.camera.getWorldDirection(ws);const i=ws.dot(s);if(i>.12&&s.y>-.05){st.copy(this.camera.position).addScaledVector(s,1e3),st.project(this.camera),t.uLightScreenPos.value.set(st.x*.5+.5,st.y*.5+.5);const n=X.smoothstep(i,.12,.62),a=X.smoothstep(s.y,-.04,.07);if(o)t.uLightColor.value.setRGB(.45,.68,1),t.uGodRayIntensity.value=.24*n*a*e.nightFactor;else{const r=e.goldenFactor,c=e.dawnFactor,l=1,h=X.lerp(X.lerp(.95,.72,r),.56,c),d=X.lerp(X.lerp(.82,.22,r),.26,c);t.uLightColor.value.setRGB(l,h,d);let f=X.lerp(.12,.28,r);f=X.lerp(f,.36,c),t.uGodRayIntensity.value=f*n*a}}else t.uGodRayIntensity.value=0}else t.uGodRayIntensity.value=0}this.composer.render()}}class Zo{constructor(){this.time=0,this.baseDir=new j(.82,.57).normalize(),this.trailPos=new P,this.initializedTrail=!1,this.uniforms={uWindTime:{value:0},uWindDir:{value:this.baseDir.clone()},uWindStrength:{value:1},uPlayerPos:{value:new P},uPlayerTrailPos:{value:new P},uPlayerSpeed:{value:0}}}update(e,t,o){this.time+=e,this.uniforms.uWindTime.value=this.time;const s=Math.sin(this.time*.11)*.22,i=Math.atan2(this.baseDir.y,this.baseDir.x)+s;this.uniforms.uWindDir.value.set(Math.cos(i),Math.sin(i)),this.uniforms.uWindStrength.value=.85+.28*Math.sin(this.time*.37)+.12*Math.sin(this.time*.83),t&&(this.uniforms.uPlayerPos.value.copy(t),this.initializedTrail?this.trailPos.lerp(t,Math.min(1,e*2.6)):(this.trailPos.copy(t),this.initializedTrail=!0),this.uniforms.uPlayerTrailPos.value.copy(this.trailPos),this.uniforms.uPlayerSpeed.value=o||0)}}const Ke=520,Y={minX:-40,maxX:40,minZ:110,maxZ:190},kt=[{x:-16.5,z:147,scale:3.15,yaw:.72,clearRadius:1.55},{x:19.5,z:129,scale:3,yaw:2.85,clearRadius:1.48}],bt=[{x:140,z:32,halfW:3.6},{x:78,z:48,halfW:3.8},{x:26,z:60,halfW:3.9},{x:1.5,z:64,halfW:3.6},{x:-42,z:74,halfW:4.1},{x:-96,z:86,halfW:4.3},{x:-165,z:100,halfW:4.6}],te={cx:35,cz:-75,y:65,radius:13.5},K={cx:0,cz:-195,y:162,radius:11.5};function Qo(u,e,t=0){const o=G(Y.minX-t,Y.minX+2.5,u)*(1-G(Y.maxX-2.5,Y.maxX+t,u)),s=G(Y.minZ-t,Y.minZ+2.5,e)*(1-G(Y.maxZ-2.5,Y.maxZ+t,e));return o*s}function qs(u,e){const t=mt(u*.011+3.1,e*.011-2.4,3)*2.1+me(u*.036,e*.036)*.24,o=Qo(u,e,14),s=t*E(1,.3,o),i=G(88,265,Math.abs(u))*G(-30,225,e)*24,n=G(235,325,e)*18;let a=12.2+s+i+n;const r=u-K.cx,c=e-K.cz,l=Math.hypot(r/165,c/150);if(l<1.55){const f=1-l/1.55,x=Math.pow(f,1.55)*(.85+.15*Me(0,.45,f)),g=(B(hs(u*.0085+4.7,e*.0085-3.3,4),0,1)-.45)*16+mt(u*.017-2.1,e*.017+6.4,3)*6.5,m=Math.exp(-Math.pow((u-48)/26,2)-Math.pow((e+102)/20,2))*12*G(1.55,.9,l),p=G(15,46,Math.hypot(r,c)),y=G(.06,.36,f)*p,w=Math.max(0,x*149.8+g*y+m);a+=w}const h=Me(55,-45,e);if(h>1e-4){const f=Math.exp(-Math.pow((u+135)/76,2)-Math.pow((e+182)/74,2))*96*h,x=Math.exp(-Math.pow((u-140)/80,2)-Math.pow((e+176)/76,2))*102*h,g=Math.max(f,x);g>.05&&(a=Math.max(a,12.2+g))}const d=Math.hypot(u,e);if(d>315){const f=Me(315,580,d),x=mt(u*.002+5.2,e*.002-4.8,4)*.5+.5,g=Math.pow(B(hs(u*.0031+10.4,e*.0031-7.1,4),0,1),1.15),m=Math.atan2(e,u),p=Math.abs(Math.atan2(Math.sin(m+2.82),Math.cos(m+2.82))),y=1-.54*Math.exp(-(p*p)/.18),w=(42+x*86+g*148)*y;a=E(a,Math.max(a*.72,w),f)}return a}function Ks(u,e){let t=qs(u,e);const o=Math.hypot(u-te.cx,e-te.cz);if(o<te.radius+16){const i=1-Me(te.radius*.78,te.radius+15,o);t=E(t,te.y,i)}const s=Math.hypot(u-K.cx,e-K.cz);if(s<45){const i=1-Me(10.5,44,s);t=E(t,K.y,i)}return t}const $o=[[5.2,218,1.92,0],[2.4,194,1.82,0],[.2,174,1.72,0],[-2.6,152,1.66,0],[1.6,130,1.66,0],[4.8,108,1.76,0],[4,84,1.82,0],[1.5,64,1.88,0],[-3.2,40,1.84,0],[-5,18,1.76,0],[-18,-4,1.68,1],[-46,-24,1.66,1],[-36,-34,1.66,1],[-4,-50,1.66,1],[28,-72,1.84,1],[8,-86,1.66,1],[-24,-102,1.66,1],[-48,-124,1.64,1],[-58,-152,1.64,1],[-52,-186,1.64,1],[-26,-224,1.64,1],[12,-219,1.64,1],[22,-195,1.64,1],[14,-179,1.66,1],[-4,-180,1.7,1],[-6,-190,1.78,1],[0,-193,1.85,1]],k=[],it=9;(function(){const e=$o,t=16;let o=0;for(let a=0;a<e.length-1;a++){const r=e[Math.max(0,a-1)],c=e[a],l=e[a+1],h=e[Math.min(e.length-1,a+2)];for(let d=0;d<t;d++){if(a>0&&d===0)continue;const f=d/t,x=f*f,g=x*f,m=(_,M,T,D)=>.5*(2*M+(-_+T)*f+(2*_-5*M+4*T-D)*x+(-_+3*M-3*T+D)*g),p=m(r[0],c[0],l[0],h[0]),y=m(r[1],c[1],l[1],h[1]),w=E(c[2],l[2],f);let v=0;if(a>=it&&(v=a===it?G(.06,.34,f):1),k.length>0){const _=k[k.length-1];o+=Math.hypot(p-_.x,y-_.z)}const b=Ks(p,y);k.push({x:p,z:y,hw:w,s:o,stepMask:v,isMountain:a>=it,natY:b,targetY:a>=it?b:null})}}const s=e[e.length-1],i=k[k.length-1];o+=Math.hypot(s[0]-i.x,s[1]-i.z),k.push({x:s[0],z:s[1],hw:s[2],s:o,stepMask:1,isMountain:!0,natY:K.y,targetY:K.y});const n=k.findIndex(a=>a.isMountain);if(n>=0){const a=k.length-1,r=.425;for(let c=0;c<44;c++){for(let l=n+1;l<a;l++){const h=.5*(k[l-1].targetY+k[l+1].targetY);k[l].targetY=E(h,k[l].natY+.04,.42)}k[n].targetY=k[n].natY;for(let l=n+1;l<=a;l++){const h=Math.max(.05,k[l].s-k[l-1].s);k[l].targetY=B(k[l].targetY,k[l-1].targetY,k[l-1].targetY+h*r)}k[a].targetY=K.y;for(let l=a-1;l>=n;l--){const h=Math.max(.05,k[l+1].s-k[l].s);k[l].targetY=B(k[l].targetY,k[l+1].targetY-h*r,k[l+1].targetY)}}}for(let a=0;a<k.length;a++){const r=k[Math.max(0,a-1)],c=k[Math.min(k.length-1,a+1)],l=c.x-r.x,h=c.z-r.z,d=Math.hypot(l,h)||1;k[a].tx=l/d,k[a].tz=h/d,k[a].rx=-h/d,k[a].rz=l/d}})();function It(){return k}const Ee=24,zt=new Map,ee={minX:1/0,maxX:-1/0,minZ:1/0,maxZ:-1/0};(function(){for(let t=0;t<k.length-1;t++){const o=k[t],s=k[t+1],i=Math.min(o.x,s.x)-26,n=Math.max(o.x,s.x)+26,a=Math.min(o.z,s.z)-26,r=Math.max(o.z,s.z)+26;i<ee.minX&&(ee.minX=i),n>ee.maxX&&(ee.maxX=n),a<ee.minZ&&(ee.minZ=a),r>ee.maxZ&&(ee.maxZ=r);const c=Math.floor(i/Ee),l=Math.floor(n/Ee),h=Math.floor(a/Ee),d=Math.floor(r/Ee);for(let f=h;f<=d;f++)for(let x=c;x<=l;x++){const g=`${x},${f}`;let m=zt.get(g);m||(m=[],zt.set(g,m)),m.push(t)}}})();const Mt={dist:999,signedLateral:999,halfWidth:1.7,arcS:0,roadMask:0,stepMask:0,stepFactor:0,rutMask:0,vergeMask:0,cx:0,cz:0,targetY:null};function de(u,e){if(u<ee.minX||u>ee.maxX||e<ee.minZ||e>ee.maxZ)return Mt;const t=Math.floor(u/Ee),o=Math.floor(e/Ee),s=zt.get(`${t},${o}`);if(!s||s.length===0)return Mt;let i=1/0,n=-1,a=0;for(let F=0;F<s.length;F++){const H=s[F],N=k[H],S=k[H+1],A=S.x-N.x,I=S.z-N.z,U=A*A+I*I||1,O=B(((u-N.x)*A+(e-N.z)*I)/U,0,1),V=N.x+A*O,se=N.z+I*O,oe=(u-V)*(u-V)+(e-se)*(e-se);oe<i&&(i=oe,n=H,a=O)}if(n<0)return Mt;const r=k[n],c=k[n+1],l=E(r.x,c.x,a),h=E(r.z,c.z,a),d=E(r.hw,c.hw,a),f=E(r.s,c.s,a),x=E(r.rx,c.rx,a),g=E(r.rz,c.rz,a),m=E(r.stepMask,c.stepMask,a),p=r.targetY!==null&&c.targetY!==null?E(r.targetY,c.targetY,a):r.targetY!==null?E(r.targetY,c.natY,a):c.targetY!==null?E(r.natY,c.targetY,a):null,y=u-l,w=e-h,v=y*x+w*g,b=Math.sqrt(i),_=(me(u*.34,e*.34)*.22+me(u*1.05,e*1.05)*.07)*(1-m*.65),M=Math.max(0,b+_),T=1-G(d*.64,d*1.24,M),D=Math.abs(Math.abs(v)-.6),L=(1-G(.08,.36,D))*G(d*1.04,d*.7,b)*(1-m),C=G(d*.68,d*1.04,M)*(1-G(d*1.24,d*2.25,M));return{dist:b,signedLateral:v,halfWidth:d,arcS:f,roadMask:T,stepMask:m*T,stepFactor:m,rutMask:L,vergeMask:C,cx:l,cz:h,targetY:p}}function Wt(u,e){if(e<18||e>114||u<-180||u>155)return{dist:999,halfW:3.8};let t=1/0,o=3.8;for(let s=0;s<bt.length-1;s++){const i=bt[s],n=bt[s+1],a=n.x-i.x,r=n.z-i.z,c=a*a+r*r||1,l=B(((u-i.x)*a+(e-i.z)*r)/c,0,1),h=i.x+a*l,d=i.z+r*l,f=(u-h)*(u-h)+(e-d)*(e-d);f<t&&(t=f,o=E(i.halfW,n.halfW,l))}return{dist:Math.sqrt(t),halfW:o}}function Z(u,e){let t=Ks(u,e);if(e>20&&e<112&&u>-175&&u<150){const i=Wt(u,e);if(i.dist<i.halfW*2.2){const n=1-Me(i.halfW*.35,i.halfW*2.1,i.dist),a=1-.65*Math.exp(-Math.pow((u-1.5)/6.5,2)-Math.pow((e-64)/6.5,2));t-=n*1.05*a}}const o=de(u,e),s=e<-172?6.8:10.5;if(o.dist<o.halfWidth+s){if(o.targetY!==null){const i=1-Me(o.halfWidth*.88,o.halfWidth+s,o.dist);t=E(t,o.targetY,i)}else if(o.dist<o.halfWidth+4.8){const i=qs(o.cx,o.cz),n=1-Me(o.halfWidth*.85,o.halfWidth+4.5,o.dist),a=(1-G(0,.58,Math.abs(o.signedLateral)))*.038*o.roadMask,r=-.052*o.rutMask;t=E(t,i+a+r,n*.92)}}return t}function Jo(u){u.x=B(u.x,-Ke,Ke),u.z=B(u.z,-Ke,Ke)}function at(u,e,t){const s=Z(u-.35,e),i=Z(u+.35,e),n=Z(u,e-.35),a=Z(u,e+.35),r=s-i,c=2*.35,l=n-a,h=1/Math.sqrt(r*r+c*c+l*l);return t.set(r*h,c*h,l*h),t}const St={x:.4,z:175,yaw:.06},Ht=[{id:"road_view",name:"稻田泥路",x:.4,z:175,yaw:.06},{id:"field_tree",name:"田间大树",x:-5.2,z:151,yaw:.85},{id:"stream_ford",name:"溪谷预留处",x:1.8,z:72,yaw:.08},{id:"step_start",name:"山脚石阶",x:-5,z:18,yaw:.42},{id:"mid_terrace",name:"半山瀑布台",x:28,z:-72,yaw:-1.1},{id:"summit",name:"山顶小屋处",x:0,z:-187.5,yaw:Math.PI}],$=new P;function Q(u,e,t=!1,o=1){const s=u.load(e);return s.wrapS=Je,s.wrapT=Je,s.repeat.set(o,o),s.anisotropy=16,s.colorSpace=t?re:vi,s}function en(u){let e=u>>>0;return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function tn(){const u=new yi(1,.72,1,6,2,3),e=u.attributes.position;for(let t=0;t<e.count;t++){let o=e.getX(t),s=e.getY(t),i=e.getZ(t);const n=s>.22,a=!n&&s>-.22,r=Math.abs(o),c=i<-.44?1:0,l=i>.44?1:0;if(n){const h=Math.max(0,(r-.41)/.09);s-=h*h*.14,c&&(s-=.022),l&&(s-=.012),s+=Math.sin(o*8.2+i*6.4)*.006+Math.cos(o*13.5-i*8.5)*.004,i*=.99}else a?(s=.16-Math.max(0,(r-.41)/.09)*.12,o*=1.005,i*=1.005):(o*=1.03,i*=1.04);e.setXYZ(t,o,s-.36,i)}return u.computeVertexNormals(),u}class sn{constructor(e,t){this.scene=e,this.lighting=t,this.group=new be,this.group.name="ShowcaseTerrain";const o=new Gt,s=Q(o,"./assets/cc0/textures/road_2k/diff.jpg",!0),i=Q(o,"./assets/cc0/textures/road_2k/nor_gl.jpg",!1),n=Q(o,"./assets/cc0/textures/road_2k/arm.jpg",!1),a=Q(o,"./assets/cc0/textures/stone_steps/diff.jpg",!0),r=Q(o,"./assets/cc0/textures/stone_steps/nor_gl.jpg",!1),c=Q(o,"./assets/cc0/textures/stone_steps/arm.jpg",!1),l=Q(o,"./assets/cc0/textures/dirt_path_acg/diff.jpg",!0),h=Q(o,"./assets/cc0/textures/dirt_path_acg/nor_gl.jpg",!1),d=Q(o,"./assets/cc0/textures/ruts/nor_gl.jpg",!1),f=Q(o,"./assets/cc0/textures/grass/diff.jpg",!0),x=Q(o,"./assets/cc0/textures/grass/nor_gl.jpg",!1),g=Q(o,"./assets/cc0/textures/mountain_rock/diff.jpg",!0),m=Q(o,"./assets/cc0/textures/mountain_rock/nor_gl.jpg",!1),p=Q(o,"./assets/cc0/textures/cliff/diff.jpg",!0);this.material=this._createTerrainPBRMaterial(t.fogUniforms,{texRoadDiff:s,texRoadNor:i,texRoadRough:n,texStepDiff:a,texStepNor:r,texRutDiff:l,texRutNor:h,texTrackNor:d,texGrassDiff:f,texGrassNor:x,texRockDiff:g,texRockNor:m,texCliffDiff:p}),t.registerMaterial(this.material);const y=this._buildRectGridMesh(-47,47,103,197,96,96,!1);y.receiveShadow=!0,y.castShadow=!1,this.group.add(y);const w=155;for(let _=0;_<4;_++)for(let M=0;M<4;M++){const T=-310+M*w,D=T+w,L=-310+_*w,C=L+w,F=this._buildRectGridMesh(T,D,L,C,64,64,!0);F.receiveShadow=!0,F.castShadow=!1,this.group.add(F)}const v=this._buildSurroundLandscapeMesh();v.receiveShadow=!1,v.castShadow=!1,this.group.add(v);const b=this._buildTrailEmbankmentMesh();b&&(b.receiveShadow=!0,b.castShadow=!1,this.group.add(b)),this._buildStoneSlabSteps(a,r,c),this.scene.add(this.group)}_buildRectGridMesh(e,t,o,s,i,n,a){const r=i+1,c=n+1,l=r*c,h=new Float32Array(l*3),d=new Float32Array(l*3),f=new Float32Array(l*2),x=new Float32Array(l*4),g=new Float32Array(l*4),m=(t-e)/i,p=(s-o)/n;let y=0;for(let _=0;_<=n;_++){const M=o+_*p;for(let T=0;T<=i;T++){const D=e+T*m,L=a&&D>-45&&D<45&&M>105&&M<195,C=Z(D,M)-(L?.55:0);at(D,M,$);const F=y*3;h[F]=D,h[F+1]=C,h[F+2]=M,d[F]=$.x,d[F+1]=$.y,d[F+2]=$.z;const H=y*2;f[H]=D*.25,f[H+1]=M*.25;const N=y*4,S=de(D,M);if(S.dist<S.halfWidth+6&&(x[N]=S.roadMask,x[N+1]=S.rutMask,x[N+2]=S.signedLateral,x[N+3]=S.arcS,g[N]=S.stepFactor),M>14&&M<114&&D>-175&&D<150){const V=Wt(D,M);if(V.dist<V.halfW*1.45){const se=1-Math.min(1,Math.max(0,(V.dist-V.halfW*.55)/(V.halfW*.9)));g[N+1]=se}}const A=Math.hypot(D-te.cx,M-te.cz),I=Math.hypot(D-K.cx,M-K.cz),U=A<te.radius?1-Math.max(0,(A-8)/5.5):0,O=I<K.radius?1-Math.max(0,(I-8.5)/5.5):0;g[N+2]=Math.min(1,Math.max(U,O)),y++}}const w=[];for(let _=0;_<n;_++)for(let M=0;M<i;M++){const T=_*r+M,D=T+1,L=T+r,C=L+1;if(a){const F=h[T*3],H=h[T*3+2],N=h[C*3],S=h[C*3+2];if(F>-44.2&&N<44.2&&H>105.8&&S<194.2)continue}w.push(T,L,D,D,L,C)}const v=new ae;v.setAttribute("position",new W(h,3)),v.setAttribute("normal",new W(d,3)),v.setAttribute("uv",new W(f,2)),v.setAttribute("aRoadInfo",new W(x,4)),v.setAttribute("aExtraInfo",new W(g,4)),v.setIndex(w),v.computeBoundingSphere();const b=new Ne(v,this.material);return b.matrixAutoUpdate=!1,b.updateMatrix(),b.frustumCulled=!0,b}_buildSurroundLandscapeMesh(){const s=new Float32Array(28227),i=new Float32Array(9409*3),n=new Float32Array(9409*2),a=new Float32Array(9409*4),r=new Float32Array(9409*4),c=x=>{const g=Math.sign(x),m=Math.abs(x);return g*(m*360+Math.pow(m,2.5)*990)};let l=0;for(let x=0;x<=96;x++){const g=x/96*2-1,m=c(g);for(let p=0;p<=96;p++){const y=p/96*2-1,w=c(y),v=Math.max(Math.abs(w),Math.abs(m))<306,b=Z(w,m)-(v?1.8:0);at(w,m,$);const _=l*3;s[_]=w,s[_+1]=b,s[_+2]=m,i[_]=$.x,i[_+1]=$.y,i[_+2]=$.z;const M=l*2;n[M]=w*.05,n[M+1]=m*.05,l++}}const h=[];for(let x=0;x<96;x++)for(let g=0;g<96;g++){const m=x*97+g,p=m+1,y=m+97,w=y+1,v=s[m*3],b=s[m*3+2],_=s[w*3],M=s[w*3+2];Math.max(Math.abs(v),Math.abs(b))<296&&Math.max(Math.abs(_),Math.abs(M))<296||h.push(m,y,p,p,y,w)}const d=new ae;d.setAttribute("position",new W(s,3)),d.setAttribute("normal",new W(i,3)),d.setAttribute("uv",new W(n,2)),d.setAttribute("aRoadInfo",new W(a,4)),d.setAttribute("aExtraInfo",new W(r,4)),d.setIndex(h),d.computeBoundingSphere();const f=new Ne(d,this.material);return f.matrixAutoUpdate=!1,f.updateMatrix(),f}_buildTrailEmbankmentMesh(){const t=It().filter(p=>p.stepMask>.01);if(t.length<2)return null;const o=[{lat:-2.75,yBias:-.14,roadM:0},{lat:-2.05,yBias:.02,roadM:0},{lat:-1.48,yBias:.115,roadM:.12},{lat:-1.16,yBias:.04,roadM:.72},{lat:0,yBias:.02,roadM:1},{lat:1.16,yBias:.04,roadM:.72},{lat:1.48,yBias:.115,roadM:.12},{lat:2.05,yBias:.02,roadM:0},{lat:2.75,yBias:-.14,roadM:0}],s=o.length,i=t.length,n=i*s,a=new Float32Array(n*3),r=new Float32Array(n*3),c=new Float32Array(n*2),l=new Float32Array(n*4),h=new Float32Array(n*4);let d=0;for(let p=0;p<i;p++){const y=t[p],w=Math.min(1,p/6)*Math.min(1,(i-1-p)/8);for(let v=0;v<s;v++){const b=o[v],_=b.lat*(y.hw/1.66),M=y.x+y.rx*_,T=y.z+y.rz*_,D=Math.abs(b.lat)>1.2&&Math.abs(b.lat)<2.2?Math.sin(y.s*.85+v*1.9)*.024:0,L=Z(M,T)+(b.yBias+D)*w;at(M,T,$);const C=d*3;a[C]=M,a[C+1]=L,a[C+2]=T,r[C]=$.x,r[C+1]=$.y,r[C+2]=$.z;const F=d*2;c[F]=M*.25,c[F+1]=T*.25;const H=d*4;l[H]=b.roadM*w,l[H+1]=0,l[H+2]=_,l[H+3]=y.s,h[H]=y.stepMask,d++}}const f=new Uint32Array((i-1)*(s-1)*6);let x=0;for(let p=0;p<i-1;p++)for(let y=0;y<s-1;y++){const w=p*s+y,v=w+1,b=w+s,_=b+1;f[x++]=w,f[x++]=b,f[x++]=v,f[x++]=v,f[x++]=b,f[x++]=_}const g=new ae;g.setAttribute("position",new W(a,3)),g.setAttribute("normal",new W(r,3)),g.setAttribute("uv",new W(c,2)),g.setAttribute("aRoadInfo",new W(l,4)),g.setAttribute("aExtraInfo",new W(h,4)),g.setIndex(new W(f,1)),g.computeBoundingSphere();const m=new Ne(g,this.material);return m.matrixAutoUpdate=!1,m.updateMatrix(),m.frustumCulled=!0,m}_buildStoneSlabSteps(e,t,o){const s=It(),i=en(20260404),n=[],a=.76;let r=-1;const c=m=>{let p=0,y=s.length-1;for(;p+1<y;){const T=p+y>>1;s[T].s<=m?p=T:y=T}const w=s[p],v=s[y],b=Math.min(1,Math.max(0,(m-w.s)/Math.max(1e-4,v.s-w.s))),_=w.x+(v.x-w.x)*b,M=w.z+(v.z-w.z)*b;return{x:_,z:M,hw:w.hw+(v.hw-w.hw)*b,tx:w.tx+(v.tx-w.tx)*b,tz:w.tz+(v.tz-w.tz)*b,y:Z(_,M)}};for(let m=0;m<s.length-1;m++){const p=s[m],y=s[m+1];if(!(p.stepMask<.14&&y.stepMask<.14))for(r<0&&(r=p.s);r<=y.s;){const w=c(r),v=c(Math.max(0,r-a*.55)),b=c(Math.min(s[s.length-1].s,r+a*.55));if(Math.hypot(w.x-K.cx,w.z-K.cz)<8.5){r+=a;continue}const M=Math.max(0,b.y-v.y),T=Math.min(w.y+.045,v.y+.135),D=Math.atan2(w.tx,w.tz)+(i()-.5)*.025,L=w.hw*1.54*(.97+i()*.05),C=1.08+i()*.06,F=1.05+Math.min(.45,M*.85),H=.92+i()*.16;n.push({x:w.x,y:T,z:w.z,yaw:D,width:L,depth:C,thick:F,tone:H}),r+=a}}if(n.length===0)return;const l=tn(),h=new ct({map:e,normalMap:t,normalScale:new j(1.05,1.05),roughnessMap:o,aoMap:o,roughness:.85,metalness:0,color:new R(16777215),fog:!1}),d=this.lighting.fogUniforms;h.onBeforeCompile=m=>{Object.assign(m.uniforms,d),m.vertexShader=m.vertexShader.replace("#include <common>",`#include <common>
          varying vec3 vSlabWp;
          varying vec3 vSlabLocal;
          varying vec3 vSlabWorldNor;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
          vSlabLocal = position;
          vec4 swp = vec4(transformed, 1.0);
          mat3 sNormMat = mat3(1.0);
          #ifdef USE_INSTANCING
            swp = instanceMatrix * swp;
            sNormMat = mat3(instanceMatrix);
          #endif
          vSlabWp = (modelMatrix * swp).xyz;
          vSlabWorldNor = normalize(mat3(modelMatrix) * (sNormMat * objectNormal));`),m.fragmentShader=m.fragmentShader.replace("#include <common>",`#include <common>
          varying vec3 vSlabWp;
          varying vec3 vSlabLocal;
          varying vec3 vSlabWorldNor;
          uniform vec3 uFogColor;
          uniform vec3 uFogHorizonColor;
          uniform vec3 uFogSunColor;
          uniform vec3 uSunDir;
          uniform vec3 uMoonDir;
          uniform float uFogDensity;
          uniform float uHeightFogDensity;
          uniform float uHeightFogBase;
          uniform float uHeightFogFalloff;
          uniform float uNightFactor;
          uniform float uGoldenFactor;
          uniform float uDawnFactor;

          float sHash(vec2 p) {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
          }
          float sNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x),
              mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }`).replace("#include <map_fragment>",`#include <map_fragment>
          // Brighten Poly Haven grey_stone_path into crisp pale weathered granite (浅色石板!)
          vec3 rawStone = max(diffuseColor.rgb, vec3(0.004));
          float stoneLum = dot(rawStone, vec3(0.299, 0.587, 0.114));
          vec3 paleStone = pow(rawStone, vec3(0.52)) * vec3(1.34, 1.32, 1.26);
          float centerWear = 1.0 - smoothstep(0.08, 0.36, abs(vSlabLocal.x));
          paleStone *= mix(0.96, 1.12, centerWear);

          // Organic velvety mountain moss (苔藓) along sunken side edges, riser foot, and stone crevices!
          float mossMacro = sNoise(vSlabWp.xz * 0.68 + vec2(3.1, -1.7));
          float mossDetail = sNoise(vSlabWp.xz * 3.6 + vec2(-2.4, 5.2));
          float mossMicro = sNoise(vSlabWp.xz * 12.0);
          float mossPat = clamp(mossMacro * 0.48 + mossDetail * 0.36 + mossMicro * 0.16, 0.0, 1.0);

          float sideEdge = smoothstep(0.32, 0.48, abs(vSlabLocal.x) + (mossDetail - 0.5) * 0.11);
          float creviceMask = smoothstep(0.11, 0.04, stoneLum) * smoothstep(0.34, 0.76, mossPat);
          float riserFoot = smoothstep(-0.10, -0.26, vSlabLocal.y) * (0.50 + 0.50 * mossPat);
          float backJoint = smoothstep(0.28, 0.48, vSlabLocal.z) * smoothstep(0.40, 0.76, mossPat) * 0.72;
          float mossMask = clamp(max(max(sideEdge * (0.72 + 0.28 * mossPat), riserFoot), max(creviceMask * 0.88, backJoint)), 0.0, 0.96);

          vec3 mossCol = mix(vec3(0.145, 0.255, 0.066), vec3(0.245, 0.345, 0.090), mossDetail);
          mossCol *= mix(0.86, 1.12, mossMicro);
          diffuseColor.rgb = mix(paleStone, mossCol, mossMask);`).replace("#include <opaque_fragment>",`{
            // Gentle cool sky-bounce fill on shaded north-facing stone risers so steps never crush to black in shade!
            vec3 skyFill = mix(vec3(0.18, 0.22, 0.26), vec3(0.16, 0.13, 0.10), uGoldenFactor) * (1.0 - uNightFactor * 0.85);
            outgoingLight += diffuseColor.rgb * skyFill * 0.42;

            vec3 toFrag = vSlabWp - cameraPosition;
            float dist = length(toFrag);
            vec3 viewDir = toFrag / max(dist, 0.0001);
            float summitClear = 1.0 - smoothstep(105.0, 260.0, vSlabWp.y) * 0.58;
            float distFog = (1.0 - exp(-pow(max(dist * uFogDensity, 0.0001), 1.42))) * mix(0.68, 1.0, summitClear);
            float hCam = max(cameraPosition.y - uHeightFogBase, -20.0);
            float hFrag = max(vSlabWp.y - uHeightFogBase, -20.0);
            float avgHeight = 0.5 * (hCam + hFrag);
            float hDensity = uHeightFogDensity * exp(-max(avgHeight, 0.0) * uHeightFogFalloff);
            float hFog = 1.0 - exp(-dist * hDensity * (1.0 - clamp(abs(viewDir.y) * 1.2, 0.0, 0.75)));
            float totalFog = clamp(1.0 - (1.0 - distFog) * (1.0 - hFog), 0.0, 0.85);
            float sunAlign = max(dot(viewDir, normalize(uSunDir)), 0.0001);
            float moonAlign = max(dot(viewDir, normalize(uMoonDir)), 0.0001);
            float mieStrength = mix(0.18, 0.55, uGoldenFactor) + uDawnFactor * 0.45;
            vec3 fogTint = mix(uFogColor, uFogHorizonColor, smoothstep(220.0, 820.0, dist));
            fogTint += uFogSunColor * pow(sunAlign, 6.0) * mieStrength * (1.0 - uNightFactor);
            fogTint += vec3(0.28, 0.44, 0.72) * pow(moonAlign, 6.0) * 0.32 * uNightFactor;
            outgoingLight = mix(outgoingLight, fogTint, totalFog);
          }
          #include <opaque_fragment>`)},h.userData.isTerrain=!0,h.customProgramCacheKey=()=>"qingye-stone-slab-steps-v3-embedded-berm",this.lighting.registerMaterial(h);const f=new Le(l,h,n.length);f.receiveShadow=!0,f.castShadow=!1,f.frustumCulled=!1;const x=new Ie,g=new R;for(let m=0;m<n.length;m++){const p=n[m];x.position.set(p.x,p.y,p.z),x.rotation.set(0,p.yaw,0),x.scale.set(p.width,p.thick,p.depth),x.updateMatrix(),f.setMatrixAt(m,x.matrix),g.setRGB(p.tone,p.tone*.995,p.tone*.98),f.setColorAt(m,g)}f.instanceMatrix.needsUpdate=!0,f.instanceColor&&(f.instanceColor.needsUpdate=!0),this.group.add(f)}_createTerrainPBRMaterial(e,t){const o=new ct({color:16777215,roughness:.9,metalness:0,fog:!1}),s={...e,uRoadDiff:{value:t.texRoadDiff},uRoadNor:{value:t.texRoadNor},uRoadRough:{value:t.texRoadRough},uStepDiff:{value:t.texStepDiff},uStepNor:{value:t.texStepNor},uRutDiff:{value:t.texRutDiff},uRutNor:{value:t.texRutNor},uTrackNor:{value:t.texTrackNor},uGrassDiff:{value:t.texGrassDiff},uGrassNor:{value:t.texGrassNor},uRockDiff:{value:t.texRockDiff},uRockNor:{value:t.texRockNor},uCliffDiff:{value:t.texCliffDiff},uRiceBounds:{value:new gi(Y.minX,Y.maxX,Y.minZ,Y.maxZ)}};return o.userData.isTerrain=!0,o.userData.uniforms=s,o.onBeforeCompile=i=>{Object.assign(i.uniforms,s),i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
          attribute vec4 aRoadInfo;
          attribute vec4 aExtraInfo;
          varying vec4 vRoadInfo;
          varying vec4 vExtraInfo;
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          `).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
          vec4 wp4 = modelMatrix * vec4(transformed, 1.0);
          vWorldPos = wp4.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
          vRoadInfo = aRoadInfo;
          vExtraInfo = aExtraInfo;
          `),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
          varying vec4 vRoadInfo;
          varying vec4 vExtraInfo;
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;

          uniform sampler2D uRoadDiff;
          uniform sampler2D uRoadNor;
          uniform sampler2D uRoadRough;
          uniform sampler2D uStepDiff;
          uniform sampler2D uStepNor;
          uniform sampler2D uRutDiff;
          uniform sampler2D uRutNor;
          uniform sampler2D uTrackNor;
          uniform sampler2D uGrassDiff;
          uniform sampler2D uGrassNor;
          uniform sampler2D uRockDiff;
          uniform sampler2D uRockNor;
          uniform sampler2D uCliffDiff;
          uniform vec4 uRiceBounds;

          uniform vec3 uFogColor;
          uniform vec3 uFogHorizonColor;
          uniform vec3 uFogSunColor;
          uniform vec3 uSunDir;
          uniform vec3 uMoonDir;
          uniform float uFogDensity;
          uniform float uHeightFogDensity;
          uniform float uHeightFogBase;
          uniform float uHeightFogFalloff;
          uniform float uNightFactor;
          uniform float uGoldenFactor;
          uniform float uDawnFactor;

          float hash21(vec2 p) {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
          }

          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
              mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }

          vec3 unpackNormal(vec3 n) {
            return normalize(n * 2.0 - 1.0 + vec3(0.0, 0.0, 0.0001));
          }

          vec3 blendNormalRNM(vec3 n1, vec3 n2) {
            return normalize(vec3(n1.xy + n2.xy, n1.z * n2.z) + vec3(0.0, 0.0, 0.0001));
          }
          `).replace("#include <color_fragment>",`#include <color_fragment>
          vec2 wp = vWorldPos.xz;
          float h = vWorldPos.y;
          vec3 wn = normalize(vWorldNormal);
          float slope = 1.0 - clamp(wn.y, 0.0, 1.0);
          float distCam = length(vWorldPos - cameraPosition);
          float radOrigin = length(wp);

          float roadMask = clamp(vRoadInfo.x, 0.0, 1.0);
          float rutMask = clamp(vRoadInfo.y, 0.0, 1.0);
          float lat = vRoadInfo.z;
          float arcS = vRoadInfo.w;
          float stepFactor = clamp(vExtraInfo.x, 0.0, 1.0);
          float streamMask = clamp(vExtraInfo.y, 0.0, 1.0);
          float padMask = clamp(vExtraInfo.z, 0.0, 1.0);

          float macroBreak = vnoise(wp * 0.055);
          float fineBreak = vnoise(wp * 0.40);
          float hillMacro = vnoise(wp * 0.011);

          // Single 80x80m rice field mask
          float inRiceX = smoothstep(uRiceBounds.x - 1.5, uRiceBounds.x + 1.5, wp.x)
                        * (1.0 - smoothstep(uRiceBounds.y - 1.5, uRiceBounds.y + 1.5, wp.x));
          float inRiceZ = smoothstep(uRiceBounds.z - 1.5, uRiceBounds.z + 1.5, wp.y)
                        * (1.0 - smoothstep(uRiceBounds.w - 1.5, uRiceBounds.w + 1.5, wp.y));
          float riceFieldMask = inRiceX * inRiceZ * (1.0 - smoothstep(0.05, 0.45, roadMask));

          // Exposed mountain rock on steep slopes & rocky mountain ledges (keep summit plateau natural grass+rock!)
          float rockMask = clamp(
            smoothstep(0.28, 0.56, slope + (macroBreak - 0.5) * 0.10) * smoothstep(26.0, 68.0, h) +
            smoothstep(138.0, 195.0, h) * smoothstep(0.16, 0.42, slope) * 0.72,
            0.0,
            1.0
          ) * (1.0 - padMask * 0.78);

          // 1. Lush pastoral valley meadow + sunlit green mountain slopes
          vec3 baseMeadow = vec3(0.155, 0.255, 0.068);
          vec3 col = baseMeadow;
          if (rockMask < 0.98) {
            vec2 gUvNear = wp * 0.24;
            vec2 gUvFar = wp * 0.032;
            float farMix = smoothstep(32.0, 120.0, distCam);
            vec3 grassTex = mix(
              texture2D(uGrassDiff, gUvNear).rgb,
              texture2D(uGrassDiff, gUvFar).rgb,
              farMix
            );
            vec3 softGrass = mix(baseMeadow, grassTex * vec3(1.04, 1.30, 0.78), 0.58);

            // Inside 80x80m rice field: shaded olive-brown paddy soil up close (under 3D rice),
            // transitioning smoothly into harvest-gold carpet when viewed from the 150m mountaintop!
            float farRiceCarpet = smoothstep(75.0, 140.0, distCam);
            vec3 riceSoilNear = vec3(0.145, 0.140, 0.042) * mix(0.86, 1.12, macroBreak);
            vec3 riceGoldFar = mix(vec3(0.56, 0.44, 0.095), vec3(0.72, 0.54, 0.115), macroBreak);
            vec3 riceGround = mix(riceSoilNear, riceGoldFar, farRiceCarpet);
            softGrass = mix(softGrass, riceGround, riceFieldMask * 0.88);

            // Natural forest-green mountain slopes rising from valley -> mid-mountain -> alpine summit
            float hillDetail = vnoise(wp * 0.038 + vec2(3.4, -2.1));
            float elevMix = smoothstep(24.0, 130.0, h);
            vec3 mtnMeadow = mix(vec3(0.115, 0.235, 0.060), vec3(0.21, 0.30, 0.082), hillMacro);
            mtnMeadow = mix(mtnMeadow, mtnMeadow * vec3(1.12, 1.08, 0.88), hillDetail * 0.45);
            vec3 mtnTex = texture2D(uGrassDiff, wp * 0.042).rgb * vec3(0.92, 1.20, 0.76);
            mtnMeadow = mix(mtnMeadow, mtnTex, 0.32);

            col = mix(softGrass * mix(0.92, 1.12, macroBreak), mtnMeadow, elevMix * (1.0 - riceFieldMask));

            // Reserved dry stream swale: natural sandy pebble bed hinting at future creek path
            if (streamMask > 0.01) {
              vec3 creekBed = texture2D(uRoadDiff, wp * 0.22).rgb * vec3(1.12, 1.06, 0.94);
              col = mix(col, creekBed, streamMask * 0.72 * (1.0 - roadMask));
            }

            // Reserved mid-mountain waterfall terrace & summit cabin clearing: tidy stone-flecked earth meadow
            if (padMask > 0.01) {
              vec3 padEarth = mix(
                texture2D(uRoadDiff, wp * 0.28).rgb * vec3(1.18, 1.12, 0.96),
                softGrass * vec3(1.06, 1.08, 0.94),
                0.45
              );
              col = mix(col, padEarth, padMask * 0.65);
            }
          }

          // 2. Mountain Cliff Rock & High Outer Peaks (snow only on outer distant peaks > 190m!)
          if (rockMask > 0.01) {
            vec3 rockA = texture2D(uRockDiff, wp * 0.024).rgb;
            vec3 rockB = texture2D(uCliffDiff, vec2(wp.x + wp.y, h * 1.15) * 0.020).rgb;
            vec3 rockRaw = mix(rockA, rockB, 0.45);
            vec3 alpineRock = mix(vec3(0.26, 0.28, 0.30), rockRaw * vec3(1.04, 1.02, 0.98), 0.72);
            float highPeakSnow = smoothstep(192.0, 265.0, h) * smoothstep(0.18, 0.62, wn.y) * smoothstep(320.0, 540.0, radOrigin);
            alpineRock = mix(alpineRock, vec3(0.90, 0.93, 0.97), clamp(highPeakSnow, 0.0, 0.90));
            col = mix(col, alpineRock, rockMask);
          }

          // 3. Sun-baked 2K Dirt Road (valley) -> Weathered Poly Haven Grey Stone Bedding (mountain steps)
          if (roadMask > 0.005) {
            vec2 roadUv = vec2(lat * 0.85, arcS * 0.72);
            vec3 gravelBase = texture2D(uRoadDiff, roadUv).rgb * vec3(1.62, 1.46, 1.18);
            float roadAo = mix(0.72, 1.08, texture2D(uRoadRough, roadUv).r);
            vec3 gravelMicro = texture2D(uRoadDiff, roadUv * 3.45 + vec2(0.41, 0.23)).rgb;
            float microLum = dot(gravelMicro, vec3(0.299, 0.587, 0.114));
            float gritFine = vnoise(wp * 12.5) * 0.58 + vnoise(wp * 29.0) * 0.42;
            float nearCrisp = 1.0 - smoothstep(14.0, 52.0, distCam);

            gravelBase *= roadAo * mix(1.0, (0.80 + 0.48 * microLum) * mix(0.88, 1.14, gritFine), nearCrisp * 0.84);
            vec3 rutDirt = texture2D(uRutDiff, roadUv * 1.25).rgb * vec3(1.36, 1.20, 0.96) * mix(0.82, 1.06, roadAo);
            vec3 dirtCol = mix(gravelBase, rutDirt * 0.90, rutMask * 0.48);

            // Pale weathered granite & mossy soil bedding seamlessly hugging the embedded 3D stone slabs!
            vec3 rawBed = max(texture2D(uStepDiff, roadUv * 0.78).rgb, vec3(0.004));
            vec3 paleBed = pow(rawBed, vec3(0.60)) * vec3(1.16, 1.15, 1.08);
            float bedMoss = smoothstep(0.30, 0.85, abs(lat) / 1.75) * (0.55 + 0.45 * fineBreak);
            vec3 stepBedCol = mix(paleBed, col * vec3(0.92, 1.04, 0.84), clamp(bedMoss * 0.78, 0.0, 0.85));
            vec3 roadCol = mix(dirtCol, stepBedCol, stepFactor);

            float vergeNoise = (fineBreak - 0.5) * 0.22 + (vnoise(wp * 1.65) - 0.5) * 0.14;
            float feather = smoothstep(0.03, 0.90, roadMask + vergeNoise);
            col = mix(col, roadCol, smoothstep(0.16, 0.88, feather));
          }

          diffuseColor.rgb = col;
          `).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          float rMask = clamp(vRoadInfo.x, 0.0, 1.0);
          float rutM = clamp(vRoadInfo.y, 0.0, 1.0);
          if (rMask > 0.02) {
            vec2 rUv = vec2(vRoadInfo.z * 0.85, vRoadInfo.w * 0.72);
            float rRoad = texture2D(uRoadRough, rUv).g;
            roughnessFactor = clamp(mix(0.92, mix(0.84, rRoad, 0.78) - rutM * 0.10, rMask), 0.62, 0.98);
          } else {
            roughnessFactor = 0.93;
          }
          `).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
          {
            float distN = length(vWorldPos - cameraPosition);
            float rMask = clamp(vRoadInfo.x, 0.0, 1.0);
            float rutM = clamp(vRoadInfo.y, 0.0, 1.0);
            float stF = clamp(vExtraInfo.x, 0.0, 1.0);
            float slopeN = 1.0 - clamp(vWorldNormal.y, 0.0, 1.0);
            float rockM = clamp(smoothstep(0.28, 0.56, slopeN) * smoothstep(26.0, 68.0, vWorldPos.y), 0.0, 1.0);

            if (rMask > 0.02 || rockM > 0.08 || distN < 44.0) {
              vec3 tsN = vec3(0.0, 0.0, 1.0);
              float nStrength = 0.0;

              if (rMask > 0.02 && distN < 80.0) {
                vec2 roadUvN = vec2(vRoadInfo.z * 0.85, vRoadInfo.w * 0.72);
                vec3 nRoad = unpackNormal(texture2D(uRoadNor, roadUvN).xyz);
                vec3 nStep = unpackNormal(texture2D(uStepNor, roadUvN * 0.78).xyz);
                vec3 nRut = rutM > 0.05 ? unpackNormal(texture2D(uRutNor, roadUvN * 1.25).xyz) : nRoad;
                vec3 nTrk = rutM > 0.05 ? unpackNormal(texture2D(uTrackNor, roadUvN * 0.72).xyz) : vec3(0.0, 0.0, 1.0);
                vec3 dirtN = blendNormalRNM(mix(nRoad, nRut, rutM * 0.52), mix(vec3(0.0, 0.0, 1.0), nTrk, rutM * 0.48));
                tsN = normalize(mix(dirtN, nStep, stF));
                nStrength = (1.0 - smoothstep(24.0, 80.0, distN)) * 1.15 * rMask;
              } else if (rockM > 0.08) {
                tsN = unpackNormal(texture2D(uRockNor, vWorldPos.xz * 0.024).xyz);
                nStrength = 0.78 * rockM * (1.0 - smoothstep(450.0, 1100.0, distN) * 0.35);
              } else if (distN < 44.0) {
                tsN = unpackNormal(texture2D(uGrassNor, vWorldPos.xz * 0.24).xyz);
                nStrength = (1.0 - smoothstep(14.0, 44.0, distN)) * 0.42;
              }

              if (nStrength > 0.01) {
                vec3 wnG = normalize(vWorldNormal);
                vec3 tRaw = cross(vec3(0.0, 0.0, 1.0), wnG);
                vec3 tW = length(tRaw) > 0.001 ? normalize(tRaw) : vec3(1.0, 0.0, 0.0);
                vec3 bW = normalize(cross(wnG, tW));
                vec3 perturbedWorldN = normalize(wnG + (tW * tsN.x + bW * tsN.y) * nStrength * 0.82);
                normal = normalize((viewMatrix * vec4(perturbedWorldN, 0.0)).xyz);
              }
            }
          }
          `).replace("#include <opaque_fragment>",`{
            vec3 toFrag = vWorldPos - cameraPosition;
            float dist = length(toFrag);
            vec3 viewDir = toFrag / max(dist, 0.0001);
            vec3 wnNorm = normalize(vWorldNormal);
            vec3 sunNorm = normalize(uSunDir);

            if (uGoldenFactor > 0.01) {
              vec3 toCam = -viewDir;
              float fres = pow(max(1.0 - max(dot(wnNorm, toCam), 0.0), 0.0001), 3.0);
              float backSun = pow(max(dot(viewDir, sunNorm), 0.0001), 2.2);
              float sunFacing = smoothstep(-0.12, 0.55, dot(wnNorm, sunNorm));
              float rimMask = fres * (0.22 + 0.85 * backSun) * (0.35 + 0.65 * sunFacing);
              float distAtten = 1.0 - smoothstep(480.0, 1250.0, dist);
              outgoingLight += uFogSunColor * 1.45 * rimMask * uGoldenFactor * 0.42 * distAtten;
            }

            float summitClear = 1.0 - smoothstep(105.0, 260.0, vWorldPos.y) * 0.58;
            float distFog = (1.0 - exp(-pow(max(dist * uFogDensity, 0.0001), 1.42))) * mix(0.68, 1.0, summitClear);

            float valleyMistBand = 1.0 - smoothstep(95.0, 235.0, vWorldPos.y) * 0.66;
            float aerialLayerMid = smoothstep(220.0, 560.0, dist) * 0.22 * valleyMistBand;
            float aerialLayerFar = smoothstep(520.0, 1150.0, dist) * 0.26 * valleyMistBand;
            float aerialBoost = clamp(aerialLayerMid + aerialLayerFar, 0.0, 0.44);

            float hCam = max(cameraPosition.y - uHeightFogBase, -20.0);
            float hFrag = max(vWorldPos.y - uHeightFogBase, -20.0);
            float avgHeight = 0.5 * (hCam + hFrag);
            float hDensity = uHeightFogDensity * exp(-max(avgHeight, 0.0) * uHeightFogFalloff);
            float hFog = 1.0 - exp(-dist * hDensity * (1.0 - clamp(abs(viewDir.y) * 1.2, 0.0, 0.75)));
            float baseFog = clamp(1.0 - (1.0 - distFog) * (1.0 - hFog), 0.0, 0.96);
            float totalFog = clamp(1.0 - (1.0 - baseFog) * (1.0 - aerialBoost), 0.0, 0.78);

            float sunAlign = max(dot(viewDir, sunNorm), 0.0001);
            float moonAlign = max(dot(viewDir, normalize(uMoonDir)), 0.0001);
            float mieStrength = mix(0.18, 0.55, uGoldenFactor) + uDawnFactor * 0.45;
            float mieGlow = pow(sunAlign, 6.0) * mieStrength * (1.0 - uNightFactor);
            float moonGlow = pow(moonAlign, 6.0) * 0.32 * uNightFactor;

            vec3 midAerialTint = mix(uFogColor, uFogHorizonColor, 0.28);
            vec3 farAerialTint = mix(uFogColor, uFogHorizonColor, 0.72);
            vec3 fogTint = mix(midAerialTint, farAerialTint, smoothstep(260.0, 880.0, dist));
            fogTint += uFogSunColor * mieGlow;
            fogTint += vec3(0.28, 0.44, 0.72) * moonGlow;

            outgoingLight = clamp(mix(outgoingLight, fogTint, totalFog), vec3(0.0), vec3(24.0));
          }
          #include <opaque_fragment>
          `)},o.customProgramCacheKey=()=>"qingye-showcase-pbr-terrain-v4-600m",o}}function bs(u,e){if(e===xi)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),u;if(e===Ft||e===Hs){let t=u.getIndex();if(t===null){const n=[],a=u.getAttribute("position");if(a!==void 0){for(let r=0;r<a.count;r++)n.push(r);u.setIndex(n),t=u.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),u}const o=t.count-2,s=[];if(e===Ft)for(let n=1;n<=o;n++)s.push(t.getX(0)),s.push(t.getX(n)),s.push(t.getX(n+1));else for(let n=0;n<o;n++)n%2===0?(s.push(t.getX(n)),s.push(t.getX(n+1)),s.push(t.getX(n+2))):(s.push(t.getX(n+2)),s.push(t.getX(n+1)),s.push(t.getX(n)));s.length/3!==o&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");const i=u.clone();return i.setIndex(s),i.clearGroups(),i}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),u}class Vt extends wi{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new ln(t)}),this.register(function(t){return new cn(t)}),this.register(function(t){return new yn(t)}),this.register(function(t){return new xn(t)}),this.register(function(t){return new wn(t)}),this.register(function(t){return new un(t)}),this.register(function(t){return new dn(t)}),this.register(function(t){return new fn(t)}),this.register(function(t){return new mn(t)}),this.register(function(t){return new rn(t)}),this.register(function(t){return new pn(t)}),this.register(function(t){return new hn(t)}),this.register(function(t){return new vn(t)}),this.register(function(t){return new gn(t)}),this.register(function(t){return new nn(t)}),this.register(function(t){return new bn(t)}),this.register(function(t){return new Mn(t)})}load(e,t,o,s){const i=this;let n;if(this.resourcePath!=="")n=this.resourcePath;else if(this.path!==""){const c=$e.extractUrlBase(e);n=$e.resolveURL(c,this.path)}else n=$e.extractUrlBase(e);this.manager.itemStart(e);const a=function(c){s?s(c):console.error(c),i.manager.itemError(e),i.manager.itemEnd(e)},r=new Os(this.manager);r.setPath(this.path),r.setResponseType("arraybuffer"),r.setRequestHeader(this.requestHeader),r.setWithCredentials(this.withCredentials),r.load(e,function(c){try{i.parse(c,n,function(l){t(l),i.manager.itemEnd(e)},a)}catch(l){a(l)}},o,a)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,o,s){let i;const n={},a={},r=new TextDecoder;if(typeof e=="string")i=JSON.parse(e);else if(e instanceof ArrayBuffer)if(r.decode(new Uint8Array(e,0,4))===Zs){try{n[z.KHR_BINARY_GLTF]=new Sn(e)}catch(h){s&&s(h);return}i=JSON.parse(n[z.KHR_BINARY_GLTF].content)}else i=JSON.parse(r.decode(e));else i=e;if(i.asset===void 0||i.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}const c=new In(i,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let l=0;l<this.pluginCallbacks.length;l++){const h=this.pluginCallbacks[l](c);h.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),a[h.name]=h,n[h.name]=!0}if(i.extensionsUsed)for(let l=0;l<i.extensionsUsed.length;++l){const h=i.extensionsUsed[l],d=i.extensionsRequired||[];switch(h){case z.KHR_MATERIALS_UNLIT:n[h]=new an;break;case z.KHR_DRACO_MESH_COMPRESSION:n[h]=new _n(i,this.dracoLoader);break;case z.KHR_TEXTURE_TRANSFORM:n[h]=new Tn;break;case z.KHR_MESH_QUANTIZATION:n[h]=new Dn;break;default:d.indexOf(h)>=0&&a[h]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+h+'".')}}c.setExtensions(n),c.setPlugins(a),c.parse(o,s)}parseAsync(e,t){const o=this;return new Promise(function(s,i){o.parse(e,t,s,i)})}}function on(){let u={};return{get:function(e){return u[e]},add:function(e,t){u[e]=t},remove:function(e){delete u[e]},removeAll:function(){u={}}}}const z={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"};class nn{constructor(e){this.parser=e,this.name=z.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){const e=this.parser,t=this.parser.json.nodes||[];for(let o=0,s=t.length;o<s;o++){const i=t[o];i.extensions&&i.extensions[this.name]&&i.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,i.extensions[this.name].light)}}_loadLight(e){const t=this.parser,o="light:"+e;let s=t.cache.get(o);if(s)return s;const i=t.json,r=((i.extensions&&i.extensions[this.name]||{}).lights||[])[e];let c;const l=new R(16777215);r.color!==void 0&&l.setRGB(r.color[0],r.color[1],r.color[2],pe);const h=r.range!==void 0?r.range:0;switch(r.type){case"directional":c=new Is(l),c.target.position.set(0,0,-1),c.add(c.target);break;case"point":c=new Mi(l),c.distance=h;break;case"spot":c=new bi(l),c.distance=h,r.spot=r.spot||{},r.spot.innerConeAngle=r.spot.innerConeAngle!==void 0?r.spot.innerConeAngle:0,r.spot.outerConeAngle=r.spot.outerConeAngle!==void 0?r.spot.outerConeAngle:Math.PI/4,c.angle=r.spot.outerConeAngle,c.penumbra=1-r.spot.innerConeAngle/r.spot.outerConeAngle,c.target.position.set(0,0,-1),c.add(c.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+r.type)}return c.position.set(0,0,0),c.decay=2,ue(c,r),r.intensity!==void 0&&(c.intensity=r.intensity),c.name=t.createUniqueName(r.name||"light_"+e),s=Promise.resolve(c),t.cache.add(o,s),s}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){const t=this,o=this.parser,i=o.json.nodes[e],a=(i.extensions&&i.extensions[this.name]||{}).light;return a===void 0?null:this._loadLight(a).then(function(r){return o._getNodeRef(t.cache,a,r)})}}class an{constructor(){this.name=z.KHR_MATERIALS_UNLIT}getMaterialType(){return Pe}extendParams(e,t,o){const s=[];e.color=new R(1,1,1),e.opacity=1;const i=t.pbrMetallicRoughness;if(i){if(Array.isArray(i.baseColorFactor)){const n=i.baseColorFactor;e.color.setRGB(n[0],n[1],n[2],pe),e.opacity=n[3]}i.baseColorTexture!==void 0&&s.push(o.assignTexture(e,"map",i.baseColorTexture,re))}return Promise.all(s)}}class rn{constructor(e){this.parser=e,this.name=z.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){const s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=s.extensions[this.name].emissiveStrength;return i!==void 0&&(t.emissiveIntensity=i),Promise.resolve()}}class ln{constructor(e){this.parser=e,this.name=z.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){const o=this.parser.json.materials[e];return!o.extensions||!o.extensions[this.name]?null:le}extendMaterialParams(e,t){const o=this.parser,s=o.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=[],n=s.extensions[this.name];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&i.push(o.assignTexture(t,"clearcoatMap",n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&i.push(o.assignTexture(t,"clearcoatRoughnessMap",n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(i.push(o.assignTexture(t,"clearcoatNormalMap",n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){const a=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new j(a,a)}return Promise.all(i)}}class cn{constructor(e){this.parser=e,this.name=z.KHR_MATERIALS_DISPERSION}getMaterialType(e){const o=this.parser.json.materials[e];return!o.extensions||!o.extensions[this.name]?null:le}extendMaterialParams(e,t){const s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=s.extensions[this.name];return t.dispersion=i.dispersion!==void 0?i.dispersion:0,Promise.resolve()}}class hn{constructor(e){this.parser=e,this.name=z.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){const o=this.parser.json.materials[e];return!o.extensions||!o.extensions[this.name]?null:le}extendMaterialParams(e,t){const o=this.parser,s=o.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=[],n=s.extensions[this.name];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&i.push(o.assignTexture(t,"iridescenceMap",n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),t.iridescenceThicknessRange===void 0&&(t.iridescenceThicknessRange=[100,400]),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessRange[0]=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessRange[1]=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&i.push(o.assignTexture(t,"iridescenceThicknessMap",n.iridescenceThicknessTexture)),Promise.all(i)}}class un{constructor(e){this.parser=e,this.name=z.KHR_MATERIALS_SHEEN}getMaterialType(e){const o=this.parser.json.materials[e];return!o.extensions||!o.extensions[this.name]?null:le}extendMaterialParams(e,t){const o=this.parser,s=o.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=[];t.sheenColor=new R(0,0,0),t.sheenRoughness=0,t.sheen=1;const n=s.extensions[this.name];if(n.sheenColorFactor!==void 0){const a=n.sheenColorFactor;t.sheenColor.setRGB(a[0],a[1],a[2],pe)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&i.push(o.assignTexture(t,"sheenColorMap",n.sheenColorTexture,re)),n.sheenRoughnessTexture!==void 0&&i.push(o.assignTexture(t,"sheenRoughnessMap",n.sheenRoughnessTexture)),Promise.all(i)}}class dn{constructor(e){this.parser=e,this.name=z.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){const o=this.parser.json.materials[e];return!o.extensions||!o.extensions[this.name]?null:le}extendMaterialParams(e,t){const o=this.parser,s=o.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=[],n=s.extensions[this.name];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&i.push(o.assignTexture(t,"transmissionMap",n.transmissionTexture)),Promise.all(i)}}class fn{constructor(e){this.parser=e,this.name=z.KHR_MATERIALS_VOLUME}getMaterialType(e){const o=this.parser.json.materials[e];return!o.extensions||!o.extensions[this.name]?null:le}extendMaterialParams(e,t){const o=this.parser,s=o.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=[],n=s.extensions[this.name];t.thickness=n.thicknessFactor!==void 0?n.thicknessFactor:0,n.thicknessTexture!==void 0&&i.push(o.assignTexture(t,"thicknessMap",n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;const a=n.attenuationColor||[1,1,1];return t.attenuationColor=new R().setRGB(a[0],a[1],a[2],pe),Promise.all(i)}}class mn{constructor(e){this.parser=e,this.name=z.KHR_MATERIALS_IOR}getMaterialType(e){const o=this.parser.json.materials[e];return!o.extensions||!o.extensions[this.name]?null:le}extendMaterialParams(e,t){const s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=s.extensions[this.name];return t.ior=i.ior!==void 0?i.ior:1.5,Promise.resolve()}}class pn{constructor(e){this.parser=e,this.name=z.KHR_MATERIALS_SPECULAR}getMaterialType(e){const o=this.parser.json.materials[e];return!o.extensions||!o.extensions[this.name]?null:le}extendMaterialParams(e,t){const o=this.parser,s=o.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=[],n=s.extensions[this.name];t.specularIntensity=n.specularFactor!==void 0?n.specularFactor:1,n.specularTexture!==void 0&&i.push(o.assignTexture(t,"specularIntensityMap",n.specularTexture));const a=n.specularColorFactor||[1,1,1];return t.specularColor=new R().setRGB(a[0],a[1],a[2],pe),n.specularColorTexture!==void 0&&i.push(o.assignTexture(t,"specularColorMap",n.specularColorTexture,re)),Promise.all(i)}}class gn{constructor(e){this.parser=e,this.name=z.EXT_MATERIALS_BUMP}getMaterialType(e){const o=this.parser.json.materials[e];return!o.extensions||!o.extensions[this.name]?null:le}extendMaterialParams(e,t){const o=this.parser,s=o.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=[],n=s.extensions[this.name];return t.bumpScale=n.bumpFactor!==void 0?n.bumpFactor:1,n.bumpTexture!==void 0&&i.push(o.assignTexture(t,"bumpMap",n.bumpTexture)),Promise.all(i)}}class vn{constructor(e){this.parser=e,this.name=z.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){const o=this.parser.json.materials[e];return!o.extensions||!o.extensions[this.name]?null:le}extendMaterialParams(e,t){const o=this.parser,s=o.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const i=[],n=s.extensions[this.name];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&i.push(o.assignTexture(t,"anisotropyMap",n.anisotropyTexture)),Promise.all(i)}}class yn{constructor(e){this.parser=e,this.name=z.KHR_TEXTURE_BASISU}loadTexture(e){const t=this.parser,o=t.json,s=o.textures[e];if(!s.extensions||!s.extensions[this.name])return null;const i=s.extensions[this.name],n=t.options.ktx2Loader;if(!n){if(o.extensionsRequired&&o.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,i.source,n)}}class xn{constructor(e){this.parser=e,this.name=z.EXT_TEXTURE_WEBP,this.isSupported=null}loadTexture(e){const t=this.name,o=this.parser,s=o.json,i=s.textures[e];if(!i.extensions||!i.extensions[t])return null;const n=i.extensions[t],a=s.images[n.source];let r=o.textureLoader;if(a.uri){const c=o.options.manager.getHandler(a.uri);c!==null&&(r=c)}return this.detectSupport().then(function(c){if(c)return o.loadTextureImage(e,n.source,r);if(s.extensionsRequired&&s.extensionsRequired.indexOf(t)>=0)throw new Error("THREE.GLTFLoader: WebP required by asset but unsupported.");return o.loadTexture(e)})}detectSupport(){return this.isSupported||(this.isSupported=new Promise(function(e){const t=new Image;t.src="data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA",t.onload=t.onerror=function(){e(t.height===1)}})),this.isSupported}}class wn{constructor(e){this.parser=e,this.name=z.EXT_TEXTURE_AVIF,this.isSupported=null}loadTexture(e){const t=this.name,o=this.parser,s=o.json,i=s.textures[e];if(!i.extensions||!i.extensions[t])return null;const n=i.extensions[t],a=s.images[n.source];let r=o.textureLoader;if(a.uri){const c=o.options.manager.getHandler(a.uri);c!==null&&(r=c)}return this.detectSupport().then(function(c){if(c)return o.loadTextureImage(e,n.source,r);if(s.extensionsRequired&&s.extensionsRequired.indexOf(t)>=0)throw new Error("THREE.GLTFLoader: AVIF required by asset but unsupported.");return o.loadTexture(e)})}detectSupport(){return this.isSupported||(this.isSupported=new Promise(function(e){const t=new Image;t.src="data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAABcAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAAB9tZGF0EgAKCBgABogQEDQgMgkQAAAAB8dSLfI=",t.onload=t.onerror=function(){e(t.height===1)}})),this.isSupported}}class bn{constructor(e){this.name=z.EXT_MESHOPT_COMPRESSION,this.parser=e}loadBufferView(e){const t=this.parser.json,o=t.bufferViews[e];if(o.extensions&&o.extensions[this.name]){const s=o.extensions[this.name],i=this.parser.getDependency("buffer",s.buffer),n=this.parser.options.meshoptDecoder;if(!n||!n.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return i.then(function(a){const r=s.byteOffset||0,c=s.byteLength||0,l=s.count,h=s.byteStride,d=new Uint8Array(a,r,c);return n.decodeGltfBufferAsync?n.decodeGltfBufferAsync(l,h,d,s.mode,s.filter).then(function(f){return f.buffer}):n.ready.then(function(){const f=new ArrayBuffer(l*h);return n.decodeGltfBuffer(new Uint8Array(f),l,h,d,s.mode,s.filter),f})})}else return null}}class Mn{constructor(e){this.name=z.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){const t=this.parser.json,o=t.nodes[e];if(!o.extensions||!o.extensions[this.name]||o.mesh===void 0)return null;const s=t.meshes[o.mesh];for(const c of s.primitives)if(c.mode!==J.TRIANGLES&&c.mode!==J.TRIANGLE_STRIP&&c.mode!==J.TRIANGLE_FAN&&c.mode!==void 0)return null;const n=o.extensions[this.name].attributes,a=[],r={};for(const c in n)a.push(this.parser.getDependency("accessor",n[c]).then(l=>(r[c]=l,r[c])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(c=>{const l=c.pop(),h=l.isGroup?l.children:[l],d=c[0].count,f=[];for(const x of h){const g=new Se,m=new P,p=new Bs,y=new P(1,1,1),w=new Le(x.geometry,x.material,d);for(let v=0;v<d;v++)r.TRANSLATION&&m.fromBufferAttribute(r.TRANSLATION,v),r.ROTATION&&p.fromBufferAttribute(r.ROTATION,v),r.SCALE&&y.fromBufferAttribute(r.SCALE,v),w.setMatrixAt(v,g.compose(m,p,y));for(const v in r)if(v==="_COLOR_0"){const b=r[v];w.instanceColor=new nt(b.array,b.itemSize,b.normalized)}else v!=="TRANSLATION"&&v!=="ROTATION"&&v!=="SCALE"&&x.geometry.setAttribute(v,r[v]);Ie.prototype.copy.call(w,x),this.parser.assignFinalMaterial(w),f.push(w)}return l.isGroup?(l.clear(),l.add(...f),l):f[0]}))}}const Zs="glTF",Ye=12,Ms={JSON:1313821514,BIN:5130562};class Sn{constructor(e){this.name=z.KHR_BINARY_GLTF,this.content=null,this.body=null;const t=new DataView(e,0,Ye),o=new TextDecoder;if(this.header={magic:o.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==Zs)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");const s=this.header.length-Ye,i=new DataView(e,Ye);let n=0;for(;n<s;){const a=i.getUint32(n,!0);n+=4;const r=i.getUint32(n,!0);if(n+=4,r===Ms.JSON){const c=new Uint8Array(e,Ye+n,a);this.content=o.decode(c)}else if(r===Ms.BIN){const c=Ye+n;this.body=e.slice(c,c+a)}n+=a}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}}class _n{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=z.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){const o=this.json,s=this.dracoLoader,i=e.extensions[this.name].bufferView,n=e.extensions[this.name].attributes,a={},r={},c={};for(const l in n){const h=Ot[l]||l.toLowerCase();a[h]=n[l]}for(const l in e.attributes){const h=Ot[l]||l.toLowerCase();if(n[l]!==void 0){const d=o.accessors[e.attributes[l]],f=ke[d.componentType];c[h]=f.name,r[h]=d.normalized===!0}}return t.getDependency("bufferView",i).then(function(l){return new Promise(function(h,d){s.decodeDracoFile(l,function(f){for(const x in f.attributes){const g=f.attributes[x],m=r[x];m!==void 0&&(g.normalized=m)}h(f)},a,c,pe,d)})})}}class Tn{constructor(){this.name=z.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){return(t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0||(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),e.needsUpdate=!0),e}}class Dn{constructor(){this.name=z.KHR_MESH_QUANTIZATION}}class Qs extends Wi{constructor(e,t,o,s){super(e,t,o,s)}copySampleValue_(e){const t=this.resultBuffer,o=this.sampleValues,s=this.valueSize,i=e*s*3+s;for(let n=0;n!==s;n++)t[n]=o[i+n];return t}interpolate_(e,t,o,s){const i=this.resultBuffer,n=this.sampleValues,a=this.valueSize,r=a*2,c=a*3,l=s-t,h=(o-t)/l,d=h*h,f=d*h,x=e*c,g=x-c,m=-2*f+3*d,p=f-d,y=1-m,w=p-d+h;for(let v=0;v!==a;v++){const b=n[g+v+a],_=n[g+v+r]*l,M=n[x+v+a],T=n[x+v]*l;i[v]=y*b+w*_+m*M+p*T}return i}}const An=new Bs;class Ln extends Qs{interpolate_(e,t,o,s){const i=super.interpolate_(e,t,o,s);return An.fromArray(i).normalize().toArray(i),i}}const J={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6},ke={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},Ss={9728:Us,9729:Pt,9984:Ai,9985:Di,9986:Ti,9987:Gs},_s={33071:Et,33648:Li,10497:Je},_t={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Ot={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},xe={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},Cn={CUBICSPLINE:void 0,LINEAR:Ws,STEP:Bi},Tt={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function Rn(u){return u.DefaultMaterial===void 0&&(u.DefaultMaterial=new ct({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:Ui})),u.DefaultMaterial}function De(u,e,t){for(const o in t.extensions)u[o]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[o]=t.extensions[o])}function ue(u,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(u.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function Fn(u,e,t){let o=!1,s=!1,i=!1;for(let c=0,l=e.length;c<l;c++){const h=e[c];if(h.POSITION!==void 0&&(o=!0),h.NORMAL!==void 0&&(s=!0),h.COLOR_0!==void 0&&(i=!0),o&&s&&i)break}if(!o&&!s&&!i)return Promise.resolve(u);const n=[],a=[],r=[];for(let c=0,l=e.length;c<l;c++){const h=e[c];if(o){const d=h.POSITION!==void 0?t.getDependency("accessor",h.POSITION):u.attributes.position;n.push(d)}if(s){const d=h.NORMAL!==void 0?t.getDependency("accessor",h.NORMAL):u.attributes.normal;a.push(d)}if(i){const d=h.COLOR_0!==void 0?t.getDependency("accessor",h.COLOR_0):u.attributes.color;r.push(d)}}return Promise.all([Promise.all(n),Promise.all(a),Promise.all(r)]).then(function(c){const l=c[0],h=c[1],d=c[2];return o&&(u.morphAttributes.position=l),s&&(u.morphAttributes.normal=h),i&&(u.morphAttributes.color=d),u.morphTargetsRelative=!0,u})}function Pn(u,e){if(u.updateMorphTargets(),e.weights!==void 0)for(let t=0,o=e.weights.length;t<o;t++)u.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){const t=e.extras.targetNames;if(u.morphTargetInfluences.length===t.length){u.morphTargetDictionary={};for(let o=0,s=t.length;o<s;o++)u.morphTargetDictionary[t[o]]=o}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function En(u){let e;const t=u.extensions&&u.extensions[z.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Dt(t.attributes):e=u.indices+":"+Dt(u.attributes)+":"+u.mode,u.targets!==void 0)for(let o=0,s=u.targets.length;o<s;o++)e+=":"+Dt(u.targets[o]);return e}function Dt(u){let e="";const t=Object.keys(u).sort();for(let o=0,s=t.length;o<s;o++)e+=t[o]+":"+u[t[o]]+";";return e}function Bt(u){switch(u){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function Nn(u){return u.search(/\.jpe?g($|\?)/i)>0||u.search(/^data\:image\/jpeg/)===0?"image/jpeg":u.search(/\.webp($|\?)/i)>0||u.search(/^data\:image\/webp/)===0?"image/webp":u.search(/\.ktx2($|\?)/i)>0||u.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}const kn=new Se;class In{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new on,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let o=!1,s=-1,i=!1,n=-1;if(typeof navigator<"u"){const a=navigator.userAgent;o=/^((?!chrome|android).)*safari/i.test(a)===!0;const r=a.match(/Version\/(\d+)/);s=o&&r?parseInt(r[1],10):-1,i=a.indexOf("Firefox")>-1,n=i?a.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||o&&s<17||i&&n<98?this.textureLoader=new Gt(this.options.manager):this.textureLoader=new Si(this.options.manager),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new Os(this.options.manager),this.fileLoader.setResponseType("arraybuffer"),this.options.crossOrigin==="use-credentials"&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){const o=this,s=this.json,i=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(n){return n._markDefs&&n._markDefs()}),Promise.all(this._invokeAll(function(n){return n.beforeRoot&&n.beforeRoot()})).then(function(){return Promise.all([o.getDependencies("scene"),o.getDependencies("animation"),o.getDependencies("camera")])}).then(function(n){const a={scene:n[0][s.scene||0],scenes:n[0],animations:n[1],cameras:n[2],asset:s.asset,parser:o,userData:{}};return De(i,a,s),ue(a,s),Promise.all(o._invokeAll(function(r){return r.afterRoot&&r.afterRoot(a)})).then(function(){for(const r of a.scenes)r.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){const e=this.json.nodes||[],t=this.json.skins||[],o=this.json.meshes||[];for(let s=0,i=t.length;s<i;s++){const n=t[s].joints;for(let a=0,r=n.length;a<r;a++)e[n[a]].isBone=!0}for(let s=0,i=e.length;s<i;s++){const n=e[s];n.mesh!==void 0&&(this._addNodeRef(this.meshCache,n.mesh),n.skin!==void 0&&(o[n.mesh].isSkinnedMesh=!0)),n.camera!==void 0&&this._addNodeRef(this.cameraCache,n.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,o){if(e.refs[t]<=1)return o;const s=o.clone(),i=(n,a)=>{const r=this.associations.get(n);r!=null&&this.associations.set(a,r);for(const[c,l]of n.children.entries())i(l,a.children[c])};return i(o,s),s.name+="_instance_"+e.uses[t]++,s}_invokeOne(e){const t=Object.values(this.plugins);t.push(this);for(let o=0;o<t.length;o++){const s=e(t[o]);if(s)return s}return null}_invokeAll(e){const t=Object.values(this.plugins);t.unshift(this);const o=[];for(let s=0;s<t.length;s++){const i=e(t[s]);i&&o.push(i)}return o}getDependency(e,t){const o=e+":"+t;let s=this.cache.get(o);if(!s){switch(e){case"scene":s=this.loadScene(t);break;case"node":s=this._invokeOne(function(i){return i.loadNode&&i.loadNode(t)});break;case"mesh":s=this._invokeOne(function(i){return i.loadMesh&&i.loadMesh(t)});break;case"accessor":s=this.loadAccessor(t);break;case"bufferView":s=this._invokeOne(function(i){return i.loadBufferView&&i.loadBufferView(t)});break;case"buffer":s=this.loadBuffer(t);break;case"material":s=this._invokeOne(function(i){return i.loadMaterial&&i.loadMaterial(t)});break;case"texture":s=this._invokeOne(function(i){return i.loadTexture&&i.loadTexture(t)});break;case"skin":s=this.loadSkin(t);break;case"animation":s=this._invokeOne(function(i){return i.loadAnimation&&i.loadAnimation(t)});break;case"camera":s=this.loadCamera(t);break;default:if(s=this._invokeOne(function(i){return i!=this&&i.getDependency&&i.getDependency(e,t)}),!s)throw new Error("Unknown type: "+e);break}this.cache.add(o,s)}return s}getDependencies(e){let t=this.cache.get(e);if(!t){const o=this,s=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(s.map(function(i,n){return o.getDependency(e,n)})),this.cache.add(e,t)}return t}loadBuffer(e){const t=this.json.buffers[e],o=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[z.KHR_BINARY_GLTF].body);const s=this.options;return new Promise(function(i,n){o.load($e.resolveURL(t.uri,s.path),i,void 0,function(){n(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){const t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(o){const s=t.byteLength||0,i=t.byteOffset||0;return o.slice(i,i+s)})}loadAccessor(e){const t=this,o=this.json,s=this.json.accessors[e];if(s.bufferView===void 0&&s.sparse===void 0){const n=_t[s.type],a=ke[s.componentType],r=s.normalized===!0,c=new a(s.count*n);return Promise.resolve(new W(c,n,r))}const i=[];return s.bufferView!==void 0?i.push(this.getDependency("bufferView",s.bufferView)):i.push(null),s.sparse!==void 0&&(i.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),i.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(i).then(function(n){const a=n[0],r=_t[s.type],c=ke[s.componentType],l=c.BYTES_PER_ELEMENT,h=l*r,d=s.byteOffset||0,f=s.bufferView!==void 0?o.bufferViews[s.bufferView].byteStride:void 0,x=s.normalized===!0;let g,m;if(f&&f!==h){const p=Math.floor(d/f),y="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+p+":"+s.count;let w=t.cache.get(y);w||(g=new c(a,p*f,s.count*f/l),w=new _i(g,f/l),t.cache.add(y,w)),m=new Gi(w,r,d%f/l,x)}else a===null?g=new c(s.count*r):g=new c(a,d,s.count*r),m=new W(g,r,x);if(s.sparse!==void 0){const p=_t.SCALAR,y=ke[s.sparse.indices.componentType],w=s.sparse.indices.byteOffset||0,v=s.sparse.values.byteOffset||0,b=new y(n[1],w,s.sparse.count*p),_=new c(n[2],v,s.sparse.count*r);a!==null&&(m=new W(m.array.slice(),m.itemSize,m.normalized)),m.normalized=!1;for(let M=0,T=b.length;M<T;M++){const D=b[M];if(m.setX(D,_[M*r]),r>=2&&m.setY(D,_[M*r+1]),r>=3&&m.setZ(D,_[M*r+2]),r>=4&&m.setW(D,_[M*r+3]),r>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}m.normalized=x}return m})}loadTexture(e){const t=this.json,o=this.options,i=t.textures[e].source,n=t.images[i];let a=this.textureLoader;if(n.uri){const r=o.manager.getHandler(n.uri);r!==null&&(a=r)}return this.loadTextureImage(e,i,a)}loadTextureImage(e,t,o){const s=this,i=this.json,n=i.textures[e],a=i.images[t],r=(a.uri||a.bufferView)+":"+n.sampler;if(this.textureCache[r])return this.textureCache[r];const c=this.loadImageSource(t,o).then(function(l){l.flipY=!1,l.name=n.name||a.name||"",l.name===""&&typeof a.uri=="string"&&a.uri.startsWith("data:image/")===!1&&(l.name=a.uri);const d=(i.samplers||{})[n.sampler]||{};return l.magFilter=Ss[d.magFilter]||Pt,l.minFilter=Ss[d.minFilter]||Gs,l.wrapS=_s[d.wrapS]||Je,l.wrapT=_s[d.wrapT]||Je,l.generateMipmaps=!l.isCompressedTexture&&l.minFilter!==Us&&l.minFilter!==Pt,s.associations.set(l,{textures:e}),l}).catch(function(){return null});return this.textureCache[r]=c,c}loadImageSource(e,t){const o=this,s=this.json,i=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(h=>h.clone());const n=s.images[e],a=self.URL||self.webkitURL;let r=n.uri||"",c=!1;if(n.bufferView!==void 0)r=o.getDependency("bufferView",n.bufferView).then(function(h){c=!0;const d=new Blob([h],{type:n.mimeType});return r=a.createObjectURL(d),r});else if(n.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");const l=Promise.resolve(r).then(function(h){return new Promise(function(d,f){let x=d;t.isImageBitmapLoader===!0&&(x=function(g){const m=new ns(g);m.needsUpdate=!0,d(m)}),t.load($e.resolveURL(h,i.path),x,void 0,f)})}).then(function(h){return c===!0&&a.revokeObjectURL(r),ue(h,n),h.userData.mimeType=n.mimeType||Nn(n.uri),h}).catch(function(h){throw console.error("THREE.GLTFLoader: Couldn't load texture",r),h});return this.sourceCache[e]=l,l}assignTexture(e,t,o,s){const i=this;return this.getDependency("texture",o.index).then(function(n){if(!n)return null;if(o.texCoord!==void 0&&o.texCoord>0&&(n=n.clone(),n.channel=o.texCoord),i.extensions[z.KHR_TEXTURE_TRANSFORM]){const a=o.extensions!==void 0?o.extensions[z.KHR_TEXTURE_TRANSFORM]:void 0;if(a){const r=i.associations.get(n);n=i.extensions[z.KHR_TEXTURE_TRANSFORM].extendTexture(n,a),i.associations.set(n,r)}}return s!==void 0&&(n.colorSpace=s),e[t]=n,n})}assignFinalMaterial(e){const t=e.geometry;let o=e.material;const s=t.attributes.tangent===void 0,i=t.attributes.color!==void 0,n=t.attributes.normal===void 0;if(e.isPoints){const a="PointsMaterial:"+o.uuid;let r=this.cache.get(a);r||(r=new Ci,ft.prototype.copy.call(r,o),r.color.copy(o.color),r.map=o.map,r.sizeAttenuation=!1,this.cache.add(a,r)),o=r}else if(e.isLine){const a="LineBasicMaterial:"+o.uuid;let r=this.cache.get(a);r||(r=new Ri,ft.prototype.copy.call(r,o),r.color.copy(o.color),r.map=o.map,this.cache.add(a,r)),o=r}if(s||i||n){let a="ClonedMaterial:"+o.uuid+":";s&&(a+="derivative-tangents:"),i&&(a+="vertex-colors:"),n&&(a+="flat-shading:");let r=this.cache.get(a);r||(r=o.clone(),i&&(r.vertexColors=!0),n&&(r.flatShading=!0),s&&(r.normalScale&&(r.normalScale.y*=-1),r.clearcoatNormalScale&&(r.clearcoatNormalScale.y*=-1)),this.cache.add(a,r),this.associations.set(r,this.associations.get(o))),o=r}e.material=o}getMaterialType(){return ct}loadMaterial(e){const t=this,o=this.json,s=this.extensions,i=o.materials[e];let n;const a={},r=i.extensions||{},c=[];if(r[z.KHR_MATERIALS_UNLIT]){const h=s[z.KHR_MATERIALS_UNLIT];n=h.getMaterialType(),c.push(h.extendParams(a,i,t))}else{const h=i.pbrMetallicRoughness||{};if(a.color=new R(1,1,1),a.opacity=1,Array.isArray(h.baseColorFactor)){const d=h.baseColorFactor;a.color.setRGB(d[0],d[1],d[2],pe),a.opacity=d[3]}h.baseColorTexture!==void 0&&c.push(t.assignTexture(a,"map",h.baseColorTexture,re)),a.metalness=h.metallicFactor!==void 0?h.metallicFactor:1,a.roughness=h.roughnessFactor!==void 0?h.roughnessFactor:1,h.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(a,"metalnessMap",h.metallicRoughnessTexture)),c.push(t.assignTexture(a,"roughnessMap",h.metallicRoughnessTexture))),n=this._invokeOne(function(d){return d.getMaterialType&&d.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(d){return d.extendMaterialParams&&d.extendMaterialParams(e,a)})))}i.doubleSided===!0&&(a.side=et);const l=i.alphaMode||Tt.OPAQUE;if(l===Tt.BLEND?(a.transparent=!0,a.depthWrite=!1):(a.transparent=!1,l===Tt.MASK&&(a.alphaTest=i.alphaCutoff!==void 0?i.alphaCutoff:.5)),i.normalTexture!==void 0&&n!==Pe&&(c.push(t.assignTexture(a,"normalMap",i.normalTexture)),a.normalScale=new j(1,1),i.normalTexture.scale!==void 0)){const h=i.normalTexture.scale;a.normalScale.set(h,h)}if(i.occlusionTexture!==void 0&&n!==Pe&&(c.push(t.assignTexture(a,"aoMap",i.occlusionTexture)),i.occlusionTexture.strength!==void 0&&(a.aoMapIntensity=i.occlusionTexture.strength)),i.emissiveFactor!==void 0&&n!==Pe){const h=i.emissiveFactor;a.emissive=new R().setRGB(h[0],h[1],h[2],pe)}return i.emissiveTexture!==void 0&&n!==Pe&&c.push(t.assignTexture(a,"emissiveMap",i.emissiveTexture,re)),Promise.all(c).then(function(){const h=new n(a);return i.name&&(h.name=i.name),ue(h,i),t.associations.set(h,{materials:e}),i.extensions&&De(s,h,i),h})}createUniqueName(e){const t=Fi.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){const t=this,o=this.extensions,s=this.primitiveCache;function i(a){return o[z.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(a,t).then(function(r){return Ts(r,a,t)})}const n=[];for(let a=0,r=e.length;a<r;a++){const c=e[a],l=En(c),h=s[l];if(h)n.push(h.promise);else{let d;c.extensions&&c.extensions[z.KHR_DRACO_MESH_COMPRESSION]?d=i(c):d=Ts(new ae,c,t),s[l]={primitive:c,promise:d},n.push(d)}}return Promise.all(n)}loadMesh(e){const t=this,o=this.json,s=this.extensions,i=o.meshes[e],n=i.primitives,a=[];for(let r=0,c=n.length;r<c;r++){const l=n[r].material===void 0?Rn(this.cache):this.getDependency("material",n[r].material);a.push(l)}return a.push(t.loadGeometries(n)),Promise.all(a).then(function(r){const c=r.slice(0,r.length-1),l=r[r.length-1],h=[];for(let f=0,x=l.length;f<x;f++){const g=l[f],m=n[f];let p;const y=c[f];if(m.mode===J.TRIANGLES||m.mode===J.TRIANGLE_STRIP||m.mode===J.TRIANGLE_FAN||m.mode===void 0)p=i.isSkinnedMesh===!0?new Pi(g,y):new Ne(g,y),p.isSkinnedMesh===!0&&p.normalizeSkinWeights(),m.mode===J.TRIANGLE_STRIP?p.geometry=bs(p.geometry,Hs):m.mode===J.TRIANGLE_FAN&&(p.geometry=bs(p.geometry,Ft));else if(m.mode===J.LINES)p=new Ei(g,y);else if(m.mode===J.LINE_STRIP)p=new Ni(g,y);else if(m.mode===J.LINE_LOOP)p=new ki(g,y);else if(m.mode===J.POINTS)p=new Ii(g,y);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+m.mode);Object.keys(p.geometry.morphAttributes).length>0&&Pn(p,i),p.name=t.createUniqueName(i.name||"mesh_"+e),ue(p,i),m.extensions&&De(s,p,m),t.assignFinalMaterial(p),h.push(p)}for(let f=0,x=h.length;f<x;f++)t.associations.set(h[f],{meshes:e,primitives:f});if(h.length===1)return i.extensions&&De(s,h[0],i),h[0];const d=new be;i.extensions&&De(s,d,i),t.associations.set(d,{meshes:e});for(let f=0,x=h.length;f<x;f++)d.add(h[f]);return d})}loadCamera(e){let t;const o=this.json.cameras[e],s=o[o.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return o.type==="perspective"?t=new ks(X.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):o.type==="orthographic"&&(t=new zs(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),o.name&&(t.name=this.createUniqueName(o.name)),ue(t,o),Promise.resolve(t)}loadSkin(e){const t=this.json.skins[e],o=[];for(let s=0,i=t.joints.length;s<i;s++)o.push(this._loadNodeShallow(t.joints[s]));return t.inverseBindMatrices!==void 0?o.push(this.getDependency("accessor",t.inverseBindMatrices)):o.push(null),Promise.all(o).then(function(s){const i=s.pop(),n=s,a=[],r=[];for(let c=0,l=n.length;c<l;c++){const h=n[c];if(h){a.push(h);const d=new Se;i!==null&&d.fromArray(i.array,c*16),r.push(d)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[c])}return new zi(a,r)})}loadAnimation(e){const t=this.json,o=this,s=t.animations[e],i=s.name?s.name:"animation_"+e,n=[],a=[],r=[],c=[],l=[];for(let h=0,d=s.channels.length;h<d;h++){const f=s.channels[h],x=s.samplers[f.sampler],g=f.target,m=g.node,p=s.parameters!==void 0?s.parameters[x.input]:x.input,y=s.parameters!==void 0?s.parameters[x.output]:x.output;g.node!==void 0&&(n.push(this.getDependency("node",m)),a.push(this.getDependency("accessor",p)),r.push(this.getDependency("accessor",y)),c.push(x),l.push(g))}return Promise.all([Promise.all(n),Promise.all(a),Promise.all(r),Promise.all(c),Promise.all(l)]).then(function(h){const d=h[0],f=h[1],x=h[2],g=h[3],m=h[4],p=[];for(let y=0,w=d.length;y<w;y++){const v=d[y],b=f[y],_=x[y],M=g[y],T=m[y];if(v===void 0)continue;v.updateMatrix&&v.updateMatrix();const D=o._createAnimationTracks(v,b,_,M,T);if(D)for(let L=0;L<D.length;L++)p.push(D[L])}return new Hi(i,void 0,p)})}createNodeMesh(e){const t=this.json,o=this,s=t.nodes[e];return s.mesh===void 0?null:o.getDependency("mesh",s.mesh).then(function(i){const n=o._getNodeRef(o.meshCache,s.mesh,i);return s.weights!==void 0&&n.traverse(function(a){if(a.isMesh)for(let r=0,c=s.weights.length;r<c;r++)a.morphTargetInfluences[r]=s.weights[r]}),n})}loadNode(e){const t=this.json,o=this,s=t.nodes[e],i=o._loadNodeShallow(e),n=[],a=s.children||[];for(let c=0,l=a.length;c<l;c++)n.push(o.getDependency("node",a[c]));const r=s.skin===void 0?Promise.resolve(null):o.getDependency("skin",s.skin);return Promise.all([i,Promise.all(n),r]).then(function(c){const l=c[0],h=c[1],d=c[2];d!==null&&l.traverse(function(f){f.isSkinnedMesh&&f.bind(d,kn)});for(let f=0,x=h.length;f<x;f++)l.add(h[f]);return l})}_loadNodeShallow(e){const t=this.json,o=this.extensions,s=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];const i=t.nodes[e],n=i.name?s.createUniqueName(i.name):"",a=[],r=s._invokeOne(function(c){return c.createNodeMesh&&c.createNodeMesh(e)});return r&&a.push(r),i.camera!==void 0&&a.push(s.getDependency("camera",i.camera).then(function(c){return s._getNodeRef(s.cameraCache,i.camera,c)})),s._invokeAll(function(c){return c.createNodeAttachment&&c.createNodeAttachment(e)}).forEach(function(c){a.push(c)}),this.nodeCache[e]=Promise.all(a).then(function(c){let l;if(i.isBone===!0?l=new Oi:c.length>1?l=new be:c.length===1?l=c[0]:l=new Ie,l!==c[0])for(let h=0,d=c.length;h<d;h++)l.add(c[h]);if(i.name&&(l.userData.name=i.name,l.name=n),ue(l,i),i.extensions&&De(o,l,i),i.matrix!==void 0){const h=new Se;h.fromArray(i.matrix),l.applyMatrix4(h)}else i.translation!==void 0&&l.position.fromArray(i.translation),i.rotation!==void 0&&l.quaternion.fromArray(i.rotation),i.scale!==void 0&&l.scale.fromArray(i.scale);return s.associations.has(l)||s.associations.set(l,{}),s.associations.get(l).nodes=e,l}),this.nodeCache[e]}loadScene(e){const t=this.extensions,o=this.json.scenes[e],s=this,i=new be;o.name&&(i.name=s.createUniqueName(o.name)),ue(i,o),o.extensions&&De(t,i,o);const n=o.nodes||[],a=[];for(let r=0,c=n.length;r<c;r++)a.push(s.getDependency("node",n[r]));return Promise.all(a).then(function(r){for(let l=0,h=r.length;l<h;l++)i.add(r[l]);const c=l=>{const h=new Map;for(const[d,f]of s.associations)(d instanceof ft||d instanceof ns)&&h.set(d,f);return l.traverse(d=>{const f=s.associations.get(d);f!=null&&h.set(d,f)}),h};return s.associations=c(i),i})}_createAnimationTracks(e,t,o,s,i){const n=[],a=e.name?e.name:e.uuid,r=[];xe[i.path]===xe.weights?e.traverse(function(d){d.morphTargetInfluences&&r.push(d.name?d.name:d.uuid)}):r.push(a);let c;switch(xe[i.path]){case xe.weights:c=rs;break;case xe.rotation:c=ls;break;case xe.position:case xe.scale:c=as;break;default:switch(o.itemSize){case 1:c=rs;break;case 2:case 3:default:c=as;break}break}const l=s.interpolation!==void 0?Cn[s.interpolation]:Ws,h=this._getArrayFromAccessor(o);for(let d=0,f=r.length;d<f;d++){const x=new c(r[d]+"."+xe[i.path],t.array,h,l);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(x),n.push(x)}return n}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){const o=Bt(t.constructor),s=new Float32Array(t.length);for(let i=0,n=t.length;i<n;i++)s[i]=t[i]*o;t=s}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(o){const s=this instanceof ls?Ln:Qs;return new s(this.times,this.values,this.getValueSize()/3,o)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}}function zn(u,e,t){const o=e.attributes,s=new rt;if(o.POSITION!==void 0){const a=t.json.accessors[o.POSITION],r=a.min,c=a.max;if(r!==void 0&&c!==void 0){if(s.set(new P(r[0],r[1],r[2]),new P(c[0],c[1],c[2])),a.normalized){const l=Bt(ke[a.componentType]);s.min.multiplyScalar(l),s.max.multiplyScalar(l)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;const i=e.targets;if(i!==void 0){const a=new P,r=new P;for(let c=0,l=i.length;c<l;c++){const h=i[c];if(h.POSITION!==void 0){const d=t.json.accessors[h.POSITION],f=d.min,x=d.max;if(f!==void 0&&x!==void 0){if(r.setX(Math.max(Math.abs(f[0]),Math.abs(x[0]))),r.setY(Math.max(Math.abs(f[1]),Math.abs(x[1]))),r.setZ(Math.max(Math.abs(f[2]),Math.abs(x[2]))),d.normalized){const g=Bt(ke[d.componentType]);r.multiplyScalar(g)}a.max(r)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(a)}u.boundingBox=s;const n=new Nt;s.getCenter(n.center),n.radius=s.min.distanceTo(s.max)/2,u.boundingSphere=n}function Ts(u,e,t){const o=e.attributes,s=[];function i(n,a){return t.getDependency("accessor",n).then(function(r){u.setAttribute(a,r)})}for(const n in o){const a=Ot[n]||n.toLowerCase();a in u.attributes||s.push(i(o[n],a))}if(e.indices!==void 0&&!u.index){const n=t.getDependency("accessor",e.indices).then(function(a){u.setIndex(a)});s.push(n)}return Rt.workingColorSpace!==pe&&"COLOR_0"in o&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${Rt.workingColorSpace}" not supported.`),ue(u,e),zn(u,e,t),Promise.all(s).then(function(){return e.targets!==void 0?Fn(u,e.targets,t):u})}const Hn=12,Ds=15625;function As(u){let e=u>>>0;return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}const ot=[.319,.554,.737,.896,.973,.99,1,.994,.99,.973,.973,.966,.923,.878,.852,.808,.783,.73,.679,.623,.518,.391,.251,.132,0];function On(u){const e=B(u,0,1)*(ot.length-1),t=Math.floor(e),o=Math.min(ot.length-1,t+1),s=e-t;return ot[t]*(1-s)+ot[o]*s}function jt(u,{baseX:e,baseZ:t,yaw:o,height:s,baseWidth:i,archForward:n,droopTip:a,twistRad:r=.65,latCurl:c=.022,segments:l=10,threeCol:h=!0,subPhase:d=0,colorRole:f=0}){const x=Math.cos(o),g=Math.sin(o),m=g,p=x,y=x,w=-g,v=u.pos.length/3,b=-.055,_=0,M=b,T=n*.14,D=b+s*.66,L=n*.68,C=b+s*(.9-a*.22),F=n*1,H=b+s*(.56-a*.72),N=S=>{const A=1-S,I=A*A,U=S*S,O=I*A*_+3*I*S*T+3*A*U*L+U*S*F,V=I*A*M+3*I*S*D+3*A*U*C+U*S*H,se=3*I*(T-_)+6*A*S*(L-T)+3*U*(F-L),oe=3*I*(D-M)+6*A*S*(C-D)+3*U*(H-C);return{bend:O,y:V,dBend:se,dY:oe}};for(let S=0;S<=l;S++){const A=S/l,I=A<=.44?1:Math.pow(Math.max(0,1-(A-.44)/.56),.72),U=S===l?0:On(A)*I,O=i*.5*U,V=N(A),se=Math.sin(A*Math.PI*.92)*c,oe=e+m*V.bend+y*se,Oe=t+p*V.bend+w*se,Be=V.y,Yt=Math.hypot(V.dBend,V.dY)||1,qt=-V.dY/Yt,$s=V.dBend/Yt,Kt=m*qt,Zt=$s,Qt=p*qt,$t=r*Math.pow(A,1.25),Ge=Math.cos($t),Ue=Math.sin($t),Ce=y*Ge+Kt*Ue,Re=Zt*Ue,Fe=w*Ge+Qt*Ue,Jt=Kt*Ge-y*Ue,es=Math.max(.28,Zt*Ge+.24),ts=Qt*Ge-w*Ue,ut=Math.hypot(Jt,es,ts)||1,ge=Jt/ut,ve=es/ut,ye=ts/ut;if(S===l)u.pos.push(oe,Be,Oe),u.nor.push(ge,ve,ye),u.meta.push(1,d,f,.5);else if(h){const ne=O*.3,q=.36;let We=ge-Ce*q,Ve=ve-Re*q,je=ye-Fe*q;const _e=Math.hypot(We,Ve,je)||1;u.pos.push(oe-Ce*O+ge*ne,Be-Re*O+ve*ne,Oe-Fe*O+ye*ne),u.nor.push(We/_e,Ve/_e,je/_e),u.meta.push(A,d,f,0),u.pos.push(oe-ge*(ne*.45),Be-ve*(ne*.45),Oe-ye*(ne*.45)),u.nor.push(ge,ve,ye),u.meta.push(A,d,f,.5);let ss=ge+Ce*q,is=ve+Re*q,os=ye+Fe*q;const dt=Math.hypot(ss,is,os)||1;u.pos.push(oe+Ce*O+ge*ne,Be+Re*O+ve*ne,Oe+Fe*O+ye*ne),u.nor.push(ss/dt,is/dt,os/dt),u.meta.push(A,d,f,1)}else for(let q=-1;q<=1;q+=2){let We=ge+Ce*(q*.28),Ve=ve+Re*(q*.28),je=ye+Fe*(q*.28);const _e=Math.hypot(We,Ve,je)||1;u.pos.push(oe+Ce*(O*q),Be+Re*(O*q),Oe+Fe*(O*q)),u.nor.push(We/_e,Ve/_e,je/_e),u.meta.push(A,d,f,q*.5+.5)}}if(h){for(let I=0;I<l-1;I++){const U=v+I*3,O=U+3;u.idx.push(U,U+1,O,U+1,O+1,O),u.idx.push(U+1,U+2,O+1,U+2,O+2,O+1)}const S=v+(l-1)*3,A=S+3;u.idx.push(S,S+1,A,S+1,S+2,A)}else{for(let I=0;I<l-1;I++){const U=v+I*2,O=U+1,V=U+2,se=U+3;u.idx.push(U,O,V,O,se,V)}const S=v+(l-1)*2,A=S+2;u.idx.push(S,S+1,A)}}const Xt=[{baseX:0,baseZ:0,yaw:.16,height:.96,baseWidth:.029,archForward:.58,droopTip:.44,twistRad:.72,latCurl:.024,subPhase:0},{baseX:.024,baseZ:-.014,yaw:1.21,height:.88,baseWidth:.027,archForward:.54,droopTip:.4,twistRad:-.76,latCurl:-.022,subPhase:.17},{baseX:-.022,baseZ:.02,yaw:2.26,height:.84,baseWidth:.03,archForward:.62,droopTip:.5,twistRad:.58,latCurl:.028,subPhase:.33},{baseX:.016,baseZ:.024,yaw:3.31,height:.76,baseWidth:.028,archForward:.5,droopTip:.36,twistRad:-.68,latCurl:-.018,subPhase:.5},{baseX:-.026,baseZ:-.016,yaw:4.36,height:.82,baseWidth:.026,archForward:.52,droopTip:.42,twistRad:.54,latCurl:.02,subPhase:.67},{baseX:-.004,baseZ:-.024,yaw:5.41,height:.68,baseWidth:.028,archForward:.46,droopTip:.32,twistRad:-.6,latCurl:-.016,subPhase:.83}];function Bn(){const u={pos:[],nor:[],meta:[],idx:[]};for(const t of Xt)jt(u,{...t,segments:10,threeCol:!0,colorRole:0});const e=new ae;return e.setAttribute("position",new ie(u.pos,3)),e.setAttribute("normal",new ie(u.nor,3)),e.setAttribute("aMeta",new ie(u.meta,4)),e.setIndex(u.idx),e}function Gn(){const u={pos:[],nor:[],meta:[],idx:[]};for(const t of Xt)jt(u,{...t,baseWidth:t.baseWidth*1.08,segments:7,threeCol:!1,colorRole:0});const e=new ae;return e.setAttribute("position",new ie(u.pos,3)),e.setAttribute("normal",new ie(u.nor,3)),e.setAttribute("aMeta",new ie(u.meta,4)),e.setIndex(u.idx),e}function Un(){const u={pos:[],nor:[],meta:[],idx:[]},e=[0,1,2,4];for(const o of e){const s=Xt[o];jt(u,{...s,baseWidth:s.baseWidth*1.28,segments:5,threeCol:!1,colorRole:0})}const t=new ae;return t.setAttribute("position",new ie(u.pos,3)),t.setAttribute("normal",new ie(u.nor,3)),t.setAttribute("aMeta",new ie(u.meta,4)),t.setIndex(u.idx),t}function Wn(){const c=.10704000000000001,l=-.006+.204*.48,h=-.006+.204*.99,d=.5*(-.00432+c),f=.5*(l+h),x=.5*(c- -.00432)*1.02,g=.5*(h-l)*1.02,m=new Float32Array([d-x,f-g,0,d+x,f-g,0,d+x,f+g,0,d-x,f+g,0]),p=new Float32Array([0,.78,.62,0,.78,.62,0,.78,.62,0,.78,.62]),y=new Float32Array([.06,.48,.93,.48,.93,.99,.06,.99]),w=new Uint16Array([0,1,2,0,2,3]),v=new ae;return v.setAttribute("position",new W(m,3)),v.setAttribute("normal",new W(p,3)),v.setAttribute("uv",new W(y,2)),v.setIndex(new W(w,1)),v}function At(u,{isRibbon:e=!1,radialSegs:t=4,heightSegs:o=5}={}){const s=u.attributes.position,i=u.attributes.normal,n=u.attributes.uv,a=u.index,r=s.count,c=a?a.count:r,l=e?2:t+1,h=(o+1)*l,d=o*(e?1:t)*6,f=r+h,x=c+d,g=new Float32Array(f*3),m=new Float32Array(f*3),p=new Float32Array(f*2),y=new Float32Array(f*2),w=new Uint32Array(x);for(let T=0;T<r;T++){const D=T*3,L=T*2;g[D]=s.getX(T),g[D+1]=s.getY(T),g[D+2]=s.getZ(T),i?(m[D]=i.getX(T),m[D+1]=i.getY(T),m[D+2]=i.getZ(T)):m[D+1]=1,n&&(p[L]=n.getX(T),p[L+1]=n.getY(T))}if(a)for(let T=0;T<c;T++)w[T]=a.getX(T);else for(let T=0;T<c;T++)w[T]=T;let v=r;for(let T=0;T<=o;T++){const D=T/o;for(let L=0;L<l;L++){const C=v*3,F=v*2,H=e?L===0?-1:1:L/t*Math.PI*2;g[C]=D,g[C+1]=H,g[C+2]=0,m[C]=0,m[C+1]=1,m[C+2]=0,p[F]=0,p[F+1]=D,y[F]=1,y[F+1]=e?1:0,v++}}let b=c;const _=e?1:t;for(let T=0;T<o;T++)for(let D=0;D<_;D++){const L=r+T*l+D,C=L+1,F=L+l,H=F+1;w[b++]=L,w[b++]=C,w[b++]=F,w[b++]=C,w[b++]=H,w[b++]=F}const M=new ae;return M.setAttribute("position",new W(g,3)),M.setAttribute("normal",new W(m,3)),M.setAttribute("uv",new W(p,2)),M.setAttribute("aStemInfo",new W(y,2)),M.setIndex(new W(w,1)),M}const Ls=`
  uniform vec3 uFogColor;
  uniform vec3 uFogHorizonColor;
  uniform vec3 uFogSunColor;
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform float uFogDensity;
  uniform float uHeightFogDensity;
  uniform float uHeightFogBase;
  uniform float uHeightFogFalloff;
  uniform float uNightFactor;
  uniform float uGoldenFactor;
  uniform float uDawnFactor;

  vec3 applyWorldFog(vec3 color, vec3 worldPos) {
    vec3 toFrag = worldPos - cameraPosition;
    float dist = length(toFrag);
    vec3 viewDir = toFrag / max(dist, 0.0001);
    vec3 sunNorm = normalize(uSunDir);

    float distFog = 1.0 - exp(-pow(max(dist * uFogDensity, 0.0001), 1.42));
    float hCam = max(cameraPosition.y - uHeightFogBase, -20.0);
    float hFrag = max(worldPos.y - uHeightFogBase, -20.0);
    float avgHeight = 0.5 * (hCam + hFrag);
    float hDensity = uHeightFogDensity * exp(-max(avgHeight, 0.0) * uHeightFogFalloff);
    float hFog = 1.0 - exp(-dist * hDensity * (1.0 - clamp(abs(viewDir.y) * 1.2, 0.0, 0.75)));
    float totalFog = clamp(1.0 - (1.0 - distFog) * (1.0 - hFog), 0.0, 0.985);

    float sunAlign = max(dot(viewDir, sunNorm), 0.0001);
    float moonAlign = max(dot(viewDir, normalize(uMoonDir)), 0.0001);
    float mieStrength = mix(0.18, 0.55, uGoldenFactor) + uDawnFactor * 0.45;
    float mieGlow = pow(sunAlign, 6.0) * mieStrength * (1.0 - uNightFactor);
    float moonGlow = pow(moonAlign, 6.0) * 0.32 * uNightFactor;

    vec3 midAerialTint = mix(uFogColor, uFogHorizonColor, 0.28);
    vec3 farAerialTint = mix(uFogColor, uFogHorizonColor, 0.72);
    vec3 fogTint = mix(midAerialTint, farAerialTint, smoothstep(260.0, 820.0, dist));
    fogTint += uFogSunColor * mieGlow;
    fogTint += vec3(0.28, 0.44, 0.72) * moonGlow;
    return mix(color, fogTint, totalFog);
  }
`,Cs=`
  uniform float uWindTime;
  uniform vec2 uWindDir;
  uniform float uWindStrength;
  uniform vec3 uPlayerPos;
  uniform vec3 uPlayerTrailPos;
  uniform float uPlayerSpeed;

  float applyBotanicalWindAndParting(
    inout vec3 worldPos,
    vec3 rootPos,
    float heightFrac,
    float phaseOffset,
    float bendScale
  ) {
    float flex = pow(clamp(heightFrac, 0.0001, 1.0), 1.75) * bendScale;

    float wavePhase = dot(rootPos.xz, uWindDir) * 0.24 - uWindTime * 2.15 + phaseOffset * 0.65;
    float primaryWave = sin(wavePhase) * 0.55 + 0.45;
    float crossWave = sin(dot(rootPos.xz, vec2(-uWindDir.y, uWindDir.x)) * 0.42 - uWindTime * 1.55 + phaseOffset);
    float flutter = sin(uWindTime * 3.8 + phaseOffset * 6.283 + rootPos.x * 1.9 + rootPos.z * 1.4) * 0.14;

    float gust = (primaryWave * 0.78 + crossWave * 0.16 + flutter) * uWindStrength;
    vec2 windDisp = uWindDir * (gust * 0.24 * flex) + vec2(-uWindDir.y, uWindDir.x) * (crossWave * 0.05 * flex);

    vec2 toRoot = rootPos.xz - uPlayerPos.xz;
    float dPlayer = length(toRoot);
    float pushNow = smoothstep(1.25, 0.15, dPlayer);
    vec2 pushDir = dPlayer > 0.001 ? toRoot / dPlayer : uWindDir;

    vec2 toTrail = rootPos.xz - uPlayerTrailPos.xz;
    float dTrail = length(toTrail);
    float pushTrail = smoothstep(1.05, 0.15, dTrail) * 0.58 * clamp(uPlayerSpeed * 0.35, 0.2, 1.0);
    vec2 trailDir = dTrail > 0.001 ? toTrail / dTrail : pushDir;

    vec2 partDisp = (pushDir * pushNow + trailDir * pushTrail) * (0.62 * flex);
    vec2 totalXZ = windDisp + partDisp;

    float bendMag = length(totalXZ);
    worldPos.x += totalXZ.x;
    worldPos.z += totalXZ.y;
    worldPos.y -= min(bendMag * bendMag * 0.36, 0.32 * heightFrac);

    float fieldWave = sin(dot(rootPos.xz, uWindDir) * 0.36 - uWindTime * 2.15);
    float crossWaveField = sin(dot(rootPos.xz, vec2(-uWindDir.y, uWindDir.x)) * 0.22 - uWindTime * 1.05);
    float cloudPatch = sin(rootPos.x * 0.16 + rootPos.z * 0.11 - uWindTime * 0.18)
                     * cos(rootPos.x * 0.09 - rootPos.z * 0.18 + uWindTime * 0.12);
    return clamp(0.50 + 0.30 * fieldWave + 0.12 * crossWaveField + 0.26 * cloudPatch, 0.0, 1.0);
  }
`;function Vn(u,e){return{...u.fogUniforms,...e.uniforms,uMainLightColor:{value:new R(16775142)},uMainLightIntensity:{value:4.15},uMainLightDir:{value:new P(.4,.75,.4).normalize()},uHemiSkyColor:{value:new R(6268661)},uHemiGroundColor:{value:new R(3820840)},uHemiIntensity:{value:.46},uAmbFillColor:{value:new R(3822714)},uAmbFillIntensity:{value:.04}}}class jn{constructor(e,t,o,s,i=null){this.scene=e,this.lighting=t,this.wind=o,this.quality=s,this.onReady=i,this.isReady=!1,this.group=new be,this.group.name="ShowcaseBladesField",this.sharedUniforms=Vn(t,o),this.bladeMaterial=this._createBladeMaterial(),this.chunkMeshes=[],this.bladeLodChunks=[],this.panicleLodChunks=[],this.stats={lod0Instances:0,lod1Instances:0,lod2Instances:0},this._clumpCenters=[],this._buildFoliageAndCollectClumps(),this._loadScannedPaniclesAndPopulate(),this.setQuality(s),this.scene.add(this.group)}_createBladeMaterial(){const e=new Vi(new Uint8Array([152,166,74,255]),1,1);return e.colorSpace=re,e.needsUpdate=!0,new fe({uniforms:{...this.sharedUniforms,uLeafMap:{value:e}},side:et,toneMapped:!0,vertexShader:`
        attribute vec4 aMeta;      // x=heightT, y=subPhase, z=role(0=scanned flag leaf,1=roadside meadow), w=acrossU
        attribute vec4 aInstData;  // x=ripenessHue, y=scaleH, z=phase, w=vergeFactor

        varying float vH;
        varying float vSubPhase;
        varying float vRole;
        varying float vAcross;
        varying float vHue;
        varying float vVerge;
        varying float vLightPatch;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        ${Cs}

        void main() {
          vH = aMeta.x;
          vSubPhase = aMeta.y;
          vRole = aMeta.z;
          vAcross = aMeta.w;
          vHue = aInstData.x;
          vVerge = aInstData.w;

          vec4 instWorld = instanceMatrix * vec4(position, 1.0);
          vec3 rootPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          vec3 wp = (modelMatrix * instWorld).xyz;

          float bendAmt = mix(1.08, 0.56, vRole);
          vLightPatch = applyBotanicalWindAndParting(wp, rootPos, vH, aInstData.z + aMeta.y, bendAmt);

          mat3 instRot = mat3(instanceMatrix);
          vec3 wn = normalize(mat3(modelMatrix) * (instRot * normal) + vec3(0.0, 0.0001, 0.0));

          vWorldPos = wp;
          vWorldNormal = wn;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        precision highp float;

        varying float vH;
        varying float vSubPhase;
        varying float vRole;
        varying float vAcross;
        varying float vHue;
        varying float vVerge;
        varying float vLightPatch;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        uniform sampler2D uLeafMap;
        uniform vec3 uMainLightColor;
        uniform float uMainLightIntensity;
        uniform vec3 uMainLightDir;
        uniform vec3 uHemiSkyColor;
        uniform vec3 uHemiGroundColor;
        uniform float uHemiIntensity;
        uniform vec3 uAmbFillColor;
        uniform float uAmbFillIntensity;

        ${Ls}

        void main() {
          const float INV_PI = 0.31830989;

          vec3 N = normalize(vWorldNormal + vec3(0.0, 0.0001, 0.0));
          if (!gl_FrontFacing) N = -N;
          N = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.24) + vec3(0.0, 0.0001, 0.0));

          vec3 V = normalize(cameraPosition - vWorldPos + vec3(0.0, 0.0001, 0.0));
          vec3 L = normalize(uMainLightDir + vec3(0.0, 0.0001, 0.0));
          vec3 sunL = normalize(uSunDir + vec3(0.0, 0.0001, 0.0));

          // Sample real rectified photogrammetry flag-leaf texture (U=base->tip, V=edge->midrib->edge)
          vec2 leafUv = vec2(clamp(vH, 0.015, 0.985), clamp(vAcross, 0.03, 0.97));
          vec3 leafTexSrgb = texture2D(uLeafMap, leafUv).rgb;
          vec3 leafTexLin = pow(max(leafTexSrgb, vec3(0.0001)), vec3(2.2));
          float leafLuma = dot(leafTexLin, vec3(0.299, 0.587, 0.114));
          // Preserve real scanned midrib & fine longitudinal parallel vein micro-contrast
          float veinRelief = clamp(leafLuma * 4.35, 0.80, 1.28);

          // Per-blade organic variation + natural ~18% mix of riper withered-yellow blades
          float bladeHash = fract(sin(vHue * 127.1 + vSubPhase * 311.7) * 43758.5453);
          float dryHash   = fract(sin(vHue * 269.5 + vSubPhase * 183.3) * 19283.7412);
          float bladeHue  = clamp(vHue + (bladeHash - 0.5) * 0.38, 0.0, 1.0);
          float witherMix = smoothstep(0.76, 0.97, dryHash) * (1.0 - vRole);

          // Warm yellow-green (root/lower) -> sunlit chartreuse-gold (mid) -> mature withered golden-yellow (drooping tip)
          // Shadow floor kept clean & luminous so blades NEVER crush to black!
          vec3 riceBase = mix(vec3(0.165, 0.245, 0.054), vec3(0.225, 0.295, 0.064), bladeHash);
          vec3 riceMid  = mix(vec3(0.300, 0.395, 0.078), vec3(0.425, 0.445, 0.095), bladeHue);
          vec3 riceTip  = mix(vec3(0.520, 0.475, 0.125), vec3(0.655, 0.525, 0.155), bladeHue);

          // Sun-cured withered golden-straw blades naturally interwoven through mature clumps
          vec3 dryBase = vec3(0.32, 0.27, 0.088);
          vec3 dryMid  = mix(vec3(0.52, 0.43, 0.135), vec3(0.62, 0.49, 0.155), bladeHash);
          vec3 dryTip  = mix(vec3(0.68, 0.54, 0.185), vec3(0.76, 0.59, 0.210), bladeHash);

          riceBase = mix(riceBase, dryBase, witherMix);
          riceMid  = mix(riceMid,  dryMid,  witherMix);
          riceTip  = mix(riceTip,  dryTip,  witherMix);

          // Fresh roadside meadow grass (vRole = 1.0)
          vec3 meadowBase = vec3(0.115, 0.235, 0.052);
          vec3 meadowMid  = mix(vec3(0.175, 0.355, 0.064), vec3(0.265, 0.425, 0.074), bladeHue);
          vec3 meadowTip  = mix(vec3(0.305, 0.485, 0.082), vec3(0.425, 0.530, 0.094), bladeHue);

          vec3 baseCol = mix(riceBase, meadowBase, vRole);
          vec3 midCol  = mix(riceMid, meadowMid, vRole);
          vec3 tipCol  = mix(riceTip, meadowTip, vRole);

          vec3 gradCol = mix(baseCol, midCol, smoothstep(0.05, 0.44, vH));
          gradCol = mix(gradCol, tipCol, smoothstep(0.46, 0.94, vH));
          gradCol = mix(gradCol, mix(meadowMid, riceMid, 0.46), (1.0 - vRole) * vVerge * 0.36 * (1.0 - witherMix * 0.6));

          // Fuse real scanned leaf color + photogrammetry vein relief into the calibrated yellow-green->withered-yellow grade
          vec3 scanNatural = clamp(leafTexLin * 1.48 + vec3(0.05, 0.04, 0.005), vec3(0.08), vec3(0.92));
          vec3 gradedScan = mix(gradCol * veinRelief, scanNatural * mix(vec3(0.95, 1.02, 0.72), vec3(1.18, 1.04, 0.64), smoothstep(0.42, 0.95, vH)), 0.34);
          vec3 albedo = mix(gradedScan, gradCol, vRole);

          // Subtle midrib luminance reinforcement synced with real scanned central vein
          float dMidrib = (vAcross - 0.5) * 11.5;
          float midribVein = exp(-dMidrib * dMidrib) * (1.0 - smoothstep(0.84, 1.0, vH));
          albedo = mix(albedo, min(albedo * 1.18 + vec3(0.04, 0.04, 0.01), vec3(0.88)), midribVein * 0.34);

          // Lifted root-to-crown AO & canopy shading so lower leaves keep warm yellow-green readability (never black!)
          float riceAo = mix(0.56, 1.06, pow(max(smoothstep(0.0, 0.78, vH), 0.0001), 1.02));
          float grassAo = mix(0.54, 1.02, smoothstep(0.0, 0.70, vH));
          float ao = mix(riceAo, grassAo, vRole);

          // Sweeping wind-wave sunlit crests & softly shaded troughs
          float smoothPatch = smoothstep(0.12, 0.88, vLightPatch);
          float lightMod = mix(0.76, 1.24, smoothPatch);
          float canopySun = mix(mix(0.48, 1.02, smoothstep(0.06, 0.70, vH)), mix(0.54, 1.0, smoothstep(0.06, 0.65, vH)), vRole);

          float NdotL = dot(N, L);
          float wrappedDiff = clamp((NdotL + 0.50) / 1.50, 0.0, 1.0);
          // Thin translucent leaf transmits warm sunlight through its backside when twisted away from sun
          float backFaceTrans = clamp((-NdotL + 0.35) / 1.35, 0.0, 1.0) * 0.36;
          float bounceLight = 0.16 * ao * (1.0 - wrappedDiff);
          vec3 directDiff = albedo * uMainLightColor * (uMainLightIntensity * INV_PI * ((wrappedDiff + backFaceTrans) * canopySun + bounceLight) * lightMod);

          // Gentle view-dependent backlit translucency (kept moderate so leaves stay natural under sunset!)
          float sunViewDot = dot(-V, sunL);
          float backCore = pow(clamp(sunViewDot, 0.0001, 1.0), 2.6);
          float backBroad = pow(clamp(sunViewDot * 0.5 + 0.5, 0.0001, 1.0), 2.8);
          float sssAmt = (0.10 * backBroad + 0.75 * backCore) * smoothstep(0.42, 0.96, vH) * (1.0 - uNightFactor) * (1.0 - witherMix * 0.38);
          vec3 sssTint = mix(albedo * vec3(1.18, 1.08, 0.44), uFogSunColor * 0.86, 0.28 + 0.32 * uGoldenFactor);
          vec3 directSSS = sssTint * uMainLightColor * (uMainLightIntensity * INV_PI * 0.085 * sssAmt * lightMod);

          vec3 H = normalize(L + V + vec3(0.0, 0.0001, 0.0));
          float spec = pow(max(dot(N, H), 0.0001), 28.0) * (0.04 + 0.09 * midribVein) * smoothstep(0.28, 0.96, vH) * canopySun * (1.0 - witherMix * 0.55);
          vec3 directSpec = uMainLightColor * (uMainLightIntensity * INV_PI * spec * lightMod);

          float camDist = length(vWorldPos - cameraPosition);
          vec3 N_moon = normalize(mix(N, vec3(0.0, 1.0, 0.0), smoothstep(4.0, 22.0, camDist) * 0.72) + vec3(0.0, 0.0001, 0.0));
          float rimFres = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.0) * smoothstep(0.68, 1.0, vH);
          vec3 sunEdgeRim = mix(uMainLightColor, uFogSunColor, 0.5) * rimFres * (0.08 + 0.52 * backCore) * (1.0 - uNightFactor) * (uMainLightIntensity * INV_PI * 0.042 * lightMod);
          vec3 moonRim = uMainLightColor * vec3(0.82, 0.92, 1.12) * pow(max(1.0 - max(dot(N_moon, V), 0.0), 0.0001), 2.6) * smoothstep(0.45, 1.0, vH) * smoothstep(0.05, 0.82, N_moon.y) * uNightFactor * 0.15;

          float hemiMix = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 hemiCol = mix(uHemiGroundColor * 1.28, uHemiSkyColor, hemiMix) * uHemiIntensity;
          vec3 ambient = albedo * (hemiCol + uAmbFillColor * uAmbFillIntensity) * (INV_PI * mix(1.58, 1.65, uNightFactor)) * ao;

          vec3 color = ambient + directDiff + directSSS + directSpec + sunEdgeRim + moonRim;
          color = clamp(applyWorldFog(color, vWorldPos), vec3(0.0), vec3(24.0));

          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `})}_createScannedPanicleMaterial(e,t=!1,o=new P(0,.068,.0026)){return new fe({uniforms:{...this.sharedUniforms,uScanMap:{value:e},uIsBillboard:{value:t?1:0},uStemAttachLocal:{value:o}},side:et,toneMapped:!0,vertexShader:`
        uniform float uIsBillboard;
        uniform vec3 uStemAttachLocal;

        attribute vec2 aStemInfo; // x=isStem(0=panicle,1=culm), y=isRibbon(0=3D tube,1=billboard ribbon)
        attribute vec4 aInstData; // x=ripeness(0..1), y=mountHeightFrac, z=windPhase, w=earScale
        attribute vec3 aInstRoot; // clump root world position (for coherent wind wave & player parting)

        varying vec2 vUv;
        varying float vLocalY;
        varying float vHeightFrac;
        varying float vRipeness;
        varying float vLightPatch;
        varying float vStemMask;
        varying float vStemNode;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        ${Cs}

        void main() {
          vRipeness = aInstData.x;
          vStemMask = aStemInfo.x;
          vStemNode = 0.0;

          vec3 wp;
          vec3 wn;

          if (aStemInfo.x > 0.5) {
            float t = clamp(position.x, 0.0, 1.0);
            float sideOrAngle = position.y;
            vec3 pRootRaw = aInstRoot;
            vec3 pTip = (modelMatrix * (instanceMatrix * vec4(uStemAttachLocal, 1.0))).xyz;
            vec2 panOffset = pTip.xz - pRootRaw.xz;
            // Anchor deeply inside ground leaf clump root, fanning stems subtly outward from clump base
            vec3 p0 = vec3(pRootRaw.x + panOffset.x * 0.14, pRootRaw.y - 0.045, pRootRaw.z + panOffset.y * 0.14);
            // Graceful upright-then-arching rice culm curve matching natural stalk mechanics
            vec3 p1 = vec3(
              mix(p0.x, pTip.x, 0.22),
              mix(p0.y, pTip.y, 0.66),
              mix(p0.z, pTip.z, 0.22)
            );
            float omt = 1.0 - t;
            vec3 spinePos = omt * omt * p0 + 2.0 * omt * t * p1 + t * t * pTip;
            vec3 spineTan = normalize(2.0 * omt * (p1 - p0) + 2.0 * t * (pTip - p1) + vec3(0.0, 0.001, 0.0));

            // Exact same wind & player parting function as the panicle so stem-to-ear seam never splits!
            float hFrac = clamp((spinePos.y - pRootRaw.y) / 1.18, 0.0, 1.0);
            vHeightFrac = hFrac;
            vLightPatch = applyBotanicalWindAndParting(spinePos, pRootRaw, hFrac, aInstData.z, 1.14);

            // Distance-compensated culm radius: natural ~1.6cm->1.04cm up close, guaranteed ~1.8-2.2px wide at mid/far distances
            // so mid (LOD1) and far/edge (LOD2) stems never vanish sub-pixel between rasterizer samples!
            float camD = length(cameraPosition - spinePos);
            float aaMinR = clamp(camD * 0.00165, 0.0, 0.022);
            float baseR = mix(0.0068, 0.0034, pow(max(t, 0.0001), 0.75));
            float radius = max(baseR, aaMinR * mix(1.16, 0.84, t));
            float dN1 = (t - 0.34) * 28.0;
            float dN2 = (t - 0.68) * 28.0;
            float nodeBump = exp(-dN1 * dN1) + exp(-dN2 * dN2);
            radius *= (1.0 + 0.14 * nodeBump);
            vStemNode = clamp(nodeBump, 0.0, 1.0);

            if (aStemInfo.y > 0.5) {
              vec3 toCam = normalize(vec3(cameraPosition.x - spinePos.x, 0.0, cameraPosition.z - spinePos.z) + vec3(0.0001, 0.0, 0.0));
              vec3 right = normalize(cross(spineTan, toCam) + vec3(0.0001, 0.0, 0.0));
              vec3 outDir = right * sideOrAngle;
              wp = spinePos + outDir * (radius * 1.20);
              wn = normalize(mix(toCam, outDir * 0.45, 0.32) + vec3(0.0, 0.0001, 0.0));
            } else {
              vec3 refUp = abs(spineTan.x) < 0.85 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
              vec3 frameU = normalize(cross(spineTan, refUp) + vec3(0.0, 0.0001, 0.0));
              vec3 frameV = normalize(cross(spineTan, frameU) + vec3(0.0, 0.0001, 0.0));
              vec3 outDir = frameU * cos(sideOrAngle) + frameV * sin(sideOrAngle);
              wp = spinePos + outDir * radius;
              wn = normalize(outDir + vec3(0.0, 0.22, 0.0));
            }

            vUv = vec2(0.0, t);
            vLocalY = t;
          } else {
            vUv = uv;
            vLocalY = position.y;

            // Keep exact smooth scanned grain silhouette (zero outward normal bloat so tiny grains stay cleanly separated!)
            vec3 localPos = position;

            vec4 instWorld = instanceMatrix * vec4(localPos, 1.0);
            wp = (modelMatrix * instWorld).xyz;

            // Height fraction above ground (0..1) matching stem exactly even for shorter road-edge rice plants
            float hFrac = clamp((wp.y - aInstRoot.y) / 1.18, 0.0, 1.0);
            vHeightFrac = hFrac;

            vLightPatch = applyBotanicalWindAndParting(wp, aInstRoot, hFrac, aInstData.z, 1.14);

            mat3 instRot = mat3(instanceMatrix);
            wn = normalize(mat3(modelMatrix) * (instRot * normal) + vec3(0.0, 0.0001, 0.0));
          }

          vWorldPos = wp;
          vWorldNormal = wn;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        precision highp float;

        uniform sampler2D uScanMap;
        uniform float uIsBillboard;

        uniform vec3 uMainLightColor;
        uniform float uMainLightIntensity;
        uniform vec3 uMainLightDir;
        uniform vec3 uHemiSkyColor;
        uniform vec3 uHemiGroundColor;
        uniform float uHemiIntensity;
        uniform vec3 uAmbFillColor;
        uniform float uAmbFillIntensity;

        varying vec2 vUv;
        varying float vLocalY;
        varying float vHeightFrac;
        varying float vRipeness;
        varying float vLightPatch;
        varying float vStemMask;
        varying float vStemNode;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        ${Ls}

        void main() {
          const float INV_PI = 0.31830989;

          float grainMask;
          vec3 albedo;
          if (vStemMask > 0.5) {
            // Slender yellow-green rice culm from root to fine panicle neck with subtle joint nodes
            grainMask = 0.0;
            float t = clamp(vLocalY, 0.0, 1.0);
            vec3 culmRoot = vec3(0.24, 0.36, 0.064);
            vec3 culmMid  = vec3(0.39, 0.50, 0.088);
            vec3 culmNeck = mix(vec3(0.46, 0.52, 0.105), vec3(0.56, 0.54, 0.130), vRipeness * 0.55);
            albedo = mix(culmRoot, culmMid, smoothstep(0.0, 0.50, t));
            albedo = mix(albedo, culmNeck, smoothstep(0.55, 1.0, t));
            albedo *= (1.0 - 0.12 * vStemNode);
          } else {
            vec4 texel = texture2D(uScanMap, vUv);
            if (uIsBillboard > 0.5 && texel.a < 0.34) discard;

            // Convert original sRGB scan photogrammetry texture to linear space, preserving fine grain-to-grain shadows
            vec3 scanLin = pow(max(texel.rgb, vec3(0.0001)), vec3(2.2));
            float scanLuma = dot(scanLin, vec3(0.299, 0.587, 0.114));

            // Distinguish panicle grain canopy (localY > 0.090) from slender yellow-green rachis neck (localY <= 0.090)
            grainMask = smoothstep(0.072, 0.104, vLocalY);

            // Natural botanical variation from fresh yellow-green (less ripe / base spikelets) to luminous pale champagne-gold (ripe outer grains)
            float earGrad = smoothstep(0.095, 0.178, vLocalY);
            float ripeFactor = clamp(vRipeness * 0.78 + earGrad * 0.30 - 0.06, 0.0, 1.0);

            vec3 greenGoldLight  = vec3(0.76, 0.78, 0.225);
            vec3 greenGoldShadow = vec3(0.30, 0.36, 0.078);
            vec3 paleGoldLight   = vec3(1.00, 0.86, 0.315);
            vec3 paleGoldShadow  = vec3(0.46, 0.36, 0.095);

            vec3 grainLight  = mix(greenGoldLight, paleGoldLight, ripeFactor);
            vec3 grainShadow = mix(greenGoldShadow, paleGoldShadow, ripeFactor);

            // Crisp micro-contrast from photogrammetry scan luminance so individual small grains separate clearly!
            float detailRelief = smoothstep(0.14, 0.92, clamp(scanLuma * 2.65, 0.12, 1.38));
            vec3 gradedGrains = mix(grainShadow, grainLight, detailRelief);

            // Fuse 62% calibrated pale-gold/yellow-green + 38% raw photogrammetry grain texture detail
            vec3 scanTinted = scanLin * mix(vec3(1.95, 2.05, 0.88), vec3(2.45, 2.15, 1.12), ripeFactor);
            vec3 earAlbedo = mix(scanTinted, gradedGrains, 0.62);

            // Slender yellow-green rachis neck matching the culm seamlessly right into the lower spikelets
            vec3 stemAlbedo = mix(scanLin * vec3(1.25, 1.48, 0.62), vec3(0.44, 0.51, 0.102), 0.72);
            albedo = mix(stemAlbedo, earAlbedo, grainMask);
          }

          vec3 N = normalize(vWorldNormal + vec3(0.0, 0.0001, 0.0));
          if (!gl_FrontFacing) N = -N;
          if (uIsBillboard > 0.5 && vStemMask < 0.5) {
            // Subtle upward normal bias during daytime; match 3D canopy inclination at night so far billboards never brighten into a blue band
            N = normalize(mix(N, vec3(0.0, 1.0, 0.0), mix(0.28, 0.06, uNightFactor)));
          }
          vec3 V = normalize(cameraPosition - vWorldPos + vec3(0.0, 0.0001, 0.0));
          vec3 L = normalize(uMainLightDir);
          vec3 sunL = normalize(uSunDir);
          vec3 moonL = normalize(uMoonDir);
          float camDist = length(vWorldPos - cameraPosition);

          // Clear canopy hierarchy: ear crowns bright, lower stems shaded (slightly lifted stem floor for mid/far readability)
          float aoFloor = mix(0.46, 0.64, vStemMask);
          float ao = mix(aoFloor, 1.06, smoothstep(0.08, 0.96, vHeightFrac)) * (0.76 + 0.28 * (0.5 + 0.5 * N.y));

          // Rolling wind-wave sunlit crests & softly shaded troughs (风吹起伏的光斑)
          float smoothPatch = smoothstep(0.12, 0.88, vLightPatch);
          float lightMod = mix(0.70, 1.30, smoothPatch);
          float canopySun = mix(0.58, 1.06, smoothstep(0.44, 0.94, vHeightFrac));

          // Direct sunlight with soft warm grain inter-bounce
          float NdotL = dot(N, L);
          float wrappedDiff = clamp((NdotL + 0.34) / 1.34, 0.0, 1.0);
          float bounceFill = (0.10 + 0.06 * grainMask) * ao * (1.0 - wrappedDiff);
          vec3 directDiff = albedo * uMainLightColor * (uMainLightIntensity * INV_PI * (wrappedDiff * canopySun + bounceFill) * lightMod);

          // Soft backlit golden glow reduced to ~1/3 and limited strictly to the TOP of the panicle canopy layer
          float sunViewDot = dot(-V, sunL);
          float backCore = pow(clamp(sunViewDot, 0.0001, 1.0), 2.4);
          float backBroad = pow(clamp(sunViewDot * 0.5 + 0.5, 0.0001, 1.0), 3.0);
          float edgeFres = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 2.6);
          float canopyTopGlow = smoothstep(0.70, 0.96, vHeightFrac) * (0.30 + 0.70 * smoothstep(0.0, 0.75, N.y));
          float transWeight = mix(0.18, 1.0, grainMask) * canopyTopGlow;

          vec3 sunGlowTint = mix(uMainLightColor, uFogSunColor, 0.52);
          float sssBody = (0.14 * backBroad + 0.86 * backCore) * transWeight * (1.0 - uNightFactor);
          float sssEdge = edgeFres * (0.18 * backBroad + 1.55 * backCore) * transWeight * (1.0 - uNightFactor);
          vec3 directSSS = (albedo * 0.62 + sunGlowTint * 0.38) * uMainLightColor * (uMainLightIntensity * INV_PI * 0.11 * sssBody * lightMod);
          vec3 backGoldenRim = sunGlowTint * (uMainLightIntensity * INV_PI * 0.16 * sssEdge * lightMod) * mix(1.0, 1.10, uGoldenFactor);

          // Waxy sunlit husk sheen on upper golden grains
          vec3 H = normalize(L + V + vec3(0.0, 0.0001, 0.0));
          float spec = pow(max(dot(N, H), 0.0001), 24.0) * 0.14 * grainMask * canopySun;
          vec3 directSpec = uMainLightColor * (uMainLightIntensity * INV_PI * spec * lightMod);

          // Moonlit night silky silver-blue highlights on panicle tops (月夜稻穗顶银蓝色高光，近远景自然统一)
          vec3 N_moon = normalize(mix(N, vec3(0.0, 1.0, 0.0), smoothstep(4.0, 16.0, camDist) * 0.38));
          vec3 H_moon = normalize(moonL + V + vec3(0.0, 0.0001, 0.0));
          float moonSpec = pow(max(dot(N_moon, H_moon), 0.0001), 12.0);
          float crownTop = smoothstep(0.60, 0.96, vHeightFrac) * smoothstep(0.12, 0.86, N_moon.y) * grainMask;
          float moonDistAtten = mix(0.28, 1.0, smoothstep(26.0, 6.0, camDist)) * mix(1.0, 0.46, uIsBillboard);
          float moonRim = pow(max(1.0 - max(dot(N_moon, V), 0.0), 0.0001), 2.6) * crownTop * moonDistAtten;
          vec3 moonSilverTint = uMainLightColor * vec3(0.76, 0.89, 1.14);
          vec3 moonCrestHighlight = moonSilverTint
                                  * (moonSpec * 0.22 * mix(0.45, 1.0, moonDistAtten) + moonRim * 0.22 + crownTop * 0.055 * mix(1.0, 0.45, uIsBillboard))
                                  * uNightFactor * mix(0.82, 1.20, smoothPatch);

          // Unified scene hemisphere + ambient fill (dampen billboard night sky bleed to match 3D grain shadows)
          float hemiMix = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 hemiCol = mix(uHemiGroundColor, uHemiSkyColor, hemiMix) * uHemiIntensity * mix(1.0, 0.72, uIsBillboard * uNightFactor);
          vec3 ambient = albedo * (hemiCol + uAmbFillColor * uAmbFillIntensity) * (INV_PI * mix(1.42, 1.52, uNightFactor)) * ao;

          vec3 color = ambient + directDiff + directSSS + backGoldenRim + directSpec + moonCrestHighlight;
          color = clamp(applyWorldFog(color, vWorldPos), vec3(0.0), vec3(24.0));

          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `})}_buildFoliageAndCollectClumps(){const e=Bn(),t=Gn(),o=Un(),s=new Map,i=(m,p,y,w,v)=>{const b=Math.floor(p/v),_=Math.floor(y/v),M=`${b},${_}`;let T=m.get(M);T||(T=[],m.set(M,T)),T.push(w)},n=(m,p)=>{for(let y=0;y<kt.length;y++){const w=kt[y],v=m-w.x,b=p-w.z;if(v*v+b*b<w.clearRadius*w.clearRadius)return!0}return!1},a=As(20261226),{minX:r,maxX:c,minZ:l,maxZ:h}=Y,d={minX:-18,maxX:18,minZ:l,maxZ:h},f=(m,p,y,w,v,b,_=null)=>{for(let M=y;M<=w;M+=v)for(let T=m;T<=p;T+=v){if(_&&T>=_.minX&&T<=_.maxX&&M>=_.minZ&&M<=_.maxZ)continue;const D=T+(a()-.5)*v*.94,L=M+(a()-.5)*v*.94;if(D<r||D>c||L<l||L>h||n(D,L))continue;const C=de(D,L),F=C.halfWidth*b;if(C.dist<F)continue;const H=G(F,F+1.15,C.dist);if(H<.04&&a()>.38)continue;const N=Z(D,L)-.04,S=me(D*.11+4.2,L*.11-3.1)*.5+.5,A=me(D*.35-1.7,L*.35+5.4)*.5+.5,I=B(.46+S*.44+(a()-.5)*.22,.18,.99),O=(.88+S*.18+A*.12)*(.96+a()*.32)*(.64+.36*H),V=1.02+a()*.42;i(s,D,L,{x:D,y:N,z:L,yaw:a()*Math.PI*2,leanX:(a()-.5)*.2,leanZ:(a()-.5)*.2,sx:V,sy:O,sz:V,d0:I,d1:O,d2:a()*6.283,d3:1-H},Hn)}};f(d.minX,d.maxX,d.minZ,d.maxZ,.25,1.02),f(r,c,l,h,.42,1.04,d);const x=(m,p,y,w,v,b,_=null)=>{let M=0;for(let T=y;T<=w;T+=v){const D=M++%2*(v*.5);for(let L=m+D;L<=p;L+=v){if(_&&L>=_.minX&&L<=_.maxX&&T>=_.minZ&&T<=_.maxZ)continue;const C=L+(a()-.5)*v*.42,F=T+(a()-.5)*v*.42;if(C<r||C>c||F<l||F>h||n(C,F))continue;const H=de(C,F),N=H.halfWidth*1.06;if(H.dist<N)continue;const S=G(N,N+1.15,H.dist);if(S<.08)continue;const A=Z(C,F),I=me(C*.11+4.2,F*.11-3.1)*.5+.5,U=me(C*.35-1.7,F*.35+5.4)*.5+.5,O=B(.45+I*.46+(a()-.5)*.2,.15,.99),V=.9+I*.16+U*.1;this._clumpCenters.push({x:C,y:A,z:F,edgeRamp:S,ripeness:O,undul:V,isHero:b,phase:a()*6.283})}}};x(d.minX,d.maxX,d.minZ,d.maxZ,.82,!0),x(r,c,l,h,1.16,!1,d);const g=new Ie;for(const[,m]of s.entries()){if(m.length===0)continue;for(let S=m.length-1;S>0;S--){const A=Math.floor(a()*(S+1)),I=m[S];m[S]=m[A],m[A]=I}const p=new Float32Array(m.length*4),y=[e,t,o].map(S=>new Le(S.clone(),this.bladeMaterial,m.length));let w=1/0,v=-1/0,b=1/0,_=-1/0,M=1/0,T=-1/0;for(let S=0;S<m.length;S++){const A=m[S];g.position.set(A.x,A.y,A.z),g.rotation.set(A.leanX,A.yaw,A.leanZ),g.scale.set(A.sx,A.sy,A.sz),g.updateMatrix(),y[0].setMatrixAt(S,g.matrix);const I=S*4;p[I]=A.d0,p[I+1]=A.d1,p[I+2]=A.d2,p[I+3]=A.d3,A.x<w&&(w=A.x),A.x>v&&(v=A.x),A.y<b&&(b=A.y),A.y>_&&(_=A.y),A.z<M&&(M=A.z),A.z>T&&(T=A.z)}const D=new nt(p,4);y[0].instanceMatrix.needsUpdate=!0;const L=.5*(w+v),C=.5*(b+_+1.6),F=.5*(M+T),H=Math.hypot(v-L,_+1.6-C,T-F)+1.4,N=new Nt(new P(L,C,F),H);for(let S=0;S<y.length;S++){const A=y[S];A.geometry.setAttribute("aInstData",D),S>0&&(A.instanceMatrix=y[0].instanceMatrix),A.frustumCulled=!0,A.castShadow=!1,A.receiveShadow=!1,A.boundingSphere=N.clone(),A.userData.fullCount=m.length,A.userData.smoothRatio=.55,A.visible=S===2,this.group.add(A),this.chunkMeshes.push(A)}this.bladeLodChunks.push({cx:L,cz:F,meshes:y,fullCount:m.length})}e.dispose(),t.dispose(),o.dispose()}_extractFirstMeshFromGltf(e){let t=null;return e.scene.traverse(o=>{!t&&o.isMesh&&o.geometry&&(t=o)}),t}_loadScannedPaniclesAndPopulate(){const e=new Vt,t=new Gt,o=i=>new Promise((n,a)=>e.load(i,n,void 0,a)),s=i=>new Promise((n,a)=>t.load(i,n,void 0,a));Promise.all([o("./assets/cc0/rice_scan/rice_lod0.glb"),o("./assets/cc0/rice_scan/rice_lod1.glb"),s("./assets/cc0/rice_scan/rice_lod2_billboard.png"),s("./assets/cc0/rice_scan/rice_leaf_scan_diff.jpg").catch(()=>null)]).then(([i,n,a,r])=>{if(r&&this.bladeMaterial&&this.bladeMaterial.uniforms.uLeafMap){r.colorSpace=re,r.wrapS=Et,r.wrapT=Et,r.anisotropy=8,r.needsUpdate=!0;const m=this.bladeMaterial.uniforms.uLeafMap.value;this.bladeMaterial.uniforms.uLeafMap.value=r,m&&m.dispose&&m.dispose()}const c=this._extractFirstMeshFromGltf(i),l=this._extractFirstMeshFromGltf(n);if(!c||!l)throw new Error("Scanned rice GLB missing mesh primitive");const h=c.material&&c.material.map?c.material.map:null;h&&(h.anisotropy=16,h.needsUpdate=!0),a.anisotropy=8,a.needsUpdate=!0,this.panicle3dMaterial=this._createScannedPanicleMaterial(h,!1,new P(1e-4,.068,.0023)),this.panicleBillboardMaterial=this._createScannedPanicleMaterial(a,!0,new P(-.0119,.091,0));const d=Wn(),f=At(c.geometry,{isRibbon:!1,radialSegs:4,heightSegs:4}),x=At(l.geometry,{isRibbon:!0,heightSegs:3}),g=At(d,{isRibbon:!0,heightSegs:2});d.dispose(),this._populateScannedPanicleChunks(f,x,g),f.dispose(),x.dispose(),g.dispose(),this.isReady=!0,this.setQuality(this.quality),this.onReady&&this.onReady()}).catch(i=>{console.error("[ShowcaseBladesField] Failed to load scanned rice panicle assets:",i),this.isReady=!0,this.onReady&&this.onReady()})}_populateScannedPanicleChunks(e,t,o){const s=As(20261227),i=new Map,n=(l,h)=>{const d=Math.abs(l)<=14,f=d?4:12,x=Math.floor(l/f),g=Math.floor(h/f),m=`${d?"h":"f"}_${x},${g}`;let p=i.get(m);return p||(p={hero:[],fill:[]},i.set(m,p)),p},a=Math.atan2(.82,.57);for(let l=0;l<this._clumpCenters.length;l++){const h=this._clumpCenters[l],d=n(h.x,h.z),f=h.isHero?15+Math.floor(s()*3):10+Math.floor(s()*3),x=s()*Math.PI*2,g=.72+.28*h.edgeRamp;for(let m=0;m<f;m++){const p=m<6,y=x+m*2.39996+(s()-.5)*.28,w=p?.05+s()*.13:.14+s()*.28,v=h.x+Math.cos(y)*w,b=h.z+Math.sin(y)*w,_=p?(.76+s()*.24)*h.undul*g:(.58+s()*.24)*h.undul*g,M=h.y+_,T=(1.62+s()*.36)*(.86+.14*h.edgeRamp)*(h.isHero?1:1.08),D=-(y+(s()-.5)*.38)*.78+(-a+(s()-.5)*1.6)*.22,L=-(p?.28+s()*.22:.38+s()*.26),C=(s()-.5)*.18,F={x:v,y:M,z:b,rootX:h.x,rootY:h.y,rootZ:h.z,yaw:D,droopZ:L,rollX:C,scale:T,ripeness:B(h.ripeness*.84+(s()-.5)*.48,.05,.98),mountFrac:B(_/1.15,.38,1),phase:h.phase+(s()-.5)*.45};m<4?d.hero.push(F):d.fill.push(F)}}const r=new Ie;r.rotation.order="YXZ";const c=l=>{if(l.length===0)return null;for(let N=l.length-1;N>0;N--){const S=Math.floor(s()*(N+1)),A=l[N];l[N]=l[S],l[S]=A}const h=new Float32Array(l.length*4),d=new Float32Array(l.length*3),f=new Le(e.clone(),this.panicle3dMaterial,l.length),x=new Le(t.clone(),this.panicle3dMaterial,l.length),g=new Le(o.clone(),this.panicleBillboardMaterial,l.length),m=[f,x,g];let p=1/0,y=-1/0,w=1/0,v=-1/0,b=1/0,_=-1/0;for(let N=0;N<l.length;N++){const S=l[N];r.position.set(S.x,S.y,S.z),r.rotation.set(S.rollX,S.yaw,S.droopZ),r.scale.setScalar(S.scale),r.updateMatrix(),f.setMatrixAt(N,r.matrix);const A=N*4;h[A]=S.ripeness,h[A+1]=S.mountFrac,h[A+2]=S.phase,h[A+3]=S.scale;const I=N*3;d[I]=S.rootX,d[I+1]=S.rootY,d[I+2]=S.rootZ,S.x<p&&(p=S.x),S.x>y&&(y=S.x),S.rootX<p&&(p=S.rootX),S.rootX>y&&(y=S.rootX),S.y<w&&(w=S.y),S.y>v&&(v=S.y),S.rootY-.1<w&&(w=S.rootY-.1),S.z<b&&(b=S.z),S.z>_&&(_=S.z),S.rootZ<b&&(b=S.rootZ),S.rootZ>_&&(_=S.rootZ)}const M=new nt(h,4),T=new nt(d,3);f.instanceMatrix.needsUpdate=!0;const D=.5*(p+y),L=.5*(w+v+.35),C=.5*(b+_),F=Math.hypot(y-D,v+.35-L,_-C)+.85,H=new Nt(new P(D,L,C),F);for(let N=0;N<3;N++){const S=m[N];S.geometry.setAttribute("aInstData",M),S.geometry.setAttribute("aInstRoot",T),N>0&&(S.instanceMatrix=f.instanceMatrix),S.frustumCulled=!0,S.castShadow=!1,S.receiveShadow=!1,S.boundingSphere=H.clone(),S.visible=!1,this.group.add(S)}return{cx:D,cz:C,meshes:m,fullCount:l.length}};for(const[,l]of i.entries()){const h=c(l.hero),d=c(l.fill);if(!h&&!d)continue;const f=h||d;this.panicleLodChunks.push({cx:f.cx,cz:f.cz,hero:h,fill:d})}this._clumpCenters.length=0}_updateLOD(){const e=this.wind.uniforms.uPlayerPos.value,t=this.quality&&this.quality.id==="smooth",o=t?4.6*4.6:5.8*5.8,s=t?8.8*8.8:11.5*11.5,i=t?12.5*12.5:225;for(let x=0;x<this.bladeLodChunks.length;x++){const g=this.bladeLodChunks[x],m=g.cx-e.x,p=g.cz-e.z,y=m*m+p*p;if(y>Ds){g.meshes[0].visible=!1,g.meshes[1].visible=!1,g.meshes[2].visible=!1;continue}const w=t?Math.max(1,Math.floor(g.fullCount*.55)):g.fullCount;if(y<=o)g.meshes[0].visible=!0,g.meshes[0].count=w,g.meshes[1].visible=!1,g.meshes[2].visible=!1;else if(y<=s)g.meshes[0].visible=!1,g.meshes[1].visible=!0,g.meshes[1].count=w,g.meshes[2].visible=!1;else{const v=y<=i?.88:t?.68:.72;g.meshes[0].visible=!1,g.meshes[1].visible=!1,g.meshes[2].visible=!0,g.meshes[2].count=Math.max(1,Math.floor(w*v))}}const n=t?-1:2.2*2.2,a=t?3.2*3.2:16,r=t?25:6.6*6.6,c=t?7.2*7.2:81,l=t?10.5*10.5:169;let h=0,d=0,f=0;for(let x=0;x<this.panicleLodChunks.length;x++){const g=this.panicleLodChunks[x],m=g.cx-e.x,p=g.cz-e.z,y=m*m+p*p;if(y>Ds){g.hero&&(g.hero.meshes[0].visible=!1,g.hero.meshes[1].visible=!1,g.hero.meshes[2].visible=!1),g.fill&&(g.fill.meshes[0].visible=!1,g.fill.meshes[1].visible=!1,g.fill.meshes[2].visible=!1);continue}const w=y>l;if(g.hero){const v=g.hero.meshes,b=g.hero.fullCount;if(y<=a)v[0].visible=!0,v[0].count=b,v[1].visible=!1,v[2].visible=!1,h+=b;else if(y<=c){const _=Math.max(1,Math.floor(b*(t?.68:.85)));v[0].visible=!1,v[1].visible=!0,v[1].count=_,v[2].visible=!1,d+=_}else{const M=Math.max(1,Math.floor(b*(w?t?.42:.58:t?.62:.82)));v[0].visible=!1,v[1].visible=!1,v[2].visible=!0,v[2].count=M,f+=M}}if(g.fill){const v=g.fill.meshes,b=g.fill.fullCount;if(y<=n)v[0].visible=!0,v[0].count=b,v[1].visible=!1,v[2].visible=!1,h+=b;else if(y<=r){const _=Math.max(1,Math.floor(b*(t?.56:.72)));v[0].visible=!1,v[1].visible=!0,v[1].count=_,v[2].visible=!1,d+=_}else{const M=Math.max(1,Math.floor(b*(w?t?.26:.36:t?.42:.56)));v[0].visible=!1,v[1].visible=!1,v[2].visible=!0,v[2].count=M,f+=M}}}this.stats.lod0Instances=h,this.stats.lod1Instances=d,this.stats.lod2Instances=f}setQuality(e){this.quality=e;const t=e&&e.id==="smooth";for(const o of this.chunkMeshes){const s=o.userData.fullCount||o.count,i=t?o.userData.smoothRatio||.55:1;o.count=Math.max(1,Math.floor(s*i))}this._updateLOD()}update(){const e=this.sharedUniforms,t=this.lighting.csm;if(t&&t.lights&&t.lights.length>0){const o=t.lights[0];e.uMainLightColor.value.copy(o.color),e.uMainLightIntensity.value=o.intensity,e.uMainLightDir.value.copy(t.lightDirection).negate().normalize()}e.uHemiSkyColor.value.copy(this.lighting.hemiLight.color),e.uHemiGroundColor.value.copy(this.lighting.hemiLight.groundColor),e.uHemiIntensity.value=this.lighting.hemiLight.intensity,e.uAmbFillColor.value.copy(this.lighting.ambientFill.color),e.uAmbFillIntensity.value=this.lighting.ambientFill.intensity,this._updateLOD()}}function Xn(u){let e=u>>>0;return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function Yn(u,e,t=4){return u>=Y.minX-t&&u<=Y.maxX+t&&e>=Y.minZ-t&&e<=Y.maxZ+t}class qn{constructor(e,t,o,s){this.scene=e,this.lighting=t,this.wind=o,this.group=new be,this.group.name="ShowcaseCC0Trees",this.scene.add(this.group),this.sharedLightUniforms={uMainLightColor:{value:new R(16775142)},uMainLightIntensity:{value:4}};const i=this._generatePlacements();this.speciesSpecs=[{id:"island_tree_02",lod0Url:"./assets/cc0/models/trees/island_tree_02_lod0.glb",lod1Url:"./assets/cc0/models/trees/island_tree_02_lod1.glb",treeHeight:3.4,lodSwitchDist:52,placements:i.island_tree_02},{id:"island_tree_03",lod0Url:"./assets/cc0/models/trees/island_tree_03_lod0.glb",lod1Url:"./assets/cc0/models/trees/island_tree_03_lod1.glb",treeHeight:2.7,lodSwitchDist:50,placements:i.island_tree_03},{id:"fir_tree_a",lod0Url:"./assets/cc0/models/trees/fir_tree_a_lod0.glb",lod1Url:"./assets/cc0/models/trees/fir_tree_a_lod1.glb",treeHeight:8.7,lodSwitchDist:62,placements:i.fir_tree_a},{id:"fir_tree_b",lod0Url:"./assets/cc0/models/trees/fir_tree_b_lod0.glb",lod1Url:"./assets/cc0/models/trees/fir_tree_b_lod1.glb",treeHeight:7.7,lodSwitchDist:58,placements:i.fir_tree_b}],this.speciesBatches=[],this.loadedCount=0,this.isReady=!1,this._lastLodUpdatePos=new P(1e9,1e9,1e9),this._lastCamFwd=new j(0,-1),this._hasLastCamFwd=!1,this._tmpCamDir=new P,this._lastCamera=null,this.trunkColliders=this._buildTrunkColliders(i),this._loadAllSpecies(s)}_generatePlacements(){const e=Xn(20260600),t={island_tree_02:[],island_tree_03:[],fir_tree_a:[],fir_tree_b:[]},o=[],s=(l,h,d,f=!1,x=3.2)=>{if(!f&&Yn(l,h,5)||Math.hypot(l-te.cx,h-te.cz)<te.radius+3||Math.hypot(l-K.cx,h-K.cz)<K.radius+6)return!1;const g=Wt(l,h);if(g.dist<g.halfW+3.2)return!1;const m=de(l,h);if(m.dist<m.halfWidth+x)return!1;for(let p=0;p<o.length;p++){const y=o[p],w=l-y.x,v=h-y.z;if(w*w+v*v<d*d)return!1}return!0},i=(l,h,d,f,x,g=!1)=>{const m=Z(h,d)-.32,p={x:h,y:m,z:d,scale:f,yaw:x,alwaysHero:g};t[l].push(p),o.push(p)};for(const l of kt)i("island_tree_02",l.x,l.z,l.scale,l.yaw,!0);const n=It();let a=115,r=1;for(let l=0;l<n.length;l++){const h=n[l];if(h.z>102||h.s<a)continue;a=h.s+13.5+e()*5.5;const d=r;r=-r;const x=Z(h.x,h.z)>=118,g=h.hw+(x?5.2+e()*1.8:3.8+e()*2.4),m=h.x+h.rx*(g*d),p=h.z+h.rz*(g*d),y=Z(m,p),w=y>=118?5.2:3.4;if(s(m,p,9,!1,w))if(y<72){const v=e()<.56?"island_tree_02":"island_tree_03",b=v==="island_tree_02"?2.45+e()*.55:2.65+e()*.6;if(v==="island_tree_03"&&de(m,p).dist<h.hw+4.6)continue;i(v,m,p,b,e()*Math.PI*2,!1)}else if(y<118){const v=e(),b=v<.38?"island_tree_02":v<.7?"fir_tree_a":"fir_tree_b",_=b.startsWith("fir")?1.55+e()*.45:2.35+e()*.45;if(b.startsWith("fir")&&de(m,p).dist<h.hw+5)continue;i(b,m,p,_,e()*Math.PI*2,!1)}else{const v=e()<.55?"fir_tree_a":"fir_tree_b",b=1.5+e()*.48;i(v,m,p,b,e()*Math.PI*2,!1)}}for(let l=0;l<180&&t.island_tree_02.length+t.island_tree_03.length<48;l++){const h=(e()-.5)*340,d=-95+e()*255;if(Z(h,d)>88||!s(h,d,15,!1,3.8))continue;const x=e()<.55?"island_tree_02":"island_tree_03",g=(x==="island_tree_02"?2.35:2.6)+e()*.75;i(x,h,d,g,e()*Math.PI*2,!1)}for(let l=0;l<260&&t.fir_tree_a.length+t.fir_tree_b.length<52;l++){const h=(e()-.5)*340,d=-275+e()*260,f=Z(h,d);if(f<36||f>158||!s(h,d,14.5,!1,5.2))continue;const x=e()<.52?"fir_tree_a":"fir_tree_b",g=1.55+e()*.65;i(x,h,d,g,e()*Math.PI*2,!1)}const c=[{sp:"fir_tree_a",x:-19.5,z:-206,sc:1.68,yaw:.8},{sp:"fir_tree_b",x:30.5,z:-206,sc:1.55,yaw:2.5},{sp:"fir_tree_a",x:9,z:-208,sc:1.72,yaw:4.1}];for(const l of c){const h=de(l.x,l.z);h.dist>=h.halfWidth+5&&i(l.sp,l.x,l.z,l.sc,l.yaw,!1)}return t}_buildTrunkColliders(e){const t={island_tree_02:.27,island_tree_03:.4,fir_tree_a:.16,fir_tree_b:.16},o=.36,s=[];for(const[i,n]of Object.entries(e)){const a=t[i]??.25;for(let r=0;r<n.length;r++){const c=n[r];let l=a*c.scale;const h=de(c.x,c.z),d=h.dist-h.halfWidth-o-.15;d<=.12||(l>d&&(l=d),s.push({x:c.x,z:c.z,r:l,baseY:c.y}))}}return s}resolveTrunkCollisions(e,t=null,o=.36){const s=this.trunkColliders;if(!s||s.length===0)return!1;let i=!1;for(let n=0;n<2;n++){let a=!1;for(let r=0;r<s.length;r++){const c=s[r],l=c.r+o,h=e.x-c.x,d=e.z-c.z,f=h*h+d*d;if(f>=l*l)continue;let x=1,g=0,m=Math.sqrt(f);if(m>1e-5)x=h/m,g=d/m;else if(t&&(Math.abs(t.x)>1e-4||Math.abs(t.z)>1e-4)){const p=Math.hypot(t.x,t.z);x=-t.x/p,g=-t.z/p}if(e.x=c.x+x*l,e.z=c.z+g*l,t){const p=t.x*x+t.z*g;p<0&&(t.x-=p*x,t.z-=p*g)}i=!0,a=!0}if(!a)break}return i}_buildWindSnippet(e,t){return`
      {
        vec3 instOrigin = vec3(0.0);
        #ifdef USE_INSTANCING
          instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #endif
        float hNorm = clamp(transformed.y * ${(1/Math.max(1.5,t)).toFixed(4)}, 0.0, 1.35);
        float bendW = hNorm * hNorm;
        float treePhase = uWindTime * 1.15 + instOrigin.x * 0.075 + instOrigin.z * 0.065;
        float gust = sin(treePhase) * 0.65 + sin(treePhase * 1.85 + 1.3) * 0.35;
        float trunkSway = gust * 0.11 * uWindStrength * bendW;
        transformed.x += uWindDir.x * trunkSway;
        transformed.z += uWindDir.y * trunkSway;
        ${e?`
            // Secondary lively branch-tip & individual leaf flutter (随风摆动)
            float radOut = clamp(length(transformed.xz) * 0.45, 0.0, 1.4);
            float fPhase = uWindTime * 3.1 + instOrigin.x * 0.31 + instOrigin.z * 0.27 + transformed.x * 2.1 + transformed.y * 1.7 + transformed.z * 2.3;
            float flutter = (sin(fPhase) * 0.65 + cos(fPhase * 1.7 + transformed.x) * 0.35) * 0.032 * (0.45 + 0.55 * uWindStrength) * (0.35 + 0.65 * radOut) * hNorm;
            transformed.x += uWindDir.x * flutter + sin(fPhase * 0.8) * 0.014 * hNorm;
            transformed.y += cos(fPhase * 1.1) * 0.016 * hNorm;
            transformed.z += uWindDir.y * flutter - cos(fPhase * 0.9) * 0.014 * hNorm;
            `:""}
      }
    `}_createWindDepthMaterial(e,t){const o=new ji({depthPacking:Xi,map:e.map||null,alphaTest:e.alphaTest||.4,side:et}),s=this.wind.uniforms,i=this._buildWindSnippet(!0,t);return o.onBeforeCompile=n=>{Object.assign(n.uniforms,s),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
          uniform float uWindTime;
          uniform vec2 uWindDir;
          uniform float uWindStrength;`).replace("#include <begin_vertex>",`#include <begin_vertex>
${i}`)},o.customProgramCacheKey=()=>`qingye-tree-depth-${t.toFixed(1)}`,o}_patchTreeMaterial(e,t,o){const s=this.lighting.fogUniforms,i=this.wind.uniforms,n=this.sharedLightUniforms;e.map&&(e.map.anisotropy=8,e.map.colorSpace=re),t?(e.roughness=.88,e.metalness=0,e.envMapIntensity=.25,e.side=et,e.vertexColors=!0,e.transparent=!1,e.alphaTest=e.alphaTest>0?Math.max(e.alphaTest,.46):.48,e.normalScale&&e.normalScale.set(1.35,1.35)):(e.roughness=.9,e.metalness=0,e.color.setRGB(1.52,1.4,1.26),e.normalScale&&e.normalScale.set(1.35,1.35)),e.fog=!1;const a=this._buildWindSnippet(t,o),r=(1/Math.max(1.5,o)).toFixed(4);e.onBeforeCompile=c=>{Object.assign(c.uniforms,s),Object.assign(c.uniforms,i),Object.assign(c.uniforms,n),c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
          varying vec3 vTreeWorldPos;
          varying vec3 vTreeWorldNormal;
          varying float vCrownHeightFrac;
          uniform float uWindTime;
          uniform vec2 uWindDir;
          uniform float uWindStrength;
          `).replace("#include <begin_vertex>",`#include <begin_vertex>
${a}`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
          vec4 treeWp = vec4(transformed, 1.0);
          mat3 instNormMat = mat3(1.0);
          #ifdef USE_INSTANCING
            treeWp = instanceMatrix * treeWp;
            instNormMat = mat3(instanceMatrix);
          #endif
          vTreeWorldPos = (modelMatrix * treeWp).xyz;
          vTreeWorldNormal = normalize(mat3(modelMatrix) * (instNormMat * objectNormal));
          vCrownHeightFrac = clamp(transformed.y * ${r}, 0.0, 1.0);
          `),c.fragmentShader=c.fragmentShader.replace("#include <common>",`#include <common>
          varying vec3 vTreeWorldPos;
          varying vec3 vTreeWorldNormal;
          varying float vCrownHeightFrac;
          uniform vec3 uMainLightColor;
          uniform float uMainLightIntensity;
          uniform vec3 uFogColor;
          uniform vec3 uFogHorizonColor;
          uniform vec3 uFogSunColor;
          uniform vec3 uSunDir;
          uniform vec3 uMoonDir;
          uniform float uFogDensity;
          uniform float uHeightFogDensity;
          uniform float uHeightFogBase;
          uniform float uHeightFogFalloff;
          uniform float uNightFactor;
          uniform float uGoldenFactor;
          uniform float uDawnFactor;
          `),t||(c.fragmentShader=c.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
          diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.004)), vec3(0.88)) * vec3(1.08, 1.03, 0.96);
          `)),c.fragmentShader=c.fragmentShader.replace("#include <opaque_fragment>",`{
          const float INV_PI = 0.31830989;
          vec3 toFrag = vTreeWorldPos - cameraPosition;
          float dist = length(toFrag);
          vec3 viewDir = toFrag / max(dist, 0.0001);
          vec3 V = -viewDir;
          vec3 N = normalize(vTreeWorldNormal);
          if (!gl_FrontFacing) N = -N;
          vec3 sunNorm = normalize(uSunDir);
          vec3 moonNorm = normalize(uMoonDir);

          ${t?`
              // Warm translucent yellow-green sunlight shining THROUGH thin leaves from above + backlit sun glow!
              // Multiplies directly by diffuseColor.rgb so real Poly Haven leaf veins & normal-map detail stay crisp (ZERO white/grey wash!).
              float sunViewDot = dot(viewDir, sunNorm);
              float backCore = pow(clamp(sunViewDot, 0.0001, 1.0), 2.2);
              float backBroad = pow(clamp(sunViewDot * 0.5 + 0.5, 0.0001, 1.0), 2.2);
              float outerLeafW = smoothstep(0.14, 0.90, vCrownHeightFrac);
              // Sunlight penetrating from top face to shaded underside (illuminates canopy nicely when looking up from beneath!)
              float throughTop = smoothstep(-0.20, 0.90, dot(-N, sunNorm) * 0.5 + 0.5) * (0.40 + 0.60 * outerLeafW);

              vec3 leafDetail = pow(max(diffuseColor.rgb, vec3(0.004)), vec3(0.90));
              // Pure saturated translucent yellow-green (daytime) -> warm golden yellow-green (sunset); ZERO white desaturation!
              vec3 yellowGreenTrans = leafDetail * mix(vec3(1.24, 1.52, 0.14), vec3(1.58, 1.04, 0.08), uGoldenFactor);
              float transAmt = (throughTop * 0.44 + backBroad * 0.24 + backCore * 0.82) * (1.0 - uNightFactor);
              vec3 directSSS = yellowGreenTrans * uMainLightColor * (uMainLightIntensity * INV_PI * 0.27 * transAmt);

              // Natural sunlit-foliage internal green bounce so deep underside leaves stay lush green (never crushed pitch black!)
              vec3 canopyBounce = leafDetail * mix(vec3(0.32, 0.46, 0.12), vec3(0.42, 0.28, 0.07), uGoldenFactor) * (1.0 - uNightFactor * 0.86);

              // Subtle moonlit silver-blue upper-crown highlight at night (consistent with rice panicles!)
              vec3 H_moon = normalize(moonNorm + V + vec3(0.0, 0.0001, 0.0));
              float moonSpec = pow(max(dot(N, H_moon), 0.0001), 12.0);
              float moonRim = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 2.8) * smoothstep(0.45, 0.98, vCrownHeightFrac) * smoothstep(0.05, 0.85, N.y);
              vec3 moonCrown = uMainLightColor * vec3(0.76, 0.89, 1.14) * (moonSpec * 0.12 + moonRim * 0.16) * uNightFactor;

              outgoingLight += directSSS + canopyBounce + moonCrown;
              `:`
              // Gentle sunlit ground-bounce on bark crevices so shaded trunk stays richly readable
              vec3 barkBounce = mix(vec3(0.36, 0.32, 0.24), vec3(0.48, 0.30, 0.14), uGoldenFactor);
              outgoingLight += diffuseColor.rgb * barkBounce * mix(0.26, 0.04, uNightFactor);
              `}

          // Synchronized physical height fog + summit clarity matching ShowcaseTerrain
          float summitClear = 1.0 - smoothstep(105.0, 260.0, vTreeWorldPos.y) * 0.58;
          float distFog = (1.0 - exp(-pow(max(dist * uFogDensity, 0.0001), 1.42))) * mix(0.68, 1.0, summitClear);
          float valleyMistBand = 1.0 - smoothstep(95.0, 235.0, vTreeWorldPos.y) * 0.66;
          float aerialBoost = clamp(smoothstep(220.0, 560.0, dist) * 0.22 * valleyMistBand, 0.0, 0.38);

          float hCam = max(cameraPosition.y - uHeightFogBase, -20.0);
          float hFrag = max(vTreeWorldPos.y - uHeightFogBase, -20.0);
          float avgHeight = 0.5 * (hCam + hFrag);
          float hDensity = uHeightFogDensity * exp(-max(avgHeight, 0.0) * uHeightFogFalloff);
          float hFog = 1.0 - exp(-dist * hDensity * (1.0 - clamp(abs(viewDir.y) * 1.2, 0.0, 0.75)));
          float baseFog = clamp(1.0 - (1.0 - distFog) * (1.0 - hFog), 0.0, 0.96);
          float totalFog = clamp(1.0 - (1.0 - baseFog) * (1.0 - aerialBoost), 0.0, 0.82);

          float sunAlign = max(dot(viewDir, sunNorm), 0.0001);
          float moonAlign = max(dot(viewDir, moonNorm), 0.0001);
          float mieStrength = mix(0.18, 0.55, uGoldenFactor) + uDawnFactor * 0.45;
          float mieGlow = pow(sunAlign, 6.0) * mieStrength * (1.0 - uNightFactor);
          float moonGlow = pow(moonAlign, 6.0) * 0.32 * uNightFactor;

          vec3 fogTint = mix(uFogColor, uFogHorizonColor, smoothstep(220.0, 880.0, dist));
          fogTint += uFogSunColor * mieGlow;
          fogTint += vec3(0.28, 0.44, 0.72) * moonGlow;

          outgoingLight = clamp(mix(outgoingLight, fogTint, totalFog), vec3(0.0), vec3(24.0));
        }
        #include <opaque_fragment>`)},e.userData.isTerrain=!0,e.customProgramCacheKey=()=>`qingye-ph-tree-v5-${t?"leaves":"bark"}-${o.toFixed(1)}`,this.lighting.registerMaterial(e)}_loadAllSpecies(e){const t=new Vt,o=n=>new Promise((a,r)=>t.load(n,a,void 0,r)),s=this.speciesSpecs.length,i=()=>{this.loadedCount++,this.loadedCount>=s&&(this.isReady=!0,this._refreshDynamicLOD(!0),e&&e())};for(const n of this.speciesSpecs){if(n.placements.length===0){i();continue}Promise.all([o(n.lod0Url),o(n.lod1Url)]).then(([a,r])=>{const c=n.placements.length,l=[],h=[],d=(g,m,p)=>{g.scene.traverse(y=>{if(!y.isMesh||!y.geometry||!y.material)return;const w=/leave/i.test(y.material.name||y.name||""),v=y.material.clone();this._patchTreeMaterial(v,w,n.treeHeight);const b=new Le(y.geometry,v,c);b.count=0,b.castShadow=p,b.receiveShadow=!0,b.frustumCulled=!1,p&&w&&(b.customDepthMaterial=this._createWindDepthMaterial(v,n.treeHeight)),this.group.add(b),m.push(b)})};d(a,l,!0),d(r,h,!1);const f=new Ie,x=n.placements.map(g=>(f.position.set(g.x,g.y,g.z),f.rotation.set(0,g.yaw,0),f.scale.setScalar(g.scale),f.updateMatrix(),f.matrix.clone()));this.speciesBatches.push({spec:n,placements:n.placements,matrices:x,lod0Meshes:l,lod1Meshes:h}),i()}).catch(a=>{console.error(`Failed to load Poly Haven tree ${n.id}:`,a),i()})}}_refreshDynamicLOD(e=!1,t=null){if(this.speciesBatches.length===0)return;t&&(this._lastCamera=t);const o=t||this._lastCamera,s=this.wind.uniforms.uPlayerPos.value;let i=!1,n=0,a=-1,r=s.x,c=s.z;if(o){r=o.position.x,c=o.position.z,o.getWorldDirection(this._tmpCamDir);const d=Math.hypot(this._tmpCamDir.x,this._tmpCamDir.z);d>.08&&(n=this._tmpCamDir.x/d,a=this._tmpCamDir.z/d,i=!0)}const l=s.distanceToSquared(this._lastLodUpdatePos)>=36,h=i&&(!this._hasLastCamFwd||n*this._lastCamFwd.x+a*this._lastCamFwd.y<.985);if(!(!e&&!l&&!h)){this._lastLodUpdatePos.copy(s),i&&(this._lastCamFwd.set(n,a),this._hasLastCamFwd=!0);for(let d=0;d<this.speciesBatches.length;d++){const f=this.speciesBatches[d],x=f.spec.lodSwitchDist*f.spec.lodSwitchDist;let g=0,m=0;for(let p=0;p<f.placements.length;p++){const y=f.placements[p],w=y.x-r,v=y.z-c,b=w*w+v*v;if(i&&b>1156){const M=w*n+v*a;if(M<-18||Math.abs(w*-a+v*n)>Math.max(0,M)*1.45+30)continue}if(b<=x||y.alwaysHero&&b<=13225){for(let M=0;M<f.lod0Meshes.length;M++)f.lod0Meshes[M].setMatrixAt(g,f.matrices[p]);g++}else{for(let M=0;M<f.lod1Meshes.length;M++)f.lod1Meshes[M].setMatrixAt(m,f.matrices[p]);m++}}for(let p=0;p<f.lod0Meshes.length;p++)f.lod0Meshes[p].count=g,f.lod0Meshes[p].visible=g>0,f.lod0Meshes[p].instanceMatrix.needsUpdate=!0;for(let p=0;p<f.lod1Meshes.length;p++)f.lod1Meshes[p].count=m,f.lod1Meshes[p].visible=m>0,f.lod1Meshes[p].instanceMatrix.needsUpdate=!0}}}update(e=null){const t=this.lighting.csm;if(t&&t.lights&&t.lights.length>0){const o=t.lights[0];this.sharedLightUniforms.uMainLightColor.value.copy(o.color),this.sharedLightUniforms.uMainLightIntensity.value=o.intensity}this._refreshDynamicLOD(!1,e)}}class Kn{constructor(e){this.canvas=e,this.keys=new Set,this.touchMoveX=0,this.touchMoveY=0,this.touchSprint=!1,this.lookDeltaX=0,this.lookDeltaY=0,this.jumpQueued=!1,this.isPointerLocked=!1,this._isMouseDragging=!1,this._lastMouseX=0,this._lastMouseY=0,this.callbacks={toggleView:[],interact:[],bike:[]},this._bindEvents()}on(e,t){this.callbacks[e]&&this.callbacks[e].push(t)}_emit(e){const t=this.callbacks[e];if(t)for(const o of t)o()}_bindEvents(){window.addEventListener("keydown",e=>{const t=e.target&&e.target.tagName;if(t==="INPUT"||t==="TEXTAREA")return;const o=e.code;this.keys.add(o),o==="Space"?(e.preventDefault(),this.jumpQueued=!0):o==="KeyV"&&!e.repeat?this._emit("toggleView"):o==="KeyE"&&!e.repeat?this._emit("interact"):o==="KeyF"&&!e.repeat&&this._emit("bike")}),window.addEventListener("keyup",e=>{this.keys.delete(e.code)}),window.addEventListener("blur",()=>{this.keys.clear(),this._isMouseDragging=!1}),this.canvas.addEventListener("mousedown",e=>{e.button===0&&(this._isMouseDragging=!0,this._lastMouseX=e.clientX,this._lastMouseY=e.clientY)}),this.canvas.addEventListener("click",()=>{if(document.pointerLockElement!==this.canvas&&this.canvas.requestPointerLock)try{const e=this.canvas.requestPointerLock();e&&typeof e.catch=="function"&&e.catch(()=>{})}catch{}}),window.addEventListener("mouseup",()=>{this._isMouseDragging=!1}),window.addEventListener("mousemove",e=>{if(document.pointerLockElement===this.canvas)this.lookDeltaX+=e.movementX*.0022,this.lookDeltaY+=e.movementY*.0022;else if(this._isMouseDragging){const t=e.clientX-this._lastMouseX,o=e.clientY-this._lastMouseY;this._lastMouseX=e.clientX,this._lastMouseY=e.clientY,this.lookDeltaX+=t*.0038,this.lookDeltaY+=o*.0038}}),document.addEventListener("pointerlockchange",()=>{this.isPointerLocked=document.pointerLockElement===this.canvas})}setTouchMove(e,t,o){this.touchMoveX=e,this.touchMoveY=t,this.touchSprint=o}addTouchLook(e,t){this.lookDeltaX+=e,this.lookDeltaY+=t}triggerJump(){this.jumpQueued=!0}triggerToggleView(){this._emit("toggleView")}triggerInteract(){this._emit("interact")}triggerBike(){this._emit("bike")}getMoveInput(){let e=0,t=0;(this.keys.has("KeyW")||this.keys.has("ArrowUp"))&&(t+=1),(this.keys.has("KeyS")||this.keys.has("ArrowDown"))&&(t-=1),(this.keys.has("KeyD")||this.keys.has("ArrowRight"))&&(e+=1),(this.keys.has("KeyA")||this.keys.has("ArrowLeft"))&&(e-=1),e===0&&t===0&&(e=this.touchMoveX,t=this.touchMoveY);const o=Math.hypot(e,t);o>1&&(e/=o,t/=o);const s=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight")||this.touchSprint;return{x:e,y:t,magnitude:Math.min(o,1),sprinting:s}}consumeLookDelta(){const e=this.lookDeltaX,t=this.lookDeltaY;return this.lookDeltaX=0,this.lookDeltaY=0,{dx:e,dy:t}}consumeJump(){const e=this.jumpQueued;return this.jumpQueued=!1,e}}const Zn=1.74;function Qn(u){for(const e of u.tracks)if(/hips\.position$/i.test(e.name)){const t=e.values;if(t.length>=3){const o=t[0],s=t[2];for(let i=0;i<t.length;i+=3)t[i]=o,t[i+2]=s}}return u}class $n{constructor(e,t){this.group=new be,this.group.name="PlayerAvatar",this.lightingSystem=e,this.modelRoot=new be,this.group.add(this.modelRoot),this.mixer=null,this.actions={},this.activeAction=null,this.loaded=!1,this.idlePhase=0,this.bones={},this.restQuats={},this._loadModel(t)}_loadModel(e){new Vt().load("./assets/cc0/models/hiker-opt.glb",o=>{const s=o.scene;s.updateMatrixWorld(!0);const i=new rt().setFromObject(s),n=i.max.y-i.min.y,a=n>1e-4?Zn/n:1;s.scale.multiplyScalar(a),s.rotation.y=Math.PI,s.updateMatrixWorld(!0);const r=new rt().setFromObject(s);s.position.y-=r.min.y,s.traverse(c=>{if(c.isBone&&(this.bones[c.name]=c,this.restQuats[c.name]=c.quaternion.clone()),c.isMesh){c.castShadow=!0,c.receiveShadow=!0,c.frustumCulled=!1;const l=Array.isArray(c.material)?c.material:[c.material];for(const h of l)h&&(typeof h.roughness=="number"&&(h.roughness=Math.max(h.roughness,.58)),h.map&&(h.map.anisotropy=8),this.lightingSystem&&this.lightingSystem.registerMaterial(h))}}),this.modelRoot.add(s),this.mixer=new Yi(s);for(const c of o.animations||[]){const l=Qn(c.clone()),h=l.name.toLowerCase(),d=this.mixer.clipAction(l);d.setLoop(qi,1/0),this.actions[h]=d}this.actions.walk&&(this.actions.walk.enabled=!0,this.actions.walk.setEffectiveWeight(0),this.actions.walk.play()),this.actions.run&&(this.actions.run.enabled=!0,this.actions.run.setEffectiveWeight(0),this.actions.run.play()),this._applyStandingIdlePose(0),this.loaded=!0,e&&e()},void 0,o=>{console.error("Failed to load hiker-opt.glb:",o),e&&e()})}_applyStandingIdlePose(e){const t=(o,s)=>{const i=this.bones[o],n=this.restQuats[o];!i||!n||(i.quaternion.copy(n),i.rotateZ(s*.48),i.rotateX(.06))};t("LeftArm",1),t("RightArm",-1),this.bones.Spine01&&this.restQuats.Spine01&&(this.bones.Spine01.quaternion.copy(this.restQuats.Spine01),this.bones.Spine01.rotateX(e*.018))}setVisible(e){this.group.visible=e}update(e,t,o){if(!this.loaded||!this.mixer)return;this.idlePhase+=e*1.8;const s=Math.sin(this.idlePhase),i=this.actions.walk,n=this.actions.run;if(i&&n){const a=X.clamp((t-.15)/1.4,0,1),r=X.clamp((t-5.6)/3.2,0,1),c=o?a*(1-r):.25,l=o?a*r:0,h=Math.min(1,e*10),d=X.lerp(i.getEffectiveWeight(),c,h),f=X.lerp(n.getEffectiveWeight(),l,h);i.setEffectiveWeight(d),n.setEffectiveWeight(f),i.timeScale=X.clamp(t/3.4,.55,1.55),n.timeScale=X.clamp(t/7.2,.85,1.45),this._applyStandingIdlePose(s),this.mixer.update(e)}}}const Rs=4.2,Jn=8.4,ea=21.5,ta=7.4,sa=1.56,Fs=3.85,ia=1.66,Lt=new P,Ae=new P,Ps=new P,Es=new P;class oa{constructor(e,t,o,s,i){this.scene=e,this.camera=t,this.input=o,this.getHeight=i.getHeight,this.getNormal=i.getNormal,this.boundHalf=i.boundHalf,this.constrainPosition=i.constrainPosition||null,this.resolveCollisions=i.resolveCollisions||null,this.queryWater=i.queryWater||null,this.landmarks=i.landmarks||[],this.hideAvatar=!!i.hideAvatar,this.viewMode=i.initialViewMode||"first",this.position=new P(i.spawn.x,0,i.spawn.z),this.position.y=this.getHeight(this.position.x,this.position.z),this.velocity=new P,this.horizontalSpeed=0,this.yaw=i.spawn.yaw,this.pitch=typeof i.initialPitch=="number"?i.initialPitch:-.02,this.avatarYaw=this.yaw,this.isGrounded=!0,this.coyoteTimer=0,this.jumpBufferTimer=0,this.bobPhase=0,this.currentLandmark=this.landmarks[0]||null,this.hideAvatar?(this.avatar=null,i.onAvatarLoaded&&i.onAvatarLoaded()):(this.avatar=new $n(s,i.onAvatarLoaded),this.avatar.group.position.copy(this.position),this.avatar.group.rotation.y=this.avatarYaw,this.avatar.setVisible(this.viewMode==="third"),this.scene.add(this.avatar.group)),this.smoothCamPos=new P,this._snapCamera()}toggleViewMode(){return this.hideAvatar?(this.viewMode="first","first_locked"):(this.viewMode=this.viewMode==="third"?"first":"third",this.avatar&&this.avatar.setVisible(this.viewMode==="third"),this.viewMode)}teleportTo(e,t,o=null){this.position.set(e,this.getHeight(e,t)+.03,t),this.velocity.set(0,0,0),this.isGrounded=!0,o!==null&&(this.yaw=o,this.avatarYaw=o),this.avatar&&(this.avatar.group.position.copy(this.position),this.avatar.group.rotation.y=this.avatarYaw),this._snapCamera()}lookAtDirection(e){this.yaw=Math.atan2(-e.x,-e.z),this.pitch=B(Math.asin(B(e.y,-1,1)),-1.18,1.22),this.avatarYaw=this.yaw,this.avatar&&(this.avatar.group.rotation.y=this.avatarYaw),this._snapCamera()}_snapCamera(){const e=this._computeCameraTarget(Ps),t=this._computeDesiredCameraPos(e,Es);this.smoothCamPos.copy(t),this.camera.position.copy(t),this.viewMode==="first"?(this.camera.rotation.order="YXZ",this.camera.rotation.y=this.yaw,this.camera.rotation.x=this.pitch,this.camera.rotation.z=0):this.camera.lookAt(e)}_computeCameraTarget(e){if(this.viewMode==="first"){const t=this.isGrounded&&this.horizontalSpeed>.3?Math.sin(this.bobPhase)*.028*Math.min(this.horizontalSpeed/Rs,1.3):0;e.set(this.position.x,this.position.y+sa+t,this.position.z)}else e.set(this.position.x,this.position.y+ia,this.position.z);return e}_computeDesiredCameraPos(e,t){if(this.viewMode==="first")return t.copy(e),t;const o=Math.cos(this.pitch),s=Math.sin(this.pitch),i=Math.sin(this.yaw)*o,n=-s,a=Math.cos(this.yaw)*o;let r=Fs;const c=6;for(let h=1;h<=c;h++){const d=h/c*Fs,f=e.x+i*d,x=e.y+n*d,g=e.z+a*d,m=this.getHeight(f,g)+.45;x<m&&(r=Math.min(r,Math.max(1.35,d*.92)))}t.set(e.x+i*r,e.y+n*r,e.z+a*r);const l=this.getHeight(t.x,t.z)+.52;return t.y<l&&(t.y=l),t}update(e){const{dx:t,dy:o}=this.input.consumeLookDelta();this.yaw-=t,this.pitch=B(this.pitch-o,-1.18,1.22);const s=this.input.getMoveInput(),i=-Math.sin(this.yaw),n=-Math.cos(this.yaw),a=Math.cos(this.yaw),r=-Math.sin(this.yaw);Ae.set(i*s.y+a*s.x,0,n*s.y+r*s.x);const c=Ae.length();c>.001&&Ae.divideScalar(c);const h=(s.sprinting?Jn:Rs)*Math.min(c,1);let d=1;if(c>.05&&this.isGrounded){this.getNormal(this.position.x,this.position.z,Lt);const b=-(Lt.x*Ae.x+Lt.z*Ae.z);b>.15&&(d=B(1-(b-.15)*.72,.42,1))}let f=1;if(this.queryWater){const b=this.queryWater(this.position.x,this.position.z);b&&b.inWater&&(f=B(1-b.depth*.42,.76,.96))}const x=Ae.x*h*d*f,g=Ae.z*h*d*f,m=this.isGrounded?11.5:4.2,p=Math.min(1,e*m);this.velocity.x=X.lerp(this.velocity.x,x,p),this.velocity.z=X.lerp(this.velocity.z,g,p),this.input.consumeJump()?this.jumpBufferTimer=.14:this.jumpBufferTimer=Math.max(0,this.jumpBufferTimer-e),this.isGrounded?this.coyoteTimer=.14:this.coyoteTimer=Math.max(0,this.coyoteTimer-e),this.jumpBufferTimer>0&&this.coyoteTimer>0&&(this.velocity.y=ta,this.isGrounded=!1,this.coyoteTimer=0,this.jumpBufferTimer=0),this.velocity.y-=ea*e,this.position.x+=this.velocity.x*e,this.position.z+=this.velocity.z*e,this.position.y+=this.velocity.y*e,this.constrainPosition?this.constrainPosition(this.position):(this.position.x=B(this.position.x,-this.boundHalf,this.boundHalf),this.position.z=B(this.position.z,-this.boundHalf,this.boundHalf)),this.resolveCollisions&&this.resolveCollisions(this.position,this.velocity);const y=this.getHeight(this.position.x,this.position.z);if(this.position.y<=y+.02?(this.position.y=y,this.velocity.y=Math.max(0,this.velocity.y),this.isGrounded=!0):this.isGrounded&&this.position.y-y<.45&&this.velocity.y<=0?(this.position.y=y,this.velocity.y=0,this.isGrounded=!0):this.isGrounded=!1,this.horizontalSpeed=Math.hypot(this.velocity.x,this.velocity.z),this.horizontalSpeed>.25&&this.isGrounded&&(this.bobPhase+=e*(6+this.horizontalSpeed*.45)),this.avatar){if(this.horizontalSpeed>.25){let _=Math.atan2(-this.velocity.x,-this.velocity.z)-this.avatarYaw;for(;_>Math.PI;)_-=Math.PI*2;for(;_<-Math.PI;)_+=Math.PI*2;this.avatarYaw+=_*Math.min(1,e*11)}else this.viewMode==="first"&&(this.avatarYaw=this.yaw);this.avatar.group.position.copy(this.position),this.avatar.group.rotation.y=this.avatarYaw,this.avatar.update(e,this.horizontalSpeed,this.isGrounded)}const w=this._computeCameraTarget(Ps);if(this.viewMode==="first")this.camera.position.copy(w),this.camera.rotation.order="YXZ",this.camera.rotation.y=this.yaw,this.camera.rotation.x=this.pitch,this.camera.rotation.z=0;else{const b=this._computeDesiredCameraPos(w,Es);this.smoothCamPos.lerp(b,Math.min(1,e*14)),this.camera.position.copy(this.smoothCamPos),this.camera.lookAt(w)}const v=s.sprinting&&this.horizontalSpeed>5.5?61:56;Math.abs(this.camera.fov-v)>.05&&(this.camera.fov=X.lerp(this.camera.fov,v,Math.min(1,e*6)),this.camera.updateProjectionMatrix()),this._updateNearestLandmark()}_updateNearestLandmark(){let e=null,t=1/0;for(let o=0;o<this.landmarks.length;o++){const s=this.landmarks[o],i=Math.hypot(this.position.x-s.x,this.position.z-s.z);i<t&&(t=i,e=s)}this.currentLandmark=e}}class na{constructor(e,t){this.root=e,this.input=t,this.visible=js(),this.joyTouchId=null,this.joyOriginX=0,this.joyOriginY=0,this.joyMaxRadius=54,this.lookTouchId=null,this.lastLookX=0,this.lastLookY=0,this._buildDOM(),this._bindEvents(),this.setVisible(this.visible)}_buildDOM(){this.root.innerHTML=`
      <div class="touch-layer" id="touch-layer">
        <div class="touch-move-zone" id="touch-move-zone">
          <div class="joy-base" id="joy-base">
            <div class="joy-knob" id="joy-knob"></div>
            <div class="joy-sprint-ring" id="joy-sprint-ring"></div>
          </div>
        </div>
        <div class="touch-look-zone" id="touch-look-zone"></div>
        <div class="touch-actions" id="touch-actions">
          <button class="t-btn t-btn-sm t-btn-view" id="t-btn-view" aria-label="切换视角">
            <span class="t-icon">◎</span>
            <span class="t-label">视角</span>
          </button>
          <button class="t-btn t-btn-sm t-btn-interact" id="t-btn-interact" aria-label="互动">
            <span class="t-icon">✦</span>
            <span class="t-label">互动</span>
          </button>
          <button class="t-btn t-btn-sm t-btn-bike" id="t-btn-bike" aria-label="上下车">
            <span class="t-icon">🚲</span>
            <span class="t-label">单车</span>
          </button>
          <button class="t-btn t-btn-lg t-btn-jump" id="t-btn-jump" aria-label="跳跃">
            <span class="t-icon">↑</span>
            <span class="t-label">跳跃</span>
          </button>
        </div>
      </div>
    `,this.layer=this.root.querySelector("#touch-layer"),this.moveZone=this.root.querySelector("#touch-move-zone"),this.lookZone=this.root.querySelector("#touch-look-zone"),this.joyBase=this.root.querySelector("#joy-base"),this.joyKnob=this.root.querySelector("#joy-knob"),this.joySprintRing=this.root.querySelector("#joy-sprint-ring")}_bindEvents(){this.moveZone.addEventListener("touchstart",s=>{if(this.joyTouchId!==null)return;const i=s.changedTouches[0];if(!i)return;s.preventDefault(),this.joyTouchId=i.identifier;const n=this.moveZone.getBoundingClientRect();this.joyOriginX=i.clientX,this.joyOriginY=i.clientY;const a=Math.max(66,Math.min(n.width-66,i.clientX-n.left)),r=Math.max(66,Math.min(n.height-66,i.clientY-n.top));this.joyOriginX=n.left+a,this.joyOriginY=n.top+r,this.joyBase.style.left=`${a}px`,this.joyBase.style.top=`${r}px`,this.joyBase.style.bottom="auto",this.joyBase.classList.add("active"),this._updateJoystick(i.clientX,i.clientY)},{passive:!1}),this.moveZone.addEventListener("touchmove",s=>{if(this.joyTouchId!==null)for(let i=0;i<s.changedTouches.length;i++){const n=s.changedTouches[i];if(n.identifier===this.joyTouchId){s.preventDefault(),this._updateJoystick(n.clientX,n.clientY);break}}},{passive:!1});const e=s=>{if(this.joyTouchId!==null){for(let i=0;i<s.changedTouches.length;i++)if(s.changedTouches[i].identifier===this.joyTouchId){this.joyTouchId=null,this.joyKnob.style.transform="translate(-50%, -50%)",this.joyBase.classList.remove("active","sprinting"),this.input.setTouchMove(0,0,!1);break}}};this.moveZone.addEventListener("touchend",e),this.moveZone.addEventListener("touchcancel",e),this.lookZone.addEventListener("touchstart",s=>{if(this.lookTouchId!==null)return;const i=s.changedTouches[0];i&&(s.preventDefault(),this.lookTouchId=i.identifier,this.lastLookX=i.clientX,this.lastLookY=i.clientY)},{passive:!1}),this.lookZone.addEventListener("touchmove",s=>{if(this.lookTouchId!==null)for(let i=0;i<s.changedTouches.length;i++){const n=s.changedTouches[i];if(n.identifier===this.lookTouchId){s.preventDefault();const a=n.clientX-this.lastLookX,r=n.clientY-this.lastLookY;this.lastLookX=n.clientX,this.lastLookY=n.clientY,this.input.addTouchLook(a*.0052,r*.0044);break}}},{passive:!1});const t=s=>{if(this.lookTouchId!==null){for(let i=0;i<s.changedTouches.length;i++)if(s.changedTouches[i].identifier===this.lookTouchId){this.lookTouchId=null;break}}};this.lookZone.addEventListener("touchend",t),this.lookZone.addEventListener("touchcancel",t);const o=(s,i)=>{const n=this.root.querySelector(s);let a=!1;n.addEventListener("touchstart",c=>{c.preventDefault(),c.stopPropagation(),a=!0,n.classList.add("pressed"),i()},{passive:!1});const r=()=>n.classList.remove("pressed");n.addEventListener("touchend",r),n.addEventListener("touchcancel",r),n.addEventListener("click",c=>{if(c.stopPropagation(),a){a=!1;return}i()})};o("#t-btn-jump",()=>this.input.triggerJump()),o("#t-btn-view",()=>this.input.triggerToggleView()),o("#t-btn-interact",()=>this.input.triggerInteract()),o("#t-btn-bike",()=>this.input.triggerBike())}_updateJoystick(e,t){let o=e-this.joyOriginX,s=t-this.joyOriginY;const i=Math.hypot(o,s),n=this.joyMaxRadius;i>n&&(o=o/i*n,s=s/i*n),this.joyKnob.style.transform=`translate(calc(-50% + ${o}px), calc(-50% + ${s}px))`;const a=o/n,r=-s/n,l=Math.min(i/n,1)>.84&&r>.35;this.joyBase.classList.toggle("sprinting",l),this.input.setTouchMove(a,r,l)}setVisible(e){this.visible=e,this.layer.classList.toggle("hidden",!e),e||(this.joyTouchId=null,this.lookTouchId=null,this.input.setTouchMove(0,0,!1))}}const aa=[{label:"1×",value:1},{label:"10×",value:10},{label:"60×",value:60},{label:"300×",value:300}];class ra{constructor(e,{engine:t,timeSystem:o,player:s,touchControls:i,spots:n,onTeleport:a,postProcessing:r,lightingSystem:c,skySystem:l}){this.root=e,this.engine=t,this.timeSystem=o,this.player=s,this.touchControls=i,this.spots=n||Ht,this.onTeleport=a||null,this.postProcessing=r||null,this.lightingSystem=c||null,this.skySystem=l||null,this.debugToggles={post:!0,shadows:!0,clouds:!0,dynamicRes:!0},this.panelOpen=!1,this.cleanMode=!1,this.toastTimer=null,this._isMoonButton=!1,this._buildDOM(),this._bindEvents(),this._syncUI(),this._syncCelestialButton(!0);const h=js()?"左摇杆漫步 · 右侧滑动转视角 · 走进稻田可拨开稻穗":"点击画面锁定鼠标 · WASD 漫步 · Shift 疾跑 · 空格跳跃 · V 切换视角";this.showToast(h,5200)}_buildDOM(){const e=to.map(i=>`<button class="chip" data-time-preset="${i.hour}">${i.label}</button>`).join(""),t=aa.map(i=>`<button class="chip ${i.value===1?"active":""}" data-speed="${i.value}">${i.label}</button>`).join(""),o=["quality","smooth"].map(i=>`<button class="chip" data-quality="${i}">${we[i].label}</button>`).join(""),s=this.spots.map(i=>`<button class="chip" data-tp-x="${i.x}" data-tp-z="${i.z}" data-tp-yaw="${i.yaw??.08}" data-tp-name="${i.name}">${i.name}</button>`).join("");this.root.innerHTML=`
      <div class="hud-top-left" id="hud-status">
        <div class="hud-pill">
          <span class="hud-time" id="hud-time">17:33</span>
          <span class="hud-sep">·</span>
          <span class="hud-phase" id="hud-phase">金落</span>
          <span class="hud-sep">·</span>
          <span class="hud-place" id="hud-place">稻田泥路</span>
        </div>
        <div class="hud-sub-pill">
          <span id="hud-alt">海拔 11m</span>
          <span class="hud-sep">·</span>
          <span id="hud-mode-tag">画质</span>
          <span class="hud-sep">·</span>
          <span id="hud-fps">-- FPS</span>
        </div>
      </div>

      <div class="hud-top-right">
        <button class="pill-btn" id="btn-look-celestial" title="看向太阳" aria-label="看向太阳">
          <span class="pill-btn-icon" id="celestial-icon">☀</span>
          <span id="celestial-label">看向太阳</span>
        </button>
        <button class="icon-btn" id="btn-panel" title="时间与画质设置" aria-label="设置">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <circle cx="12" cy="12" r="4"/>
            <path d="M12 2v2.2M12 19.8V22M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2 12h2.2M19.8 12H22M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/>
          </svg>
        </button>
        <button class="icon-btn" id="btn-clean" title="纯净观景" aria-label="纯净观景">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/>
            <circle cx="12" cy="12" r="2.8"/>
          </svg>
        </button>
        <button class="icon-btn" id="btn-fullscreen" title="全屏" aria-label="全屏">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>
          </svg>
        </button>
      </div>

      <aside class="settings-panel hidden" id="settings-panel">
        <div class="panel-header">
          <span>天色与画面</span>
          <button class="close-btn" id="btn-close-panel" aria-label="关闭">✕</button>
        </div>

        <div class="panel-section">
          <div class="section-label">
            <span>昼夜时刻</span>
            <span class="section-value" id="panel-time-readout">17:33</span>
          </div>
          <input type="range" class="time-slider" id="time-slider" min="0" max="24" step="0.05" value="17.55" />
          <div class="chip-row">${e}</div>
          <button class="chip chip-full" id="btn-panel-look-celestial">☀ 视角转向太阳</button>
        </div>

        <div class="panel-section">
          <div class="section-label">
            <span>时间流速</span>
            <button class="mini-link" id="btn-pause-time">暂停</button>
          </div>
          <div class="chip-row">${t}</div>
        </div>

        <div class="panel-section">
          <div class="section-label">
            <span>性能模式</span>
            <span class="section-value" id="panel-quality-desc">画质模式</span>
          </div>
          <div class="chip-row chip-row-2">${o}</div>
        </div>

        <div class="panel-section">
          <div class="section-label">
            <span>排错开关（逐项关闭排查闪黑）</span>
          </div>
          <div class="chip-row chip-row-2">
            <button class="chip active" id="btn-dbg-post">后处理：开</button>
            <button class="chip active" id="btn-dbg-shadows">阴影：开</button>
            <button class="chip active" id="btn-dbg-clouds">体积云：开</button>
            <button class="chip active" id="btn-dbg-dynres">动态分辨率：开</button>
          </div>
        </div>

        <div class="panel-section">
          <div class="section-label">
            <span>传送景点</span>
          </div>
          <div class="chip-row">${s}</div>
        </div>

        <div class="panel-section panel-row">
          <span class="section-label-inline">触屏按键</span>
          <button class="chip" id="btn-toggle-touch">自动</button>
        </div>
      </aside>

      <div class="hud-toast" id="hud-toast"></div>
    `,this.elTime=this.root.querySelector("#hud-time"),this.elPhase=this.root.querySelector("#hud-phase"),this.elPlace=this.root.querySelector("#hud-place"),this.elAlt=this.root.querySelector("#hud-alt"),this.elModeTag=this.root.querySelector("#hud-mode-tag"),this.elFps=this.root.querySelector("#hud-fps"),this.elStatus=this.root.querySelector("#hud-status"),this.elPanel=this.root.querySelector("#settings-panel"),this.elSlider=this.root.querySelector("#time-slider"),this.elTimeReadout=this.root.querySelector("#panel-time-readout"),this.elQualityDesc=this.root.querySelector("#panel-quality-desc"),this.elPauseBtn=this.root.querySelector("#btn-pause-time"),this.elTouchBtn=this.root.querySelector("#btn-toggle-touch"),this.elToast=this.root.querySelector("#hud-toast"),this.elCelestialBtn=this.root.querySelector("#btn-look-celestial"),this.elCelestialIcon=this.root.querySelector("#celestial-icon"),this.elCelestialLabel=this.root.querySelector("#celestial-label"),this.elPanelCelestialBtn=this.root.querySelector("#btn-panel-look-celestial"),this.elDbgPost=this.root.querySelector("#btn-dbg-post"),this.elDbgShadows=this.root.querySelector("#btn-dbg-shadows"),this.elDbgClouds=this.root.querySelector("#btn-dbg-clouds"),this.elDbgDynRes=this.root.querySelector("#btn-dbg-dynres")}_isNightLookMode(){return this.timeSystem.nightFactor>.5||this.timeSystem.sunDir.y<-.04}_syncCelestialButton(e=!1){const t=this._isNightLookMode();!e&&t===this._isMoonButton||(this._isMoonButton=t,t?(this.elCelestialIcon.textContent="☾",this.elCelestialLabel.textContent="看向月亮",this.elCelestialBtn.title="看向月亮",this.elCelestialBtn.setAttribute("aria-label","看向月亮"),this.elCelestialBtn.classList.add("moon-mode"),this.elPanelCelestialBtn.textContent="☾ 视角转向月亮"):(this.elCelestialIcon.textContent="☀",this.elCelestialLabel.textContent="看向太阳",this.elCelestialBtn.title="看向太阳",this.elCelestialBtn.setAttribute("aria-label","看向太阳"),this.elCelestialBtn.classList.remove("moon-mode"),this.elPanelCelestialBtn.textContent="☀ 视角转向太阳"))}_bindEvents(){const e=o=>o.stopPropagation();this.elPanel.addEventListener("touchstart",e,{passive:!0}),this.elPanel.addEventListener("mousedown",e);const t=o=>{if(o.stopPropagation(),this._isNightLookMode()){const n=this.timeSystem.moonDir,a=Math.asin(Math.max(-1,Math.min(1,n.y)))*180/Math.PI;n.y>=-.02?(this.player.lookAtDirection(n),this.showToast(`已看向月亮（当前仰角 ${a.toFixed(1)}°）`,2e3)):(this.player.lookAtDirection({x:n.x,y:.08,z:n.z}),this.showToast("月亮正从地平线升起",2e3));return}const s=this.timeSystem.sunDir,i=this.timeSystem.sunAltitudeDeg;s.y>=-.04?(this.player.lookAtDirection(s),this.showToast(`已看向太阳（当前仰角 ${i.toFixed(1)}°）`,2e3)):(this.player.lookAtDirection({x:s.x,y:.04,z:s.z}),this.showToast(`太阳在地平线以下（仰角 ${i.toFixed(1)}°）`,2200))};this.elCelestialBtn.addEventListener("click",t),this.elPanelCelestialBtn.addEventListener("click",t),this.root.querySelector("#btn-panel").addEventListener("click",o=>{o.stopPropagation(),this.panelOpen=!this.panelOpen,this.elPanel.classList.toggle("hidden",!this.panelOpen),this.panelOpen&&document.pointerLockElement&&document.exitPointerLock?.()}),this.root.querySelector("#btn-close-panel").addEventListener("click",o=>{o.stopPropagation(),this.panelOpen=!1,this.elPanel.classList.add("hidden")}),this.root.querySelector("#btn-clean").addEventListener("click",o=>{o.stopPropagation(),this.cleanMode=!this.cleanMode,this.elStatus.classList.toggle("hidden",this.cleanMode),this.cleanMode&&(this.panelOpen=!1,this.elPanel.classList.add("hidden"),this.showToast("已进入纯净观景模式，再次点击眼睛图标恢复",2200))}),this.root.querySelector("#btn-fullscreen").addEventListener("click",o=>{o.stopPropagation();const s=document,i=s.documentElement;!s.fullscreenElement&&!s.webkitFullscreenElement?i.requestFullscreen?i.requestFullscreen().catch(()=>{}):i.webkitRequestFullscreen&&i.webkitRequestFullscreen():s.exitFullscreen?s.exitFullscreen().catch(()=>{}):s.webkitExitFullscreen&&s.webkitExitFullscreen()}),this.elSlider.addEventListener("input",o=>{const s=parseFloat(o.target.value);this.timeSystem.setTimeOfDay(s),this.elTimeReadout.textContent=this.timeSystem.getFormattedTime(),this._syncCelestialButton()}),this.root.querySelectorAll("[data-time-preset]").forEach(o=>{o.addEventListener("click",()=>{const s=parseFloat(o.dataset.timePreset);this.timeSystem.setTimeOfDay(s),this.elSlider.value=String(s),this._syncCelestialButton(),this.showToast(`已切换至 ${o.textContent} (${this.timeSystem.getFormattedTime()})`,1800)})}),this.root.querySelectorAll("[data-speed]").forEach(o=>{o.addEventListener("click",()=>{const s=parseFloat(o.dataset.speed);this.timeSystem.setTimeScale(s),this.root.querySelectorAll("[data-speed]").forEach(i=>i.classList.remove("active")),o.classList.add("active"),this.showToast(`时间流速 ${o.textContent}`,1500)})}),this.elPauseBtn.addEventListener("click",()=>{const o=this.timeSystem.togglePause();this.elPauseBtn.textContent=o?"恢复流动":"暂停"}),this.root.querySelectorAll("[data-quality]").forEach(o=>{o.addEventListener("click",()=>{const s=o.dataset.quality;this.engine.setQuality(s),this._syncUI(),this.showToast(`已切换至 ${we[s].label}`,2e3)})}),this.root.querySelectorAll("[data-tp-x]").forEach(o=>{o.addEventListener("click",()=>{const s=parseFloat(o.dataset.tpX),i=parseFloat(o.dataset.tpZ),n=parseFloat(o.dataset.tpYaw??"0.08"),a=o.dataset.tpName;this.player.teleportTo(s,i,n),this.onTeleport&&this.onTeleport(s,i),this.showToast(`已前往 ${a}`,1800)})}),this.elTouchBtn.addEventListener("click",()=>{const o=!this.touchControls.visible;this.touchControls.setVisible(o),this._syncUI()}),this.elDbgPost&&this.elDbgPost.addEventListener("click",()=>{this.debugToggles.post=!this.debugToggles.post,this.postProcessing&&this.postProcessing.setUserEnabled(this.debugToggles.post),this._syncUI(),this.showToast(`后处理：${this.debugToggles.post?"开":"关"}`,1400)}),this.elDbgShadows&&this.elDbgShadows.addEventListener("click",()=>{this.debugToggles.shadows=!this.debugToggles.shadows,this.engine.renderer.shadowMap.enabled=this.debugToggles.shadows,this.engine.renderer.shadowMap.needsUpdate=!0,this.lightingSystem&&this.lightingSystem.setShadowsEnabled(this.debugToggles.shadows),this._syncUI(),this.showToast(`阴影：${this.debugToggles.shadows?"开":"关"}`,1400)}),this.elDbgClouds&&this.elDbgClouds.addEventListener("click",()=>{this.debugToggles.clouds=!this.debugToggles.clouds,this.skySystem&&this.skySystem.setCloudsEnabled(this.debugToggles.clouds),this._syncUI(),this.showToast(`体积云：${this.debugToggles.clouds?"开":"关"}`,1400)}),this.elDbgDynRes&&this.elDbgDynRes.addEventListener("click",()=>{this.debugToggles.dynamicRes=!this.debugToggles.dynamicRes,this.engine.setDynamicResEnabled(this.debugToggles.dynamicRes),this._syncUI(),this.showToast(this.debugToggles.dynamicRes?"动态分辨率/自适应尺寸：开":"已锁定 1× 分辨率并停用窗口重设",1600)})}_syncUI(){const e=this.engine.qualityId,t=we[e];this.root.querySelectorAll("[data-quality]").forEach(o=>{o.classList.toggle("active",o.dataset.quality===e)}),this.elQualityDesc.textContent=t.label,this.elModeTag.textContent=t.shortLabel,this.elTouchBtn.textContent=this.touchControls.visible?"已开启":"已隐藏",this.elDbgPost&&(this.elDbgPost.textContent=`后处理：${this.debugToggles.post?"开":"关"}`,this.elDbgPost.classList.toggle("active",this.debugToggles.post)),this.elDbgShadows&&(this.elDbgShadows.textContent=`阴影：${this.debugToggles.shadows?"开":"关"}`,this.elDbgShadows.classList.toggle("active",this.debugToggles.shadows)),this.elDbgClouds&&(this.elDbgClouds.textContent=`体积云：${this.debugToggles.clouds?"开":"关"}`,this.elDbgClouds.classList.toggle("active",this.debugToggles.clouds)),this.elDbgDynRes&&(this.elDbgDynRes.textContent=`动态分辨率：${this.debugToggles.dynamicRes?"开":"关"}`,this.elDbgDynRes.classList.toggle("active",this.debugToggles.dynamicRes))}showToast(e,t=2400){this.elToast.textContent=e,this.elToast.classList.add("visible"),this.toastTimer&&clearTimeout(this.toastTimer),this.toastTimer=setTimeout(()=>{this.elToast.classList.remove("visible")},t)}update(){const e=this.timeSystem.getFormattedTime();this.elTime.textContent=e,this.elPhase.textContent=this.timeSystem.getPhaseLabel(),this.elPlace.textContent=this.player.currentLandmark?this.player.currentLandmark.name:"原野",this.elAlt.textContent=`海拔 ${Math.round(this.player.position.y)}m`,this.elFps.textContent=this.engine.fps>0?`${this.engine.fps} FPS`:"-- FPS",this._syncCelestialButton(),this.panelOpen&&(this.elTimeReadout.textContent=e,document.activeElement!==this.elSlider&&(this.elSlider.value=this.timeSystem.timeOfDay.toFixed(2)))}}function qe(u,e){const t=document.getElementById("loading-fill"),o=document.getElementById("loading-status");t&&(t.style.width=`${u}%`),o&&e&&(o.textContent=e)}function la(){const u=new URLSearchParams(window.location.search),e=(t,o)=>{const s=u.get(t);if(s===null||s==="")return o;const i=Number(s);return Number.isFinite(i)?i:o};return{stillMode:u.get("still")==="1",cleanHud:u.get("clean")==="1",hour:e("hour",10.8),mode:u.get("mode")||null,x:e("x",null),z:e("z",null),yaw:e("yaw",null),pitch:e("pitch",null)}}function ca(){const u=la(),e=document.getElementById("game-canvas"),t=document.getElementById("hud-root"),o=document.getElementById("touch-root"),s=document.getElementById("loading-overlay");u.cleanHud&&(t&&(t.style.display="none"),o&&(o.style.display="none"));let i=!1,n=!1;Ki.onLoad=()=>{i=!0},qe(20,"初始化写实光影与物理天穹…");const a=new Ji(e,{stillMode:u.stillMode,initialQualityId:u.mode}),r=new so(u.hour);u.stillMode&&(r.timeScale=0);const c=new no(a.scene,a.quality),l=new zo(a.scene,a.camera,a.quality),h=new Ko(a.renderer,a.scene,a.camera,a.quality);qe(48,"构建 600 米旷野地形、150 米山峰与石板台阶…");const d=new Zo;new sn(a.scene,l);let f=!1,x=!1;const g=()=>{x||!n||!f||(x=!0,qe(100,"准备就绪"),u.stillMode?s&&(s.style.display="none"):setTimeout(()=>{s&&s.classList.add("fade-out")},150))},m=()=>{x||(x=!0,qe(100,"准备就绪"),u.stillMode?s&&(s.style.display="none"):s&&s.classList.add("fade-out"))},p=new jn(a.scene,l,d,a.quality,()=>{f=!0,g()});qe(76,"加载 Poly Haven CC0 写实大树与山林…");const y=new qn(a.scene,l,d,()=>{n=!0,g()});setTimeout(m,5500);const w={x:u.x!==null?u.x:St.x,z:u.z!==null?u.z:St.z,yaw:u.yaw!==null?u.yaw:St.yaw},v=new Kn(e),b=new oa(a.scene,a.camera,v,l,{getHeight:Z,getNormal:at,boundHalf:Ke,constrainPosition:Jo,resolveCollisions:(D,L)=>y.resolveTrunkCollisions(D,L),spawn:w,landmarks:Ht,initialViewMode:"first",initialPitch:u.pitch!==null?u.pitch:.025,hideAvatar:!0}),_=new na(o,v),M=new ra(t,{engine:a,timeSystem:r,player:b,touchControls:_,spots:Ht,postProcessing:h,lightingSystem:l,skySystem:c});v.on("toggleView",()=>{const D=b.toggleViewMode();D==="first_locked"?M.showToast("当前聚焦第一人称漫游画面，人物暂隐藏",1800):M.showToast(D==="first"?"第一人称视角":"第三人称视角",1500)}),v.on("interact",()=>{M.showToast("沿泥路接石板台阶可一路漫步登顶 150 米山峰",2200)}),v.on("bike",()=>{M.showToast("画面确认达标后再接入后续玩法",2e3)}),a.addResizeListener(()=>{l.onResize(),h.onResize()}),a.addQualityListener(D=>{c.setQuality(D),l.setQuality(D),p.setQuality(D),h.setQuality(D)}),r.update(0),d.update(0,b.position,0),l.update(r,a.renderer),c.update(r,a.camera.position),p.update(),y.update(a.camera),window.__QINGYE_PERF__=()=>{const D=a.renderer.getContext();let L="";try{const C=D.getExtension("WEBGL_debug_renderer_info");C&&(L=String(D.getParameter(C.UNMASKED_RENDERER_WEBGL)||""))}catch{L=""}return{fps:a.fps,frameTimeMs:Number(a.frameTimeMs.toFixed(2)),qualityId:a.qualityId,triangles:a.renderer.info.render.triangles,calls:a.renderer.info.render.calls,riceReady:p.isReady,treesReady:y.isReady,panicleStats:{...p.stats},gpu:L}};let T=0;a.start(D=>{r.update(D),b.update(D),d.update(D,b.position,b.horizontalSpeed),l.update(r,a.renderer),c.update(r,a.camera.position),p.update(),y.update(a.camera),h.render(r),M.update();const L=performance.now();L-T>500&&(T=L,document.body.dataset.perfJson=JSON.stringify(window.__QINGYE_PERF__()))},{isAssetsReady:()=>n&&i&&p.isReady,onStillComplete:()=>{m(),document.body.dataset.perfJson=JSON.stringify(window.__QINGYE_PERF__()),document.body.dataset.stillReady="1",window.__QINGYE_STILL_READY__=!0}})}ca();
