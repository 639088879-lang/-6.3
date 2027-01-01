import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { CHUNK_SIZE, TERRAIN_LOD } from './config.js?v=20270102-21';
import { sceneLighting } from './atmosphere.js?v=20270102-21';
import { hash2, lerp, smoothstep } from './noise.js?v=20270102-21';
import { Surface, addMesh } from './riparian-mesh.js?v=20270102-21';

// Keep this shallow field ditch on the same diagonals as the walking mesh.
// Each end terminates in a dry cell. The short banks follow the field grade.
const step=CHUNK_SIZE/TERRAIN_LOD[0].subdivisions;
const depth=.11, bank=.34;
const x0=-450, south=312.5, north=393.75;
const level=z=>46.49+.0075*(z-375);
const halfWidth=step*depth/(bank+depth);

export function intersectsIrrigation(x,z,half) {
  return Math.abs(x-x0)<=step+half && z>=south-half && z<=north+half;
}

export function irrigationLevel(x,z) {
  return intersectsIrrigation(x,z,0) ? level(z) : -Infinity;
}

// The mesh diagonal clips one corner at each end. Keep the same linear
// distance on those triangles as in the water shader and collision grid.
export function ditchInfo(x,z,radius) {
  if (!intersectsIrrigation(x,z,radius)) return null;
  const dx=x-x0, low=south+step-z, high=z-north+step;
  const margin=halfWidth-Math.max(Math.abs(dx),low,high,low-dx,high+dx);
  return margin> -radius ? {kind:'irrigation',margin,depth:Math.max(0,margin*depth/halfWidth)} : null;
}

export function gradeDitch(grid,index) {
  // Cut locally after the global smoothing passes, so a channel narrower
  // than one cell still holds water. Feather into the field over two cells.
  for (let z=south-3*step;z<=north+3*step;z+=step) {
    for (let x=x0-3*step;x<=x0+3*step;x+=step) {
      const k=index(x,z), d=Math.abs(x-x0), end=Math.max(south-z,z-north);
      const weight=1-smoothstep(2*step,4*step,Math.max(d,end));
      const cut=d===0 && end<0;
      grid[k]=lerp(grid[k],level(z)+(cut ? -depth : bank),weight);
    }
  }
}

// The field trail bends at (-451,374). The deck covers its full width at
// both approaches. The beams bear on the two level strips behind the rims.
const halfLength=3.45, halfDeck=1.22, crossZ=374.04;
export function onPlanks(x,z,margin=0) {
  return Math.abs(x-x0)<=halfLength+margin && Math.abs(z-crossZ)<=halfDeck+margin;
}
export const plankHeight=z=>level(z)+bank+.065;

export function plankBridge(group) {
  const surface=new Surface();
  function board(i,along,across,length,width,thickness,drop,beam) {
    const start=surface.p.length/3;
    const tint=(beam ? .63 : 1)*(.92+.31*hash2(i,53));
    surface.block((u,v,w)=>{
      const x=along+length*u, z=across+width*w;
      return [x,plankHeight(z)-drop-thickness*(1-v),z];
    },[1.39*tint,1.11*tint,.83*tint],i,.021);
    // Orient the wood scan down each board. Offset neighbouring cuts and
    // use the vertical coordinate as well so that the edge grain is visible.
    for (let j=start;j<surface.p.length/3;j++) {
      const [x,y,z]=surface.p.slice(3*j,3*j+3);
      const vertical=y-plankHeight(z);
      surface.uv[j*2]=hash2(i,21)+1.9*((beam?z-across:x-along)+vertical);
      surface.uv[j*2+1]=hash2(i,48)+.33*((beam?x-along:z-across)+vertical);
    }
  }
  for (const side of [-1,1])
    board(side,x0-halfLength,crossZ+side*.82-.105,2*halfLength,.21,.19,.071,true);
  const count=28, pitch=2*halfLength/count;
  for (let i=0;i<count;i++) {
    const offset=.024*(hash2(i,41)-.5);
    board(i+2,x0-halfLength+i*pitch,crossZ-halfDeck+offset,pitch-.009,2*halfDeck,.078,.004*hash2(i,15),false);
  }
  // Reuse the existing 512 px wood/normal scans. These two textures belong
  // to the bridge material and are released when the watershed is disposed.
  const loader=typeof document==='undefined' ? null : new T.T();
  const [map,normalMap]=['twig.webp','twig-n.webp'].map(name=>{
    const t=loader ? loader.load(new URL('../assets/grove/'+name,import.meta.url).href) : new T.aw();
    t.wrapS=t.wrapT=T.E;
    t.anisotropy=4;
    return t;
  });
  map.colorSpace=T.S;
  const material=new T.x({map,normalMap,roughness:.81,vertexColors:true});
  material.normalScale.setScalar(.37);
  material.onBeforeCompile=sceneLighting;
  material.addEventListener('dispose',()=>{ map.dispose(); normalMap.dispose(); });
  return addMesh(group,'FieldPlanks',surface.geometry(),material);
}
