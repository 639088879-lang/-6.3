import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, HALF_WORLD, GRID_SIZE, DISTANT, LANDMARKS, VEGETATION, SPAWN } from './config.js?v=20270102-21';
import { regionAt, roadDistance, waterNearby, surfaceLayers, canPlantGrove, groveDensity, SOLITARY_TREES } from './biomes.js?v=20270102-21';
import { hash2, valueNoise, smoothstep } from './noise.js?v=20270102-21';
import { clearOutlet, intersectsChannel, lakeMargin, riverAt } from './hydrology.js?v=20270102-21';
import { sampleTerrainHeight } from './height.js?v=20270102-21';
import { onPlanks } from './irrigation.js?v=20270102-21';
import { rootPlane } from './wheat.js?v=20270102-21';
import { meadowGeometry, foxtailGeometry } from './woodland-geometry.js?v=20270102-21';
import { woodlandMaterials } from './woodland-material.js?v=20270102-21';

import { clearFoot, rockGeometry, rockMaterial, rockSeeds } from './rocks.js?v=20270102-21';
import { treeMaterial, canopyTint, prepareBroadleaf } from './tree-assets.js?v=20270102-21';
import { treePlacement, rootSink, trunkCircles, slide } from './tree-placement.js?v=20270102-21';

const seedSide=17;

