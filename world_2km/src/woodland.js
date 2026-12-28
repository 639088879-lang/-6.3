import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, HALF_WORLD, GRID_SIZE, LANDMARKS, VEGETATION } from './config.js?v=20261228-10';
import { regionAt, roadDistance, waterNearby, wheatWeight } from './biomes.js?v=20261228-10';
import { hash2, valueNoise, smoothstep } from './noise.js?v=20261228-10';
import { sampleTerrainHeight } from './height.js?v=20261228-10';
import { rootPlane } from './wheat.js?v=20261228-10';
import { meadowGeometry } from './woodland-geometry.js?v=20261228-10';
import { woodlandMaterials } from './woodland-material.js?v=20261228-10';

import { treeMaterial, canopyTint, prepareBroadleaf } from './tree-assets.js?v=20261228-10';
import { treePlacement, rootSink, trunkCircles, slide } from './tree-placement.js?v=20261228-10';

// Canopy clearance, occupancy and minimum centre separation in metres.
const species = {
  deciduous: [5.1,.73,3.7], orchard: [3.2,.81,3.4], bamboo: [3.5,.91,2.9],
};

// Break up the jittered grid, including neighbours in adjacent chunks.
// Only a lower-ranked seed can displace this one, independent of load order.
function crowded(u,v,x,z,rank,spacing) {
  const step=CHUNK_SIZE/14;
  for (let a=u-1;a<=u+1;a++) for (let b=v-1;b<=v+1;b++) {
    if (hash2(a+399,b+84)>=rank) continue;
    const dx=(a+.09+.82*hash2(a+61,b))*step-HALF_WORLD-x;
    const dz=(b+.09+.82*hash2(a,b+81))*step-HALF_WORLD-z;
    if (dx*dx+dz*dz<spacing*spacing) return true;
  }
  return false;
}

function scatter(tile,side,visit,center=null,radius=Infinity) {
  const step = CHUNK_SIZE/side;
  // Only hash the cells that could contain a detailed tuft, preserving
  // the original world-space seeds when the player crosses a chunk seam.
  const start = (p,c) => Math.max(0,Math.floor((p-radius+HALF_WORLD)/step)-c*side);
  const end = (p,c) => Math.min(side,Math.ceil((p+radius+HALF_WORLD)/step)-c*side);
  const x0=center ? start(center.x,tile.cx) : 0, x1=center ? end(center.x,tile.cx) : side;
  const z0=center ? start(center.z,tile.cz) : 0, z1=center ? end(center.z,tile.cz) : side;
  for (let iz=z0;iz<z1;iz++) for (let ix=x0;ix<x1;ix++) {
    const u = tile.cx*side+ix, v = tile.cz*side+iz;
    const x = (u+.09+.82*hash2(u+61,v))*step-HALF_WORLD;
    const z = (v+.09+.82*hash2(u,v+81))*step-HALF_WORLD;
    visit(x,z,hash2(u+399,v+84),u,v);
  }
}

// Permanent low-cost seeds are independent of quality and LOD. A retreating
// tree is replaced at the same root, with the same tint and crown dimensions.
function seeds(tile) {
  const roots = [];
  scatter(tile,14,(x,z,pick,u,v) => {
    const kind = regionAt(x,z);
    if (!species[kind]) return;
    const [radius,occupancy,spacing]=species[kind];
    const chance=occupancy*(.78+.36*valueNoise(x*.022,z*.022));
    if (pick>chance || waterNearby(x,z,radius)) return;
    if (roadDistance(x,z,6)<(kind==='deciduous' ? 3.15 : 3.7) || wheatWeight(x,z)>=.48) return;
    if (crowded(u,v,x,z,pick,spacing)) return;
    const grade=Math.hypot(sampleTerrainHeight(x+2,z)-sampleTerrainHeight(x-2,z),
      sampleTerrainHeight(x,z+2)-sampleTerrainHeight(x,z-2))/4;
    if (grade>(kind==='orchard' ? .33 : .82)) return;
    roots.push({kind,x,z,rank:pick/chance});
  });
  for (const [x,z] of LANDMARKS) {
    if (Math.floor((x+HALF_WORLD)/CHUNK_SIZE)===tile.cx && Math.floor((z+HALF_WORLD)/CHUNK_SIZE)===tile.cz)
      roots.push({kind:'ancient',x,z,rank:0});
  }
  for (const root of roots) root.form=treePlacement(root,false);
  return roots;
}

