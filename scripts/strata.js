/* The image plane, the depth samples and the optical aperture share one camera.
   Coordinates here start at the top-left of the scanned plate. */
(() => {
  'use strict';
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const mix=(a,b,k)=>a+(b-a)*k;
  function terrainView(state,w,h) {
    const {time,tilt,spin,focus=0,framing=[0,0,1]}=state;
    const aspect=w/h, portrait=aspect<1.03;
    const wide=clamp((aspect-1.03)/.67,0,1);
    const compact=portrait?clamp((1.03-aspect)/.49,0,1):0;
    const zoom=1+(portrait?.145:.18)*focus;
    let dh=portrait?1.22+.17*compact:1.17-.17*wide;
    const dw=Math.min(1,aspect*dh/1.777)/zoom;
    dh=dw*1.777/aspect;
    const topLimit=portrait&&state.heroBounds?state.heroBounds[0]:0;
    const peakY=mix(portrait?Math.max(topLimit,.377+.061*compact):.242-.064*wide,.175,focus)-framing[1]*focus;
    const peakX=mix(portrait?.70:.78,.65,focus)+framing[0]*focus;
    const left=clamp(.786-peakX*dw,0,1-dw);
    const top=Math.min(1-dh,.10-peakY*dh);
    const frame=[left,top,dw,dh];

    // The aperture moves in image space. Its refraction and cursor live
    // in screen units so the circular edge stays round on narrow screens.
    const naturalX=mix(portrait?.515:.732,.565,focus)+framing[0]*focus;
    const naturalY=mix(portrait?Math.max(.554,topLimit+.19):.443,.479,focus)-framing[1]*focus;
    const sway=Math.sin(time*.313)*.022+Math.sin(time*.132)*.022;
    const hand=tilt[0]*.064;
    const drag=spin[0]*.214;
    const size=portrait?Math.min(aspect*.347,.187):Math.min(.187*aspect,.305);
    const ay=clamp(naturalY+Math.sin(time*.393)*.019-.065*tilt[1]+spin[1]*.11,
      mix(portrait?Math.max(.532,topLimit+size):Math.max(.285,size+.13),.205,focus),portrait?.759:.72);
    const minCenter=portrait?.275:.5+1.071*size/aspect;
    const ax=clamp(naturalX+(sway+hand+drag)/Math.max(aspect,.85),
      mix(minCenter,.115,focus),portrait?.77:.934);
    const radius=mix(size,Math.min(.324,aspect*.394)*framing[2],focus);
    // The loupe travels to the sample and releases after development.
    const [mx,my,age,power]=state.impulse;
    const develop=power>0?Math.min(1,age/.32):0;
    const reach=develop*develop*(3-2*develop)*Math.exp(-2.82*Math.max(0,age-.61));
    const x=mix(ax,clamp(mx,mix(minCenter,.115,focus),.905),reach);
    const y=mix(ay,clamp(1-my,mix(portrait?Math.max(.522,topLimit+size):size+.13,.218,focus),.76),reach);
    const cut=[x,y,radius*(1.+.095*reach),.22*Math.sin(time*.51)+spin[0]*.52+.26*tilt[0]+.54-.91*reach];
    if(state.departure&&age<.32){
      // Keep the previous crop, zoom and brass index until the new
      // centre has taken over. Blend in screen space before projection.
      const held=1-develop*develop*(3-2*develop);
      const origin=[ax,ay,radius,cut[3]+.91*reach];
      for(let i=0;i<4;i++)cut[i]+=(state.departure[i]-origin[i])*held;
    }
    return {frame,cut};
  }
  window.terrainView=terrainView;
  const map=`
    uniform vec4 frame;
    uniform vec4 cut;
    uniform float layer;
    uniform sampler2D plate;
    uniform sampler2D relief;
    const vec3 glimmer=vec3(1.,.776,.213);
    vec2 toScreen(vec2 p){return (p-frame.xy)/frame.zw;}
    vec2 toPlate(vec2 st){return frame.xy+st*frame.zw;}
    vec2 lens(vec2 st){ return (st-cut.xy)*vec2(viewport.x/viewport.y,1.)/cut.z; }
    float slope(vec2 st){ return (1.-length(lens(st)))*cut.z; }
    float nearRidge(float z){ return smoothstep(.045,.102,z); }
  `;
  const mountainFragment=map+`
    vec2 expose(vec4 tap,float height){
      if(tap.w<.024)return vec2(0.);
      float width=.74*tap.z;
      float d=abs(height-1.+tap.y);
      float gate=exp(-2.7*max(0.,tap.z-.24));
      return vec2(bell(d-width,.046),1.-smoothstep(width,width+.067,d))*gate;
    }
    in vec2 uv;
    out vec4 pixel;
    void main(){
      vec2 st=vec2(uv.x,1.-uv.y);
      vec2 p=toPlate(st);
      float sky=smoothstep(-.08,.13,p.y);
      float g=hash(gl_FragCoord.xy)+hash(gl_FragCoord.xy+197.5)-1.;
      vec2 tc=vec2(p.x,abs(p.y));
      float k=texture(plate,tc).r;
      float z=texture(relief,p).r;
      float paper=mix(.85-.052*st.x,k,sky);
      paper=clamp(1.13*paper-.045+(1.-sky)*g*.032,.009,.992);
      paper*=mix(1.,amount,-min(layer,0.));
      vec3 printColor=mix(vec3(.019,.021,.024),vec3(1.,.983,.935),paper);
      vec3 col=printColor;

      // The raised rim magnifies the same piece of terrain as the point
      // samples. The darkroom negative has contours in place of the sky.
      vec2 q=lens(st)*vec2(1.,-1.);
      float r=length(q);
      float R=cut.z*viewport.y,px=max(.59,density)/R;
      float inside=1.-smoothstep(1.-px,1.+px,r);
      vec2 light=azDir(axisAZ+cut.w);
      float cursor=length(q-light);
      float shade=dot(q,light);
      float edge=arcMask(q,light,.147);
      float f=1.-abs(layer);
      float cloud=max(0.,layer);
      float glow=bell(r-.93,.16)*f;
      float refract=.033+.088*bell(r-.975,.079)+.055*(1.-sat(r));
      vec2 scanPos=st-(st-cut.xy)*refract*inside;
      vec2 sampleUV=toPlate(scanPos);
      float lv=texture(plate,sampleUV).r;
      float height=texture(relief,sampleUV).r;
      float rock=nearRidge(height);
      vec2 kernel=vec2(.0011,.00196);
      float zAvg=(height*2.+texture(relief,sampleUV+kernel).r+texture(relief,sampleUV-kernel).r+
        texture(relief,sampleUV+kernel*vec2(-1.,1.)).r+texture(relief,sampleUV+kernel*vec2(1.,-1.)).r)*.166667;
      float plane=(sampleUV.y+.78*zAvg+.003*lv)*49.*amount-time*.19;
      float grad=clamp(fwidth(plane),.052,.45);
      float contour=1.-smoothstep(.02*grad,1.13*grad,abs(fract(plane)-.5));
      float h=(sampleUV.x-.19*zAvg)*62.*amount+time*.033;
      float grid=1.-smoothstep(0.,clamp(fwidth(h),.038,.24),abs(fract(h)-.5));
      // Successive presses expose independent bands of the same plate.
      float level=st.y+.38*(z-.225);
      vec2 pass=max(expose(impulse,level),expose(echoTap,level));
      float flash=pass.x;
      float develop=pass.y;
      vec3 charcoal=vec3(.029,.03,.026)+g*.018;
      vec3 ash=vec3(.84,.84,.76);
      vec3 luminous=mix(vec3(.956,.737,.195),ash,.5+.5*q.y);
      // Fine yellow brass contours float above the silver negative.
      float wake=bell(q.x-.23*q.y-.07,.86)*(1.-smoothstep(-.21,.51,q.y));
      float flood=max(inside,wake);
      float stroke=clamp(contour*.72+grid*.22,0.,1.);
      // The index sits behind the nearest ridges. Its survey lines carry
      // on beyond the plate so a fold is legible on both sides of the rim.
      float reliefEdge=smoothstep(.046,.14,height);
      float lit=smoothstep(.1,.22,r)*bell(cursor,.64);
      vec3 wash=mix(vec3(1.,.907,.531),vec3(.926,.63,.074),sat(.52-q.y*.46+.09*q.x));
      wash+=.05*g;
      float stripe=smoothstep(.2,.8,fract(gl_FragCoord.y/(3.6*density)));
      wash*=1.-.046*stripe;
      vec3 negative=vec3(.025,.028,.032)+lv*.47+g*.023;
      float photographic=smoothstep(.08,.78,lv);
      negative+=mix(vec3(.94,.733,.187),vec3(.922,.907,.832),photographic)*stroke*rock*(.85+flash);
      vec3 glass=mix(wash,negative,reliefEdge);
      glass+=vec3(.111,.075,.047)*lit+.045*bell(r-.97,.068);
      float structure=1.-smoothstep(.11,.82,height);
      col=mix(col,glass,inside*(.65+.28*structure)*f);
      col+=luminous*stroke*mix(.31,.61,flood)*rock*f*(1.-inside)*max(wake,glow);
      col+=glimmer*glow*.048;
      col+=glimmer*(.36*flash+.26*develop*stroke)*rock*(1.-cloud);
      col=mix(col,vec3(1.,.917,.524),develop*inside*.14);
      col=mix(col,charcoal,cloud);
      // A blackened brass edge turns gold against darker rock.
      float gap=abs(r-1.);
      float fine=1.-smoothstep(.41*px,1.55*px,gap);
      float second=1.-smoothstep(.0,1.2*px,abs(r-1.064));
      float a=atan(q.y,q.x)-cut.w;
      float teeth=abs(fract((a-axisAZ)*144./TAU+.5)-.5);
      float tick=(1.-smoothstep(0.,min(.38,px*24.),teeth))*
        step(1.004,r)*step(r,1.038+.029*step(.992,cos(12.*(a-axisAZ))));
      vec3 metal=mix(vec3(.121,.101,.064),glimmer,rock);
      float visible=mix(1.,1.-smoothstep(.21,.45,z),.88)*edge*f;
      col=mix(col,metal,visible*max(fine,.79*tick+.38*second));
      f*=1.-carrying;
      col+=glimmer*bell(cursor,.127)*.088*f;
      col=mix(col,vec3(.09,.077,.054),f*(1.-smoothstep(.051,.051+px,cursor)));
      col=mix(col,vec3(1.,.852,.218),f*(1.-smoothstep(.040,.040+px,cursor)));
      pixel=vec4(col,1.);
    }
  `;
  const scanVertex=map+`
    uniform vec2 lattice;
    out vec4 sampleColor;
    void main(){
      vec2 id=vec2(mod(float(gl_VertexID),lattice.x),floor(float(gl_VertexID)/lattice.x));
      float seed=hash(id+113.);
      vec2 p=(id+.5+vec2(seed-.5,hash(id+14.)-.5)*.76)/lattice;
      // Only allocate samples to the visible part of the plate. Rows stay locked
      // to the photograph while the physical and digital halves exchange places.
      p.x=mix(max(0.,frame.x-.035),min(1.,frame.x+frame.z+.035),p.x);
      p.y=mix(.084,min(1.,frame.y+frame.w+.045),p.y);
      float z=textureLod(relief,p,0.).r;
      vec2 st=toScreen(p);
      float sd=slope(st);
      float cloud=max(0.,layer), opacity=1.+min(0.,layer);
      float motes=hash(id+3.3);
      float fade=smoothstep(.045*cut.z,.51*cut.z,sd)*opacity;
      float dust=step(.94,motes)*opacity*bell(sd,.049);
      float strength=mix(max(fade*.51,dust),1.,cloud)*smoothstep(.009,.12,z);
      if(strength<.003) {
        gl_Position=vec4(2.,2.,2.,1.);
        gl_PointSize=1.;
        sampleColor=vec4(0.);
        return;
      }
      float gray=textureLod(plate,p,0.).r;
      float detail=gray-textureLod(plate,p,3.).r;
      float aspect=viewport.x/viewport.y;
      vec2 scale=vec2(aspect,1.);
      vec2 center=vec2(.5,.55);
      float s=sin(time*.47)+.83*tilt.x;
      vec3 world=vec3((st-center)*scale,(z-.33+detail*.055)*mix(.57,.97*amount,cloud));
      float turn=.170*s+.107*spin.x;
      float pitch=.135+.058*cos(time*.41)-.097*tilt.y+.072*spin.y;
      float angleWeight=smoothstep(-.15,.17,sd)*.81;
      float roll=mix(angleWeight*.75,1.,cloud);
      world.xz=rot(roll*(turn+cloud*.23*sin(spin.x)))*world.xz;
      world.yz=rot(roll*(pitch+cloud*.12*sin(spin.y)))*world.yz;
      float perspective=1.-world.z*roll*(.12+.31*cloud);
      vec2 screen=world.xy/perspective/scale+center;
      screen.y-=roll*pow(max(0.,.56-z),1.8)*(.21+.044*sin(time*.8+z*8.));
      vec2 flow=vec2(1.,-1.)*vec2(.023*sin(time+seed*90.),.016+.064*hash(id-44.));
      screen+=dust*flow*(.62+.38*cos(time*1.28+seed*60.))/scale;
      float ring=length(lens(st));
      float refract=.033+.088*bell(ring-.975,.079)+.055*(1.-sat(ring));
      screen+=(st-cut.xy)*refract*(1.-cloud);
      strength*=mix(smoothstep(.003,.052,slope(screen)),1.,cloud)+dust;
      screen.y-=.031*cloud*impulse.w*bell(st.y-1.+impulse.y+.31*(z-.25)-impulse.z*.47,.067);
      float feather=smoothstep(.0,.036,min(p.x,1.-p.x))*smoothstep(0.,.04,1.-p.y);
      strength*=mix(1.,feather,cloud);
      vec2 clip=(screen*2.-1.)*vec2(1.,-1.);
      gl_Position=vec4(clip,-.5*world.z,1.);

      float scan=bell(sd-.013*sin(time*.8),.004)*(1.-cloud);
      float fine=step(.972,seed);
      float nd=.027+1.75*gray+detail*2.62+.25*z;
      float glint=.36+.64*sq(sin(time*.9+seed*343.));
      vec3 ink=mix(vec3(.932,.942,.941),glimmer,sat(scan+.96*fine+dust));
      float power=.018+nd*(.41+.65*motes)+.55*glint*fine;
      sampleColor=vec4(ink*power,strength*(.77+.19*glint));
      gl_PointSize=max(1.,density*(1.27+.55*gray+.80*fine+.56*scan+.85*z));
    }
  `;
  const scanFragment=`
    in vec4 sampleColor;
    out vec4 pixel;
    void main(){
      vec2 q=gl_PointCoord-.5;
      float dotMask=1.-smoothstep(.09,.261,dot(q,q));
      pixel=vec4(sampleColor.rgb,sampleColor.a*dotMask);
    }
  `;
  Object.assign(window.PortalShaders,{mountainFragment,scanVertex,scanFragment});
})();
