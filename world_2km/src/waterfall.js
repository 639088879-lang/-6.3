import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { POOL, LIP, cavePoint, caveHeight, fissures } from './hydrology.js?v=20261228-13';
import { hash2 } from './noise.js?v=20261228-13';
import { Surface, addMesh } from './riparian-mesh.js?v=20261228-13';
import { ripples } from './water-surface.js?v=20261228-13';

const output=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
const inputs=`
  uniform float seconds;
  uniform vec3 irradiance,sunRay;
  varying vec2 sheetUV;
  varying vec3 world;
`;

// Split the lip across several rock grooves. Parametrise by time of flight
// rather than height, so streaks accelerate and fragment near impact.
function waterfall(group,uniforms) {
  const sheet=new Surface();
  const cuts=[[-2.42,.79,1.12],[-1.49,1.24,1.37],[-.31,1.45,1.58],
    [1.01,.84,1.27],[1.88,.61,1.46],[2.35,.24,1.1]];
  for (const [i,[center,width,speed]] of cuts.entries()) {
    sheet.grid(12,34,(u,t)=>{
      const offset=center+width*(u-.5)*(1+.28*t);
      const spread=t*(.12*Math.sin(13*u+i)+.09*Math.sin(8*t+2*u));
      const x=250+offset+spread;
      const z=260.04-speed*t*2.35+t*.18*Math.sin(i+u*10);
      return [x,LIP-(LIP-POOL+.16)*t*t,z,u,t,[1,1,1]];
    });
  }
  const material=new T.d({
    transparent:true,depthWrite:false,side:T.X,uniforms,
    vertexShader:inputs+`
      void main() {
        sheetUV=uv;
        world=position;
        world.x+=uv.y*.054*sin(seconds*4.3-uv.y*9.+position.x*17.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:inputs+ripples+`
      void main(){
        float t=sheetUV.y;
        vec2 track=vec2(world.x*8.4,t*4.6-seconds*2.46);
        float fiber=turbulence(track)+.47*turbulence(track*vec2(4.3,1.4));
        float drop=turbulence(vec2(world.x*29.,(t-seconds*.535)*39.));
        float side=smoothstep(0.,.21,min(sheetUV.x,1.-sheetUV.x));
        float density=smoothstep(.24,.85,fiber+.21*side-.21*t);
        float ice=smoothstep(.35,.93,drop*t+.28*fiber);
        vec3 col=mix(vec3(.29,.49,.51),vec3(1.08,1.13,1.12),.22+.43*fiber+.29*ice);
        float alpha=(.09+.48*density+.27*ice)*(.2+.8*side);
        gl_FragColor=vec4(col*irradiance,alpha);
        ${output}
      }`,
  });
  material.forceSinglePass=true;
  addMesh(group,'FallingWater',sheet.geometry(),material,false).renderOrder=3;
}

function spray(group,uniforms) {
  const positions=[];
  for (let i=0;i<184;i++) positions.push(hash2(i,1),hash2(i,4),hash2(i,41));
  const g=new T.k();
  g.setAttribute('position',new T.F(positions,3));
  g.boundingSphere=new T.aC(new T.V(250,POOL+1,257),8);
  const mat=new T.d({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float seconds;
      varying float opacity;
      void main(){
        float t=fract(position.y+seconds*(.38+1.08*position.z));
        float mist=step(.74,position.z);
        vec3 p=vec3(250.,${POOL},256.86);
        p.x+=(position.x-.5)*(4.36+2.*t);
        p.z+=sin(52.*position.y)*(1.3*t+.63)-mist*t*2.2;
        p.y+=mix(3.35*t*(1.-t)*(.32+position.x),t*2.8,mist);
        opacity=mix(.62,.059,mist)*sin(3.14159*t);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=clamp(mix(38.,860.,mist)/gl_Position.w,1.,136.);
      }`,
    fragmentShader:`
      uniform vec3 irradiance;
      varying float opacity;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(irradiance,opacity*(1.-smoothstep(.025,.5,r)));
        ${output}
      }`});
  const cloud=new T.ap(g,mat);
  cloud.name='ImpactMist';
  cloud.renderOrder=4;
  group.add(cloud);
}

// Integrate aerosol density inside each skylight's slanted volume. The
// bounded ray segment also works when the camera walks through the beam.
function shafts(group,uniforms) {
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
        ${output}
      }`});
  material.forceSinglePass=true;
  for (const s of fissures) {
    const [x,z]=cavePoint(s);
    const beam=addMesh(group,'FissureShaft',g,material,false);
    beam.position.set(x,POOL+caveHeight(s)-4,z);
    beam.renderOrder=5;
  }
}

export function cascade(group,uniforms) {
  waterfall(group,uniforms);
  spray(group,uniforms);
  shafts(group,uniforms);
}