function drop(meshes) {
  for (const mesh of meshes) {
    if (mesh.userData.entry) mesh.userData.entry.refs--;
    mesh.removeFromParent();
    mesh.dispose();
  }
}

export class Woodland {
  constructor(breeze,assets) {
    this.surface = woodlandMaterials(breeze);
    this.surface.uniforms.crownView={value:new T.z()};
    this.templates = new Map();
    this.patches = new Map();
    this.dirty = assets.dirty;
    this.queue = [];
    this.assets = assets;
    this.decorate = (material,part,key)=>treeMaterial(material,part,key,this.surface.uniforms);
    this.collisions = new Map();
    this.seedCache = new WeakMap();
  }

  rootsFor(tile) {
    if (!this.seedCache.has(tile)) this.seedCache.set(tile,seeds(tile));
    return this.seedCache.get(tile);
  }

  // Query only the chunks touched by the swept player bounds, including
  // neighbours whose leaning trunks or culms extend beyond their owner.
  move(tiles,state,dx,dz,quality) {
    if (state.creative) return {x:state.x+dx,z:state.z+dz};
    const {x,z}=state, candidates=[];
    const density=VEGETATION[quality.id].density;
    const cell=v=>Math.floor((v+HALF_WORLD)/CHUNK_SIZE);
    // Include the possible sideways deflection of a high-speed sweep.
    const reach=Math.hypot(dx,dz)+5;
    const bin=v=>Math.floor(v/8);
    for (let cz=cell(z-reach);cz<=cell(z+reach);cz++) for (let cx=cell(x-reach);cx<=cell(x+reach);cx++) {
      if (cx<0 || cz<0 || cx>=GRID_SIZE || cz>=GRID_SIZE) continue;
      const tile=tiles[cz*GRID_SIZE+cx];
      const active=this.patches.get(tile)?.density ?? density;
      let cache=this.collisions.get(tile);
      if (cache?.density!==active) {
        const bins=new Map();
        for (const root of this.rootsFor(tile)) {
          if (!root.form || root.rank>active) continue;
          for (const c of trunkCircles(root)) {
            const key=bin(c.x)+bin(c.z)*512;
            if (!bins.has(key)) bins.set(key,[]);
            bins.get(key).push(c);
          }
        }
        cache={density:active,bins};
        this.collisions.set(tile,cache);
      }
      for (let i=bin(x-reach);i<=bin(x+reach);i++) for (let j=bin(z-reach);j<=bin(z+reach);j++) {
        const binCircles=cache.bins.get(i+j*512);
        if (binCircles) candidates.push(...binCircles);
      }
    }
    return slide(x,z,dx,dz,candidates);
  }

