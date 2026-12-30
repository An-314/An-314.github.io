/* Artwork for the short journey between sections. The new view-transition
   snapshot is live, so only a single canvas is needed, even for file://.
   Its clock is the CSS transition itself, including a pause or an interruption. */
(() => {
  'use strict';
  const tau=Math.PI*2, {cos,sin,min,max,hypot}=Math;
  const clamp=t=>min(1,max(0,t));
  const ramp=(t,a,b)=>clamp((t-a)/(b-a));
  function smooth(t,a=0,b=1){
    const v=ramp(t,a,b);
    return v*v*(3-2*v);
  }
  function line(c,x1,y1,x2,y2,ink,width=1){
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);
    c.lineWidth=width;c.strokeStyle=ink;c.stroke();
  }
  function disc(c,x,y,r,ink,stroke=0){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(stroke){c.lineWidth=stroke;c.strokeStyle=ink;c.stroke();}
    else{c.fillStyle=ink;c.fill();}
  }
  function glow(c,x,y,r,color){
    const gradient=c.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=gradient;c.fillRect(x-r,y-r,2*r,2*r);
  }
  const order=['home','research','notes','work','about','portal'];
  let release=null;
  window.paintPortalTurn=transition=>{
    const doc=document.documentElement;
    if(doc.dataset.optic){
      release?.();
      carryLight(transition);
      return;
    }
    const screen=document.querySelector('canvas.turn-rule');
    const paint={strata:ridges,print:folio,trace:terminal}[doc.dataset.scene];
    if(!screen||!paint)return;
    release?.();
    const c=screen.getContext('2d',{alpha:true,willReadFrequently:paint===terminal});
    if(!c)return;
    const w=screen.clientWidth,h=screen.clientHeight;
    if(!w||!h)return;
    const scale=min(devicePixelRatio||1,1.65,Math.sqrt(1750000/(w*h)));
    screen.width=Math.ceil(w*scale);screen.height=Math.ceil(h*scale);
    c.setTransform(screen.width/w,0,0,screen.height/h,0,0);
    const page=doc.dataset.page,flow=doc.dataset.direction==='back'?-1:1;
    const index=String(max(0,order.indexOf(window.portalTurns.parent(page)))+1).padStart(2,'0');
    const render=paint({c,w,h,flow,page,index,size:min(w,h),diagonal:hypot(w,h)});
    const clock=document.getAnimations().find(animation=>animation.animationName==='passage');
    const duration=parseFloat(getComputedStyle(doc).getPropertyValue('--turn-time'))*1000;
    const start=performance.now();
    let frame=0,previous=-1;
    function stop(){
      if(release!==stop)return;
      cancelAnimationFrame(frame);
      screen.width=screen.height=1;
      release=null;
    }
    function draw(){
      if(release!==stop)return;
      const progress=clock?.effect.getComputedTiming().progress;
      const t=progress??clamp((performance.now()-start)/duration);
      if(t!==previous){
        previous=t;
        c.clearRect(0,0,w,h);c.save();
        render(t);
        c.restore();
      }
      if(t<1)frame=requestAnimationFrame(draw);
    }
    release=stop;
    transition.finished.then(stop,stop);
    draw();
  };

  // Each contour is generated once, then moved independently in elevation.
  function ridges({c,w,h,size,flow}){
    const gold='#ffcf31',charcoal='#191c1c';
    const plates=['#e9eae1','#aaafa9','#505652','#141817'].map((ink,k)=>{
      const edge=new Path2D(),fill=new Path2D();
      const n=min(670,Math.ceil(w/2));
      for(let i=0;i<=n;i++){
        const x=i/n,phase=x*7+k*1.74;
        let y=.078*cos(phase)+.051*sin(phase*2.43)+.014*sin(phase*5.6);
        for(let f=12;f<420;f*=2.16)y+=sin(phase*f+k)*.113/f;
        const px=x*(w+100)-50,py=h*y;
        edge.lineTo(px,py);fill.lineTo(px,py);
      }
      fill.lineTo(w+50,h*2);fill.lineTo(-50,h*2);fill.closePath();
      return {edge,fill,ink};
    });
    return t=>{
      c.save();
      if(flow<0){c.translate(0,h);c.scale(1,-1);}
      const out=smooth(t,.493,.993),rise=smooth(t,0,.472);
      const cutoff=h*(1.19-1.44*out);
      c.save();
      c.translate(0,cutoff);
      const mask=new Path2D(plates[3].edge);
      mask.lineTo(w+50,-2*h);mask.lineTo(-50,-2*h);mask.closePath();
      c.clip(mask);c.translate(0,-cutoff);
      for(const [i,layer] of plates.entries()){
        const k=smooth(t,.033*i,.47+.083*i);
        const y=h*(1.22-1.477*k+[-.006,.601,.8,.995][i]-.73*out);
        c.save();c.translate((1-k)*12*(i+1)-out*28,y);
        c.fillStyle=layer.ink;c.fill(layer.fill);
        c.lineWidth=i===0?3:1.2;
        c.strokeStyle=i===0?gold:charcoal;c.stroke(layer.edge);
        if(i===0||i===3){
          c.lineWidth=.83;c.strokeStyle=i===0?'#0b110e43':'#d8e0d454';
          for(let j=0;j<15;j++){
            c.translate(-.35,2.4+j*.46);c.stroke(layer.edge);
          }
        }
        c.restore();
        if(i===0&&rise>0){
          const r=size*(.07+.13*rise);
          const x=w*(.6+.024*t),yy=h*(1.14-.851*rise-.49*out);
          c.save();c.translate(x,yy);
          disc(c,0,0,r,gold);disc(c,0,0,r*1.16,charcoal,1);
          const a=t*tau*.61;
          disc(c,r*1.16*cos(a),r*1.16*sin(a),max(3,size*.009),charcoal);
          line(c,-w,0,w,0,'#191c1c80');line(c,0,-h,0,h,'#191c1c80');
          for(let j=-4;j<=4;j++){
            if(!j)continue;
            const l=j%2===0?.045*r:.025*r;
            line(c,j*r*.32,-l,j*r*.32,l,charcoal);
          }
          c.restore();
        }
      }
      c.restore();
      c.translate(0,cutoff);c.strokeStyle=gold;c.lineWidth=3;c.stroke(plates[3].edge);
      c.restore();
    };
  }

  // The large live optical plate and the small chapter head are a real
  // shared element. Only the lamp needs a clock. Its track is the centre
  // ellipse of the same SVG engraving used at rest.
  function carryLight(transition){
    const doc=document.documentElement;
    const lamp=document.querySelector('.iris-bridge .lamp');
    if(!lamp)return;
    const clock=document.getAnimations().find(a=>a.animationName==='irisCarry');
    if(!clock)return;
    const direction=doc.dataset.direction==='back'?-1:1;
    const leaving=doc.dataset.optic==='leave';
    const theta=-12*Math.PI/180,lat=-.72;
    let frame=0;
    function stop(){
      if(release!==stop)return;
      cancelAnimationFrame(frame);
      lamp.removeAttribute('transform');
      lamp.style.removeProperty('opacity');
      release=null;
    }
    function draw(){
      if(release!==stop)return;
      const t=clock.effect.getComputedTiming().progress??1;
      const progress=smooth(t,leaving?.24:0,.968);
      const a=lat-(1-progress)*direction*(leaving?2.06:tau);
      const dx=182*(cos(a)-cos(lat)),dy=32*(sin(a)-sin(lat));
      const x=dx*cos(theta)-dy*sin(theta),y=dx*sin(theta)+dy*cos(theta);
      const gain=1+.39*sin(progress*Math.PI);
      lamp.setAttribute('transform','translate('+(x+349.5)+' '+(y+29.5)+') scale('+gain+') translate(-349.5 -29.5)');
      if(t<1)frame=requestAnimationFrame(draw);
    }
    release=stop;transition.finished.then(stop,stop);draw();
  }

  // The print edition throws three sheets off the same binding. A small
  // registration error between the ink passes gives the folio its double edge.
  function folio({c,w,h,flow,size,page,index}){
    const ink='#161410',stock='#ffefd1',red='#ff481a';
    const width=w*1.114,height=h*1.34;
    const radius=size*.283;
    const dots=new Path2D();
    for(let i=0;i<27;i++)for(let j=0;j<32;j++){
      const x=i*size*.016,y=j*size*.016;
      dots.moveTo(x,y);dots.arc(x,y,(i+1)*size*.00021,0,tau);
    }
    const name=page.toUpperCase();
    const display=getComputedStyle(document.documentElement).getPropertyValue('--impact').trim()||'Impact,sans-serif';
    return t=>{
      for(const [i,color] of [ink,stock,red].entries()){
        const u=i===2
          ?.472*smooth(t,.126,.504)+.056*ramp(t,.504,.593)+.472*smooth(t,.593,.992)
          :smooth(t,i*.066,.828+i*.085);
        if(u===0||u===1)continue;
        const a=(1-2*u)*flow;
        const angle=a*.61-.048;
        c.save();
        c.translate((.5+1.58*a)*w,h*(.5+.49*a*a));c.rotate(angle);
        c.fillStyle=color;c.fillRect(-width*.5,-height*.5,width,height);
        c.lineWidth=max(2,size*.004);c.strokeStyle=ink;c.strokeRect(-width*.5,-height*.5,width,height);
        if(i!==2){
          c.strokeStyle=i===0?stock:ink;
          for(const side of [-1,1]){
            const x=width*side*.46;
            for(let j=0;j<6;j++)line(c,x+j*side*3,-height/2,x+j*side*3,height/2,c.strokeStyle,.85);
          }
          c.restore();continue;
        }
        c.save();
        c.translate(width*.5-size*.442,-size*.47);c.fillStyle=ink;c.fill(dots);
        c.restore();
        c.save();c.translate(-width*.5+size*.44,size*.46);c.rotate(Math.PI);c.fill(dots);c.restore();
        const margin=w*.424;
        for(const x of [-margin,margin])for(const y of [-size*.38,size*.38]){
          const r=size*.025;
          line(c,x-r,y,x+r,y,ink,1.4);line(c,x,y-r,x,y+r,ink,1.4);
          disc(c,x,y,r*.55,ink,1.1);
        }
        c.rotate(-.08*flow);
        disc(c,0,0,radius,stock);
        disc(c,0,0,radius*1.13,ink,1.2);
        const orbit=(.31-t*.93)*tau*flow;
        disc(c,cos(orbit)*radius*1.13,sin(orbit)*radius*1.13,size*.017,ink);
        c.textAlign='center';c.textBaseline='middle';
        c.font='400 '+size*.578+'px '+display;
        c.lineWidth=max(1,size*.003);c.strokeStyle=red;
        c.strokeText(index,size*.016,size*.016);c.fillStyle=ink;c.fillText(index,0,0);
        c.font='600 '+max(12,size*.028)+'px Plex,monospace';
        c.fillText(name,0,size*.39);
        c.restore();
      }
    };
  }

  // The line is both the phosphor left by the outgoing screen and the
  // scanning edge of the next one. There is no separate terminal window.
  function terminal({c,w,h,size,page,flow}){
    const x0=w/2,y0=h/2;
    const command='cd /'+(page==='home'?'':page);
    const px=min(55,w/(command.length+4)*1.12,size*.066);
    const font='500 '+px+'px Plex,monospace';
    c.font=font;
    const em=c.measureText('M').width;
    const origin=x0-(command.length+3)*em*.5;
    const phosphor=c.createRadialGradient(x0,y0,0,x0,y0,w*.61);
    phosphor.addColorStop(0,'#5a5a5a39');phosphor.addColorStop(.53,'#3030302b');phosphor.addColorStop(1,'#14141400');
    const stripe=document.createElement('canvas');
    stripe.width=4;stripe.height=3;
    const raster=stripe.getContext('2d',{willReadFrequently:true});
    raster.fillStyle='#060606';raster.fillRect(0,2,4,1);
    const scan=c.createPattern(stripe,'repeat');
    const brush=c.createLinearGradient(0,0,w,0);
    for(const [at,color] of [[0,'#d4d4d400'],[.12,'#cecece66'],[.46,'#fafafa'],[.54,'#ffffff'],[.88,'#d7d7d773'],[1,'#c3c3c300']])brush.addColorStop(at,color);
    // Project a broken floor of dark plates below the same vanishing line.
    // Chromatic exposures converge just as the destination is committed.
    const noise=document.createElement('canvas');
    noise.width=193;noise.height=159;
    const material=noise.getContext('2d',{willReadFrequently:true}),grain=material.createImageData(noise.width,noise.height);
    let seed=9241;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let k=0;k<grain.data.length;k+=4){
      const v=random()>.52?255:0;
      grain.data[k]=grain.data[k+1]=grain.data[k+2]=v;
      grain.data[k+3]=random()*155;
    }
    material.putImageData(grain,0,0);
    const dots=c.createPattern(noise,'repeat');
    const plates=Array.from({length:119},()=>({
      a:(random()-.5)*7.6,z:random(),width:.035+random()*.25,depth:.032+random()*.15,light:random()
    }));
    function field(t,fade){
      if(fade<=0)return;
      const v=t*1.19,span=min(w*.89,h*1.7);
      c.save();c.translate(x0,y0);c.scale(flow,1);
      for(const s of [-1,1]){
        c.globalAlpha=fade;
        const cx=s*size*(.205-.059*v),r=size*(.309+v*.023);
        disc(c,cx,0,r,'#141414');disc(c,cx,0,r,'#2b2b2b',.81);
        disc(c,cx,0,r*1.73,'#242424',.7);
        const emission=s===1?'#ff1539':'#2654ff';
        const x=s*span*(.444-.46*v);
        c.save();c.translate(x,0);c.scale(1,.245);
        c.globalAlpha=fade*.47;glow(c,0,0,span*.173,emission+'99');
        c.restore();
        c.globalAlpha=fade*.81;
        line(c,x,0,x-s*span*.227,0,emission,2.35);
        line(c,x,-size*.012,x,size*.012,'#f2f2ef',1.17);
      }
      c.globalCompositeOperation='lighter';
      for(const piece of plates){
        const z=(piece.z+t*.73)%1;
        const f=.027+.13*z*z;
        const far=f+piece.depth*(.23+.63*z);
        const x=(piece.a+.14*sin(t*4))*w,u=piece.width*w;
        const slope=min(size*.78,h*.57);
        const light=(1-z)*z*fade;
        c.globalAlpha=light*(.14+.53*piece.light);
        const signal=piece.light>.86;
        c.fillStyle=signal?(piece.a>0?'#fe1239':'#164bff'):'#cecece';
        c.beginPath();c.moveTo(x*f,slope*f);c.lineTo((x+u)*f,slope*f);
        c.lineTo((x+u)*far,slope*far);c.lineTo(x*far,slope*far);c.closePath();c.fill();
      }
      c.globalCompositeOperation='source-over';
      c.fillStyle=dots;c.globalAlpha=fade*.076;
      c.fillRect(-x0,-y0,w,h);c.restore();
    }
    return t=>{
      const show=smooth(t,.025,.18),open=ramp(t,.42,.96);
      const fade=1-smooth(t,.64,.954);
      const type=smooth(t,.158,.396),beam=show*(1-smooth(t,.432,.496));
      if(!show||!fade)return;
      c.globalAlpha=beam;c.fillStyle=phosphor;c.fillRect(0,0,w,h);
      field(t,smooth(t,.105,.214)*(1-smooth(t,.434,.546)));
      const grid=min(w/12,h/8);
      c.globalAlpha=beam*.21;
      for(let ix=-Math.floor(x0/grid);ix<=x0/grid;ix++){
        for(let iy=-3;iy<4;iy++){
          if(!iy)continue;
          const x=x0+ix*grid,y=y0+iy*grid;
          line(c,x-2,y,x+2,y,'#dedede');line(c,x,y-2,x,y+2,'#dedede');
        }
      }
      if(beam){
        const count=min(command.length,Math.floor(type*(command.length+1)));
        const y=y0-px*(.96+.2*open);
        c.save();c.font=font;c.textBaseline='alphabetic';
        c.globalAlpha=beam*smooth(t,.135,.185);c.fillStyle='#ffffff';c.shadowColor='#ffffff8f';c.shadowBlur=px*.33;
        c.fillText('>',origin,y);c.fillStyle='#f0f0f0';
        c.fillText(command.slice(0,count),origin+em*2,y);
        c.fillStyle='#ff2335';c.shadowColor='#fa2a43';
        c.fillRect(origin+em*(count+2.19),y-px*.71,em*.83,px*.79);
        c.restore();
      }
      if(open>0){
        // Follow the soft edge of the horizontal exposure. This afterglow
        // travels along the beam, with no change in the text's proportions.
        const x=w*(.5+flow*1.5*(open-.5));
        c.save();c.translate(x,y0);c.scale(flow,1);
        c.globalAlpha=fade*smooth(open,.09,.22);
        c.globalCompositeOperation='lighter';
        const length=min(w*.27,329);
        const trail=c.createLinearGradient(-length,0,length*.12,0);
        trail.addColorStop(0,'#4561ff00');trail.addColorStop(.76,'#5869ff45');
        trail.addColorStop(.9,'#ffffff9f');trail.addColorStop(1,'#ff253900');
        line(c,-length,0,length*.12,0,trail,1.1);
        glow(c,0,0,6,'#ffffff5d');c.scale(1,.11);
        glow(c,0,0,length*.35,'#e9eeff33');
        c.restore();
      }
      const energy=smooth(t,.04,.174)*(1-smooth(t,.439,.516));
      if(energy){
        c.save();
        c.translate(x0,y0);c.scale(flow,1);c.translate(-x0,0);
        const at=w*(-.1+1.25*ramp(t,.1,.52)),span=min(w*.313,size*.48);
        const amp=min(size*.054,46)*smooth(t,.14,.23)*(1-smooth(t,.42,.51));
        const y=(x,k)=>{
          const q=(x-at)/span;
          return amp*Math.exp(-q*q*7.3)*sin(25*q+k*.05)*cos(7*q)*(.92+.08*cos(q*11));
        };
        const step=max(1,w/1250);
        c.globalCompositeOperation='lighter';c.globalAlpha=energy;
        for(let k=7;k>=0;k--){
          c.beginPath();c.moveTo(0,0);c.lineTo(max(0,at-span),0);
          for(let x=max(0,at-span);x<min(w,at+span);x+=step)c.lineTo(x,y(x,k)*(1-k*.135));
          c.lineTo(min(w,at+span),0);c.lineTo(w,0);
          c.strokeStyle=k?((k<4?'#fb1647':'#1f43fe')+(101-k*8).toString(16)):brush;
          c.lineWidth=k?.69:1.53;
          if(!k){c.shadowColor='#fafafa';c.shadowBlur=4;}
          c.stroke();
        }
        c.shadowBlur=0;
        glow(c,at,0,span*.17,'#ffffff2b');glow(c,at,0,9,'#ffffff9e');
        disc(c,at,0,1.45,'#ffffff');
        c.restore();
      }
      c.globalAlpha=show*fade*.18;c.fillStyle=scan;c.fillRect(0,0,w,h);
    };
  }
})();
