import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, DISTANT, HALF_WORLD, SPAWN, VIEW, WHEAT } from './config.js?v=20270102-21';
import { canPlantGrove, groveDensity, roadDistance, surfaceLayers, waterNearby } from './biomes.js?v=20270102-21';
import { lakeMargin, lakeZ } from './hydrology.js?v=20270102-21';
import { onPlanks } from './irrigation.js?v=20270102-21';
import { hash2, smoothstep } from './noise.js?v=20270102-21';
import { sceneLighting } from './atmosphere.js?v=20270102-21';
import { rootPlane } from './wheat.js?v=20270102-21';

// Two intersecting silhouettes and a sloping top for flight/overview.
// Slots 0, 3, 6 and 9 each have two elevations and a plan in skyline.webp.
// Slots 14 and 15 contain an entire grass stand and a wheat stand.
function standGeometry() {
  const positions=[],uvs=[],normals=[],indices=[];
  for (let face=0;face<3;face++) {
    const start=positions.length/3;
    for (const v of [0,1]) for (const u of [0,1]) {
      const w=u-.5;
      if (face===0) positions.push(w,v,0);
      if (face===1) positions.push(0,v,w);
      if (face===2) positions.push(w,.51+.17*v,v-.5);
      normals.push(face===1?-.35:0,.94,face===0?.35:0);
      uvs.push(face+.02+.96*u,.02+.96*(face===2?1-v:v));
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  const g=new T.k();
  g.setAttribute('position',new T.F(positions,3));
  g.setAttribute('normal',new T.F(normals,3));
  g.setAttribute('uv',new T.F(uvs,2));
  g.setIndex(indices);
  g.computeBoundingSphere();
  return g;
}

function standMaterial(uniforms) {
  const atlas=new URL('../assets/grove/skyline.webp',import.meta.url);
  const map=typeof document==='undefined' ? new T.aw() : new T.T().load(atlas.href);
  map.colorSpace=T.S;
  const mat=new T.x({map,side:T.X,alphaTest:.2,roughness:1});
  mat.customProgramCacheKey=()=> 'distant-stands';
  mat.onBeforeCompile=shader=>{
    sceneLighting(shader);
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=`
      uniform vec4 crownView;
      uniform float breeze;
      varying vec3 stand;
    `+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      stand=instanceColor;
      float slot=stand.x+(stand.x<14. ? floor(uv.x) : 0.);
      vMapUv=(vec2(mod(slot,4.),3.-floor(slot*.25))+vec2(fract(uv.x),uv.y))*.25;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      float range=distance(cameraPosition,root);
      float amount=1.;
      // While the local GLB or grass batch is pending, retain the stand
      // instead of leaving a blank ring after a reset or fast flight.
      if (crownView.w>0. && stand.y<0.) amount=smoothstep(20.,42.,range);
      if (crownView.w>0. && stand.y>=0.) {
        if (stand.x==15.) amount=smoothstep(${WHEAT.horizon-WHEAT.horizonBlend}.0,${WHEAT.horizon}.0,range);
        else if (stand.x==14.) amount=smoothstep(${DISTANT.grassStart}.0,${DISTANT.grassFull}.0,range);
        else amount=smoothstep(${DISTANT.treeStart}.0,${DISTANT.treeFull}.0,range);
      }
      // A metre-high meadow becomes thinner than a pixel at range.
      // Preserve the silhouette of the stand without enlarging every
      // near tuft or changing the top-down overview.
      if (stand.x==14. && crownView.w>0.)
        transformed.y*=1.+1.45*smoothstep(480.,1850.,range);
      transformed.y*=amount;
      if (amount==0.) transformed.xz=vec2(0.);
      if (stand.x>=14.) transformed.x+=.006*transformed.y*sin(.15*root.x+.09*root.z-breeze);
    `);
    shader.fragmentShader=`
      uniform float seasonIndex,crownSnow;
      varying vec3 stand;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      // Limit the last mip so the empty border of one projection never
      // wipes out a whole stand or bleeds into a neighbouring species.
      vec2 gx=dFdx(vMapUv),gz=dFdy(vMapUv);
      float footprint=max(length(gx),length(gz));
      float scale=min(1.,.013/max(.00001,footprint));
      diffuseColor*=textureGrad(map,vMapUv,gx*scale,gz*scale);
    `).replace('#include <color_fragment>',`
      float lum=dot(diffuseColor.rgb,vec3(.31,.6,.09));
      vec3 tint=seasonIndex<.5 ? vec3(.68,1.23,.37) : seasonIndex<1.5 ? vec3(.55,1.08,.36)
        : seasonIndex<2.5 ? vec3(1.28,.92,.38) : vec3(.81,.75,.60);
      if (stand.x>14.5) tint=vec3(1.51,1.04,.39);
      if (stand.x<13.5) {
        if (abs(stand.y)<1.5) tint=seasonIndex==1. ? vec3(.33,.67,.36) : vec3(.46,.65,.35);
        else if (seasonIndex==1.) tint=vec3(.37,.94,.39);
        else if (seasonIndex==2.) tint=vec3(1.13,.78,.31);
      }
      diffuseColor.rgb=mix(tint*lum,diffuseColor.rgb,.14)*stand.z;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.86,.91),crownSnow*.78);
    `).replace('#include <normal_fragment_maps>','normal=normalize(vNormal);');
  };
  return mat;
}

// instanceColor stores atlas slot, signed plant class and brightness.
// A negative class keeps the proxy until its detailed tile is resident.
const evergreen=-1, broadleaf=-2, field=2;
const side=12, block=4;
const plane=new T.V(), matrix=new T.e(), color=new T.C();
function place(mesh,x,y,z,width,height,slot,kind,seed) {
  const i=mesh.count++, angle=6.283*hash2(x-6,z+51);
  const a=Math.cos(angle)*width,b=Math.sin(angle)*width;
  matrix.set(a,0,-b,x, 0,height,0,y, b,0,a,z, 0,0,0,1);
  mesh.setMatrixAt(i,matrix);
  mesh.setColorAt(i,color.setRGB(slot,kind,.78+.41*seed));
}

// Keep the low-cost cover outside the streaming queue. A 400 m sector
// shares a draw, but each tile updates only its root transforms on LOD swaps.
export class DistanceCover {
  constructor(parent,uniforms) {
    this.parent=parent;
    this.material=standMaterial(uniforms);
    this.geometry=standGeometry();
    this.blocks=new Map();
    this.ranges=new WeakMap();
    this.dirty=new Set();
    this.buildRidges(parent.geometry);
  }

  batch(key,capacity) {
    let mesh=this.blocks.get(key);
    if (!mesh) {
      mesh=new T.I(this.geometry,this.material,capacity);
      mesh.name='Distant_'+key;
      mesh.count=0;
      mesh.layers.enable(1);
      this.parent.add(mesh);
      this.blocks.set(key,mesh);
    }
    return mesh;
  }

  // Sample the actual outer-ring triangles. The decorative ridge mesh
  // becomes coarser than the height field, so resampling noise would float.
  buildRidges(geometry) {
    const {position:p}=geometry.attributes, ids=geometry.index.array;
    const sectors=new Map();
    for (let i=0;i<ids.length;i+=3) {
      const a=ids[i],b=ids[i+1],c=ids[i+2];
      const ax=p.getX(a),az=p.getZ(a),ay=p.getY(a);
      const bx=p.getX(b)-ax,bz=p.getZ(b)-az;
      const cx=p.getX(c)-ax,cz=p.getZ(c)-az;
      const edge=Math.max(Math.abs(ax),Math.abs(az))-HALF_WORLD;
      const spacing=11+57*smoothstep(0,2600,edge);
      const count=Math.floor(.5*Math.abs(bx*cz-bz*cx)/spacing**2+hash2(i,12));
      for (let k=0;k<count;k++) {
        const u=Math.sqrt(hash2(i+51,k)),v=hash2(k+92,i);
        const s=u*(1-v),t=u*v;
        const x=ax+bx*s+cx*t,z=az+bz*s+cz*t;
        const y=ay+(p.getY(b)-ay)*s+(p.getY(c)-ay)*t;
        const key='ridge_'+Math.floor(x/800)+'_'+Math.floor(z/800);
        if (!sectors.has(key)) sectors.set(key,[]);
        sectors.get(key).push([x,y,z,spacing]);
      }
    }
    for (const [key,points] of sectors) {
      const mesh=this.batch(key,points.length);
      for (const [x,y,z,spacing] of points) {
        const seed=hash2(x,z);
        // Broadleaf pockets follow saddles in the actual outer mesh.
        // Keep the taller, pointed fir silhouette over the skyline.
        const fir=hash2(x-6,z+21)<.46+.52*smoothstep(127,171,y);
        place(mesh,x,y-1.2,z,(.72+.6*seed)*Math.min(spacing,32),(fir?12:9)+12*seed,
          fir?0:seed<.5?3:9,fir?evergreen:broadleaf,seed);
      }
      mesh.computeBoundingSphere();
    }
  }

  plant(tile) {
    const key='land_'+Math.floor(tile.cx/block)+'_'+Math.floor(tile.cz/block);
    const mesh=this.batch(key,(side*block)**2);
    const start=mesh.count, step=CHUNK_SIZE/side;
    for (let i=0;i<side*side;i++) {
      const a=tile.cx*side+i%side, b=tile.cz*side+Math.floor(i/side);
      const x=(a+.13+.74*hash2(a+43,b))*step-HALF_WORLD;
      const z=(b+.13+.74*hash2(a,b+67))*step-HALF_WORLD;
      if (Math.hypot(x-SPAWN.x,z-SPAWN.z)<7 || waterNearby(x,z,3) || roadDistance(x,z,6)<5.5) continue;
      const layers=surfaceLayers(x,z);
      const {wheat,deciduous,conifer}=layers;
      const seed=hash2(b-7,a),size=.82+.4*seed;
      if (wheat>.45) {
        // Allow for rotation of the top-down quad. Its corners must clear
        // the actual water, even in aerial views without detailed stalks.
        let width=11*size;
        for (let n=0;n<4;n++) {
          const radius=width*Math.SQRT1_2;
          if (!waterNearby(x,z,radius) && !onPlanks(x,z,radius)) break;
          width*=.74;
        }
        place(mesh,x,0,z,width,1.38*size,15,field,seed);
      } else if (hash2(a,b+9)<groveDensity(layers) && canPlantGrove(x,z,layers)) {
        const fir=hash2(a+1,b-23)*(conifer+deciduous)<conifer;
        place(mesh,x,0,z,(fir?7.8:12)*size,(fir?21:16)*size,
          fir?0:seed<.5?3:9,fir?evergreen:broadleaf,seed);
      } else {
        const shingle=z>lakeZ && lakeMargin(x,z)>-11;
        place(mesh,x,0,z,(shingle?5:12)*size,(shingle?.31:.82+.43*hash2(x,z))*size,14,broadleaf,seed);
      }
    }
    const range={mesh,start,end:mesh.count};
    this.ranges.set(tile,range);
    return range;
  }

  anchor(tile) {
    const {mesh,start,end}=this.ranges.get(tile) ?? this.plant(tile);
    const data=mesh.instanceMatrix.array;
    for (let i=start;i<end;i++) {
      const j=i*16;
      rootPlane(tile,data[j+12],data[j+14],plane);
      const grass=mesh.instanceColor.array[3*i]>=14;
      data[j+13]=plane.y-(grass?.12:.65);
      if (grass) {
        data[j+1]=plane.x*data[j]+plane.z*data[j+2];
        data[j+9]=plane.x*data[j+8]+plane.z*data[j+10];
      }
    }
    this.dirty.add(mesh);
  }

  setDetailed(tile,grass,trees) {
    const range=this.ranges.get(tile);
    if (!range || (grass===range.grass && trees===range.trees)) return;
    const {mesh,start,end}=range;
    const attr=mesh.instanceColor;
    for (let i=start;i<end;i++) {
      const slot=attr.getX(i);
      // Wheat has its own near-field scheduler.
      if (slot===15) continue;
      const ready=slot===14 ? grass : trees;
      attr.setY(i,Math.abs(attr.getY(i))*(ready?1:-1));
    }
    range.grass=grass;
    range.trees=trees;
    attr.needsUpdate=true;
  }

  commit() {
    for (const mesh of this.dirty) {
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
    this.dirty.clear();
  }

  updateVisibility({x,z,overview}) {
    // Cull only completely fogged sectors. Keep the data resident so a
    // rapid change of heading or a teleport has no loading delay.
    for (const mesh of this.blocks.values()) {
      const {center,radius}=mesh.boundingSphere;
      mesh.visible=overview || (x-center.x)**2+(z-center.z)**2<(VIEW.fogFar+radius+10)**2;
    }
  }

  dispose() {
    for (const mesh of this.blocks.values()) {
      mesh.removeFromParent();
      mesh.dispose();
    }
    this.blocks.clear();
    this.dirty.clear();
    this.geometry.dispose();
    this.material.map.dispose();
    this.material.dispose();
  }
}
