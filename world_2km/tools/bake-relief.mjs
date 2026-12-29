// Recover a periodic displacement field from the CC0 OpenGL tangent normals.
// Solve the least-squares gradient integration with a periodic Poisson stencil.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const size=128;
const image=await sharp(new URL('../../staging_inspect/assets/cc0/textures/mountain_rock/nor_gl.jpg',import.meta.url).pathname)
  .resize(size,size).removeAlpha().raw().toBuffer();
const at=(x,z)=>(x+size)%size+(z+size)%size*size;
const slope=(x,z,c)=>{
  const idx=3*at(x,z);
  return (image[idx+c]-127.5)/Math.max(23,image[idx+2]-127.5);
};
const delta=new Float32Array(size*size);
for (let i=0;i<delta.length;i++) {
  const x=i%size,z=Math.floor(i/size);
  delta[i]=slope(x,z,0)-slope(x-1,z,0)-slope(x,z,1)+slope(x,z-1,1);
}
let a=new Float32Array(delta.length),b=a.slice();
for (let pass=0;pass<900;pass++) {
  for (let z=0;z<size;z++) for (let x=0;x<size;x++) {
    const i=at(x,z);
    b[i]=.25*(a[at(x-1,z)]+a[at(x+1,z)]+a[at(x,z-1)]+a[at(x,z+1)]+delta[i]);
  }
  [a,b]=[b,a];
}
const scale=126/Math.max(...a.map(Math.abs));
const bytes=Buffer.from(a.map(v=>Math.round(128+scale*v)));
await writeFile(new URL('../assets/karst-relief.js',import.meta.url),
  "// Generated from CC0 mountain_rock normals with tools/bake-relief.mjs.\nexport const relief=atob('"+bytes.toString('base64')+"');\n");