  build(tile,state,preset,overview) {
    this.assets.forget(tile);
    const previous = this.patches.get(tile);
    const roots = this.rootsFor(tile);
    const groups = new Map(), plane = new T.V();
    const center = tile.mesh.geometry.boundingSphere.center;
    const range = Math.hypot(center.x-state.x,center.z-state.z);
    const distance = (x,z) => overview ? Infinity : Math.hypot(x-state.x,z-state.z,plane.y-state.playerY);
    const batch = (key,group,matrix,tint) => {
      if (!groups.has(key)) groups.set(key,{...group,items:[]});
      groups.get(key).items.push({matrix,tint});
    };
    const modelBatch = (entry,lod,matrix,leaf,level=lod) => {
      for (const part of entry.levels[level]) {
        const item=lod===2 && part.part==='wood' && entry.branches ? entry.branches : part;
        if (item.part==='fruit' && this.surface.uniforms.seasonIndex.value!==2) continue;
        // Several primitives share a botanical part but have distinct UVs and maps.
        const key=entry.key+'_'+lod+'_'+item.part+'_'+item.material.name;
        const tint=item.part==='leaf' || item.part.startsWith('crown') ? leaf : [1,1,1];
        batch(key,{entry,geometry:item.geometry,material:item.material,lod},matrix,tint);
      }
    };
    const floorMatrix = (x,z,yaw,width,height,offset) => {
      const a=Math.cos(yaw)*width, b=Math.sin(yaw)*width;
      return new T.e().set(a,0,-b,x, a*plane.x+b*plane.z,height,a*plane.z-b*plane.x,plane.y+offset,
        b,0,a,z, 0,0,0,1);
    };
    for (const root of roots) {
      const {x,z,rank,form:{model}}=root;
      if (rank>preset.density) continue;
      rootPlane(tile,x,z,plane);
      const d=distance(x,z), bias=.84+.32*hash2(x,z);
      const near=preset.near*bias, mid=preset.mid*bias;
      const bamboo=model==='bamboo', elder=model==='elder';
      const lod=elder ? Number(d>100) : d<near*.29 ? 0 : d<near ? 1 : d<mid ? 2 : 3;
      // The small, independently streamed crowns also cover a close approach
      // while the detailed GLB is being decoded. Never draw the pruned LOD3 wood.
      const broadleaf=!bamboo && !elder;
      const thinning=broadleaf ? .48 : .74;
      if (lod===3 && rank>preset.density*(1-thinning*smoothstep(mid,215,d))) continue;
      const entry=broadleaf && lod===3 ? null : this.assets.request(model,this.decorate,tile);
      const crown=broadleaf && (!entry || d>preset.near*.6)
        ? this.assets.request(model+'Crown',this.decorate,tile) : null;
      if (!entry && !crown) continue;
      if (entry && broadleaf) prepareBroadleaf(entry);
      const leaf=canopyTint(hash2(x+31,z+89),model==='orange');
      const sink=rootSink(model,Math.hypot(plane.x,plane.z));
      const {stems}=treePlacement(root);
      const count=bamboo ? Math.min(stems.length,[9,9,4,1][lod]) : 1;
      for (const stem of stems.slice(0,count)) {
        const a=Math.cos(stem.yaw),b=Math.sin(stem.yaw);
        const y=plane.y+plane.x*(stem.x-x)+plane.z*(stem.z-z);
        const ground=bamboo && tile.lod===0 ? sampleTerrainHeight(stem.x,stem.z) : y;
        const matrix=new T.e().set(stem.sx*a,stem.sy*stem.lean*a,-stem.sx*b,stem.x,
          0,stem.sy,0,ground-sink,stem.sx*b,stem.sy*stem.lean*b,stem.sx*a,stem.z,0,0,0,1);
        if (entry) modelBatch(entry,lod,matrix,leaf);
        // Share a single cropped batch through the LOD1/2 transition.
        if (crown) modelBatch(crown,entry ? 2 : 3,matrix,leaf,entry ? 0 : 1);
      }
    }

    if (!overview && range < 120 && roots.length && this.surface.uniforms.seasonIndex.value===2) {
      scatter(tile,32,(x,z,rank)=>{
        if (rank>preset.density || roadDistance(x,z)<2.1 || regionAt(x,z)!=='deciduous') return;
        rootPlane(tile,x,z,plane);
        const d=distance(x,z);
        if (d>33 || Math.hypot(plane.x,plane.z)>.45) return;
        const entry=this.assets.request('litter',this.decorate,tile);
        if (entry) modelBatch(entry,d<6?0:d<15?1:2,
          floorMatrix(x,z,6.283*hash2(z,x),.83+.39*hash2(x,z),1,.025));
      },state,33);
    }
    if (!overview && tile.hasMeadow && range < preset.mid*.65+74) {
      for (const lod of [0,1]) {
        const radius=lod ? preset.mid*.65 : preset.near*.75;
        scatter(tile,lod?35:78,(x,z,r)=>{
          if (r>preset.density || Math.hypot(x-state.x,z-state.z)>radius) return;
          rootPlane(tile,x,z,plane);
          const d=distance(x,z), seed=hash2(x,z), bias=.84+.32*seed;
          if ((d<preset.near*.64*bias)!==(lod===0) || d>preset.mid*.55*bias) return;
          if (roadDistance(x,z)<(lod?2.35:1.62) || regionAt(x,z)!=='meadow') return;
          const hue=hash2(x+31,z+89), flower=!lod && hue<.23;
          const key='meadow_'+lod+'_'+Number(flower);
          if (!this.templates.has(key)) this.templates.set(key,meadowGeometry(flower,!lod));
          const scale=.79+.42*seed, light=.77+.41*hash2(z,x);
          const matrix=floorMatrix(x,z,6.283*hash2(x-6,z+51),(lod?2.45:.98)*scale,.58*scale*(.92+.16*hue),-.065);
          batch(key,{geometry:this.templates.get(key),material:this.surface.material,lod},matrix,[light,light,light]);
        },state,radius);
      }
    }
    const meshes = [], color = new T.C();
    for (const [key,{lod,items,entry,geometry,material}] of groups) {
      const mesh=new T.I(geometry,material,items.length);
      mesh.name=(entry?'Tree_':'Woodland_')+key;
      if (entry) {
        mesh.userData.entry=entry;
        entry.refs++;
      }
      mesh.castShadow=!!entry && entry.key!=='litter' && lod<3 && preset.shadow>0;
      if (material.userData.depth) mesh.customDepthMaterial=material.userData.depth;
      mesh.receiveShadow=preset.shadow>0;
      items.forEach(({matrix,tint},i)=>{
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,color.setRGB(...tint));
      });
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius+=.4;
      tile.mesh.add(mesh);
      meshes.push(mesh);
    }
    if (previous) drop(previous.meshes);
    this.patches.set(tile,{roots,meshes,density:preset.density,near:!overview && range<295});
  }

  update(tiles,state,season,quality,overview) {
    this.surface.update(season);
    this.assets.collect();
    const preset = VEGETATION[quality.id];
    this.surface.uniforms.crownView.value.set(state.x,state.playerY,state.z,overview ? 0 : preset.near);
    const last = this.last;
    const change = !last || last.preset!==preset || last.overview!==overview;
    const fruitChanged = last && last.season!==season.season;
    if (change || fruitChanged || Math.hypot(state.x-last.x,state.z-last.z,state.playerY-last.y)>=5) {
      this.last = {x:state.x,z:state.z,y:state.playerY,preset,overview,season:season.season};
      for (const tile of tiles) {
        const c = tile.mesh.geometry.boundingSphere.center;
        const range = Math.hypot(c.x-state.x,c.z-state.z);
        const patch = this.patches.get(tile);
        const near = range < 295 || patch?.roots.some(r => r.kind==='ancient');
        if (change || near || patch?.near) this.dirty.add(tile);
        if (patch) patch.near = near;
      }
    }
    if (this.dirty.size) {
      const todo = new Set([...this.queue,...this.dirty]);
      this.dirty.clear();
      const distance = tile => {
        const c = tile.mesh.geometry.boundingSphere.center;
        return (c.x-state.x)**2+(c.z-state.z)**2;
      };
      this.queue = [...todo].sort((a,b) => distance(b)-distance(a));
    }
    // Bound startup and teleport costs, rebuilding nearest tiles first.
    const start = performance.now();
    for (let i=0;this.queue.length && i<12;i++) {
      this.build(this.queue.pop(),state,preset,overview);
      if (performance.now()-start>3) break;
    }
  }

  unload(tile) {
    this.assets.forget(tile);
    this.collisions.delete(tile);
    const patch = this.patches.get(tile);
    if (!patch) return;
    drop(patch.meshes);
    this.patches.delete(tile);
    this.dirty.add(tile);
  }

  dispose() {
    for (const patch of this.patches.values()) drop(patch.meshes);
    this.patches.clear();
    this.queue.length = 0;
    this.dirty.clear();
    for (const geometry of this.templates.values()) geometry.dispose();
    this.templates.clear();
    this.collisions.clear();
    this.surface.dispose();
  }
}
