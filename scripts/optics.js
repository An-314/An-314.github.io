/* Shared projection, lighting and backgrounds for the procedural editions. */
(() => {
  'use strict';

  const shared = `#version 300 es
    precision highp float;
    precision highp int;
    uniform vec2 viewport;     // backing pixels
    uniform vec2 pivot;        // optical centre, in screen UV
    uniform float radius;      // projected model unit, in pixels
    uniform float time;        // seconds of active animation
    uniform float density;
    uniform float amount;      // 1.0 is the authored setting for each cover
    uniform vec2 probe;        // reticle position in projected model units
    uniform vec2 pointer;      // UV, origin at bottom left
    uniform vec2 tilt;
    uniform vec2 spin;
    uniform vec4 impulse;      // UV, elapsed, amplitude
    uniform vec4 echoTap;      // older contacts that are still moving
    uniform vec4 trailTap;
    uniform int kind;
    uniform float carrying;  // the travelling marker owns the visible dot
    const float PI = 3.14159265359;
    const float TAU = 6.28318530718;
    mat2 rot(float a){
      float s=sin(a),c=cos(a);
      return mat2(c,s,-s,c);
    }
    float sq(float x){ return x*x; }
    float sat(float x){ return clamp(x,0.,1.); }
    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      q += dot(q, q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float bell(float x, float width) {return exp(-sq(x/width));}
    // The shared silhouette is a broken circle and the point in its opening.
    // The initial direction follows the 0.65:1 diagonal of the AZ monogram.
    const float axisAZ=.99442;
    vec2 azDir(float angle) { return vec2(cos(angle),sin(angle)); }
    float arcMask(vec2 v,vec2 axis,float gap) {
      float h=dot(v,axis);
      return 1.-smoothstep(cos(gap+.012),cos(gap-.012),h*inversesqrt(max(.000001,dot(v,v))));
    }
    vec4 project(vec3 p) {
      float z=1.-p.z*.084;
      vec2 clip=(pivot*2.-1.)*z+2.*p.xy*radius/viewport;
      return vec4(clip,-.22*p.z,z);
    }
  `;
  const screenVertex = `
    out vec2 uv;
    void main(){
      uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }
  `;

  const background = `
    in vec2 uv;
    out vec4 pixel;

    float grain(vec2 pos) {
      return (hash(pos)+hash(pos+214.79)-1.);
    }
    float line(float d,float w){return 1.-smoothstep(w,w+1.,abs(d));}
    void main(){
      vec2 p=(uv-pivot)*viewport/radius;
      float g=grain(gl_FragCoord.xy);
      vec3 col;
      if(kind==2){
        col=mix(vec3(1.,.253,.065),vec3(.991,.285,.10),uv.y);
        col+=g*.042;
      } else {
        // Behind the screen mesh is a single white phosphor. Its falloff
        // follows the oscilloscope centre, even in the full-screen viewer.
        vec2 pt=p*radius/density;
        float scale=radius/density;
        float r=length(p);
        float tube=1.-smoothstep(1.42,1.50,r);
        float major=.248*scale;
        vec2 f=abs(mod(pt+.5*major,major)-.5*major);
        float grid=max(line(f.x,.03),line(f.y,.03));
        float plus=max(line(f.x,.29)*line(f.y,2.45),line(f.y,.29)*line(f.x,2.45));
        float shade=bell(length((uv-.5)*vec2(1.12,1.03)),.68);
        float light=bell(r,1.13);
        float black=.022+.018*shade;
        black+=.012*bell(r,1.9)+.014*tube+.018*light;
        black+=(.067*grid+.087*plus)*tube;
        black+=.093*plus*(1.-tube)*(.17+.27*light);
        black+=.035*bell(r-1.496,.024)+.017*bell(r-1.502,.16);
        col=vec3(black+g*.019);
        // Two partially exposed plates. The stepped edge holds still while
        // the underlying field and the beam move through it.
        vec2 jitter=vec2(.08*tilt.x,.086*tilt.y+.023*sin(time*.42));
        vec2 s=(p-jitter)*vec2(1.,1.09);
        vec2 cell=floor(s*vec2(4.3,8.1));
        vec2 block=(cell+.5)/vec2(4.3,8.1);
        float seed=hash(cell+23.);
        float lineKey=hash(vec2(floor((p.y+.021)*71.),44.));
        float gap=step(.945,lineKey)*.17*(lineKey-.973)*46.;
        float bound=abs(block.x+.087)+.74*abs(block.y)+.14*block.y;
        float plate=1.-smoothstep(.95,1.68,bound+.32*(seed-.5));
        float offset=block.x-.25*block.y+gap+.11*sin(time*.34);
        float grains=grain(gl_FragCoord.yx*.59+67.);
        float edge=smoothstep(.36,.705,plate+grains*.24);
        float coarse=smoothstep(.25,.35,seed)*(.19+.66*seed);
        float red=bell(s.x-.395+gap,.43)*bell(s.y-.122,.57)*smoothstep(.045,.22,offset);
        float blue=bell(s.x+.52+gap,.571)*bell(s.y+.08,.44)*(1.-smoothstep(-.16,-.044,offset));
        float shine=bell(s.y-.096,.019)*.151+bell(s.y+.20,.009)*.137;
        float ink=(.147+edge*.52+shine)*(.35+.81*coarse+grains*.59+g*.86);
        col+=vec3(.009,.086,.95)*blue*max(ink,0.);
        col+=vec3(.957,.009,.048)*red*max(ink,0.);
        col+=vec3(.155*edge*coarse*(1.-smoothstep(.0,1.,blue+red))*(.32+.7*g));
        float v1=length(p+vec2(.54,.031)),v2=length(p-vec2(.54,.031));
        float tie=max(line((v1-1.37)*scale,.0),line((v2-1.37)*scale,.0));
        col+=vec3(.135*tie*sat(.73+.4*p.y));
        col+=vec3(.012)*(step(v1,.905)+step(v2,.905));
      }
      pixel=vec4(col,1.);
    }
  `;

  window.PortalShaders = {shared,screenVertex,background};
})();
