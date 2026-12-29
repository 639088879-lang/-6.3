import { EYE_HEIGHT } from './config.js?v=20261228-15';

// Reuse the player's swept wheat trail without adding instance attributes.
// Only vertices at body height and within the recent path sample the trail.
export function brushContact(shader,uniforms,flex) {
  for (const name of ['player','heading','trail','fieldEye']) shader.uniforms[name]=uniforms[name];
  shader.vertexShader=`
    uniform vec3 player,fieldEye;
    uniform vec2 heading;
    uniform vec4 trail[6];
    vec3 brushAside(vec3 local, float flexibility) {
      if (flexibility<=0. || player.z<=0.) return local;
      vec3 world=(instanceMatrix*vec4(local,1.)).xyz;
      float aboveFeet=world.y-fieldEye.y+${EYE_HEIGHT};
      vec2 relative=world.xz-player.xy;
      if (aboveFeet<.04 || aboveFeet>2.04 || dot(relative,relative)>144.) return local;
      float grip=smoothstep(.04,.44,aboveFeet)*(1.-smoothstep(1.54,2.04,aboveFeet));
      vec2 a=player.xy, side=vec2(-heading.y,heading.x);
      float weight=1.-smoothstep(.08,1.06,length(relative));
      vec2 push=side*tanh(dot(relative,side)*6.)*weight;
      float time=breeze;
      for (int i=0;i<6;i++) {
        vec4 b=trail[i];
        vec2 line=b.xy-a;
        float l2=dot(line,line);
        if (l2>.0001 && b.w>0.) {
          float t=clamp(dot(world.xz-a,line)/l2,0.,1.);
          vec2 away=world.xz-a-line*t;
          float decay=1.-smoothstep(0.,.91,breeze-mix(time,b.z,t));
          float pressure=b.w*decay*(1.-smoothstep(.08,1.06,length(away)));
          if (pressure>weight) {
            vec2 tangent=vec2(-line.y,line.x)*inversesqrt(l2);
            push=tangent*tanh(6.*dot(away,tangent))*pressure;
            weight=pressure;
          }
        }
        time=b.z; a=b.xy;
      }
      vec2 u=instanceMatrix[0].xz,v=instanceMatrix[2].xz;
      push*=flexibility*grip*player.z;
      local.xz+=vec2(dot(push,u)/dot(u,u),dot(push,v)/dot(v,v));
      local.y-=.19*length(push)/max(.1,instanceMatrix[1].y);
      return local;
    }
  `+shader.vertexShader.replace('#include <project_vertex>',`
    transformed=brushAside(transformed,${flex});
    #include <project_vertex>
  `);
}
