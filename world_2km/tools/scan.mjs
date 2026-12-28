// The uploaded scan is a single node and internode with lateral shoots.
// Trim the two cut ends and the lower shoots, then overlap the same scanned
// surfaces. All surviving triangles and UV samples come from the plant scan.
export function bambooLevels(source,opt,join) {
  const {idx,p}=source;
  // A position in the scan can occur in several disconnected UV islands.
  // Simplify the welded topology, then restore per-corner source UVs. Passing
  // the original unreferenced seam vertices to meshopt locks most collapses.
  const weld=new Map(),lookup=new Uint32Array(p.length/3),originals=[];
  for (let i=0;i<lookup.length;i++) {
    const key=p[3*i]+','+p[3*i+1]+','+p[3*i+2];
    if (!weld.has(key)) { weld.set(key,weld.size); originals.push([]); }
    lookup[i]=weld.get(key);
    originals[lookup[i]].push(i);
  }
  const positions=new Float32Array(weld.size*3),firstFace=new Int32Array(weld.size).fill(-1);
  for (const [id,[i]] of originals.entries()) positions.set(p.subarray(i*3,i*3+3),id*3);
  const uv=source.uv;
  function separation(a,b) {
    return (uv[2*a]-uv[2*b])**2+(uv[2*a+1]-uv[2*b+1])**2;
  }
  const cut=[false,true].map(shoots=>{
    const ids=[];
    const valid=originals.map(([i])=>{
      const r=Math.hypot(p[3*i]-.0004,p[3*i+2]-.001);
      return p[3*i+1]>-.126 && (r<.017 ? p[3*i+1]<.122 : shoots);
    });
    for (let i=0;i<idx.length;i+=3) {
      const a=lookup[idx[i]],b=lookup[idx[i+1]],c=lookup[idx[i+2]];
      if (valid[a]&&valid[b]&&valid[c]) {
        ids.push(a,b,c);
        firstFace[a]=firstFace[b]=firstFace[c]=i;
      }
    }
    return Uint32Array.from(ids);
  });
  function simplify(shoots,lod) {
    const target=(shoots?[1750,310,94,54]:[560,96,40,24])[lod];
    const [indices]=opt.simplify(cut[Number(shoots)],positions,3,target*3,.08,['Prune']);
    if (!indices.length || indices.length>3*(target+2)) throw Error('Scan budget at LOD '+lod+': '+indices.length/3);
    const pos=[],nor=[],tex=[];
    for (let i=0;i<indices.length;i+=3) {
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      // Resolve UV splits independently on either side of each simplified edge.
      let best=Infinity,corners;
      for (const u of originals[a]) for (const v of originals[b]) for (const w of originals[c]) {
        const cost=separation(u,v)+separation(v,w)+separation(w,u);
        if (cost<best) {best=cost;corners=[u,v,w];}
      }
      // Faces crossing disconnected charts must sample a local source face,
      // never the unrelated pixels between distant areas of the scan atlas.
      const face=firstFace[a];
      const samples=best<.0025 ? corners : idx.subarray(face,face+3);
      for (let j=0;j<3;j++) {
        const k=corners[j],t=samples[j];
        pos.push(...p.subarray(k*3,k*3+3));
        nor.push(...source.n.subarray(k*3,k*3+3));
        tex.push(uv[2*t],uv[2*t+1]);
        indices[i+j]=i+j;
      }
    }
    return {...source,idx:indices,p:Float32Array.from(pos),n:Float32Array.from(nor),uv:Float32Array.from(tex)};
  }

  return [0,1,2,3].map(level=>{
    const lower=simplify(false,level),upper=simplify(true,level);
    const sections=[];
    for (let i=0;i<14;i++) {
      const g=i<7?lower:upper;
      const angle=i*2.39996,c=Math.cos(angle),s=Math.sin(angle);
      const radiusScale=4.4-.14*i;
      const positions=g.p.slice(),normals=g.n.slice();
      for (let j=0;j<positions.length;j+=3) {
        const x=positions[j]-.0004,z=positions[j+2]-.001;
        positions[j]=radiusScale*(c*x-s*z);
        positions[j+1]=i*1.025+(positions[j+1]+.126)*4.42;
        positions[j+2]=radiusScale*(s*x+c*z);
        const nx=normals[j],ny=normals[j+1]*radiusScale/4.42,nz=normals[j+2];
        const l=Math.hypot(nx,ny,nz)||1;
        normals[j]=(c*nx-s*nz)/l;
        normals[j+1]=ny/l;
        normals[j+2]=(s*nx+c*nz)/l;
      }
      sections.push({...g,p:positions,n:normals});
    }
    return join(sections);
  });
}
