import * as T from '../../staging_inspect/assets/three-DXfBzlfD.js';

// Keep lights, atmosphere and exposure coupled when the time-of-day system
// drives the key light. The daylight reference remains the initial exposure.
export function applyLighting({renderer,scene,sun,sunOffset,hemi,ambient}, {
  direction=[-260,420,260], color=0xffe4b6, intensity=2.46,
  sky=0xfff9ed, bounce=0xaf9775, fill=1.91, ambientPower=.36, haze=0xcbd8dd,
  exposure=1.08*Math.min(3.6,Math.sqrt(2.46/Math.max(.01,intensity))),
}={}) {
  sunOffset.set(...direction).normalize().multiplyScalar(558);
  sun.position.copy(sunOffset).add(sun.target.position);
  sun.color.setHex(color);
  sun.intensity=intensity;
  hemi.color.setHex(sky);
  hemi.groundColor.setHex(bounce);
  hemi.intensity=fill;
  ambient.intensity=ambientPower;
  scene.fog.color.setHex(haze);
  scene.background.setHex(haze);
  renderer.toneMappingExposure=exposure;
}

// Single-scattering daylight approximation. The same world-space sun
// direction is used for the sky and for the PBR directional light.
export function daylight(sun) {
  const geometry = new T.k();
  geometry.setAttribute('position',new T.F([-1,-1,0, 3,-1,0, -1,3,0],3));
  const direction = new T.V();
  // The light rig can change colour and irradiance without swapping shaders.
  const reference = sun.color.clone();
  const power = sun.intensity;
  const radiance = new T.V(1,1,1);
  const material = new T.d({
    depthWrite:false, depthTest:false, uniforms:{ sunDirection:{value:direction}, radiance:{value:radiance} },
    vertexShader:`
      varying vec3 ray;
      void main() {
        ray = vec3(position.xy / vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.) * mat3(viewMatrix);
        gl_Position = vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 sunDirection, radiance;
      void main() {
        vec3 r = normalize(ray);
        float mu = dot(r,sunDirection);
        // Rayleigh and aerosol optical depths with 8 km and 1.2 km
        // scale heights. Limit air mass at grazing angles on a curved Earth.
        float altitude = max(cameraPosition.y,0.);
        vec3 rayleigh = vec3(.046,.109,.265)*exp(-altitude/8000.);
        float aerosol = .042*exp(-altitude/1200.);
        vec3 beta = rayleigh+aerosol;
        float air = inversesqrt(max(0.,r.y)*max(0.,r.y)+.0016);
        vec3 extinction = exp(-beta*air);
        float g = .79;
        float mie = (1.-g*g) / pow(1.+g*g-2.*g*mu,1.5);
        vec3 phase = (.75*(1.+mu*mu)*rayleigh+mie*aerosol)/beta;
        vec3 solar = exp(-beta/max(.045,sunDirection.y));
        float disk = smoothstep(.999975,.999994,mu);
        vec3 sky = solar*(2.65*phase*(1.-extinction)+18.*disk*extinction);
        sky = mix(vec3(.68,.87,1.04),sky,smoothstep(-.04,.32,r.y));
        gl_FragColor = vec4(sky*radiance,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new T.M(geometry,material);
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  sky.onBeforeRender = () => {
    direction.subVectors(sun.position,sun.target.position).normalize();
    radiance.set(sun.color.r/reference.r,sun.color.g/reference.g,sun.color.b/reference.b)
      .multiplyScalar(sun.intensity/power);
  };
  return sky;
}

// Nested orthographic maps, centred on the camera in the light's own
// texel grid. The outer two lights only supply depth, never extra irradiance.
export class CascadedShadows {
  constructor({scene,renderer,sun,sunOffset}) {
    this.renderer=renderer;
    this.sunOffset=sunOffset;
    this.lights=[sun,new T.D(0xffffff,0),new T.D(0xffffff,0)];
    for (const light of this.lights.slice(1)) scene.add(light,light.target);
    renderer.shadowMap.type=2; // PCFSoftShadowMap
    this.right=new T.V();
    this.up=new T.V();
  }

  update(state,preset) {
    const splits=state.overview ? [] : preset.splits;
    if (this.radius!==(splits.at(-1)??0)) {
      this.radius=splits.at(-1)??0;
      this.renderer.shadowMap.enabled=!!splits.length;
      this.lights.forEach((light,i)=>{
        const radius=splits[i], shadow=light.shadow;
        light.castShadow=!!radius;
        shadow.dispose();
        shadow.map=null;
        if (!radius) return;
        const size=i===2 ? 1024 : preset.mapSize;
        shadow.mapSize.set(size,size);
        Object.assign(shadow.camera,{left:-radius,right:radius,bottom:-radius,top:radius,near:300,far:816});
        shadow.camera.updateProjectionMatrix();
        shadow.bias=-.000035-.0000008*radius;
        shadow.normalBias=.012+radius/size*.64;
      });
    }
    if (!splits.length) return;
    const right=this.right.set(0,1,0).cross(this.sunOffset).normalize();
    const up=this.up.crossVectors(this.sunOffset,right).normalize();
    splits.forEach((radius,i)=>{
      const light=this.lights[i], target=light.target.position;
      const step=2*radius/light.shadow.mapSize.x;
      target.set(state.x,state.playerY,state.z);
      for (const axis of [right,up]) {
        const v=target.dot(axis);
        target.addScaledVector(axis,Math.round(v/step)*step-v);
      }
      light.position.copy(target).add(this.sunOffset);
    });
  }

  dispose() {
    for (const light of this.lights) light.shadow.dispose();
    for (const light of this.lights.slice(1)) {
      light.removeFromParent();
      light.target.removeFromParent();
    }
  }
}

// Constant sampler indices are required by WebGL2. Fade each cascade into
// the next before its edge. The last one fades into unshadowed daylight.
const cascadeShader = `
  #include <shadowmap_pars_fragment>
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    float sunShadow() {
      float remaining=1., result=0.;
      ${[0,1,2].map(i=>`
        #if NUM_DIR_LIGHT_SHADOWS > ${i}
          {
            vec4 coord=vDirectionalShadowCoord[${i}];
            vec2 edge=abs(coord.xy/coord.w-.5)*2.;
            float weight=remaining*(1.-smoothstep(.78,.98,max(edge.x,edge.y)));
            if (weight>0.) {
              DirectionalLightShadow layer=directionalLightShadows[${i}];
              result+=weight*getShadow(directionalShadowMap[${i}],layer.shadowMapSize,
                layer.shadowIntensity,layer.shadowBias,layer.shadowRadius,coord);
              remaining-=weight;
            }
          }
        #endif
      `).join('\n')}
      return result+remaining;
    }
  #endif
`;
const lightingChunk = T.f.lights_fragment_begin.replace(
  /directLight\.color \*= .*getShadow\( directionalShadowMap.*;/,
  `#if UNROLLED_LOOP_INDEX == 0
    if (receiveShadow) directLight.color *= sunShadow();
  #endif`);

export function sceneLighting(shader) {
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <shadowmap_pars_fragment>',cascadeShader)
    .replace('#include <lights_fragment_begin>',lightingChunk);
  shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>',`
    #ifdef USE_FOG
      vec3 offsetToEye = vViewPosition * mat3(viewMatrix);
      float meanHeight = cameraPosition.y - .5*offsetToEye.y;
      float haze = exp(-max(0.,meanHeight-35.)*.0046);
      float travel = max(0.,vFogDepth-42.);
      float aerial = (1.-exp(-travel*(.00029+.00059*haze)))*step(fogNear,3000.);
      float mist = smoothstep(fogNear,fogFar,vFogDepth);
      gl_FragColor.rgb = mix(gl_FragColor.rgb,fogColor,mix(aerial,1.,mist));
    #endif
  `);
}
