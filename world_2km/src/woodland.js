import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, HALF_WORLD, GRID_SIZE, LANDMARKS, VEGETATION } from './config.js?v=20261228-8';
import { regionAt, roadDistance, waterNearby, wheatWeight } from './biomes.js?v=20261228-8';
import { hash2, valueNoise } from './noise.js?v=20261228-8';
import { sampleTerrainHeight } from './height.js?v=20261228-8';
import { rootPlane } from './wheat.js?v=20261228-8';
import { coverGeometry } from './woodland-geometry.js?v=20261228-8';
import { woodlandMaterials } from './woodland-material.js?v=20261228-8';

import { TreeAssets, canopyTint } from './tree-assets.js?v=20261228-8';
import { treePlacement, trunkCircles, slide } from './tree-placement.js?v=20261228-8';

// Canopy clearance, occupancy and minimum centre separation in metres.
const species = {
  deciduous: [5.1,.73,3.7], orchard: [3.2,.81,3.4], bamboo: [3.5,.91,2.9],
  meadow: [2.6,.86,0], wheat: [4.4,1,0],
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
    const chance=spacing ? occupancy*(.78+.36*valueNoise(x*.022,z*.022)) : occupancy;
    if (pick>chance || waterNearby(x,z,radius)) return;
    if (roadDistance(x,z,6) < (kind==='wheat' ? 5.5 : kind==='deciduous' ? 3.15 : 3.7)) return;
    if (kind==='wheat' && wheatWeight(x,z)<.46) return;
    if (spacing) {
      if (crowded(u,v,x,z,pick,spacing)) return;
      const grade=Math.hypot(sampleTerrainHeight(x+2,z)-sampleTerrainHeight(x-2,z),
        sampleTerrainHeight(x,z+2)-sampleTerrainHeight(x,z-2))/4;
      if (grade>(kind==='orchard' ? .33 : .82)) return;
    }
    roots.push({kind,x,z,rank:pick/chance});
  });
  for (const [x,z] of LANDMARKS) {
    if (Math.floor((x+HALF_WORLD)/CHUNK_SIZE)===tile.cx && Math.floor((z+HALF_WORLD)/CHUNK_SIZE)===tile.cz)
      roots.push({kind:'ancient',x,z,rank:0});
  }
  for (const root of roots) if (root.kind!=='wheat' && root.kind!=='meadow') root.form=treePlacement(root,false);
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
  constructor(breeze) {
    this.surface = woodlandMaterials(breeze);
    this.templates = new Map();
    this.patches = new Map();
    this.dirty = new Set();
    this.queue = [];
    this.assets = new TreeAssets(this.surface.uniforms,this.dirty);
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
    const batch = (key,group,item) => {
      if (!groups.has(key)) groups.set(key,{...group,items:[]});
      groups.get(key).items.push(item);
    };
    const add = (kind,x,z,rank,detail=false,form=null) => {
      const [radius] = species[kind] || [];
      const cereal = kind==='wheat', meadow = kind==='meadow';
      if (rank > preset.density && !cereal) return;
      rootPlane(tile,x,z,plane);
      if (cereal && Math.hypot(plane.x,plane.z)>.27) return;
      const distance = overview ? Infinity : Math.hypot(x-state.x,z-state.z,plane.y-state.playerY);
      const seed = hash2(x,z), hue = hash2(x+31,z+89);
      // Stagger transitions over a belt, never switch an entire chunk at once.
      const bias = .84+.32*seed;
      const near = preset.near*bias, mid = preset.mid*bias;
      let level = distance<near ? 0 : distance<mid ? 1 : 2;
      if (form) {
        const {model,slot,width,height,yaw,orchard}=form;
        const bamboo=model==='bamboo', elder=model==='elder';
        const full=distance<near*.32;
        if (elder) level=distance<100?0:distance<460?1:2;
        if (bamboo) level=distance<near*.82?0:distance<mid*.84?1:2;
        if (level<2) {
          let key=model, lod=level;
          if (!elder && !bamboo) {
            if (model==='island1') lod=full?0:level+1;
            else if (full) key+='-full';
          }
          let entry=this.assets.request(key,tile);
          if (!entry && key.endsWith('-full')) {
            key=model;
            entry=this.assets.request(model,tile);
          }
          if (entry) {
            const leaf=canopyTint(hue,orchard);
            const slope=Math.hypot(plane.x,plane.z);
            const y=plane.y-(elder ? .48 : .16+.32*slope);
            const {stems}=treePlacement({x,z,kind});
            const count=bamboo && level===1 ? Math.ceil(stems.length*.57) : stems.length;
            for (let i=0;i<count;i++) {
              const stem=stems[i];
              if (bamboo) plane.y=sampleTerrainHeight(stem.x,stem.z);
              const a=Math.cos(stem.yaw),b=Math.sin(stem.yaw);
              const m=new T.e().set(stem.sx*a,stem.sy*stem.lean*a,-stem.sx*b,stem.x,
                0,stem.sy,0,bamboo?plane.y-.13:y,
                stem.sx*b,stem.sy*stem.lean*b,stem.sx*a,stem.z,0,0,0,1);
              for (const item of entry.levels[lod]) {
                const tint=item.part==='leaf'?leaf:bamboo?[1.08,1.07,1.22]:[1.04,1.01,.97];
                batch(key+'_'+lod+'_'+item.part,{entry,item,level},{matrix:m,tint});
              }
              if (orchard && distance<near*.72 && this.surface.uniforms.seasonIndex.value===2) {
                const apple=this.assets.request('apple',tile);
                if (!apple) continue;
                const limb=entry.levels[lod].find(t=>t.part==='limb').geometry.attributes.position;
                for (let i=0;i<16;i++) {
                  const index=Math.floor(hash2(x+i,z-17)*limb.count);
                  const point=new T.V().fromBufferAttribute(limb,index).applyMatrix4(m);
                  const size=.84+.34*hash2(x+i,z);
                  const matrix=new T.e().makeScale(size,size,size);
                  matrix.setPosition(point.x,point.y-.081*size,point.z);
                  batch('fruit',{entry:apple,item:apple.levels[0][0],level},{matrix,tint:[1.13,.94,.76]});
                }
              }
            }
            return;
          }
        }
        // A real projection of the same tree covers async loading and the far tier.
        batch('skyline',{level:2},{x,z,y:plane.y-.2,width,height,dx:0,dz:0,angle:yaw,
          slot,hue:orchard?2+hue:hue,light:.87+.26*seed});
        return;
      }
      if (meadow) {
        level = distance < near*.64 ? 0 : distance < mid*.55 ? 1 : 2;
        if (detail === (level===2)) return;
      }
      if (cereal) {
        if (distance < 148) return;
        level = 2;
      }
      const variant = level===0 && (meadow ? hue<.23 : seed<.5) ? 1 : 0;
      const key = level===2 ? 'skyline' : kind+'_'+level+'_'+variant;
      if (!groups.has(key)) groups.set(key,{kind,level,variant,items:[]});
      const scale = .79+.42*seed;
      const width = meadow && detail ? (level===0 ? .98 : 2.45)*scale : 2*radius*(cereal ? 1 : scale);
      const height = cereal ? 1.28+.10*(hue-.5) : .58*scale*(.92+.16*hue);
      groups.get(key).items.push({x,z,y:plane.y-.065,width,height,
        dx:plane.x,dz:plane.z, angle:6.283*hash2(x-6,z+51),hue,
        slot:meadow?14:15, light:.77+.41*hash2(z,x)});
    };
    for (const root of roots) add(root.kind,root.x,root.z,root.rank,false,root.form);
    const bounds = tile.mesh.geometry.boundingSphere;
    const range = Math.hypot(bounds.center.x-state.x,bounds.center.z-state.z);
    if (!overview && tile.hasMeadow && range < preset.mid*.65+74) {
      // Only the neighbourhood of the camera receives individual blades.
      scatter(tile,35,(x,z,r) => {
        const distance = Math.hypot(x-state.x,z-state.z);
        if (distance>preset.mid*.65 || r>preset.density || roadDistance(x,z)<2.35) return;
        if (regionAt(x,z)==='meadow') add('meadow',x,z,r,true);
      },state,preset.mid*.65);
      if (range < preset.near*.75+74) scatter(tile,78,(x,z,r) => {
        if (Math.hypot(x-state.x,z-state.z)>preset.near*.75 || r>preset.density || roadDistance(x,z)<1.62) return;
        if (regionAt(x,z)==='meadow' && Math.hypot(x-state.x,z-state.z)<preset.near*.64*(.84+.32*hash2(x,z)))
          add('meadow',x,z,r,true);
      },state,preset.near*.75);
    }
    const meshes = [], matrix = new T.e(), color = new T.C();
    for (const [key,{level,variant,items,entry,item}] of groups) {
      if (entry) {
        const mesh=new T.I(item.geometry,item.material,items.length);
        mesh.name='Tree_'+key;
        mesh.userData.entry=entry;
        entry.refs++;
        mesh.castShadow=level===0 && preset.shadow>0;
        mesh.receiveShadow=preset.shadow>0;
        items.forEach(({matrix,tint},i)=>{
          mesh.setMatrixAt(i,matrix);
          mesh.setColorAt(i,color.setRGB(...tint));
        });
        mesh.computeBoundingSphere();
        mesh.boundingSphere.radius+=.3;
        tile.mesh.add(mesh);
        meshes.push(mesh);
        continue;
      }
      if (!this.templates.has(key)) this.templates.set(key,coverGeometry(level===2,!!variant,level===0));
      const mesh = new T.I(this.templates.get(key),this.surface.materials[Number(level===2)],items.length);
      mesh.name = 'Woodland_'+key;
      mesh.castShadow = level===0 && preset.shadow>0;
      mesh.receiveShadow = level!==2 && preset.shadow>0;
      let index = 0;
      for (const p of items) {
        const a = Math.cos(p.angle)*p.width, b = Math.sin(p.angle)*p.width;
        matrix.set(a,0,-b,p.x, a*p.dx+b*p.dz,p.height,a*p.dz-b*p.dx,p.y,
          b,0,a,p.z, 0,0,0,1);
        mesh.setMatrixAt(index,matrix);
        mesh.setColorAt(index++,color.setRGB(p.slot,p.hue,p.light));
      }
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius += 1;
      tile.mesh.add(mesh);
      meshes.push(mesh);
    }
    if (previous) drop(previous.meshes);
    this.patches.set(tile,{roots,meshes,density:preset.density,near:!overview && range < preset.mid*1.17+96});
  }

  update(tiles,state,season,quality,overview) {
    this.surface.update(season);
    this.assets.collect();
    const preset = VEGETATION[quality.id];
    const last = this.last;
    const change = !last || last.preset!==preset || last.overview!==overview;
    const fruitChanged = last && last.season!==season.season;
    if (change || fruitChanged || Math.hypot(state.x-last.x,state.z-last.z,state.playerY-last.y)>=5) {
      this.last = {x:state.x,z:state.z,y:state.playerY,preset,overview,season:season.season};
      for (const tile of tiles) {
        const c = tile.mesh.geometry.boundingSphere.center;
        const range = Math.hypot(c.x-state.x,c.z-state.z);
        const patch = this.patches.get(tile);
        const near = range < preset.mid*1.17+96 || patch?.roots.some(r => r.kind==='ancient');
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
    // Bound startup and teleport costs. Far cards survive eviction of terrain
    // detail and are anchored again when their coarse grid is installed.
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
    // On a teleport the old near tile can still be visible from afar.
    // Swap in its silhouettes before disposing its detailed instance buffers.
    if (patch.meshes.some(mesh => mesh.name!=='Woodland_skyline')) {
      this.build(tile,this.last,this.last.preset,true);
    }
    this.dirty.add(tile);
  }

  dispose() {
    for (const patch of this.patches.values()) drop(patch.meshes);
    this.patches.clear();
    this.queue.length = 0;
    this.dirty.clear();
    for (const geometry of this.templates.values()) geometry.dispose();
    this.templates.clear();
    this.assets.dispose();
    this.collisions.clear();
    this.surface.dispose();
  }
}
