// The local cliff scan has albedo and OpenGL normals. Estimate dry roughness
// from its luminance, retaining the same channel layout as the ground maps.
import sharp from 'sharp';

const dir='staging_inspect/assets/cc0/textures/mountain_rock/';
const output='world_2km/assets/ground/mountain_rock';
const albedo=sharp(dir+'diff.jpg').resize(1024,1024);
const light=await albedo.clone().greyscale().raw().toBuffer();
const roughness=light.map(v=>Math.round(184+.23*v));
await albedo.webp({quality:91}).toFile(output+'.webp');
await sharp(dir+'nor_gl.jpg').resize(1024,1024)
  .joinChannel(roughness,{raw:{width:1024,height:1024,channels:1}})
  .webp({quality:94,alphaQuality:100}).toFile(output+'-n.webp');
