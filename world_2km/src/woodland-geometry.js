import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';

// Only meadow tufts and distant projections use cards. Near and middle
// woody plants are instanced directly from indexed GLB primitives.
export function coverGeometry(far,flower=false,near=false) {
  const positions=[],uvs=[],normals=[],indices=[];
  function card(angle,width,height,base,layer,roof=false) {
    const start=positions.length/3;
    for (const v of [0,1]) for (const u of [0,1]) {
      const across=(u-.5)*width,along=roof ? v-.5 : 0;
      const c=Math.cos(angle),s=Math.sin(angle);
      positions.push(c*across-s*along,base+height*v,s*across+c*along);
      normals.push(-s*.4,.91,c*.4);
      if (far) uvs.push(layer+u*.974+.013,.013+(roof ? 1-v : v)*.974);
      else uvs.push((layer%2+.02+.96*u)*.5,(1-Math.floor(layer/2)+.02+.96*v)*.5);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  if (far) {
    card(0,1,1,0,0);
    card(Math.PI/2,1,1,0,1);
    card(0,1,.13,.61,2,true);
  } else for (let i=0;i<(near?5:3);i++) {
    card(i*2.4,.96,.92+.11*Math.cos(i),-.055,near ? Number(flower && !i) : 2);
  }
  const geometry=new T.k();
  geometry.setAttribute('position',new T.F(positions,3));
  geometry.setAttribute('normal',new T.F(normals,3));
  geometry.setAttribute('uv',new T.F(uvs,2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}
