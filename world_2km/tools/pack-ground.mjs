import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Poly Haven /files/<name> metadata and the three original 2K JPGs live outside Git.
for (const name of ['stony_dirt_path','withered_grass','forest_ground_06','mossy_rock','leafy_grass']) {
  const base='raw_assets/polyhaven/'+name;
  const meta=JSON.parse(readFileSync(base+'.json'));
  const output='world_2km/assets/ground/'+name;
  const source=key=>{
    const bytes=readFileSync(base+'_'+key+'.jpg');
    if (createHash('md5').update(bytes).digest('hex')!==meta[key]['2k'].jpg.md5) throw Error(name+' '+key+' checksum');
    return sharp(bytes).resize(1024,1024);
  };
  await source('Diffuse').webp({quality:90}).toFile(output+'.webp');
  const roughness=await source('Rough').greyscale().raw().toBuffer();
  await source('nor_gl').joinChannel(roughness,{raw:{width:1024,height:1024,channels:1}})
    .webp({quality:94,alphaQuality:100}).toFile(output+'-n.webp');
}
