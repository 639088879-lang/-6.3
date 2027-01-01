import { bridgeLocal, BRIDGE_ROAD, opening, clearOutlet } from './src/hydrology.js?v=20270102-21';
import './travel-test.mjs';
import './water-test.mjs';
import { verifyBiomes } from './biome-test.mjs';
import { onPlanks } from './src/irrigation.js';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { previewPath } from './dev-server.mjs';
import draco from 'draco3dgltf';
import sharp from 'sharp';
import { CascadedShadows } from './src/atmosphere.js';
import { groundMaps } from './src/ground-material.js';
import { bands, rootPlane } from './src/wheat.js';
import { slide, treePlacement, rootSink, trunkCircles } from './src/tree-placement.js';
import * as T from '../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_COUNT, CHUNK_SIZE, WORLD_SIZE, WALK_LIMIT, VIEW, DISTANT, EYE_HEIGHT, GRID_SIZE, HALF_WORLD, LANDMARKS, QUALITY_PRESETS, PEAK, SPAWN, TERRAIN_LOD, VEGETATION, WATER_NODES, WATER_PATH, WHEAT } from './src/config.js';
import { sampleTerrainHeight, TerrainSampler } from './src/terrain.js?v=20270102-21';
import { ChunkScheduler, LocalAssetStreamer } from './src/streaming.js';
import { SeasonState } from './src/season.js';
import { regionAt, surfaceLayers, coverageSummary, roads, roadDistance, FIELD_ROAD, PATH_RADIUS, waterInfo, waterNearby, wheatWeight } from './src/biomes.js?v=20270102-21';

