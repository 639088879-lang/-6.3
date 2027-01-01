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

// Three arching culms with tapered panicles and drooping blades. Metres,
// before the individual clump scale. The two strips share each centreline
// so a head stays connected to its stem from every viewing direction.
export function foxtailGeometry() {
  const positions=[],normals=[],uvs=[],plumes=[],indices=[];
  function strip(points,angle,offset) {
    const c=Math.cos(angle),s=Math.sin(angle);
    for (const [i,[x,y,z,r,head]] of points.entries()) {
      const k=positions.length/3;
      for (const side of [-1,1]) {
        positions.push(x+side*r*c,y,z+side*r*s);
        normals.push(-s*.8,.6,c*.8);
        uvs.push(offset+r*side,.09*i+offset);
        plumes.push(head,side);
      }
      if (i) indices.push(k-2,k-1,k,k,k-1,k+1);
    }
  }
  for (let i=0;i<3;i++) {
    const angle=i*2.4,c=Math.cos(angle),s=Math.sin(angle);
    const h=[.74,.61,.83][i], lean=[.13,.085,.18][i];
    const stem=(t,r,head=0)=>{
      const d=.045+lean*t*t;
      return [c*d,h*t,s*d,r,head];
    };
    const points=[stem(-.04,.003),stem(.24,.0028),stem(.47,.0026),stem(.84,.002),
      stem(.87,.012,1),stem(.955,.014,1),stem(1,.002,1)];
    strip(points,angle,.17*i);
    strip(points,angle+Math.PI/2,.17*i);
    for (const side of [-1,1]) {
      const [x,y,z]=stem(side<0?.47:.24);
      const blade=(t,r)=>[x-s*t*side,y+.135*t*(6-19*t),z+c*t*side,r,0];
      strip([blade(0,.003),blade(.08,.011),blade(.17,.008),blade(.28,.0005)],angle,.23*i);
    }
  }
  const geometry=new T.k();
  geometry.setAttribute('position',new T.F(positions,3));
  geometry.setAttribute('normal',new T.F(normals,3));
  geometry.setAttribute('uv',new T.F(uvs,2));
  geometry.setAttribute('plume',new T.F(plumes,2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}
