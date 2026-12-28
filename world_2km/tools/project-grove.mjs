// Offline orthographic atlas rasterizer. The browser and this baker read the
// same triangles, UVs, material assignments and mesh-space bounds.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodeTree, modelUrl, surfaceName } from '../src/tree-assets.js';
import { forms } from '../src/tree-placement.js';

const temp = process.argv[2], size = 1024;
const depth = new Float32Array(size*size);
const image = Buffer.alloc(size*size*4);

function raster(geometry, projected, map) {
  const indices = geometry.index.array;
  const uv = geometry.attributes.uv.array;
  const side = Math.sqrt(map.length/4);
  for (let i=0; i<indices.length; i+=3) {
    const a=indices[i], b=indices[i+1], c=indices[i+2];
    const ax=projected[a*3], ay=projected[a*3+1];
    const bx=projected[b*3]-ax, by=projected[b*3+1]-ay;
    const cx=projected[c*3]-ax, cy=projected[c*3+1]-ay;
    const det = bx*cy-by*cx;
    if (Math.abs(det)<1e-7) continue;
    const left=Math.max(0,Math.floor(ax+Math.min(0,bx,cx)));
    const right=Math.min(size-1,ax+Math.max(0,bx,cx));
    const top=Math.max(0,Math.floor(ay+Math.min(0,by,cy)));
    const bottom=Math.min(size-1,ay+Math.max(0,by,cy));
    for (let y=top; y<=bottom; y++) for (let x=left; x<=right; x++) {
      const u=((x-ax)*cy-(y-ay)*cx)/det;
      const v=(bx*(y-ay)-by*(x-ax))/det;
      const w=1-u-v;
      if (Math.min(u,v,w)<0) continue;
      const p=y*size+x;
      const z=w*projected[a*3+2]+u*projected[b*3+2]+v*projected[c*3+2];
      if (depth[p]>z) continue;
      const tx=w*uv[a*2]+u*uv[b*2]+v*uv[c*2];
      const ty=w*uv[a*2+1]+u*uv[b*2+1]+v*uv[c*2+1];
      const index=(Math.floor((ty-Math.floor(ty))*side)*side+Math.floor((tx-Math.floor(tx))*side))*4;
      if (map[index+3]<75) continue;
      depth[p]=z;
      for (let k=0;k<3;k++) image[p*4+k]=map[index+k];
      image[p*4+3]=255;
    }
  }
}

for (const [type,[height,width,slot]] of Object.entries(forms)) {
  const source = modelUrl(['island2','island3'].includes(type) ? type+'-full' : type);
  const bytes = readFileSync(source);
  const [parts] = decodeTree(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  const bamboo = type==='bamboo';
  for (const view of bamboo ? [0,2] : [0,1,2]) {
    depth.fill(-Infinity);
    image.fill(0);
    const top=view===2;
    for (const {geometry,part} of parts) {
      const name=surfaceName(type,part);
      const map=readFileSync(join(temp,name+'.rgba'));
      const pos=geometry.attributes.position.array;
      const projected=new Float32Array(pos.length);
      for (let stem=0; stem<(bamboo?7:1); stem++) {
        const theta=stem*2.39996+(view===1?-Math.PI/2:0);
        const c=Math.cos(theta), s=Math.sin(theta);
        for (let i=0;i<pos.length;i+=3) {
          const x=pos[i]+(bamboo?.84:0), y=pos[i+1], z=pos[i+2];
          const across=c*x-s*z, along=s*x+c*z;
          projected[i]=size*(.5+across/width);
          projected[i+1]=size*(top ? .5+along/width : 1-y/height);
          projected[i+2]=top ? y : along;
        }
        raster(geometry,projected,map);
      }
    }
    writeFileSync(join(temp,(slot+(bamboo && top?1:view))+'.rgba'),image);
  }
}
