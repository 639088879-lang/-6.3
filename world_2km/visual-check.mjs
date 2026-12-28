// Render the shipping scene at fixed field locations without adding navigation
// or test hooks to the production page. SwiftShader draws just the final frame.
import assert from 'node:assert/strict';
import { writeFile, mkdir } from 'node:fs/promises';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { server } from './dev-server.mjs';

const views={
  forest:[110,705,-2.06,.26],
  orchard:[439,-521,.75,.025],
  bamboo:[636,91,2,.19],
  wheat:[-315,370,Math.atan2(58,-7),-.10],
  ears:[-315,370,-.08,-.48],
  elder:[40,411,-.07,-.09],
  overview:[0,780,0,0],
  dusk:[110,705,-2.06,.26],
  moon:[636,91,2,.19],
  winter:[110,705,-2.06,.26],
  spring:[439,-521,.75,.025],
  summer:[110,705,-2.06,.26],
};
const dir=process.argv[2]||'screenshots';
const quality=process.argv.includes('--low')?'low':'high';
const selected=process.argv.slice(3).filter(arg=>arg!=='--low');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const page=await browser.newPage({viewport:{width:1152,height:720}});
  const errors=[];
  page.on('response',r=>{if (!r.ok()) errors.push(r.status()+' '+r.url());});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.on('console',m=>{if (m.type()==='error' || /WebGL: INVALID|context lost/i.test(m.text())) {
    if (errors.length<4) console.error(m.text().slice(0,2400));
    errors.push(m.text());
  }});
  await page.route('**/src/main.js*',async route=>{
    const response=await route.fetch();
    const source=(await response.text()).replaceAll('requestAnimationFrame(frame);','');
    await route.fulfill({response,body:source+`
      window.prepare=(name,x,z,yaw,pitch)=>{
        const overview=name==='overview';
        season.setSeason(season.supported.includes(name) ? name : 'autumn');
        // Lighting probes are injected only here. No time-of-day UI or
        // scripted lighting changes are shipped with the world.
        const probes={
          dusk:{direction:[-260,112,485],color:0xffa15c,intensity:2.1,sky:0xffd3ac,fill:1.14,haze:0xe7b791},
          moon:{color:0xb3d0ff,intensity:.17,sky:0xadcbff,bounce:0x7891b9,fill:.57,ambientPower:.17,haze:0x536681},
        };
        applyLighting(lighting,probes[name]);
        setOverview(overview);
        Object.assign(state,{x,z,yaw,pitch});
        land();
        updateShadows();
        do scheduler.update(x,z); while (scheduler.stats.pending);
        window.settle=()=>{
          let i=0;
          do {
            scheduler.animate(state,.001);
            if (++i>1500) throw Error('Queue did not drain');
          } while (scheduler.wheat.pending || scheduler.woodland.queue.length || scheduler.woodland.dirty.size);
          const assets=scheduler.woodland.assets;
          if (assets.errors.length) throw Error(assets.errors.join(','));
          const meadow=scheduler.woodland.surface.material;
          return scheduler.material.userData.textures.every(t=>t.image) && !assets.pending &&
            [...assets.entries.values()].every(entry=>[...entry.textures].every(t=>t.image)) &&
            [meadow.map,meadow.normalMap,meadow.roughnessMap].every(t=>t.image) &&
            (!scheduler.wheat.material || scheduler.wheat.stats().ready);
        };
        window.settle();
      };
      window.capture=()=>{
        // Advance the eviction grace period without drawing intermediate frames.
        const assets=scheduler.woodland.assets;
        for (let i=0;i<91;i++) assets.collect();
        for (const entry of assets.entries.values()) if (!entry.refs) throw Error('Stale GLB '+entry.key);
        setCameraFromState();
        renderer.render(scene,camera);
        const result=window.__QINGYE_WORLD_DEBUG__();
        const types={};
        worldRoot.traverse(obj=>{
          if (!obj.name.startsWith('Tree_')) return;
          if (!obj.isInstancedMesh || !obj.material.isMeshStandardMaterial || (obj.material.normalMap && !obj.material.normalMap.image) ||
              !obj.material.map?.image || !obj.geometry.index) throw Error('Missing PBR mesh '+obj.name);
          types[obj.name]=(types[obj.name]||0)+obj.count;
        });
        return {url:canvas.toDataURL('image/png'),stats:{gpu:result.gpu,types,region:regionAt(state.x,state.z),y:state.playerY}};
      };
      window.release=()=>{
        const grove=scheduler.woodland;
        const maps=new Set([...grove.assets.entries.values()].flatMap(entry=>[...entry.textures]));
        for (const texture of maps) texture.addEventListener('dispose',()=>maps.delete(texture));
        scheduler.dispose();
        // The sky and the light's shadow target belong to the page, outside
        // the chunk scheduler. Dispose those too for the final GPU audit.
        shadows.dispose();
        for (const obj of scene.children) {
          if (obj.isMesh) {
            obj.geometry.dispose();
            obj.material.dispose();
          }
        }
        const {geometries,textures}=renderer.info.memory;
        return {models:grove.assets.entries.size,maps:maps.size,
          patches:grove.patches.size,collisions:grove.collisions.size,geometries,textures};
      };`});
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/world_2km/?quality='+quality);
  for (const name of selected.length?selected:Object.keys(views)) {
    await page.evaluate(args=>window.prepare(...args),[name,...views[name]]);
    await page.waitForFunction(()=>window.settle(),null,{timeout:60000,polling:100});
    const {url,stats}=await page.evaluate(()=>window.capture());
    const keys=Object.keys(stats.types);
    if (name==='spring') assert.ok(!keys.some(k=>k.includes('_fruit_') || k.includes('_litter_')));
    const required={forest:'poplar_',orchard:'orange_',bamboo:'bamboo_0_wood',elder:'elder_0'};
    if (required[name]) assert.ok(keys.some(k=>k.startsWith('Tree_'+required[name])),name+' missing GLB');
    if (name==='forest' || name==='orchard') {
      for (const part of ['wood','limb','leaf']) {
        assert.ok(keys.some(k=>k.startsWith('Tree_'+required[name]) && k.includes('_'+part+'_')),name+' missing '+part);
      }
    }
    if (name==='forest') assert.ok(keys.some(k=>k.startsWith('Tree_litter_')));
    if (name==='orchard') assert.ok(keys.some(k=>k.includes('_fruit_')));
    if (name==='overview') assert.ok(keys.every(k=>k.includes('_3_') || k.startsWith('Tree_elder_1_')));
    console.log(name,stats.region,JSON.stringify(stats.gpu),keys.length,'GLB batches by type');
    await writeFile(dir+'/qingye_world_2km_'+name+'.png',Buffer.from(url.split(',')[1],'base64'));
    if (errors.length) throw Error('Browser errors: '+errors.length);
  }
  const released=await page.evaluate(()=>window.release());
  console.log('After teardown',released);
  assert.deepEqual(released,{models:0,maps:0,patches:0,collisions:0,geometries:0,textures:0});
} finally {
  server.close();
  await browser.close();
}
