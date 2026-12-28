import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, HALF_WORLD, LANDMARKS, VEGETATION } from './config.js?v=20261228-5';
import { regionAt, roadDistance, waterNearby, wheatWeight } from './biomes.js?v=20261228-5';
import { hash2 } from './noise.js?v=20261228-5';
import { rootPlane } from './wheat.js?v=20261228-5';
import { woodlandGeometry } from './woodland-geometry.js?v=20261228-5';
import { woodlandMaterials } from './woodland-material.js?v=20261228-5';

// Nominal crown width and height in metres, atlas silhouette and occupancy.
const species = {
  deciduous: [9.6, 13, 8, .76],
  orchard: [6.4, 4.9, 10, .84],
  bamboo: [5.8, 11.8, 11, .98],
  ancient: [34, 25, 13, 1],
  meadow: [5.2, .58, 12, .86],
  wheat: [8.4, 1.28, 15, 1],
};

function scatter(tile,side,visit) {
  const step = CHUNK_SIZE/side;
  for (let iz=0;iz<side;iz++) for (let ix=0;ix<side;ix++) {
    const u = tile.cx*side+ix, v = tile.cz*side+iz;
    const x = (u+.09+.82*hash2(u+61,v))*step-HALF_WORLD;
    const z = (v+.09+.82*hash2(u,v+81))*step-HALF_WORLD;
    visit(x,z,hash2(u+399,v+84));
  }
}

// Permanent low-cost seeds are independent of quality and LOD. A retreating
// tree is replaced at the same root, with the same tint and crown dimensions.
function seeds(tile) {
  const roots = [];
  scatter(tile,14,(x,z,pick) => {
    const kind = regionAt(x,z);
    if (!species[kind] || kind==='ancient' || pick > species[kind][3]) return;
    const width = species[kind][0];
    if (roadDistance(x,z,6) < (kind==='wheat' ? 5.5 : kind==='meadow' ? 3.7 : 2.6)) return;
    if (waterNearby(x,z,width*.52)) return;
    if (kind==='wheat' && wheatWeight(x,z)<.46) return;
    roots.push({kind,x,z,rank:pick/species[kind][3]});
  });
  for (const [x,z] of LANDMARKS) {
    if (Math.floor((x+HALF_WORLD)/CHUNK_SIZE)===tile.cx && Math.floor((z+HALF_WORLD)/CHUNK_SIZE)===tile.cz)
      roots.push({kind:'ancient',x,z,rank:0});
  }
  return roots;
}

function drop(meshes) {
  for (const mesh of meshes) {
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
  }

  build(tile,state,preset,overview) {
    const previous = this.patches.get(tile);
    const roots = previous?.roots ?? seeds(tile);
    const groups = new Map(), plane = new T.V();
    const add = (kind,x,z,rank,detail=false) => {
      const [w,h,atlas] = species[kind];
      const cereal = kind==='wheat', meadow = kind==='meadow';
      if (rank > preset.density && !cereal) return;
      rootPlane(tile,x,z,plane);
      if (cereal && Math.hypot(plane.x,plane.z)>.42) return;
      const distance = overview ? Infinity : Math.hypot(x-state.x,z-state.z,plane.y-state.playerY);
      const seed = hash2(x,z), hue = hash2(x+31,z+89);
      // Stagger transitions over a belt, never switch an entire chunk at once.
      const bias = .84+.32*seed;
      const near = preset.near*bias, mid = preset.mid*bias;
      let level = distance<near ? 0 : distance<mid ? 1 : 2;
      if (kind==='ancient') level = distance<140 ? 0 : distance<510 ? 1 : 2;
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
      let scale = .79+.42*seed;
      if (kind==='ancient') scale = 1;
      const width = meadow && detail ? (level===0 ? .98 : 2.45)*scale : cereal ? w : w*scale;
      const height = cereal ? h+.10*(hue-.5) : h*scale*(.92+.16*hue);
      const tilt = meadow || cereal;
      groups.get(key).items.push({x,z,y:plane.y-(tilt ? .065 : .18),width,height,
        dx:tilt ? plane.x : 0,dz:tilt ? plane.z : 0, angle:6.283*hash2(x-6,z+51),hue,
        slot:atlas+(kind==='deciduous' && seed>.5 ? 1 : 0), light:.77+.41*hash2(z,x)});
    };
    for (const root of roots) add(root.kind,root.x,root.z,root.rank);
    const bounds = tile.mesh.geometry.boundingSphere;
    const range = Math.hypot(bounds.center.x-state.x,bounds.center.z-state.z);
    if (!overview && tile.hasMeadow && range < preset.mid*.65+74) {
      // Only the neighbourhood of the camera receives individual blades.
      scatter(tile,35,(x,z,r) => {
        const distance = Math.hypot(x-state.x,z-state.z);
        if (distance>preset.mid*.65 || r>preset.density || roadDistance(x,z)<2.35) return;
        if (regionAt(x,z)==='meadow') add('meadow',x,z,r,true);
      });
      if (range < preset.near*.75+74) scatter(tile,78,(x,z,r) => {
        if (Math.hypot(x-state.x,z-state.z)>preset.near*.75 || r>preset.density || roadDistance(x,z)<1.62) return;
        if (regionAt(x,z)==='meadow' && Math.hypot(x-state.x,z-state.z)<preset.near*.64*(.84+.32*hash2(x,z)))
          add('meadow',x,z,r,true);
      });
    }
    const meshes = [], matrix = new T.e(), color = new T.C();
    for (const [key,{kind,level,variant,items}] of groups) {
      if (!this.templates.has(key)) this.templates.set(key,woodlandGeometry(kind,level,variant));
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
    this.patches.set(tile,{roots,meshes,near:!overview && range < preset.mid*1.17+96});
  }

  update(tiles,state,season,quality,overview) {
    this.surface.update(season);
    const preset = VEGETATION[quality.id];
    const last = this.last;
    const change = !last || last.preset!==preset || last.overview!==overview;
    if (change || Math.hypot(state.x-last.x,state.z-last.z,state.playerY-last.y)>=12) {
      this.last = {x:state.x,z:state.z,y:state.playerY,preset,overview};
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
    this.surface.dispose();
  }
}
