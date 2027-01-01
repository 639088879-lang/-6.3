import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { POOL, cavePoint, caveHeight, fissures } from './hydrology.js?v=20261230-18';
import { addMesh } from './riparian-mesh.js?v=20261230-18';
import { ripples } from './water-surface.js?v=20261230-18';

// Integrate aerosol density inside each skylight's slanted volume. The
// bounded ray segment also works when the camera walks through the beam.
export function shafts(group,uniforms) {
  const g=new T.K(10,8,10);
  const material=new T.d({uniforms,side:T.X,transparent:true,depthWrite:false,blending:2,
    vertexShader:`
      varying vec3 origin,world;
      void main(){
        origin=modelMatrix[3].xyz;
        world=position+origin;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:ripples+`
      varying vec3 origin,world;
      uniform vec3 irradiance,sunRay;
      uniform float seconds;
      void main(){
        vec3 start=cameraPosition-origin;
        vec3 dir=normalize(world-cameraPosition);
        vec3 halfSize=vec3(5.,4.,5.);
        bool inside=all(lessThan(abs(start),halfSize));
        if (gl_FrontFacing==inside) discard;
        vec3 r=sign(dir)/max(abs(dir),vec3(.00001));
        vec3 a=(-halfSize-start)*r,b=(halfSize-start)*r;
        vec3 lo=min(a,b),hi=max(a,b);
        float t=max(max(lo.x,lo.y),max(lo.z,0.));
        float dt=(min(min(hi.x,hi.y),hi.z)-t)/12.;
        float fog=0.;
        for (int i=0;i<12;i++) {
          vec3 p=start+dir*(t+dt*(float(i)+.5));
          float h=4.-p.y;
          vec2 offset=p.xz+sunRay.xz*h*.46;
          float d=length(offset/vec2(.53+.104*h,1.28+.049*h));
          float filament=.58+.42*turbulence(offset*vec2(8.,3.)+.074*seconds);
          fog+=dt*filament*(1.-smoothstep(.14,1.09,d))*smoothstep(-4.,-2.,p.y);
        }
        gl_FragColor=vec4(irradiance*vec3(1.,.94,.79),min(.49,.163*fog));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  material.forceSinglePass=true;
  for (const f of fissures) {
    const s=f.s+.5*f.span;
    const [x,z]=cavePoint(s);
    const beam=addMesh(group,'FissureShaft',g,material,false);
    beam.position.set(x,POOL+caveHeight(s)-4,z);
    beam.renderOrder=5;
  }
}