// Break up the jittered grid, including neighbours in adjacent chunks.
// Only a lower-ranked seed can displace this one, independent of load order.
function crowded(u,v,x,z,rank,spacing) {
  const step=CHUNK_SIZE/seedSide;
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
  scatter(tile,seedSide,(x,z,pick,u,v) => {
    // Draw species and stocking independently from the continuous masks.
    // Opposite sides of a contour now share stands and taper into clearings.
    const layers=surfaceLayers(x,z);
    const canopy=layers.conifer+layers.deciduous;
    if (!canPlantGrove(x,z,layers)) return;
    const fir=hash2(u+49,v-7)*canopy<layers.conifer;
    const kind=fir?'conifer':'deciduous';
    const clump=.7*valueNoise(x*.027,z*.027)+.3*valueNoise(x*.071,z*.071);
    const chance=(fir?.99:.94)*(.65+.35*smoothstep(.16,.57,clump))*smoothstep(.05,.9,groveDensity(layers));
    if (pick>=chance || crowded(u,v,x,z,pick,fir?2.95:4.25)) return;
    if (roadDistance(x,z,6)<3.5 || waterNearby(x,z,1.5)) return;
    const grade=Math.hypot(sampleTerrainHeight(x+2,z)-sampleTerrainHeight(x-2,z),
      sampleTerrainHeight(x,z+2)-sampleTerrainHeight(x,z-2))/4;
    if (grade>(fir?2.1:1.88)) return;
    roots.push({kind,x,z,rank:pick/chance,edge:1-canopy});
  });
  for (const [kind,points] of [['ancient',LANDMARKS],['solitary',SOLITARY_TREES]]) for (const [x,z] of points) {
    if (Math.floor((x+HALF_WORLD)/CHUNK_SIZE)===tile.cx && Math.floor((z+HALF_WORLD)/CHUNK_SIZE)===tile.cz)
      roots.push({kind,x,z,rank:0});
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
  constructor(breeze,assets,maps,season) {
    this.surface = woodlandMaterials(breeze,season,maps.leafy_grass);
    this.surface.uniforms.crownView={value:new T.z()};
    this.stone=[maps.mountain_rock,maps.mossy_rock].map(pair=>rockMaterial(pair,this.surface.uniforms));
    this.blocks=new WeakMap();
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

  rocksFor(tile) {
    if (!this.blocks.has(tile)) this.blocks.set(tile,rockSeeds(tile));
    return this.blocks.get(tile);
  }

  // Query only the chunks touched by the swept player bounds, including
  // neighbours whose leaning trunks or boulders extend beyond their owner.
  move(tiles,state,dx,dz,quality) {
    if (state.creative) return {x:state.x+dx,z:state.z+dz};
    const candidates=this.obstacles(tiles,state,Math.hypot(dx,dz),quality);
    return slide(state.x,state.z,dx,dz,candidates);
  }

  obstacles(tiles,{x,z},distance,quality) {
    const candidates=[];
    const density=VEGETATION[quality.id].density;
    const cell=v=>Math.floor((v+HALF_WORLD)/CHUNK_SIZE);
    // Include the possible sideways deflection of a high-speed sweep.
    const reach=distance+5;
    const bin=v=>Math.floor(v/8);
    for (let cz=cell(z-reach);cz<=cell(z+reach);cz++) for (let cx=cell(x-reach);cx<=cell(x+reach);cx++) {
      if (cx<0 || cz<0 || cx>=GRID_SIZE || cz>=GRID_SIZE) continue;
      const tile=tiles[cz*GRID_SIZE+cx];
      const active=this.patches.get(tile)?.density ?? density;
      let cache=this.collisions.get(tile);
      if (cache?.density!==active) {
        const bins=new Map();
        const add=c=>{
          const key=bin(c.x)+bin(c.z)*512;
          if (!bins.has(key)) bins.set(key,[]);
          bins.get(key).push(c);
        };
        for (const root of this.rootsFor(tile)) {
          if (root.rank>active) continue;
          const bottom=sampleTerrainHeight(root.x,root.z)-.65;
          const height={poplar:24.7,orchid:5.1,fir:8.9,elder:22}[root.form.model];
          const top=bottom+height*treePlacement(root).stems[0].sy;
          for (const c of trunkCircles(root)) add({...c,bottom,top});
        }
        for (const {x,z,r,height,rank} of this.rocksFor(tile)) {
          if (height>.78 && rank<=active) {
            const base=sampleTerrainHeight(x,z);
            add({x,z,r:.79*r,bottom:base-height,top:base+height});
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
    return candidates;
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
    const modelBatch = (entry,lod,matrix,leaf,level=lod,birch=false) => {
      for (const part of entry.levels[level]) {
        const item=lod===2 && part.part==='wood' && entry.branches ? entry.branches : part;
        if (item.part==='flower' && this.surface.uniforms.seasonIndex.value!==0) continue;
        if (item.part==='stalk' && preset.density<1) continue;
        // Several primitives share a botanical part but have distinct UVs and maps.
        const key=entry.key+'_'+lod+'_'+item.part+'_'+item.material.name;
        const tint=item.part==='leaf' || item.part.startsWith('crown') ? leaf : birch && item.part==='wood' ? [2,1,1] : [1,1,1];
        batch(key,{entry,geometry:item.geometry,material:item.material,lod},matrix,tint);
      }
    };
    const floorMatrix = (x,z,yaw,width,height,offset) => {
      const a=Math.cos(yaw)*width, b=Math.sin(yaw)*width;
      return new T.e().set(a,0,-b,x, a*plane.x+b*plane.z,height,a*plane.z-b*plane.x,plane.y+offset,
        b,0,a,z, 0,0,0,1);
    };
    const stone=(x,z,r,height,yaw,moss)=>{
      rootPlane(tile,x,z,plane);
      const a=r*Math.cos(yaw),b=r*Math.sin(yaw);
      const matrix=new T.e().set(a,0,-b*.77,x, 0,height,0,plane.y-.13*height, b,0,a*.77,z, 0,0,0,1);
      const key=moss?'moss':'cliff';
      if (!this.templates.has(key)) this.templates.set(key,rockGeometry(Number(moss)));
      const light=.74+.34*hash2(x,z);
      batch(key,{geometry:this.templates.get(key),material:this.stone[Number(moss)],lod:1},matrix,[light,light,light]);
    };
    if (!overview && range<365) {
      for (const {x,z,r,height,yaw,moss,rank} of this.rocksFor(tile)) {
        if (rank>preset.density) continue;
        const reach=Math.min(285,58+94*r)*(.65+.35*preset.density);
        if (Math.hypot(x-state.x,z-state.z,sampleTerrainHeight(x,z)-state.playerY)<reach)
          stone(x,z,r,height,yaw,moss);
      }
    }
    const tuft=(x,z,lod,flower,scale)=>{
      const key='meadow_'+lod+'_'+Number(flower);
      if (!this.templates.has(key)) this.templates.set(key,meadowGeometry(flower,!lod));
      const light=.77+.41*hash2(z,x);
      const matrix=floorMatrix(x,z,6.283*hash2(x-6,z+51),[.98,2.65,5.9][lod]*scale,(lod===2?.75:.58)*scale,-.065);
      batch(key,{geometry:this.templates.get(key),material:this.surface.material,lod},matrix,[light,light,light]);
    };
    for (const root of roots) {
      const {x,z,rank,form:{model,birch}}=root;
      if (rank>preset.density) continue;
      rootPlane(tile,x,z,plane);
      const d=distance(x,z), bias=.84+.32*hash2(x,z);
      const near=preset.near*bias;
      const elder=model==='elder', fir=model==='fir';
      const mid=(fir?preset.fir[2]:preset.mid)*bias;
      const full=fir ? preset.fir[0]*bias : near*.22;
      const detailed=fir ? preset.fir[1]*bias : near;
      const lod=elder ? Number(d>100) : d<full ? 0 : d<detailed ? 1 : d<mid ? 2 : 3;
      // Far trees retain full silhouettes even while the detail file decodes.
      if (lod===3 && rank>preset.density*(1-(fir?.39:.41)*smoothstep(mid,330,d))) continue;
      if (!overview && lod===3 && rank>0 && d>DISTANT.treeFull+130*hash2(x+7,z)) continue;
      const entry=lod===3 ? null : this.assets.request(model,this.decorate,tile);
      const crown=!elder && (!entry || d>(fir ? preset.fir[1]*.86 : preset.near*.6))
        ? this.assets.request(model+'Crown',this.decorate,tile) : null;
      if (!entry && !crown) continue;
      if (entry && !fir && !elder) prepareBroadleaf(entry);
      if (entry && crown) {
        const leaves=entry.levels[0].find(p=>p.part==='leaf');
        leaves.material.userData.crownReady.value=true;
      }
      const leaf=canopyTint(hash2(x+31,z+89));
      const sink=rootSink(model,Math.min(2,Math.hypot(plane.x,plane.z)));
      const [stem]=treePlacement(root).stems;
      const a=Math.cos(stem.yaw),b=Math.sin(stem.yaw);
      const matrix=new T.e().set(stem.sx*a,stem.sy*stem.lean*a,-stem.sx*b,x,
        0,stem.sy,0,plane.y-sink,stem.sx*b,stem.sy*stem.lean*b,stem.sx*a,z,0,0,0,1);
      if (entry) modelBatch(entry,lod,matrix,leaf,lod,birch);
      if (crown) modelBatch(crown,entry ? 2 : 3,matrix,leaf,entry ? 0 : 1);

      // A root skirt follows the local triangles. Vary the undergrowth
      // radius to avoid a ring of identical plants around each trunk.
      if (d>preset.mid*.65) continue;
      const count=d<near ? 6 : 3;
      for (let i=0;i<count;i++) {
        const theta=stem.yaw+i*2.39996;
        const radius=(elder?1.8:.57)+hash2(x+i,z)*(i===0?1.2:3.3);
        const px=x+radius*Math.cos(theta),pz=z+radius*Math.sin(theta);
        if (Math.max(Math.abs(px),Math.abs(pz))>=HALF_WORLD || !clearFoot(px,pz,.85,elder)) continue;
        const y=sampleTerrainHeight(px,pz);
        plane.set((sampleTerrainHeight(px+1,pz)-sampleTerrainHeight(px-1,pz))*.5,y,
          (sampleTerrainHeight(px,pz+1)-sampleTerrainHeight(px,pz-1))*.5);
        const seed=hash2(pz,px);
        if (seed<.65) tuft(px,pz,0,false,.34+.35*seed);
      }
    }

    if (!overview && range < 120 && roots.length && this.surface.uniforms.seasonIndex.value===2) {
      scatter(tile,32,(x,z,rank)=>{
        if (rank>preset.density || roadDistance(x,z)<2.1 || regionAt(x,z)!=='deciduous') return;
        rootPlane(tile,x,z,plane);
        const d=distance(x,z);
        if (d>22*preset.density+5 || Math.hypot(plane.x,plane.z)>.45) return;
        const entry=this.assets.request('litter',this.decorate,tile);
        if (entry) modelBatch(entry,d<6?0:d<15?1:2,
          floorMatrix(x,z,6.283*hash2(z,x),.83+.39*hash2(x,z),1,.025));
      },state,33);
    }
    // Small, discontinuous patches on the shoulders of the dirt tracks,
    // including wooded tiles where the meadow pass never runs.
    const vergeRange=preset.near*.8;
    if (!overview && range<vergeRange+72 && roadDistance(state.x,state.z,vergeRange+4)<vergeRange+4) {
      scatter(tile,78,(x,z,rank)=>{
        if (rank>preset.density*.64 || Math.hypot(x-state.x,z-state.z)>vergeRange) return;
        const d=roadDistance(x,z,3.4);
        if (d<1.68 || d>3.4 || valueNoise(x*.19,z*.19)<.42 ||
            waterNearby(x,z,2) || onPlanks(x,z,.45) || lakeMargin(x,z)>-10 || regionAt(x,z)==='wheat') return;
        rootPlane(tile,x,z,plane);
        if (Math.hypot(plane.x,plane.z)>.54 || distance(x,z)>vergeRange) return;
        if (!this.templates.has('foxtail')) this.templates.set('foxtail',foxtailGeometry());
        const size=.73+.4*hash2(x,z),light=.79+.46*hash2(z,x);
        const matrix=floorMatrix(x,z,6.283*hash2(x+29,z),size,size,-.025);
        batch('foxtail',{geometry:this.templates.get('foxtail'),material:this.surface.foxtail,lod:0},
          matrix,[light,light,light]);
      },state,vergeRange);
    }
    // Short, flowerless grass on dry shingle. Follow the actual stream
    // level, including the slopes of the bridge abutments.
    if (!overview && range<104 && intersectsChannel(state.x,state.z,28)) {
      scatter(tile,115,(x,z,rank)=>{
        if (rank>preset.density*.62 || Math.hypot(x-state.x,z-state.z)>24) return;
        const margin=lakeMargin(x,z);
        if (margin>=-10) {
          if (margin> -1.8 || waterNearby(x,z,.45)) return;
        } else {
          const river=riverAt(x,z);
          if (!river || river.d>8.6 || !clearOutlet(x,z,.4)) return;
          const bank=sampleTerrainHeight(x,z)-river.y;
          if (bank<.04 || bank>.41) return;
        }
        if (roadDistance(x,z)<2.45) return;
        rootPlane(tile,x,z,plane);
        if (Math.hypot(plane.x,plane.z)<.55 && distance(x,z)<24) tuft(x,z,0,false,.35+.35*hash2(x,z));
      },state,24);
    }
    if (!overview && tile.hasMeadow && range < DISTANT.tuftEnd+74) {
      for (const lod of [0,1,2]) {
        const radius=[preset.near*.75,preset.grass*1.16,DISTANT.tuftEnd][lod];
        if (range>radius+74) continue;
        scatter(tile,[78,35,20][lod],(x,z,r)=>{
          if (r>preset.density || Math.hypot(x-state.x,z-state.z)>radius) return;
          rootPlane(tile,x,z,plane);
          const d=distance(x,z), seed=hash2(x,z), bias=.84+.32*seed;
          const level=d<preset.near*.64*bias ? 0 : d<preset.grass*bias ? 1 : 2;
          if (level!==lod || d>radius || (lod===2 && d>DISTANT.grassFull+30*seed)) return;
          const region=regionAt(x,z);
          const clearing=region==='cabin' && Math.hypot(x-SPAWN.x,z-SPAWN.z)>4;
          if ((!clearing && region!=='meadow') || roadDistance(x,z)<[1.62,2.4,3.9][lod]) return;
          const buffer=[1.55,2,3.6][lod];
          if (lakeMargin(x,z)>-10 || waterNearby(x,z,buffer) || onPlanks(x,z,buffer)) return;
          const flower=!lod && !waterNearby(x,z,13) &&
            hash2(x+31,z+89)<.04+.25*smoothstep(.38,.74,valueNoise(.076*x,.08*z));
          tuft(x,z,lod,flower,(clearing?.56:1)*(.79+.42*seed));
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
      mesh.castShadow=preset.shadow>0 && (key==='cliff' ||
        (entry!=null && entry.key!=='litter' && lod<3));
      if (material.userData.depth) mesh.customDepthMaterial=material.userData.depth;
      mesh.receiveShadow=preset.shadow>0;
      if (lod>=2 || key==='cliff' || key==='moss') mesh.layers.enable(1);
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
    const trees=meshes.some(m=>m.userData.entry && m.userData.entry.key!=='litter');
    const grass=meshes.some(m=>m.name.startsWith('Woodland_meadow_'));
    this.cover.setDetailed(tile,grass,trees);
    this.patches.set(tile,{roots,meshes,density:preset.density,near:!overview && range<365,range});
  }

  update(tiles,state,season,quality,overview) {
    this.assets.collect();
    const preset = VEGETATION[quality.id];
    this.surface.uniforms.crownView.value.set(state.x,state.playerY,state.z,overview ? 0 : preset.near);
    const last = this.last;
    const change = !last || last.preset!==preset || last.overview!==overview;
    const seasonChanged = last && last.season!==season.season;
    // Do not leave out-of-season blossoms or litter on queued tiles.
    if (seasonChanged) for (const {meshes} of this.patches.values()) for (const mesh of meshes) {
      if (mesh.userData.entry?.key==='litter') mesh.visible=season.leafDropEnabled;
      if (mesh.name.includes('_flower_')) mesh.visible=season.season==='spring';
    }
    if (change || seasonChanged || Math.hypot(state.x-last.x,state.z-last.z,state.playerY-last.y)>=5) {
      this.last = {x:state.x,z:state.z,y:state.playerY,preset,overview,season:season.season};
      for (const tile of tiles) {
        const c = tile.mesh.geometry.boundingSphere.center;
        const range = Math.hypot(c.x-state.x,c.z-state.z);
        const patch = this.patches.get(tile);
        const near = range < 365 || patch?.roots.some(r => r.kind==='ancient');
        const local=!overview && range<DISTANT.treeEnd;
        if (local && (change || near || patch?.near || !patch || Math.abs(range-patch.range)>90)) this.dirty.add(tile);
        if (!local && patch) this.unload(tile);
        if (patch) patch.near = near;
      }
    }
    // The permanent sector batches take over beyond the crown belt. Keep
    // only local patches active, including after a teleport or quality change.
    if (this.dirty.size) {
      const todo = new Set([...this.queue,...this.dirty]);
      this.dirty.clear();
      const distance = tile => {
        const c = tile.mesh.geometry.boundingSphere.center;
        return (c.x-state.x)**2+(c.z-state.z)**2;
      };
      this.queue = overview ? [] : [...todo].filter(tile=>distance(tile)<DISTANT.treeEnd**2)
        .sort((a,b) => distance(b)-distance(a));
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
    this.cover.setDetailed(tile,false,false);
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
    this.stone.forEach(material=>material.dispose());
    this.surface.dispose();
  }
}