// Exercise the same path resolution as npm run dev without opening a port.
const page=await readFile(new URL('./index.html',import.meta.url),'utf8');
const version=page.match(/src="\.\/src\/main\.js\?v=([\d-]+)"/)?.[1];
assert.ok(version && page.includes(`./styles.css?v=${version}"`),'world entry version');
const home=await readFile(new URL('../index.html',import.meta.url),'utf8');
assert.deepEqual(home.match(/world_2km\/\?v=[\d-]+/g),Array(3).fill(`world_2km/?v=${version}`));
const sourceDir=new URL('./src/',import.meta.url);
for (const file of (await readdir(sourceDir)).filter(f=>f.endsWith('.js'))) {
  const module=await readFile(new URL(file,sourceDir),'utf8');
  for (const [,path,tag] of module.matchAll(/from ['"](\.\/[^'"]+?\.js)(?:\?v=([^'"]+))?['"]/g))
    assert.equal(tag,version,'stale import in '+file+' → '+path);
}
assert.equal(previewPath('/ue_qingye/Qingye.uproject'),null);
assert.equal(previewPath('/UE_QINGYE/References/Waterfall/waterfall-01.jpg'),null);
for (const [route,file] of [
  ['/', '../index.html'],
  ['/world_2km/?test=hillside', './index.html'],
  ['/world_2km/?test=pool', './index.html'],
  [`/world_2km/src/main.js?v=${version}`, './src/main.js'],
  ['/staging_inspect/assets/three-DXfBzlfD.js', '../staging_inspect/assets/three-DXfBzlfD.js'],
]) assert.equal(previewPath(route),fileURLToPath(new URL(file,import.meta.url)),route);

const hud=page.match(/<main class="hud"[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '';
assert.match(hud,/id="world-status"/);
assert.match(hud,/id="lod-stat"[^<]*<\/span>\s*<\/div>\s*<\/div>\s*<div class="help">/);
assert.match(page,/id="settings-open"[^>]*aria-controls="settings-panel"/);
assert.match(page,/<dialog id="settings-panel"/);

const scene = new T.a();
const sampler = new TerrainSampler();
const season = new SeasonState();
assert.equal(season.season,'summer');
// Use the shipped decoder WASM with its Node wrapper. Decode the same
// WebP bytes that the browser passes to TextureLoader, without a DOM.
const streamer = new LocalAssetStreamer({
  read: async url=>new Uint8Array(await readFile(url)).buffer,
  decoder: draco.createDecoderModule,
  image: async bytes=>{
    const {info}=await sharp(bytes).raw().toBuffer({resolveWithObject:true});
    return new T.aw({width:info.width,height:info.height});
  },
});
const scheduler = new ChunkScheduler({ scene, sampler, season, quality: QUALITY_PRESETS.low, assetStreamer: streamer });

const spawnHeight = sampleTerrainHeight(SPAWN.x, SPAWN.z);
assert.equal(WORLD_SIZE,4000);
assert.equal(CHUNK_COUNT,1600);
assert.equal(spawnHeight,220);
assert.ok(sampleTerrainHeight(...PEAK)>=220 && sampleTerrainHeight(...PEAK)<=280);
let peak=0;
for (let z=PEAK[1]-200;z<=PEAK[1]+200;z+=5) for (let x=PEAK[0]-350;x<=PEAK[0]+350;x+=5) peak=Math.max(peak,sampleTerrainHeight(x,z));
assert.ok(peak>=220 && peak<=280);
console.log('NE peak',peak);
for (let a=-HALF_WORLD;a<=HALF_WORLD;a+=5) for (const b of [-HALF_WORLD,-WALK_LIMIT,WALK_LIMIT,HALF_WORLD])
  for (const y of [sampleTerrainHeight(a,b),sampleTerrainHeight(b,a)]) assert.ok(y>=120 && y<=205);
assert.equal(sampleTerrainHeight(SPAWN.x + 20, SPAWN.z - 20), spawnHeight);
assert.equal(regionAt(-400, 300), 'wheat');
for (const point of Object.values(WATER_NODES)) assert.equal(regionAt(...point), 'waterbed');
for (let i=8;i<WATER_PATH.length;i++) {
  assert.ok(sampleTerrainHeight(...WATER_PATH[i])<sampleTerrainHeight(...WATER_PATH[i-1]),'river knot '+i);
}
for (const [x,z] of LANDMARKS) {
  for (let dx=-36;dx<=36;dx++) for (let dz=-36;dz<=36;dz++) {
    const w=wheatWeight(x+dx,z+dz);
    assert.equal(w,surfaceLayers(x+dx,z+dz).wheat ?? 0);
    if (Math.hypot(dx,dz)<=22) assert.equal(w,0);
  }
}

for (const name of groundMaps) for (const suffix of ['.webp','-n.webp']) {
  const image=sharp(await readFile(new URL('./assets/ground/'+name+suffix,import.meta.url)));
  const {width,height,hasAlpha}=await image.metadata();
  assert.deepEqual([width,height],[1024,1024]);
  if (suffix==='-n.webp') {
    assert.ok(hasAlpha);
    assert.ok((await image.stats()).channels[3].stdev>1);
  }
}
assert.equal(scheduler.material.userData.textures.length,12);
const rig={scene:new T.a(),renderer:{shadowMap:{}},sun:new T.D(),sunOffset:new T.V(-260,420,260).setLength(558)};
const shadows=new CascadedShadows(rig);
for (const [quality,overview,n] of [['high',false,3],['medium',false,2],['low',false,0],['high',true,0]]) {
  shadows.update({x:25,z:-37,playerY:75,overview},VEGETATION[quality]);
  assert.equal(rig.renderer.shadowMap.enabled,n>0);
  assert.equal(shadows.lights.filter(light=>light.castShadow).length,n);
  for (let i=0;i<n;i++) {
    const light=shadows.lights[i];
    assert.equal(light.shadow.camera.right,VEGETATION[quality].splits[i]);
    assert.ok(light.position.clone().sub(light.target.position).distanceTo(rig.sunOffset)<1e-6);
    if (i) assert.equal(light.intensity,0);
  }
}
shadows.dispose();

// Decode every shipped level with the runtime reader, including all material
// variants. Reuse these precise meshes to check the collision cross-sections.
const bark=new Map();
const trianglesByModel={
  poplar:[207341,22036,3537,716], orchid:[103706,15592,2075,349],
  fir:[13310,2278,622],
  poplarCrown:[38,38], orchidCrown:[38,38], firCrown:[44,44],
  wheat:[8,6,4], litter:[1984,964,384], elder:[155742,21577],
};
const shaders=new Set();
function checkShader(material,depth=false) {
  const key=material.customProgramCacheKey();
  if (shaders.has(key)) return;
  shaders.add(key);
  const shader={uniforms:{},vertexShader:depth?T.f.depth_vert:T.f.meshphysical_vert,
    fragmentShader:depth?T.f.depth_frag:T.f.meshphysical_frag};
  material.onBeforeCompile(shader);
  if (!depth) {
    assert.match(shader.fragmentShader,/directLight.color \*= sunShadow\(\)/);
    assert.match(shader.fragmentShader,/meanHeight/);
    assert.match(shader.fragmentShader,/sunShafts\(pathLength\)/);
    assert.match(shader.fragmentShader,/texture2DCompare\(directionalShadowMap/);
  }
  if (material.name==='blinn1SG' || key==='wheat-depth') {
    assert.match(shader.vertexShader,/partStems\(root.xz\)/);
    assert.equal(shader.uniforms.player,scheduler.wheat.wind.player);
    assert.match(shader.fragmentShader,/diffuseColor.a \* visibility < cutoff/);
    assert.match(shader.vertexShader,/sparse\*\(1\.-surface\)/);
    assert.match(shader.fragmentShader,/mix\(alphaTest,\.105,distanceFade\)/);
  }
  if (/^(natural|twig-depth)-(crown|crownFill|leaf)-/.test(key)) {
    if (key.includes('-true-')) assert.match(shader.fragmentShader,/mix\(alphaTest,\.245,smoothstep/);
    else {
      assert.match(shader.fragmentShader,/mix\(alphaTest,\.39,smoothstep/);
      if (key.includes('crown')) {
        assert.match(shader.fragmentShader,/aspectWeight/);
        assert.ok(shader.uniforms.twigMask.value);
      }
    }
    if (key.includes('crown')) {
      if (key.includes('crownFill')) {
        assert.equal(shader.uniforms.crownView,scheduler.woodland.surface.uniforms.crownView);
        assert.match(shader.fragmentShader,/grain>=crownFill/);
      } else assert.doesNotMatch(shader.fragmentShader,/crownFill/);
      assert.match(shader.fragmentShader,/textureGrad\(map,vMapUv,dx,dy\)/);
      if (!depth) assert.match(shader.fragmentShader,/foliage\(diffuseColor.rgb,vColor.rgb,facing\)/);
    }
  }
  if (material===scheduler.woodland.surface.foxtail) {
    assert.match(shader.vertexShader,/vPlume=plume/);
    assert.match(shader.fragmentShader,/roughnessFactor=texture2D\(normalMap,vNormalMapUv\).a/);
    assert.equal(shader.uniforms.seasonIndex,season.seasonIndex);
  }
  if (material===scheduler.woodland.surface.material || material===scheduler.woodland.surface.foxtail ||
      /^(natural|twig-depth)-(leaf|limb)-/.test(key)) {
    assert.match(shader.vertexShader,/transformed=brushAside/);
    assert.equal(shader.uniforms.trail,scheduler.wheat.wind.trail);
    assert.equal(shader.uniforms.player,scheduler.wheat.wind.player);
  }
  if (key.startsWith('natural-wood-')) {
    assert.match(shader.fragmentShader,/roughnessFactor=mix/);
    assert.doesNotMatch(shader.fragmentShader,/flecks/);
  }
  if (material===scheduler.cover.material) {
    assert.match(shader.vertexShader,/stand=instanceColor/);
    assert.equal(shader.uniforms.crownView,scheduler.woodland.surface.uniforms.crownView);
    assert.match(shader.fragmentShader,/textureGrad\(map,vMapUv/);
  }
  if (material===scheduler.material) {
    assert.equal(shader.uniforms.breeze,scheduler.wheat.wind.breeze);
    assert.match(shader.fragmentShader,/wheatColor\(wheatEar\*light/);
    assert.match(shader.fragmentShader,/waveSlope/);
    assert.match(shader.fragmentShader,/textureGrad\(cliffNormal/);
    assert.doesNotMatch(shader.fragmentShader,/vBank\.y|bedrockWeight/);
    assert.ok(shader.fragmentShader.indexOf('mix(diffuseColor.rgb,stone,cliff)')>
      shader.fragmentShader.indexOf('sand*(1.-wet'),'sediment overrides exposed rock');
    assert.match(shader.fragmentShader,/earLight\(p,gust\)/);
  }
  if (material.userData.depth) checkShader(material.userData.depth,true);
}
checkShader(scheduler.material);
checkShader(scheduler.woodland.surface.material);
checkShader(scheduler.woodland.surface.foxtail);
checkShader(scheduler.cover.material);
assert.ok(DISTANT.grassFull<DISTANT.tuftEnd && DISTANT.treeFull+CHUNK_SIZE/Math.SQRT2<DISTANT.treeEnd);
assert.ok(VIEW.fogNear>DISTANT.treeEnd && VIEW.fogFar<VIEW.horizon && VIEW.far>WORLD_SIZE+VIEW.horizon);
const atlas=sharp(await readFile(new URL('./assets/grove/skyline.webp',import.meta.url)));
const atlasInfo=await atlas.metadata();
assert.deepEqual([atlasInfo.width,atlasInfo.height,atlasInfo.hasAlpha],[2048,2048,true]);
for (const cell of [0,1,2,3,4,5,9,10,11,14,15]) {
  const pixels=await atlas.clone().extract({left:cell%4*512,top:Math.floor(cell/4)*512,width:512,height:512})
    .resize(32,32).extractChannel('alpha').raw().toBuffer();
  assert.ok(pixels.filter(v=>v>51).length>50,'empty distant stand '+cell);
}
for (const mat of scheduler.woodland.stone) {
  assert.ok(scheduler.material.userData.textures.includes(mat.map));
  checkShader(mat);
}
for (const [key,counts] of Object.entries(trianglesByModel)) {
  streamer.request(key,key==='wheat'?scheduler.wheat.decorate:scheduler.woodland.decorate);
  const entry=streamer.entries.get(key);
  await entry.promise;
  assert.deepEqual(streamer.errors,[]);
  const model=entry.levels;
  assert.equal(model.length,counts.length);
  const wood=model[0].find(item=>item.part==='wood');
  if (wood) bark.set(key,wood.geometry);
  if (key==='poplar') assert.ok(wood.material.map.image && wood.material.normalMap.image);
  if (key==='orchid') assert.ok(model[0].some(item=>item.part==='flower'));
  if (key.endsWith('Crown')) {
    assert.deepEqual(model.map(level=>level.map(p=>p.part)),[['crownFill'],['crown']]);
    assert.equal(model[0][0].material.map,model[1][0].material.map);
    assert.equal(model[0][0].material.normalMap,model[1][0].material.normalMap);
    const {geometry,material}=model[1][0];
    geometry.computeBoundingBox();
    assert.equal(geometry.boundingBox.min.y,0);
    assert.equal(material.map.generateMipmaps,true);
    assert.ok(material.normalMap.image && material.alphaTest>0);
    // Exercise all three side views and the overhead silhouette at a coarse mip.
    const data=await readFile(entry.url), size=data.readUInt32LE(12);
    const json=JSON.parse(data.toString('utf8',20,20+size));
    const view=json.bufferViews[json.images[0].bufferView];
    const start=28+size+(view.byteOffset||0);
    const image=sharp(data.subarray(start,start+view.byteLength));
    const fir=key==='firCrown';
    if (fir) {
      assert.equal(material.map.image.width,1024);
      const {position:p,normal:n}=geometry.attributes;
      const heights=new Set();
      for (let j=0;j<p.count;j++) if (n.getY(j)>.9) heights.add(p.getY(j));
      assert.equal(heights.size,4);
    }
    for (let i=0;i<(fir?7:4);i++) {
      const tier=fir && i>=3, size=fir && !tier ? 512 : 256;
      const left=tier ? 512+((i-3)%2)*size : (i%2)*size;
      const top=tier ? 512+Math.floor((i-3)/2)*size : (i>>1)*size;
      const mask=await image.clone().extract({left,top,width:size,height:size})
        .resize(16,16).extractChannel('alpha').raw().toBuffer();
      const filled=mask.filter(v=>v>=.17*255).length;
      assert.ok(filled>(i===6?24:60) && filled<220,key+' view '+i+' mip coverage '+filled);
      const dense=mask.filter(v=>v>=.295*255).length;
      assert.ok(dense>=(i===6?20:60) && dense<195,key+' high-cutoff silhouette '+dense);
      if (i<3) {
        const tips=mask.subarray(16*9).filter(v=>v>=.17*255).length;
        assert.ok(tips>(fir?24:35),key+' upper crown '+tips);
      }
    }
  }
  if (key==='wheat') {
    const {geometry,material}=model[0][0];
    assert.ok(material.roughnessMap.image);
    const data=await readFile(entry.url);
    const size=data.readUInt32LE(12);
    const json=JSON.parse(data.toString('utf8',20,20+size));
    const view=json.bufferViews[json.images[0].bufferView];
    const start=28+size+view.byteOffset;
    const {info,data:alpha}=await sharp(data.subarray(start,start+view.byteLength))
      .extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
    const coarsest=alpha.reduce((sum,a)=>sum+a,0)/alpha.length/255;
    assert.ok(coarsest<material.alphaTest && coarsest>.105);
    const row=Math.floor(alpha.findLastIndex(a=>a>=255*material.alphaTest)/info.width);
    const uv=geometry.attributes.uv;
    const v=Array.from({length:uv.count},(_,i)=>uv.getY(i));
    const fraction=((row+.5)/info.height-Math.min(...v))/(Math.max(...v)-Math.min(...v));
    assert.ok(Math.abs(fraction-WHEAT.visibleTip)<.00001);
  }
  for (const [index,level] of model.entries()) {
    let triangles=0;
    for (const {geometry,material,part} of level) {
      const {position,normal,uv,uv1}=geometry.attributes;
      assert.equal(position.count,normal.count);
      assert.equal(position.count,uv.count);
      assert.ok(geometry.index.array.every(i=>i<position.count));
      assert.ok(geometry.boundingSphere.radius>0);
      assert.ok(material.map.image && material.map.colorSpace===T.S && !material.map.flipY);
      if (material.normalMap?.channel===1) assert.equal(position.count,uv1.count);
      if (key==='fir' && part==='wood') {
        geometry.computeBoundingBox();
        assert.ok(geometry.boundingBox.min.y<.002 && geometry.boundingBox.max.y>6);
      }
      if (key==='wheat' || key==='litter') {
        assert.equal(part,key);
        assert.ok(material.normalMap.image && material.alphaTest>0);
      }
      checkShader(material);
      triangles+=geometry.index.count/3;
    }
    assert.equal(triangles,counts[index]);
  }
}

// Slice actual GLB triangles at shin and chest height. Check the collision
// envelope independently of the authored circle centres.
function checkTrunk(form,circles) {
  const g=bark.get(form.model), p=g.attributes.position, indices=g.index.array;
  const sink=rootSink(form.model,.15);
  for (const stem of form.stems) for (const height of [.6,1.3]) {
    const h=(height+sink)/stem.sy;
    const a=Math.cos(stem.yaw), b=Math.sin(stem.yaw);
    let hits=0;
    for (let i=0;i<indices.length;i++) {
      const j=indices[i], k=indices[i%3===2 ? i-2 : i+1];
      const y=p.getY(j), end=p.getY(k);
      if ((y<h)===(end<h)) continue;
      const t=(h-y)/(end-y);
      const u=stem.sx*((1-t)*p.getX(j)+t*p.getX(k))+stem.lean*(height+sink);
      const v=stem.sx*((1-t)*p.getZ(j)+t*p.getZ(k));
      const x=stem.x+a*u-b*v, z=stem.z+b*u+a*v;
      // Reserve 11 cm of the player's 32 cm radius for the near plane.
      assert.ok(circles.some(c=>Math.hypot(c.x-x,c.z-z)<=c.r+.21),form.model+' trunk at '+height+' m');
      hits++;
    }
    assert.ok(hits>0);
  }
}

const bed = [];
const step = CHUNK_SIZE / TERRAIN_LOD[0].subdivisions;
for (let z = -HALF_WORLD; z <= HALF_WORLD; z += step) for (let x = -HALF_WORLD; x <= HALF_WORLD; x += step) {
  if (!waterInfo(x,z)) continue;
  assert.equal(wheatWeight(x,z),0);
  bed.push(sampleTerrainHeight(x,z));
}
assert.ok(bed.length*step*step>=80000 && bed.length*step*step<=130000);
assert.ok(waterInfo(...WATER_NODES.lake).depth>12);
assert.equal(waterInfo(...WATER_NODES.cave).kind,'cave');
const coverage = coverageSummary(5);
console.log('5 m regional coverage (%)', coverage);
// Measure the preserved valley fields in hectares, independently of the new map area.
const hectares=percent=>percent*WORLD_SIZE**2/1e6;
assert.ok(coverage.conifer>30 && coverage.conifer<58 && coverage.deciduous>18 && coverage.deciduous<42);
assert.ok(hectares(coverage.waterbed)>10 && hectares(coverage.waterbed)<13);
assert.ok(Math.abs(hectares(coverage.wheat)-39.72)<1.4);
assert.ok(coverage.meadow>=35 && coverage.meadow<=40 && coverage.mountain<9);
let shoreLength=0;
for (let z=-230;z<=-55;z+=2) {
  let x=-100;
  while (x<200 && !waterInfo(x,z)) x++;
  assert.ok(x<200);
  if (wheatWeight(x-5,z)>.5) shoreLength+=2;
}
console.log('Stream frontage within 5 m',shoreLength);
assert.ok(shoreLength>=135);

// Flood-fill the underlying habitats beneath narrow roads. Reject isolated
// fragments, even where their contribution to total area rounds to zero.
const side=WORLD_SIZE/5, grid=new Uint8Array(side*side);
for (let i=0;i<grid.length;i++) {
  const x=(i%side+.5)*5-HALF_WORLD, z=(Math.floor(i/side)+.5)*5-HALF_WORLD;
  let id=regionAt(x,z);
  if (id==='road') id=Object.entries(surfaceLayers(x,z)).sort((a,b)=>b[1]-a[1])[0][0];
  grid[i]=['wheat','waterbed'].indexOf(id)+1;
  if (id==='wheat') {
    const dx=sampleTerrainHeight(x+6.25,z)-sampleTerrainHeight(x-6.25,z);
    const dz=sampleTerrainHeight(x,z+6.25)-sampleTerrainHeight(x,z-6.25);
    assert.ok(Math.hypot(dx,dz)<.12*12.5 && sampleTerrainHeight(x,z)<66);
  }
}
const islands=[0,0];
for (let i=0;i<grid.length;i++) {
  const id=grid[i];
  if (!id) continue;
  islands[id-1]++;
  const queue=[i];
  grid[i]=0;
  while (queue.length) {
    const u=queue.pop();
    for (const v of [u-side,u+side,u%side?u-1:-1,(u+1)%side?u+1:-1]) {
      if (grid[v]===id) { queue.push(v); grid[v]=0; }
    }
  }
}
assert.deepEqual(islands,[2,1]);
for (const route of roads) for (let i = 1; i < route.length; i++) {
  const [ax, az] = route[i-1], [bx, bz] = route[i];
  const length = Math.hypot(bx-ax,bz-az);
  for (let j = 0; j <= length; j += .5) {
    const x = ax + (bx-ax)*j/length, z = az + (bz-az)*j/length;
    assert.ok(roadDistance(x,z) < 1e-6);
    const water=waterInfo(x,z);
    if (water?.kind==='irrigation') {
      assert.ok(route===FIELD_ROAD && onPlanks(x,z),'field path leaves plank bridge');
    } else if (water) {
      const {s,u}=bridgeLocal(x,z);
      assert.ok(route===BRIDGE_ROAD && Math.abs(s)<11 && Math.abs(u)<.001);
    }
  }
}
const shoulder=sampleTerrainHeight(755,-210)-sampleTerrainHeight(705,-210);
console.log('Road shoulder relief over 50 m',shoulder);
assert.ok(shoulder>12 && shoulder<50);

// Disc sweeps include the longest frame at Shift+20x. Test an oblique
// impact, a stationary landing, a chunk boundary and the creative bypass.
const trunk=[{x:0,z:0,r:.46}];
const impact=slide(-10,0,26,0,trunk);
assert.ok(Math.abs(impact.x+.78)<.005);
const glance=slide(-2,.38,4,0,trunk);
assert.ok(glance.z>.8 && Math.hypot(glance.x,glance.z)>.78);
// Each side must still support tangential walking at a high debug speed.
for (const edge of [-WALK_LIMIT,WALK_LIMIT]) {
  for (const alongX of [false,true]) {
    const point=(along,across)=>alongX ? [along,across] : [across,along];
    const obstacle=point(0,edge-Math.sign(edge)*.25);
    const end=slide(...point(-3,edge),...point(6,Math.sign(edge)*26),
      [{x:obstacle[0],z:obstacle[1],r:.46}]);
    assert.ok(Math.max(Math.abs(end.x),Math.abs(end.z))<=WALK_LIMIT);
    assert.ok(Math.hypot(end.x-obstacle[0],end.z-obstacle[1])>=.77999);
    assert.ok((alongX?end.x:end.z)<0,'walked through an edge tree');
  }
}
const testGrove=scheduler.woodland;
const visited=new Set();
const checkedForms=new Set();
const samples=new Map();
const stands={};
let woodyStems=0;
let seam=false;
for (const tile of scheduler.tiles) {
  const roots=testGrove.rootsFor(tile);
  for (const root of roots) {
    if (!root.form) continue;
    const {kind,x,z}=root;
    const form=treePlacement(root);
    stands[kind]=(stands[kind]??0)+1;
    for (const stem of form.stems) {
      woodyStems++;
      assert.ok(!waterInfo(stem.x,stem.z) && roadDistance(stem.x,stem.z)>PATH_RADIUS);
      assert.ok(wheatWeight(stem.x,stem.z)<.5);
    }
    if (root.rank>.6) continue;
    const edge=!seam && Math.abs(x%100)<2 && kind==='conifer';
    const key=kind+'-'+root.form.model;
    if (!samples.has(form.model)) samples.set(form.model,{tile,x,z});
    if (checkedForms.has(key) && !edge && kind!=='ancient') continue;
    const circles=trunkCircles(root);
    checkTrunk(form,circles);
    checkedForms.add(key);
    visited.add(kind);
    const {x:cx,z:cz}=circles[0];
    const run=(state,dx)=>testGrove.move(scheduler.tiles,state,dx,0,QUALITY_PRESETS.high);
    const landing=run({x:cx,z:cz},0);
    assert.ok(circles.every(c=>Math.hypot(landing.x-c.x,landing.z-c.z)>=c.r+.3199));
    const start={x:cx-3,z:cz};
    const stopped=run(start,6);
    assert.ok(Math.hypot(stopped.x-cx,stopped.z-cz)>=circles[0].r+.3199);
    assert.deepEqual(run({...start,creative:true},6),{x:start.x+6,z:cz});
    if (kind==='ancient') {
      const charge=run({x:cx-13,z:cz},26);
      assert.ok(charge.x<cx && Math.hypot(charge.x-cx,charge.z-cz)>=circles[0].r+.3199);
    }
    if (edge) seam=true;
  }
}
assert.equal(stands.ancient,LANDMARKS.length);
const sightX=-Math.sin(SPAWN.yaw), sightZ=-Math.cos(SPAWN.yaw);
for (let d=5;d<=165;d+=5) {
  const x=SPAWN.x+d*sightX,z=SPAWN.z+d*sightZ;
  assert.ok(sampleTerrainHeight(x,z)<spawnHeight+EYE_HEIGHT,'ridge blocks the initial view at '+d);
  if (d>=40) assert.ok(surfaceLayers(x,z).meadow>.95,'trees in the opening at '+d);
}
assert.ok(!scheduler.tiles.some(tile=>testGrove.rootsFor(tile).some(({x,z})=>{
  const dx=x-SPAWN.x,dz=z-SPAWN.z,along=dx*sightX+dz*sightZ;
  return along>0 && along<165 && Math.abs(dx*sightZ-dz*sightX)<12+.2*along;
})));
assert.equal(Object.keys(coverage).sort().join(), 'ancient,cabin,conifer,deciduous,meadow,mountain,road,waterbed,wheat');
assert.ok(stands.solitary>=6 && stands.conifer>stands.deciduous && stands.deciduous>=6500);
const roots=scheduler.tiles.flatMap(tile=>testGrove.rootsFor(tile));
// Leaving flight at the edge must resolve the trunk and map boundary
// together. Clamping an outward push after collision can put us back inside.
let edgeLandings=0,edgeFailures=0;
for (const root of roots) {
  const extent=Math.max(Math.abs(root.x),Math.abs(root.z));
  if (extent<WALK_LIMIT-1 || extent>WALK_LIMIT+1) continue;
  const bounded=v=>Math.max(-WALK_LIMIT,Math.min(WALK_LIMIT,v));
  const start={x:bounded(root.x),z:bounded(root.z)};
  const circles=testGrove.obstacles(scheduler.tiles,start,4,QUALITY_PRESETS.high);
  const safe=({x,z})=>Math.max(Math.abs(x),Math.abs(z))<=WALK_LIMIT &&
    circles.every(c=>Math.hypot(x-c.x,z-c.z)>=c.r+.31999);
  if (safe(start)) continue;
  const landing=testGrove.move(scheduler.tiles,start,0,0,QUALITY_PRESETS.high);
  if (!safe(landing)) edgeFailures++;
  edgeLandings++;
}
console.log('Boundary tree landings',{edgeLandings,edgeFailures});
const meanElevation=kind=>{
  const trees=roots.filter(root=>root.kind===kind);
  return trees.reduce((sum,{x,z})=>sum+sampleTerrainHeight(x,z),0)/trees.length;
};
assert.ok(meanElevation('conifer')>meanElevation('deciduous')+20);
for (const kind of ['deciduous','conifer']) {
  assert.ok(roots.filter(r=>r.kind===kind && r.edge>.45).length>=100);
}
assert.ok(roots.some(r=>r.form.birch && roadDistance(r.x,r.z,15)<15));
const [bx,bz]=WATER_NODES.bridge;
assert.ok(roots.some(r=>r.kind==='solitary' && Math.hypot(r.x-bx,r.z-bz)<20));
const blocks=scheduler.tiles.flatMap(tile=>testGrove.rocksFor(tile));
console.log('Rock habitats',Object.fromEntries(['bank','cliff','verge'].map(k=>[k,blocks.filter(b=>b.habitat===k).length])));
assert.ok(blocks.length<8480*.20 && blocks.every(b=>b.r>=1 && b.height>.78));
assert.ok(blocks.some(r=>r.moss && waterNearby(r.x,r.z,8)));
const boulder=blocks.find(b=>b.height>1.5 && !b.rank);
const landing=testGrove.move(scheduler.tiles,boulder,0,0,QUALITY_PRESETS.low);
assert.ok(Math.hypot(landing.x-boulder.x,landing.z-boulder.z)>=.79*boulder.r+.319);
assert.ok(blocks.some(r=>!r.moss && r.height>2 && sampleTerrainHeight(r.x,r.z)>140));
for (const {x,z,r} of blocks) {
  assert.ok(clearOutlet(x,z,1.4*r));
  assert.ok(roadDistance(x,z,r+3)>r+1.6 && !waterInfo(x,z) && wheatWeight(x,z)<.12);
}
console.log('Rock seeds',blocks.length,'birch forms',roots.filter(r=>r.form.birch).length);
console.log('Full-density roots',stands,'total stems',woodyStems);
assert.deepEqual([...checkedForms].sort(),['ancient-elder','conifer-fir','deciduous-orchid','deciduous-poplar','solitary-poplar']);
bark.clear();
assert.deepEqual([...visited].sort(),['ancient','conifer','deciduous','solitary']);
assert.ok(seam && testGrove.collisions.size);
for (const tile of testGrove.collisions.keys()) testGrove.unload(tile);
assert.equal(testGrove.collisions.size,0);
assert.equal(scheduler.material.userData.seasonIndex,testGrove.surface.uniforms.seasonIndex);
assert.equal(scheduler.wheat.wind.seasonIndex,season.seasonIndex);
for (const name of ['spring','summer','winter','autumn']) {
  season.setSeason(name);
  assert.equal(scheduler.material.userData.seasonIndex.value,season.supported.indexOf(name));
  assert.equal(scheduler.material.userData.snow.value,Number(name==='winter'));
  assert.equal(testGrove.surface.uniforms.seasonIndex.value,season.supported.indexOf(name));
  assert.equal(scheduler.wheat.wind.crownSnow.value>0,name==='winter');
}

// Check both sides of every collision diagonal, even in areas outside the
// current view. Interpolation at each centroid must match the rendered face.
function verifyCollisionGrid() {
  const step = CHUNK_SIZE / TERRAIN_LOD[0].subdivisions;
  let faces = 0, maxGrade=0, flat=0, hills=0, steep=0, abrupt=0;
  for (let z = -HALF_WORLD; z < HALF_WORLD; z += step) for (let x = -HALF_WORLD; x < HALF_WORLD; x += step) {
    const a = sampleTerrainHeight(x, z), b = sampleTerrainHeight(x + step, z);
    const c = sampleTerrainHeight(x, z + step), d = sampleTerrainHeight(x + step, z + step);
    const first = sampleTerrainHeight(x + step / 3, z + step / 3);
    const second = sampleTerrainHeight(x + 2 * step / 3, z + 2 * step / 3);
    assert.ok(Math.abs(first - (a + b + c) / 3) < 1e-7);
    assert.ok(Math.abs(second - (b + c + d) / 3) < 1e-7);
    assert.ok(Math.max(a,b,c,d)<=280);
    // The arch and skylights replace these cells and are checked against
    // the cave mesh in water-test. No height-field triangle spans a hole.
    if (!opening(x,z)) maxGrade=Math.max(maxGrade,Math.hypot(b-a,c-a)/step,Math.hypot(d-b,d-c)/step);
    // Measure landform by grade, independent of the vegetation labels.
    // Check for sudden changes across the two halves of a 3.125 m cell.
    const grade=Math.hypot(b-a,c-a)/step;
    if (grade<.1) flat++;
    else if (grade<.35) hills++;
    else steep++;
    if (!opening(x,z) && Math.abs(d+a-b-c)>.14*step) abrupt++;
    faces += 2;
  }
  const cells=faces/2;
  const percent=n=>(100*n/cells).toFixed(2);
  console.log('Grades <10%, 10–35%, >=35% and diagonal jumps (%)',...[flat,hills,steep,abrupt].map(percent));
  assert.ok(flat>.2*cells && flat<.8*cells && hills>.15*cells && steep>.02*cells);
  assert.ok(abrupt<.005*cells);
  console.log('Height field maximum angle',Math.atan(maxGrade)*180/Math.PI);
  assert.ok(maxGrade<=Math.tan(50*Math.PI/180));
  return faces;
}

// Every internal edge must have two oppositely wound triangles, including
// the seams between meshes and the outer ridge. Only the far fog ring is open.
function verifySurface() {
  assert.ok(scheduler.tiles.every(tile=>Math.max(...tile.ratios)<=4));
  const edges = new Map();
  const vertices = new Map();
  let triangles = 0, maxGrade=0, steepest;
  for (const mesh of scene.children) {
    const { position: p, normal } = mesh.geometry.attributes;
    const indices = mesh.geometry.index.array;
    const ids = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
      assert.ok(Number.isFinite(y) && normal.getY(i) > 0);
      if (Math.max(Math.abs(x), Math.abs(z)) <= HALF_WORLD) {
        assert.equal(y, Math.fround(sampleTerrainHeight(x, z)));
      }
      const key = x + ',' + z;
      let vertex = vertices.get(key);
      if (!vertex) {
        vertex = { id: vertices.size, y, nx: normal.getX(i), ny: normal.getY(i), nz: normal.getZ(i) };
        vertices.set(key, vertex);
      } else {
        assert.equal(vertex.y, y);
        assert.equal(vertex.nx, normal.getX(i));
        assert.equal(vertex.ny, normal.getY(i));
        assert.equal(vertex.nz, normal.getZ(i));
      }
      ids.push(vertex.id);
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const up = (p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a));
      assert.ok(up > 0, 'inverted or degenerate triangle on ' + mesh.name);
      const dx=p.getX(b)-p.getX(a),dz=p.getZ(b)-p.getZ(a),dy=p.getY(b)-p.getY(a);
      const ex=p.getX(c)-p.getX(a),ez=p.getZ(c)-p.getZ(a),ey=p.getY(c)-p.getY(a);
      const grade=Math.hypot(dy*ez-ey*dz,dx*ey-ex*dy)/up;
      if (grade>maxGrade) { maxGrade=grade; steepest=[mesh.name,p.getX(a),p.getZ(a)]; }
      triangles++;
      for (const [from, to] of [[a, b], [b, c], [c, a]]) {
        const u = ids[from], v = ids[to];
        const key = Math.min(u, v) * 1e6 + Math.max(u, v);
        const other = edges.get(key);
        if (other === undefined) edges.set(key, u);
        else {
          assert.equal(other, v, 'duplicate or inconsistent winding');
          edges.set(key, null);
        }
      }
    }
  }
  const open = new Set([...edges.values()].filter(id => id !== null));
  for (const [key, vertex] of vertices) if (open.has(vertex.id)) {
    const [x, z] = key.split(',').map(Number);
    if (Math.max(Math.abs(x),Math.abs(z))===HALF_WORLD+VIEW.horizon) continue;
    // The cave rim introduces vertices between the original grid corners.
    // Only accept points on a cut cell's edge. water-test pairs each one
    // with the actual rock triangles, including the three skylights.
    const left=Math.floor(x/step)*step, top=Math.floor(z/step)*step;
    const cut=(x===left && (opening(x-step,top) || opening(x,top))) ||
      (z===top && (opening(left,z-step) || opening(left,z))) ||
      (x===left && z===top && opening(x-step,z-step));
    assert.ok(cut,'unexpected open edge at '+key);
  }
  assert.equal(scene.children.length, CHUNK_COUNT + 1);
  console.log('Drawn terrain maximum angle',Math.atan(maxGrade)*180/Math.PI,steepest);
  assert.ok(maxGrade<=Math.tan(50*Math.PI/180));
  return triangles;
}

const singleTrees=roots.filter(r=>r.kind==='solitary');
function verifyCover() {
  const {blocks,ranges}=scheduler.cover;
  const plane=new T.V();
  let land=0,grass=0,trees=0,grain=0,ridges=0,empty=0;
  const bins=new Map(),binSize=16;
  const bin=(x,z)=>Math.floor(x/binSize)+512*Math.floor(z/binSize);
  const rings=new Set();
  let strayTrees=0;
  for (const [key,mesh] of blocks) {
    assert.ok(mesh.isInstancedMesh && mesh.parent===scheduler.horizon);
    if (scheduler.overview || key.startsWith('land_') && mesh.boundingSphere.center.length()<1500)
      assert.ok(mesh.visible);
    assert.ok(mesh.count<=mesh.instanceMatrix.count && mesh.instanceMatrix.array.every(Number.isFinite));
    if (!key.startsWith('ridge_')) continue;
    ridges+=mesh.count;
    for (let i=0;i<mesh.count;i++) {
      const m=mesh.instanceMatrix.array;
      const edge=Math.max(Math.abs(m[16*i+12]),Math.abs(m[16*i+14]))-HALF_WORLD;
      rings.add(Math.floor(edge/200));
    }
  }
  for (let i=0;i<VIEW.fogFar/200;i++) assert.ok(rings.has(i),'missing ridge belt at '+i*200);
  for (const tile of scheduler.tiles) {
    const {mesh,start,end}=ranges.get(tile);
    if (start===end) {
      empty++;
      assert.ok(!tile.hasMeadow && waterInfo(-HALF_WORLD+(tile.cx+.5)*CHUNK_SIZE,
        -HALF_WORLD+(tile.cz+.5)*CHUNK_SIZE),'empty dry chunk '+tile.mesh.name);
    }
    for (let i=start;i<end;i++) {
      const a=mesh.instanceMatrix.array,k=16*i,slot=mesh.instanceColor.getX(i);
      const x=a[k+12],z=a[k+14];
      rootPlane(tile,x,z,plane);
      assert.ok(Math.abs(a[k+13]+(slot>=14?.12:.65)-plane.y)<.001,'detached stand');
      assert.ok(!waterInfo(x,z) && roadDistance(x,z)>PATH_RADIUS);
      if (slot===14) grass++; else if (slot===15) grain++; else {
        const {ancient,wheat,conifer,deciduous}=surfaceLayers(x,z);
        if (ancient>.0801 || wheat>.1501 || conifer+deciduous<.0699 ||
            Math.hypot(x-SPAWN.x,z-SPAWN.z)<36 ||
            singleTrees.some(t=>Math.hypot(x-t.x,z-t.z)<15)) strayTrees++;
        trees++;
      }
      const key=bin(x,z);
      if (!bins.has(key)) bins.set(key,[]);
      bins.get(key).push([x,z]);
      land++;
    }
  }
  // Sample inside and between chunks. A high total count alone can hide
  // an empty band of meadow along the horizon or the edge of a tile.
  let samples=0,maxGap=0,worst;
  for (let x=-HALF_WORLD+5;x<HALF_WORLD;x+=10) for (let z=-HALF_WORLD+5;z<HALF_WORLD;z+=10) {
    if (regionAt(x,z)!=='meadow' || waterNearby(x,z,3) || roadDistance(x,z,6)<5.5) continue;
    samples++;
    let gap=Infinity;
    const key=bin(x,z);
    for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++)
      for (const [a,b] of bins.get(key+i+j*512)??[]) gap=Math.min(gap,Math.hypot(x-a,z-b));
    if (gap>maxGap) { maxGap=gap; worst=[x,z]; }
  }
  console.log('Distant cover',{land,grass,trees,grain,ridges,empty,batches:blocks.size,samples,maxGap,worst,strayTrees});
  assert.ok(!strayTrees,'distant trees in protected clearings');
  assert.ok(samples>30000 && maxGap<12,'empty meadow around '+worst);
  assert.ok(grass>30000 && trees>90000 && grain>2000 && ridges>10000 && blocks.size<400);
  return land;
}
scheduler.update(SPAWN.x, SPAWN.z);
const permanent=verifyCover();
verifyBiomes(roots,blocks,scheduler);
assert.ok(edgeLandings>0 && !edgeFailures,'unsafe landing against the world boundary');
const fallback=TERRAIN_LOD.map(({id})=>scheduler.background.filter(level=>level===id).length);
console.log('Permanent terrain LOD counts',fallback);
assert.ok(fallback[1]+fallback[2]>0 && fallback[3]>CHUNK_COUNT/2);
assert.ok(scheduler.stats.pending > 0);
verifySurface(); // adjacent LOD0 and fallback LOD3
for (const [x, z] of [[WALK_LIMIT, WALK_LIMIT], [-WALK_LIMIT, -WALK_LIMIT], [250, 260], [0, 0]]) {
  scheduler.update(x, z);
  const cx = Math.floor((x + HALF_WORLD) / CHUNK_SIZE);
  const cz = Math.floor((z + HALF_WORLD) / CHUNK_SIZE);
  assert.equal(scheduler.tiles[cz * GRID_SIZE + cx].lod, 0);
  assert.ok(scheduler.queue.every(item => !scheduler.loaded.has(item.cx + ',' + item.cz)));
}
verifySurface();

scheduler.setOverview(true);
for (let i = 0; i < 24; i++) scheduler.update(SPAWN.x, SPAWN.z);
assert.equal(scheduler.stats.loaded, CHUNK_COUNT);
assert.ok(scheduler.stats.lodCounts.every(count => count > 0));
const triangles = verifySurface();
assert.equal(verifyCover(),permanent);
scheduler.setOverview(false);
scheduler.update(SPAWN.x, SPAWN.z);
assert.ok(scheduler.stats.loaded > 0 && scheduler.stats.loaded < CHUNK_COUNT);
// Exercise the instancing path and verify that no source material variants
// have been collapsed into a single draw.
for (const [model,{tile,x,z}] of samples) {
  const playerY=sampleTerrainHeight(x,z)+EYE_HEIGHT;
  const entry=streamer.entries.get(model);
  const crown=streamer.entries.get(model+'Crown');
  const placements=[];
  for (const lod of model==='elder' ? [0,1] : [0,1,2,3]) {
    const level=entry.levels[lod]?.filter(item=>item.part!=='flower');
    const offset=model==='elder' ? lod*120 : model==='fir' ? [0,34,63,152][lod] : [0,24,57,128][lod];
    testGrove.build(tile,{x:x+offset,z,playerY},VEGETATION.high,false);
    const meshes=testGrove.patches.get(tile).meshes;
    let expected=level;
    if (crown && lod===2) {
      expected=[...level.map(part=>part.part==='wood' && entry.branches ? entry.branches : part),...crown.levels[0]];
      const {geometry}=entry.branches ?? level.find(item=>item.part==='wood');
      const pos=geometry.attributes.position;
      for (const h of [.22,.6,1,1.3]) {
        let cross=0;
        const ids=geometry.index.array;
        for (let i=0;i<ids.length;i+=3) {
          const a=pos.getY(ids[i]),b=pos.getY(ids[i+1]),c=pos.getY(ids[i+2]);
          if (Math.min(a,b,c)<=h && Math.max(a,b,c)>h) cross++;
        }
        assert.ok(cross>=6,model+' rooted forks at '+h);
      }
    }
    if (crown && lod===3) expected=crown.levels[1];
    for (const {geometry,material,part} of expected) {
      const mesh=meshes.find(item=>item.geometry===geometry);
      assert.ok(mesh?.isInstancedMesh && mesh.material===material,model+' LOD'+lod+' '+material.name);
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
      assert.equal(mesh.castShadow,lod<3);
      if (crown && (part==='leaf' || part.startsWith('crown'))) {
        const a=mesh.instanceMatrix.array;
        const i=Array.from({length:mesh.count},(_,i)=>i)
          .find(i=>Math.hypot(a[16*i+12]-x,a[16*i+14]-z)<.001);
        assert.ok(i!==undefined,model+' lost root at LOD'+lod);
        placements.push([...a.slice(16*i,16*i+16),...mesh.instanceColor.array.slice(i*3,i*3+3)]);
      }
    }
    if (entry.levels[3]) assert.ok(!meshes.some(m=>entry.levels[3].some(part=>part.geometry===m.geometry)));
  }
  if (crown) {
    assert.equal(placements.length,5);
    for (const placement of placements) assert.deepEqual(placement,placements[0]);
  }
  testGrove.build(tile,{x,z,playerY},VEGETATION.high,true);
  for (const mesh of testGrove.patches.get(tile).meshes) {
    const levels=mesh.userData.entry.levels;
    assert.ok(levels.at(-1).some(p=>p.geometry===mesh.geometry));
  }
}
// Locate a mixed deciduous/meadow edge from the habitat data. A fixed world
// point can be deep in a different stand after moving the mountain ranges.
let litterTile,forestView;
for (const tile of scheduler.tiles) {
  if (!tile.hasMeadow) continue;
  const root=testGrove.rootsFor(tile).find(({x,z,form,rank})=>form.model==='orchid' && rank<.6 &&
    regionAt(x,z)==='deciduous' &&
    [[12,0],[-12,0],[0,12],[0,-12]].some(([dx,dz])=>regionAt(x+dx,z+dz)==='meadow' &&
      Math.floor((x+dx+HALF_WORLD)/CHUNK_SIZE)===tile.cx &&
      Math.floor((z+dz+HALF_WORLD)/CHUNK_SIZE)===tile.cz));
  if (!root) continue;
  const {x,z}=root;
  litterTile=tile;
  forestView={x,z,playerY:sampleTerrainHeight(x,z)+EYE_HEIGHT};
  break;
}
assert.ok(litterTile);
console.log('Seasonal forest edge',forestView.x,forestView.z);
testGrove.build(litterTile,forestView,VEGETATION.high,false);
const litterVisible=()=>testGrove.patches.get(litterTile).meshes.some(mesh=>mesh.userData.entry?.key==='litter');
assert.ok(litterVisible());
const floorMeshes=testGrove.patches.get(litterTile).meshes;
assert.ok(floorMeshes.some(m=>m.isInstancedMesh && m.name.startsWith('Woodland_meadow_')));
assert.ok(!floorMeshes.some(m=>/shrub/i.test(m.name)) && !streamer.entries.has('shrubCrown'));
assert.ok(!floorMeshes.some(m=>m.name.includes('_flower_')));
// With the tile deliberately outside the rebuild queue, a switch must still
// hide obsolete materials before the next frame. Drop terrain invalidations
// left by the preceding collision and overview tests.
testGrove.dirty.clear();
assert.equal(testGrove.queue.length,0);
testGrove.update([],forestView,season,QUALITY_PRESETS.high,false);
season.setSeason('spring');
testGrove.update([],forestView,season,QUALITY_PRESETS.high,false);
assert.equal(testGrove.patches.get(litterTile).meshes,floorMeshes);
assert.ok(!floorMeshes.some(m=>m.visible && m.userData.entry?.key==='litter'));
testGrove.build(litterTile,forestView,VEGETATION.high,false);
assert.ok(!litterVisible());
assert.ok(testGrove.patches.get(litterTile).meshes.some(m=>m.name.includes('_flower_')));
season.setSeason('autumn');
testGrove.update([],forestView,season,QUALITY_PRESETS.high,false);
assert.ok(!testGrove.patches.get(litterTile).meshes.some(m=>m.visible && m.name.includes('_flower_')));

// Test real triangles at the field margin, independently of the region grid.
const bank={x:76,z:-155,groundY:sampleTerrainHeight(76,-155),yaw:0};
bank.playerY=bank.groundY+EYE_HEIGHT;
scheduler.setQuality(QUALITY_PRESETS.low);
do scheduler.update(bank.x,bank.z); while (scheduler.stats.pending);
do scheduler.wheat.sync(bank,scheduler.loaded,QUALITY_PRESETS.low,false); while (scheduler.wheat.pending);
let shoreClumps=0;
for (const {mesh,band} of scheduler.wheat.batches.values()) {
  if (band || !mesh) continue;
  for (let i=0;i<mesh.count;i++) {
    const a=mesh.instanceMatrix.array,j=i*16,x=a[j+12],z=a[j+14];
    assert.ok(!waterInfo(x,z));
    if (waterNearby(x,z,5)) shoreClumps++;
  }
}
console.log('Near wheat clumps within 5 m of stream',shoreClumps);
assert.ok(shoreClumps>40);
scheduler.wheat.clear();

// Cross into an actual wheat field and change quality without moving.
const groundY = sampleTerrainHeight(-315,370);
const player = { x: -315, z: 370, yaw: 1.69, groundY, playerY:groundY + EYE_HEIGHT };
const densities = [], wheatTriangles=[];
assert.equal(bands.length,4);
for (let i=1;i<bands.length;i++) assert.ok(bands[i].start<bands[i-1].end);
assert.ok(bands[0].end>=32 && bands[3].end>=300);
let disposedMeshes = 0, expectedMeshes = 0, textures = 0;
for (const quality of [QUALITY_PRESETS.low, QUALITY_PRESETS.medium, QUALITY_PRESETS.high]) {
  scheduler.setQuality(quality);
  do scheduler.update(player.x, player.z); while (scheduler.stats.pending);
  scheduler.animate(player, .016);
  await streamer.entries.get('wheat').promise;
  do scheduler.animate(player, .016); while (scheduler.wheat.pending);
  assert.deepEqual(streamer.errors,[]);
  const field = scheduler.wheat;
  const stats = field.stats();
  assert.ok(stats.instances.every(n => n > 0));
  densities.push(stats.instances.reduce((a,b) => a+b));
  wheatTriangles.push(stats.instances.reduce((sum,n,i)=>sum+n*trianglesByModel.wheat[bands[i].lod],0));
  const baseline={low:323920,medium:439712,high:588744};
  console.log(quality.id,stats.instances,'wheat triangles',wheatTriangles.at(-1),'batches',stats.batches);
  assert.ok(wheatTriangles.at(-1)<=baseline[quality.id]);
  const outerRanges=new Set();
  if (densities.length === 1) {
    for (const name of ['map', 'normalMap', 'roughnessMap']) field.material[name].addEventListener('dispose', () => textures++);
  }
  assert.ok(stats.ready);
  for (const cell of field.batches.values()) {
    const {mesh, owner} = cell;
    assert.equal(scheduler.loaded.get(owner).lod, cell.terrainLod);
    assert.ok(cell.terrainLod <= (cell.band >= 2 ? 1 : 0));
    if (!mesh) continue;
    expectedMeshes++;
    mesh.addEventListener('dispose', () => disposedMeshes++);
    assert.ok(mesh.isInstancedMesh);
    assert.equal(mesh.geometry,streamer.entries.get('wheat').levels[bands[cell.band].lod][0].geometry);
    assert.equal(mesh.castShadow,quality.id!=='low' && !cell.band);
    for (let i = 0; i < mesh.count; i += 1) {
      const index = i * 16, a = mesh.instanceMatrix.array;
      const x = a[index + 12], y = a[index + 13], z = a[index + 14];
      const kind = mesh.instanceColor.getX(i);
      assert.ok(wheatWeight(x,z) > .32 && !waterInfo(x,z));
      const span=Math.hypot(a[index],a[index+2]);
      assert.ok(Math.hypot(a[index+1],a[index+9])/span<=.13001);
      const distance = roadDistance(x,z);
      assert.ok(distance >= PATH_RADIUS);
      assert.equal(kind,cell.band);
      if (kind===3) outerRanges.add(Math.floor(Math.hypot(x-player.x,z-player.z)/10));
      const {sink}=bands[cell.band];
      if (cell.terrainLod === 0) assert.ok(Math.abs(y - sampleTerrainHeight(x,z) + sink) < .001);
      const head = a[index + 5]*WHEAT.visibleTip - sink;
      assert.ok(head >= 1.15 && head <= 1.35);
    }
  }
  for (let i=10;i<Math.floor(bands[3].end/10);i++) assert.ok(outerRanges.has(i),'missing far clumps at '+i*10);
}
assert.ok(densities[0] < densities[1] && densities[1] < densities[2]);
for (let i = 0; i < 100; i++) scheduler.wheat.adapt(.04);
assert.equal(scheduler.wheat.tier, 0);
for (let i = 0; i < 1220; i++) scheduler.wheat.adapt(1/60);
assert.equal(scheduler.wheat.tier, 2);
const walk={...player};
for (let i=0;i<12;i++) {
  walk.z-=.5;
  walk.groundY=sampleTerrainHeight(walk.x,walk.z);
  walk.playerY=walk.groundY+EYE_HEIGHT;
  scheduler.wheat.updateWind(walk,.05);
}
const {player:contact,trail,heading}=scheduler.wheat.wind;
assert.equal(contact.value.z,1);
assert.equal(heading.value.y,-1);
assert.ok(trail.value.some(point=>point.w && point.y>walk.z+1));
for (let i=0;i<23;i++) scheduler.wheat.updateWind(walk,.05);
assert.ok(trail.value.every(point=>point.y===walk.z));
const fly={...walk,playerY:walk.playerY+200,creative:true};
do scheduler.animate(fly,.016); while (scheduler.wheat.pending);
assert.ok(scheduler.wheat.stats().instances[3]>0);
scheduler.animate({...fly,playerY:walk.playerY+410}, .016);
assert.equal(contact.value.z,0);
assert.equal(scheduler.wheat.batches.size,0);
scheduler.setOverview(true);
scheduler.animate({...player,overview:true}, .016);
assert.equal(disposedMeshes, expectedMeshes);
for (let i=0;i<91;i++) streamer.collect();
assert.equal(textures, 3);
assert.equal(scheduler.wheat.batches.size, 0);
assert.equal(scene.children.length, CHUNK_COUNT + 1);
let groundReleased=0;
const maps=scheduler.material.userData.textures;
for (const texture of maps) texture.addEventListener('dispose',()=>groundReleased++);
scheduler.dispose();
assert.equal(groundReleased,maps.length);
assert.equal(scheduler.cover.blocks.size+scheduler.horizon.children.length,0);
assert.equal(testGrove.patches.size+testGrove.assets.entries.size+testGrove.templates.size,0);
assert.equal(scheduler.stats.loaded + streamer.stats.resident + scene.children.length, 0);
const collisionFaces = verifyCollisionGrid();
console.log(JSON.stringify({ ok: true, spawnHeight, collisionFaces, waterNodes: bed.length, wheatPercent: coverage.wheat, densities, disposedMeshes, overviewChunks: CHUNK_COUNT, triangles, disposedChunks: scheduler.stats.disposed }));
