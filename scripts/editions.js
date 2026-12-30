(() => {
  'use strict';
  // A stack of cut sheets. Each blade rotates in its own moving frame.
  const printVertex = `
    uniform vec4 fastener;
    out vec3 ink;
    out float edge;
    flat out float brass;
    vec2 fan(vec4 tap,vec2 centre){
      if(tap.w<=0.||tap.z>=1.81)return vec2(0.);
      vec2 touch=(tap.xy-pivot)*viewport/radius;
      touch/=max(1.,length(touch));
      float d=length(touch-centre);
      float age=tap.z-.205*d;
      if(age<=0.||age>=1.18)return vec2(0.);
      float lift=bell(age-.126,.096)*smoothstep(.0,.08,age);
      float bend=sin(16.*age)*exp(-5.3*age)*(1.32-.29*d);
      return vec2(lift,bend);
    }
    void main() {
      float j=float(gl_InstanceID);
      // The final two strips form a spine and the ball of the fastener.
      float opening=.414+.13*sin(.30*time)+.26*sin(spin.x);
      float s=j/66.;
      float t=opening+.566+s*(TAU-1.132);
      brass=j>=68.?2.:(j>=67.?1.:0.);
      if(j==67.)t=opening+TAU*float(gl_VertexID/2)/152.;
      if(j==68.)t=opening;
      float v=float(gl_VertexID/2)/152.*TAU;
      float border=float(gl_VertexID%2);
      float h=time*.43+spin.x*1.4;
      float k=t+.45*sin(t*2.+h*.68);
      float r=1.06+.15*sin(3.*t+h*.48);
      vec3 center=vec3(r*cos(t),r*sin(t),.49*sin(2.*t+h*.45));
      // A travelling fan opens around the nearest sheets. Measure from
      // the projected spine rather than from the edge of each triangle.
      vec3 spine=center;
      spine.yz=rot(.48+.28*sin(.47*h)+.38*tilt.y+spin.y)*spine.yz;
      spine.xz=rot(-.58+.23*cos(.32*h)+.24*tilt.x+spin.x*.55)*spine.xz;
      spine.xy=rot(.44+.11*sin(.53*h))*spine.xy;
      vec2 centre=spine.xy/(1.-spine.z*.084);
      vec2 openingA=fan(impulse,centre);
      vec2 openingB=fan(echoTap,centre);
      vec2 openingC=fan(trailTap,centre);
      float flex=clamp(openingA.y+openingB.y+openingC.y,-.86,1.05);
      float lift=max(openingA.x,max(openingB.x,openingC.x));
      vec3 outward=vec3(cos(t),sin(t),0.);
      vec3 lateral=vec3(-sin(t),cos(t),0.);
      vec3 up=vec3(0.,0.,1.);
      float slant=.48+.39*sin(2.*t+h*.35)+flex*.51;
      vec3 a=cos(slant)*outward-sin(slant)*lateral;
      vec3 b=normalize(up+.39*sin(t+h)*lateral);
      float size=.74+.13*cos(3.*t+h)+.088*flex;
      vec2 ring=vec2(cos(v),sin(v));
      float bend=k*1.5+h*.7+spin.y+flex*.94;
      ring*=vec2(.93,.62);
      ring=rot(bend)*ring;
      float cut=clamp(.05+.22*sq(sin(2.*t+h))+(amount-1.)*.94,.018,.86);
      ring.y*=.45+.55*amount;
      vec3 p=center+(a*ring.x+b*ring.y)*size*mix(cut,1.,border);
      if(j==67.)p=center+outward*.024*(border*2.-1.);
      if(j==68.)p=center;
      p.yz=rot(.48+.28*sin(.47*h)+.38*tilt.y+spin.y)*p.yz;
      p.xz=rot(-.58+.23*cos(.32*h)+.24*tilt.x+spin.x*.55)*p.xz;
      p.xy=rot(.44+.11*sin(.53*h))*p.xy;
      if(j==68.){
        p=fastener.xyz;
        p.xy+=vec2(cos(v),sin(v))*.168*border*(1.-carrying);
      }
      gl_Position=project(p);
      if(j==68.)gl_Position.z-=.063*(1.-.5*border);
      edge=border;
      float bright = 1.-smoothstep(.0,.14,abs(sin(t+h*.17+.25)));
      ink=mix(vec3(.048,.042,.036),vec3(.987,.969,.84),max(bright,lift*.98));
    }
  `;
  const printFragment = `
    in vec3 ink;
    in float edge;
    flat in float brass;
    out vec4 pixel;
    void main() {
      float width=length(vec2(dFdx(edge),dFdy(edge)));
      float stripe=1.-smoothstep(0.,.008+1.06*width,1.-edge);
      stripe=max(stripe,1.-smoothstep(0.,.01+width,edge));
      vec3 c=mix(ink,vec3(1.,.92,.73),stripe);
      if(brass>.5)c=vec3(.07,.051,.037);
      if(brass>1.5){
        c=mix(vec3(.992,.955,.777),vec3(.06,.047,.036),smoothstep(.86-width,.86+width,edge));
        c=mix(c,vec3(.06,.047,.036),1.-smoothstep(.14-width,.14+width,edge));
      }
      c+=(hash(gl_FragCoord.xy)-.5)*.055;
      pixel=vec4(c,1.);
    }
  `;
  // Ink on a graticule. The pointer changes the position of a wave source.
  const scopeVertex = `
    out vec4 ink;
    float pulse(vec4 tap,float x){
      if(tap.w<=0.||tap.z>1.81)return 0.;
      float centre=clamp((tap.x-pivot.x)*viewport.x/radius,-1.25,1.25);
      float distanceX=abs(x-centre);
      float age=tap.z-distanceX*.222;
      if(age<=0.)return 0.;
      return sin(31.*age)*exp(-6.32*age-.32*distanceX);
    }
    void main() {
      vec2 index=vec2(float(gl_VertexID),float(gl_InstanceID));
      vec2 grid=index/vec2(299.,359.)*2.-1.;
      vec2 u=grid;
      float t=time*.65+spin.x;
      vec2 aim=tilt*.35;
      vec2 l=vec2(.31*cos(.63*t),.32*sin(.55*t))+aim;
      vec2 r=-l*.65+vec2(.13,.12);
      float left=length(u-l),right=length(u-r);
      float v=sin(13.*amount*left-1.14*t)*exp(-1.89*left)+cos(15.*amount*right-1.55*t)*exp(-2.1*right);
      float noise=hash(index+18.);
      float rim=max(abs(grid.x),abs(grid.y));
      float diffuse=.009+.115*smoothstep(.61,1.,rim)+.146*pow(noise,16.);
      float drift=sin(5.*u.x+t)+cos(7.*u.y-t*.49);
      vec3 pt=vec3(1.41*u.x,.82*v+.14*drift,u.y*1.3);
      pt.y+=.36*exp(-3.*dot(u,u));
      pt.xz=rot(-.49+.19*sin(.23*t)+spin.x*.62+tilt.x*.25)*pt.xz;
      pt.yz=rot(-.56+.09*sin(.44*t)+spin.y*.5+tilt.y*.16)*pt.yz;
      vec2 uv=pivot+pt.xy*radius/viewport;
      // The trace discharges along the time base, in a sharp rising
      // pulse followed by two smaller lobes of the opposite polarity.
      float ping=clamp(pulse(impulse,pt.x)+pulse(echoTap,pt.x)+pulse(trailTap,pt.x),-1.,1.);
      pt.y+=.81*ping;
      vec3 fleck=vec3(hash(index+48.),hash(index-13.),hash(index+2.))-.5;
      pt+=fleck*diffuse;
      float crest=smoothstep(-.1,.81,v+.14*drift);
      float pass=bell(pt.x+1.68-3.36*fract(time*.222),.114);
      float picket=step(mod(index.y,5.),.1);
      vec3 c=mix(vec3(.65),vec3(1.),crest);
      float shade=v+.113*drift;
      c=mix(c,vec3(.035,.164,1.),.964*(1.-smoothstep(-.36,-.034,shade)));
      c=mix(c,vec3(1.,.026,.117),.913*smoothstep(.22,.689,shade));
      float wire=step(.999,picket)*smoothstep(.32,.87,hash(vec2(index.y,8.)));
      c=mix(c,vec3(1.),sat(abs(ping)*2.+pass*.69+wire*.95));
      c=mix(c,vec3(1.),.8*smoothstep(.775,.968,crest));
      float alpha=(.11+.75*picket+.133*crest+.38*pass+.6*abs(ping))*(.67+.28*noise);
      alpha*=1.-smoothstep(.68,1.004,rim);
      ink=vec4(c,alpha);
      gl_PointSize=clamp((2.21+noise*1.43+1.22*crest+pass*2.1)*radius/226.,1.45,7.*density);
      gl_Position=project(pt);
    }
  `;
  // Two sine waves at a 3:2 ratio. Faint earlier phases leave an afterglow.
  const lissajousVertex = `
    out vec4 ink;
    void main(){
      float j=float(gl_InstanceID);
      float u=float(gl_VertexID)/1152.;
      float age=(83.-j)/83.;
      float a=u*TAU+time*.32;
      float phase=.36*sin(.45*time)+(amount-1.)*PI;
      phase-=age*(.72+.16*cos(.31*time));
      vec3 p=vec3(1.15*sin(3.*a+phase),1.05*sin(2.*a),.26*cos(a));
      p.xz=rot(spin.x+.30*tilt.x)*p.xz;
      p.yz=rot(spin.y+.30*tilt.y)*p.yz;
      float gain=pow(1.-age,1.45);
      float side=sin(a*2.-time*.39);
      vec3 c=mix(vec3(.08,.24,1.),vec3(1.,.047,.124),smoothstep(-.33,.33,side));
      c=mix(c,vec3(1.),.113+.887*smoothstep(.72,.96,gain));
      float strike=1.-smoothstep(.0,.11,1.-u);
      c=mix(c,vec3(1.),strike);
      float echo=max(impulse.w*bell(fract(u-impulse.z*1.62)-.5,.095),
        echoTap.w*bell(fract(u-echoTap.z*1.62)-.5,.095));
      p.xy*=1.+.19*echo;
      c=mix(c,vec3(1.),sat(1.51*echo));
      float power=mix(.015,.19,gain)+.68*step(.999,gain)+.24*echo;
      float whisker=mod(j,7.)==6.?1.:.29;
      ink=vec4(c,power*whisker);
      gl_PointSize=clamp((1.37+.58*gain+strike*1.46)*radius/151.,1.,6.*density);
      gl_Position=project(p);
    }
  `;
  const scopeFragment = `
    in vec4 ink;
    out vec4 pixel;
    void main(){
      vec2 cell=gl_PointCoord*2.-1.;
      float d=dot(cell,cell);
      float deposit=(.9*exp(-4.3*d)+.12*exp(-1.6*d))*ink.a;
      pixel=vec4(ink.rgb*deposit,1.);
    }
  `;
  const rules = `
    in vec2 uv;
    out vec4 pixel;
    float stroke(float d,float w){return 1.-smoothstep(max(.0,w-.48),w+.52,abs(d));}
    float sweep(vec4 tap,vec2 p,float scale){
      if(tap.w<=0.||tap.z>.61)return 0.;
      float beamX=mix(-1.6,1.6,sat(tap.z*1.65));
      float beamSize=sqrt(max(0.,1.49*1.49-beamX*beamX));
      float beam=stroke((p.x-beamX)*scale,.96);
      float wake=bell(p.x-beamX,.134)*step(p.x,beamX);
      return (.95*beam+.16*wake)*step(abs(p.y),beamSize)*tap.w;
    }
    void main(){
      float scale=radius/density;
      vec2 p=(uv-pivot)*viewport/radius;
      float r=length(p);
      float theta=atan(p.y,p.x);
      float thetaTick=abs(fract(theta/TAU*120.+.5)-.5)*TAU*1.48*scale/120.;
      float frame=stroke((r-1.49)*scale,.34);
      float ticks=stroke(thetaTick,.45)*step(abs(r-1.48),.017+.019*step(.999,cos(theta*12.)));
      float axis=stroke(p.x*scale,.38)*step(abs(p.y),1.72)+stroke(p.y*scale,.38)*step(abs(p.x),1.83);
      vec2 cursor=p-probe;
      vec2 az=azDir(axisAZ+.16*sin(time*.67)+.23*tilt.x);
      float r0=.310;
      float band=arcMask(cursor,az,.226);
      float ring=stroke((length(cursor)-r0)*scale,1.04)*band;
      float bead=(1.-carrying)*stroke(length(cursor-r0*az)*scale,clamp(.041*scale,3.3,8.6));
      float target=max(bead,stroke(length(cursor)*scale,2.3));
      float guide=stroke(cursor.y*scale,.46)*step(abs(cursor.x),1.20)*step(r0+.01,abs(cursor.x));
      guide+=stroke(cursor.x*scale,.52)*step(.245,abs(cursor.y))*step(abs(cursor.y),.345);
      vec2 corner=abs((abs(p)-vec2(1.69,1.36))*scale);
      float crosshair=stroke(min(corner.x,corner.y),.8)*step(max(corner.x,corner.y),6.);
      float teeth=abs(fract(theta/TAU*360.+.5)-.5)*TAU*1.52*scale/360.;
      float minor=stroke(teeth,.31)*step(abs(r-1.52),.007);
      float outer=stroke((r-1.56)*scale,.28);
      float minorX=abs(fract(p.x/.0496+.5)-.5)*.0496*scale;
      float minorY=abs(fract(p.y/.0496+.5)-.5)*.0496*scale;
      float centre=max(stroke(minorX,.42)*step(abs(p.y*scale),2.9),
       stroke(minorY,.42)*step(abs(p.x*scale),2.9))*step(r,1.472);
      float etching=max(.45*frame,max(.32*axis,.70*max(ticks,crosshair)));
      etching=max(etching,max(.49*centre,max(.41*minor,.27*outer)));
      vec4 col=vec4(vec3(.952),etching);
      float signalInk=max(ring,max(target,guide*.69));
      float buffer=max(stroke((length(cursor)-r0)*scale,2.4)*band,
        (1.-carrying)*stroke(length(cursor-r0*az)*scale,clamp(.041*scale,3.3,8.6)+2.1));
      col=mix(col,vec4(vec3(.009),.96),buffer);
      // Narrow synchronisation beam and the sampling notch on the axis.
      float beam=max(sweep(impulse,p,scale),sweep(echoTap,p,scale));
      col=mix(col,vec4(1.),beam);
      float lamp=(1.-carrying)*bell(length(cursor-r0*az),.087);
      col=mix(col,vec4(vec3(.96),.36),lamp*.77);
      col=mix(col,vec4(1.),signalInk);
      // Opposite sectors of the scale follow the rotating field.
      vec2 phase=azDir(.46+spin.x*.37+time*.114+tilt.x*.138);
      float alignment=dot(p,phase)/max(r,.001);
      float sector=stroke((r-1.507)*scale,1.6)*smoothstep(.987,.989,abs(alignment));
      float cut=abs(p.x*phase.y-p.y*phase.x);
      sector=max(sector,stroke(cut*scale,.61)*step(abs(r-1.514),.081));
      col=mix(col,alignment>0.?vec4(1.,.078,.106,1.):vec4(.114,.288,1.,1.),sector);
      col=mix(col,vec4(.998),bead);
      pixel=mix(col,vec4(1.,.061,.115,1.),bead*stroke(length(cursor-r0*az)*scale,clamp(.041*scale,3.3,8.6)-.92));
    }
  `;
  Object.assign(window.PortalShaders, {
    printVertex,printFragment,scopeVertex,scopeFragment,rules,
    lissajousVertex,lissajousFragment:scopeFragment
  });
})();
