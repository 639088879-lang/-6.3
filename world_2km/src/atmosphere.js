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
        float elevation = max(.01,r.y);
        vec3 beta = vec3(.052,.119,.241);
        vec3 transmittance = exp(-beta / (elevation+.055));
        float g = .79;
        float mie = (1.-g*g) / pow(1.+g*g-2.*g*mu,1.5);
        vec3 rayleigh = vec3(1.4,1.61,1.85)*(1.+mu*mu)*.77;
        vec3 sky = (1.-transmittance)*rayleigh + vec3(1.,.84,.63)*(.055*mie+8.*smoothstep(.99987,.99997,mu));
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

export function heightFog(shader) {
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
