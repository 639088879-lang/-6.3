import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { LAKE, POOL, aboveCave, poolZ, mouthZ, mouthX, lakeMargin, riverAt } from './hydrology.js?v=20270102-21';
import { waterDepth } from './water-contact.js?v=20270102-21';
import { waterMaterial, waterSheets } from './water-surface.js?v=20270102-21';
import { landmarks } from './river-landmarks.js?v=20270102-21';
import { BankLife } from './bank-life.js?v=20270102-21';
import { shafts } from './cave-light.js?v=20270102-21';
import { plankBridge } from './irrigation.js?v=20270102-21';
import { waterfall } from './waterfall.js?v=20270102-21';

function reflectorHeight({x,z}) {
  if (aboveCave(x,z)) return null;
  if (z<=mouthZ && Math.hypot(x-mouthX,z-poolZ)<24) return POOL;
  const river=riverAt(x,z);
  if (river && river.d<22) return river.y;
  return lakeMargin(x,z)>-100 ? LAKE : null;
}

// Mirror the eye, forward and up vectors. Move the near clip plane onto
// the water in eye space to keep the submerged bed out of the reflection.
export function mirrorView(source,target,y) {
  source.updateMatrixWorld();
  const p=target.position.copy(source.position);
  p.y=2*y-p.y;
  const look=source.getWorldDirection(new T.V());
  look.y*=-1;
  target.up.set(0,1,0).applyQuaternion(source.quaternion);
  target.up.y*=-1;
  target.lookAt(look.add(p));
  target.updateMatrixWorld();
  const e=target.projectionMatrix.copy(source.projectionMatrix).elements;
  const plane=new T.z(0,1,0,-y+.018).applyMatrix4(target.matrixWorld.clone().transpose());
  const corner=new T.z(Math.sign(plane.x)/e[0],Math.sign(plane.y)/e[5],-1,(1+e[10])/e[14]);
  const dot=plane.dot(corner);
  if (dot<.001) return false;
  plane.multiplyScalar(2/dot);
  e[2]=plane.x; e[6]=plane.y; e[10]=plane.z+1; e[14]=plane.w;
  target.projectionMatrixInverse.copy(target.projectionMatrix).invert();
  return true;
}

export class Watershed {
  constructor(root,{maps,breeze},season) {
    this.group=new T.G();
    this.group.name='Watershed';
    root.add(this.group);
    const uniform=value=>({value});
    this.uniforms={
      seconds:breeze,snow:season.snow,sunRay:uniform(new T.V()),irradiance:uniform(new T.V()),
      reflection:uniform(null),mirrorVP:uniform(new T.e()),useMirror:uniform(0),mirrorLevel:uniform(0),
      wader:uniform(new T.z()),sceneColor:uniform(null),resolution:uniform(new T.i()),refraction:uniform(0),
    };
    const material=waterMaterial(this.uniforms);
    this.sheets=waterSheets(this.group,material);
    landmarks(this.group,maps,season);
    plankBridge(this.group);
    this.ecology=new BankLife(this.group,maps,season,breeze);
    this.effects=new T.G();
    this.group.add(this.effects);
    waterfall(this.effects,this.uniforms);
    shafts(this.effects,this.uniforms);
    for (const obj of this.group.children) if (!obj.material?.transparent) obj.layers.enable(1);
    this.details=this.group.children.filter(o=>o.material && !o.material.transparent && !o.isInstancedMesh);
    this.mirror=new T.b();
    this.mirror.layers.set(1);
    this.frame=0;
    // Read the opaque colour once, only if a wet mesh passes frustum culling.
    for (const mesh of this.sheets) mesh.onBeforeRender=renderer=>{
      if (!this.capture || renderer.getRenderTarget()) return;
      this.capture=false;
      this.copyBottom(renderer);
    };
  }

  copyBottom(renderer) {
    const u=this.uniforms;
    const {x,y}=renderer.getDrawingBufferSize(u.resolution.value);
    if (!this.bottom || this.bottom.image.width!==x || this.bottom.image.height!==y) {
      this.bottom?.dispose();
      // The vendored bundle exports Texture but omits FramebufferTexture.
      const t=this.bottom=new T.aw({width:x,height:y});
      t.isFramebufferTexture=true;
      t.minFilter=t.magFilter;
      t.generateMipmaps=false;
      t.flipY=false;
      t.needsUpdate=true;
      u.sceneColor.value=t;
    }
    renderer.copyFramebufferToTexture(this.bottom);
    u.refraction.value=1;
  }

  reflect(renderer,scene,camera,level) {
    const u=this.uniforms;
    if (!mirrorView(camera,this.mirror,level)) return;
    if (!this.target) this.target=new T.l(512,320);
    const old=renderer.getRenderTarget(),shadows=renderer.shadowMap;
    const update=shadows.autoUpdate;
    try {
      // A mirror draw uses the opaque layer. The main pass owns all
      // shadow updates and the shoreline never samples its own reflection.
      shadows.autoUpdate=false;
      renderer.setRenderTarget(this.target);
      renderer.render(scene,this.mirror);
      u.mirrorVP.value.multiplyMatrices(this.mirror.projectionMatrix,this.mirror.matrixWorldInverse);
      u.reflection.value=this.target.texture;
      u.useMirror.value=1;
      u.mirrorLevel.value=level;
    } finally {
      renderer.setRenderTarget(old);
      shadows.autoUpdate=update;
    }
  }

  update(state,quality,{renderer,scene,sun},camera) {
    const u=this.uniforms;
    const {x,z,overview,groundY}=state;
    this.ecology.update(state,quality);
    const gorge=Math.hypot(x-mouthX,z-mouthZ-25);
    this.effects.visible=!overview && gorge<324;
    const range=quality.id==='low'?174:358;
    for (const mesh of this.details) {
      const c=mesh.geometry.boundingSphere.center;
      mesh.visible=overview || Math.hypot(x-c.x,z-c.z)<range || mesh.name==='CaveMouth';
    }
    const strength=state.creative || !state.grounded ? 0 :
      Math.min(1,waterDepth(x,z,groundY)*7)*Math.min(1,Math.hypot(state.forwardSpeed||0,state.strafeSpeed||0)*.46);
    u.wader.value.set(x,z,strength,0);
    u.sunRay.value.subVectors(sun.position,sun.target.position).normalize();
    const color=sun.color;
    u.irradiance.value.set(color.r,color.g/.753,color.b/.462).multiplyScalar(sun.intensity/3.05);
    const level=quality.dynamicReflection && !overview ? reflectorHeight(state) : null;
    const active=level!==null && camera.position.y>level+.045 && camera.position.y<level+115;
    this.capture=active;
    u.refraction.value=0;
    if (active) {
      if (!u.useMirror.value || Math.abs(level-u.mirrorLevel.value)>.3 || this.frame%3===0)
        this.reflect(renderer,scene,camera,level);
    } else {
      u.useMirror.value=0;
      if ((this.target || this.bottom) && (!quality.dynamicReflection || overview)) this.clearTargets();
    }
    this.frame++;
  }

  clearTargets() {
    this.target?.dispose();
    this.bottom?.dispose();
    this.target=this.bottom=null;
    this.uniforms.sceneColor.value=this.uniforms.reflection.value=null;
  }

  dispose() {
    this.clearTargets();
    const owned=new Set();
    this.group.traverse(obj=>{
      if (obj.isInstancedMesh) obj.dispose();
      if (obj.geometry) owned.add(obj.geometry);
      if (obj.material) owned.add(obj.material);
    });
    for (const resource of owned) resource.dispose();
    this.group.removeFromParent();
  }
}
