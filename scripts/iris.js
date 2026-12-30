/* Iris. A virtual etched plate viewed against carbon black. Each spectral
   band samples a slightly different radius. The luminous bead is both the
   break in the rim and the light illuminating the neighbouring grooves. */
(() => {
  'use strict';
  // Solve one projection per frame. A press uses the same tilted ellipse
  // as the shader. Unwrap the shortest arc once, so crossing the -π seam
  // cannot send the source all the way back around the plate.
  const mix=(a,b,t)=>a+(b-a)*t;
  const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));
  const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
  function optics(state,w,h,{portrait,x,y,radius}){
    const {time,focus,spin,tilt}=state;
    const short=Math.min(w,h);
    const [heroY,hero]=portrait
      ?window.portalFitCover(state,.389,Math.min(.374*short,.228*h),h,.958)
      :[.496,Math.min(state.shortScreen?.425:.554,.423*w/h)*short];
    const R=mix(hero,1.72*radius,focus);
    const cx=mix(.5,x,focus),cy=mix(heroY,y,focus);
    const tm=time*.17;
    const turn=.17*Math.sin(.84*tm)+.18*tilt[0]+.35*spin[0];
    const amount=portrait?1:focus;
    const yaw=mix(.411+.125*Math.sin(turn*2.3),.62+turn,amount);
    const pitch=.19*Math.cos(1.15*tm)+.18*tilt[1]+.69*spin[1];
    const factor=Math.cos(pitch*2.3);
    const scale=Math.max(.337,mix(.442+.094*factor-.050*Math.sin(turn*2),
      .697+.129*factor-.103*Math.sin(yaw*2),amount));
    const light=.99442-.14+tm*.76+.68*tilt[0]+.52*tilt[1]+spin[0]*1.42;
    return {cx,cy,R,scale,yaw,pitch,light};
  }
  function response(state){
    const age=state.impulse[2],s=state.steer;
    if(!s||age>=4)return [0,0,0];
    const move=smooth(age/.247);
    const release=Math.max(0,age-.46)*5.4;
    const back=1-(1+release)*Math.exp(-release);
    const offset=mix(s.start,s.bearing,move)-wrap(s.bearing)*back;
    const strength=mix(s.level,1,move)*(1-back);
    const flash=mix(s.flash,1,smooth(age/.095))*Math.exp(-3.85*Math.max(0,age-.095));
    return [offset,strength,flash];
  }
  window.aimIris=(state,w,h,x,y)=>{
    const {cx,cy,R,scale,yaw,light}=optics(state,w,h,window.portalProjection(state,w,h));
    const u=(x-cx)*w/R-state.tilt[0]*.029,v=(y-cy)*h/R-state.tilt[1]*.04;
    const a=Math.cos(yaw)*u+Math.sin(yaw)*v;
    const b=(Math.cos(yaw)*v-Math.sin(yaw)*u)/scale;
    const [offset,level,flash]=response(state);
    const start=wrap(offset);
    const aim=a*a+b*b<.0001?Math.PI/2:Math.atan2(b,a)+yaw-light;
    state.steer={start,bearing:start+wrap(aim-start),level,flash};
  };
  window.irisView=(state,w,h,layout)=>{
    const {cx,cy,R,scale,yaw,pitch,light}=optics(state,w,h,layout);
    const [offset,strength,flash]=response(state);
    return {lens:[cx,cy,R,scale],angles:[yaw,pitch,light+offset,strength],flare:flash};
  };
  const irisFragment=`
    uniform vec4 lens;
    uniform vec4 angles;
    uniform float flare;
    uniform float portrait;
    uniform float focus;
    in vec2 uv;
    out vec4 pixel;
    float softNoise(vec2 v){
      vec2 i=floor(v),f=fract(v);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
        mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
    }
    float filaments(float phase,float strength){
      float k=abs(fract(phase)-.5);
      float w=clamp(fwidth(phase),.011,.433);
      return (1.-smoothstep(.0,strength+w*.94,k))*min(1.,strength*2./w);
    }
    vec3 film(float t){
      vec3 bands=vec3(.5)+.5*cos(6.28318*(t+vec3(.00,.68,.44)));
      return mix(vec3(.48,.59,.97),bands,.78);
    }
    void main(){
      vec2 pt=gl_FragCoord.xy;
      float grain=hash(pt)+hash(pt+542.77)-1.;
      vec2 anchor=lens.xy;
      float R=lens.z;
      float scale=lens.w;
      float tm=time*.17;
      float yaw=angles.x;
      float pitch=angles.y;
      float light=angles.z;
      float strength=angles.w;
      float flash=flare;
      vec2 q=rot(-yaw)*((uv-anchor)*viewport/R-tilt*vec2(.029,.040));
      q.y/=scale;
      q=rot(yaw)*q;
      vec2 source=azDir(light);
      vec2 p=q*(1.+.119*flash-.043*strength);
      float r=length(p);
      vec2 unit=p/max(.0001,r);
      float a=atan(unit.y,unit.x);
      float g=dot(unit,source);
      float d=length(p-source);
      float cut=arcMask(p,source,.145);
      vec2 glass=rot(-light)*p;
      float pixelR=1./R;
      vec3 cold=vec3(.396,.545,1.);
      vec3 blue=vec3(.172,.162,.99);
      vec3 pale=vec3(.754,.919,1.);
      vec3 shade=vec3(.021,.026,.046);
      float back=softNoise(q*1.4+.6);
      vec3 col=shade+vec3(.012,.013,.026)*back;
      col+=vec3(.056,.067,.18)*bell(r-.77,.58)*(.61+.39*g);
      col+=vec3(.068,.079,.14)*bell(d,.44);

      // A field of hairline radial scratches and the slower, displaced
      // annuli of the interference pattern share the same revolving light.
      float angle=fract(a/TAU+.5);
      float rough=softNoise(unit*276.+r*1.32);
      float dirt=softNoise(unit*68.+vec2(17.,r*4.));
      float fine=softNoise(unit*705.+r*8.);
      float shift=(.25+.75*amount)*(.40+.34*cos(a*2.-tm*1.24)+.26*cos(a*3.+pitch*4.+tm*.83));
      float off=.053*sin(5.*a+tm*.55+2.*pitch)+.016*sin(13.*a-tm);
      float inner=.90-.46*shift+.035*off;
      float outer=1.041+.236*shift;
      float spread=(.12+.36*shift);
      float press=bell(abs(glass.y),.25)*bell(glass.x-.53,.94);
      float bounce=bell(glass.x+.952,.247)*bell(glass.y,.77);
      float cuts=filaments(angle*404.+.17*sin(r*31.+a*3.)+.72*shift+.11*tm,.084);
      float ray=smoothstep(.22,.63,r)*(1.-smoothstep(1.19,1.52,r));
      float falloff=exp(-abs(1.-r)*(.71+3.2*rough)/spread);
      float fibres=(.023+.28*pow(rough,4.)+.09*sq(dirt)+.19*cuts+.14*sq(fine))*falloff;
      vec3 iridescent=film(.79+1.72*(r-1.)-.152*sin(a*3.+tm)+shift*.6+off+tm*.096);
      float lightness=.25+.42*sq(sin(a-light-.22))+.62*press+.37*bounce;
      col+=mix(blue,iridescent,.37)*fibres*lightness*cut*ray;

      // Multiple internal reflections disperse along an asymmetric fold.
      for(int j=0;j<6;j++){
        float i=float(j);
        float seed=i*.87;
        float deform=sin(3.*a+tm*.66+seed+1.84*pitch)+.38*cos(5.*a+seed*1.2-tm);
        float theta=sin(2.*a+tm+pitch*3.2+seed*.42);
        float range=.08+amount*(.145+.143*theta);
        float delta=(i-2.5)*.23*range+.036*deform+.014*off;
        float band=r-1.-delta*(1.+1.12*flash)+.033*(i-2.)*flash;
        float lineW=.0064+.0028*i;
        float thin=bell(band,1.12*pixelR+lineW*.31);
        float thick=bell(band,lineW*3.1);
        float groove=filaments(band/(.011+.016*i)+.26*theta+.16*rough,.061);
        float scale=(.27+.73*sq(cos(a-light+seed+pitch)))*(.26+.74*sq(theta))*(1.2-.12*i);
        vec3 beam=mix(cold,film(.56+.14*i+delta+.1*theta+tm*.037),.61);
        float rays=(.46+.64*fine+.27*rough);
        col+=beam*(thin*.71+thick*.24+bell(band,.084)*groove*.75)*scale*rays*cut;
      }
      float mainEdge=(r-1.)*R;
      float ring=bell(mainEdge,1.17*density)+.26*bell(mainEdge,4.2*density);
      col+=pale*ring*cut*(.54+.48*dirt+.58*sq(g));
      float fluting=filaments((r+off*.021)*226.+tilt.x*5.+tm*6.,.085);
      col+=mix(blue,cold,rough)*fluting*bell(r-.979,.28)*cut*.27;
      vec2 reflected=vec2(.097*cos(tm+pitch*3.),.091*sin(tm*.71-yaw));
      float depth=length(p-reflected);
      float level=(depth-.59+.028*off+.063*cos(4.*a+tm*.3));
      float ghost=filaments(level*7.9+tm,.028)*bell(level,.19);
      col+=cold*ghost*.16*lightness;
      col+=vec3(.18,.22,.57)*bell(r-.801,.27)*(.19+.55*press+.27*bounce)*(.63+.37*dirt);
      col+=vec3(.06,.096,.21)*bell(r-inner,.051)*ray;
      col+=cold*.24*bell(r-outer,.002+.002*rough)*(.16+shift);
      float scratch=step(.939,rough)*bell(r-1.,.22);
      col+=vec3(.76,.83,1.)*scratch*.36;
      col+=pale*bell(r-.468,.0019)*(.071+.31*press);
      col+=vec3(.176,.245,.945)*flash*bell(r-.92,.46)*(.71+.49*g);
      col+=vec3(.21,.47,.79)*strength*bell(d,.37)*(.38+.62*dirt);

      // Core and flare travel along the physical rim, through the same tilt.
      if(carrying<.5){
        float hot=bell(d,.079)*1.07+bell(d,.19)*.43;
        col+=vec3(.54,.77,1.)*hot+blue*.34*bell(d,.43);
        col+=pale*bell(glass.y,.0039)*bell(glass.x-1.,.56)*(.65+.35*rough);
        col+=cold*bell(glass.x-1.,.0019)*bell(glass.y,.287)*.57;
        col+=vec3(1.2,1.2,.90)*bell(d,.036);
      }
      // Shade the outer edge beneath the navigation. The title occupies
      // the negative between the moving diffraction bands.
      float hero=(1.-focus)*(1.-portrait);
      float clear=smoothstep(.095,.204,min(uv.y,1.-uv.y));
      col=mix(col,shade,hero*(1.-clear)*.971);
      float card=portrait*(1.-focus);
      col=mix(col,shade,card*smoothstep(.587,.654,uv.y)*.968);
      float dotR=length((rot(-yaw)*(p-source))*vec2(1.,scale));
      col=mix(col,vec3(1.),(1.-carrying)*(1.-smoothstep(.021,.021+1.6*pixelR,dotR)));
      col+=grain*(.029+.058*sat(col.b));
      pixel=vec4(col,1.);
    }
  `;
  window.PortalShaders.irisFragment=irisFragment;
})();
