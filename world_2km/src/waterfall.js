import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';
import { mouthZ, portal, POOL, plungeZ } from './hydrology.js?v=20270102-21';
import { sampleTerrainHeight } from './height.js?v=20270102-21';
import { ceiling } from './karst.js?v=20270102-21';
import { Surface, addMesh } from './riparian-mesh.js?v=20270102-21';
import { ripples } from './water-surface.js?v=20270102-21';

// A spring emerges along a seam in the sloping rock above the passage.
// Invert the arch profile at each column, starting just inside the rock.
// No raised platform, extra wall or collision layer is needed.
export function waterfall(group,uniforms) {
  const sheet=new Surface(),columns=56;
  const lip=Array.from({length:columns+1},(_,i)=>{
    const u=i/columns;
    const [x,head]=ceiling(0,2*u-1);
    const top=sampleTerrainHeight(x,portal.back);
    const y=POOL+6.46+.058*Math.sin(31*u)+.07*Math.sin(13*u);
    const z=mouthZ+(portal.back-mouthZ)*(y-head)/(top-head)+.09;
    return {x,y,z};
  });
  // Rows are equally spaced in flight time. Vary the outward speed
  // along the lip, and let the sheet stretch as gravity accelerates it.
  sheet.grid(columns,40,(u,t,i)=>{
    const {x,y,z}=lip[i];
    const dx=.14*Math.sin(15*u)+.073*Math.sin(35*u);
    // Keep all strands on the shallow side of the last bed mesh row.
    const end=plungeZ+.13*Math.sin(12*u)+.08*Math.sin(39*u);
    return [x+t*dx,y-(y-POOL+.12)*t*t,z+(end-z)*t,u,t,[1,1,1]];
  });
  const material=new T.d({
    uniforms,side:T.X,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 flow;
      varying vec3 world, sheetNormal;
      uniform float seconds;
      void main(){
        flow=uv;
        world=position;
        sheetNormal=normal;
        world.z+=.18*flow.y*(1.-flow.y)*sin(flow.x*70.+flow.y*8.-seconds*6.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:ripples+`
      varying vec2 flow;
      varying vec3 world, sheetNormal;
      uniform vec3 irradiance, sunRay;
      uniform float seconds;
      void main(){
        float t=flow.y;
        float phase=t-seconds*.86;
        vec2 p=vec2(39.*flow.x,phase*5.);
        float braid=turbulence(p)+.35*turbulence(p*vec2(4.,1.6));
        float air=smoothstep(.33,1.,braid+.23*t);
        float thin=smoothstep(.0,.091,min(flow.x,1.-flow.x));
        float fleck=turbulence(vec2(132.*flow.x,phase*34.));
        vec3 n=normalize(sheetNormal+vec3(.34*(braid-.65),.22*(fleck-.5),0.));
        vec3 eye=normalize(cameraPosition-world);
        float glint=pow(max(dot(reflect(-sunRay,n),eye),0.),48.);
        float light=.68+.32*abs(dot(sunRay,n));
        vec3 tint=mix(vec3(.18,.39,.4),vec3(1.,1.06,1.07),air);
        float alpha=(.24+.48*air+.18*t*fleck)*thin;
        alpha*=smoothstep(-.10,.025,world.y-${POOL.toFixed(1)});
        gl_FragColor=vec4((tint*light+.52*glint)*irradiance,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  material.forceSinglePass=true;
  const mesh=addMesh(group,'FallingWater',sheet.geometry(),material,false);
  mesh.renderOrder=3;
  mesh.layers.enable(1);
}
