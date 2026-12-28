import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';

// The meadow atlas is only used for upright tufts within walking distance.
export function meadowGeometry(flower,near) {
  const positions=[],uvs=[],normals=[],indices=[];
  for (let i=0;i<(near?5:3);i++) {
    const start=positions.length/3;
    const c=Math.cos(i*2.4),s=Math.sin(i*2.4);
    const layer=near ? Number(flower && !i) : 2;
    for (const v of [0,1]) for (const u of [0,1]) {
      const across=(u-.5)*.96;
      positions.push(c*across,-.055+(.92+.11*Math.cos(i))*v,s*across);
      normals.push(-s*.4,.91,c*.4);
      uvs.push((layer%2+.02+.96*u)*.5,(1-Math.floor(layer/2)+.02+.96*v)*.5);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  const geometry=new T.k();
  geometry.setAttribute('position',new T.F(positions,3));
  geometry.setAttribute('normal',new T.F(normals,3));
  geometry.setAttribute('uv',new T.F(uvs,2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}
