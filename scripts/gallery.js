/* The gallery borrows the offscreen WebGL canvas. At most one study is live
   and it returns the canvas before the cover or a fullscreen view needs it. */
(() => {
  'use strict';
  window.buildGallery=({art,canvas,driver,canPreview,canAnimate})=>{
    const root=document.documentElement;
    let pending=null, live=null, run=0, transition=null, liveFade=null;
    function stop(frame){
      if(pending&&(!frame||pending.frame===frame)){
        clearTimeout(pending.timer);
        pending=null;
      }
      if(!live||(frame&&live.frame!==frame))return;
      cancelAnimationFrame(run);
      const {width,height,sample}=live;
      live=null;
      liveFade?.cancel();
      liveFade=null;
      canvas.style.removeProperty('opacity');
      art.append(canvas);
      canvas.width=width;
      canvas.height=height;
      return sample;
    }

    function play(now){
      if(!live||!canPreview())return stop();
      const {sample,aim}=live;
      const dt=now-live.last;
      if(dt>=28){
        live.last=now;
        const k=1-Math.exp(-Math.min(65,dt)*.009);
        sample.time+=Math.min(65,dt)*.00091;
        for(let i=0;i<2;i++){
          sample.pointer[i]+=(aim[i]-sample.pointer[i])*k;
          sample.tilt[i]=1.18*(sample.pointer[i]-.5);
        }
        const gl=driver();
        try{
          if(gl?.ready(sample)){
            gl.draw(sample);
            if(!live.started){
              live.started=true;
              canvas.style.removeProperty('opacity');
              liveFade=canvas.animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'});
            }
          }
        }catch(error){
          console.warn('Preview unavailable',error);
          stop();
          return;
        }
      }
      run=requestAnimationFrame(play);
    }
    function begin(){
      const job=pending;
      pending=null;
      if(!job||!canPreview()||transition)return;
      const r=job.frame.getBoundingClientRect();
      if(r.top>=innerHeight||r.bottom<=0||!r.width||!r.height)return;
      const density=Math.min(devicePixelRatio||1,2,Math.sqrt(640000/(r.width*r.height)));
      const sample={kind:job.kind,time:0,amount:1,focus:1,layer:0,density,
        pointer:[.5,.5],tilt:[0,0],spin:[0,0],impulse:[0,0,7,0]};
      live={...job,sample,width:canvas.width,height:canvas.height,last:performance.now()-30,started:false};
      art.classList.add('static');
      canvas.width=Math.round(r.width*density);
      canvas.height=Math.round(r.height*density);
      canvas.style.opacity='0';
      job.frame.querySelector('.round').before(canvas);
      run=requestAnimationFrame(play);
    }
    function attach(button,frame,kind){
      function point(e){
        if(!canPreview()||transition||e.pointerType==='touch')return;
        if(live?.frame!==frame&&pending?.frame!==frame){
          stop();
          pending={frame,kind,aim:[.5,.5],timer:setTimeout(begin,120)};
        }
        if(e.type==='focus')return;
        const r=frame.getBoundingClientRect();
        const clamp=x=>Math.max(0,Math.min(1,x));
        (live||pending).aim=[clamp((e.clientX-r.left)/r.width),clamp(1-(e.clientY-r.top)/r.height)];
      }
      button.addEventListener('pointerenter',point);
      button.addEventListener('pointermove',point);
      button.addEventListener('focus',e=>{if(button.matches(':focus-visible'))point(e);});
      for(const type of ['blur','pointerleave','pointercancel'])button.addEventListener(type,()=>stop(frame));
    }
    function transfer(from,to,swap){
      if(!from||!to||!canAnimate()||!document.startViewTransition)return swap();
      transition?.skipTransition();
      root.classList.add('gallery-change');
      root.dataset.gallery=to===art?'enter':'leave';
      from.style.viewTransitionName='study';
      const current=document.startViewTransition(()=>{
        from.style.removeProperty('view-transition-name');
        to.style.viewTransitionName='study';
        swap();
      });
      transition=current;
      window.portalTurns.track(current);
      current.ready.catch(()=>{});
      current.finished.finally(()=>{
        if(transition!==current)return;
        transition=null;
        root.classList.remove('gallery-change');
        delete root.dataset.gallery;
        from.style.removeProperty('view-transition-name');
        to.style.removeProperty('view-transition-name');
      });
    }
    // A scroll into view can finish one frame after the pointer enters.
    // Keep a genuinely hovered/focused tile alive across that final event.
    window.addEventListener('scroll',()=>{
      const frame=live?.frame||pending?.frame;
      if(!frame)return;
      const rect=frame.getBoundingClientRect();
      if(!frame.closest('.work-item')?.matches(':hover,:focus-visible')||rect.bottom<=0||rect.top>=innerHeight)stop();
    },{passive:true});
    window.addEventListener('blur',()=>stop());
    return {attach,stop,transfer};
  };
})();
