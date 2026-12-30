(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const html = document.documentElement;
  const {covers} = window.portalContent;
  const locale=window.portalLanguage;
  const t=locale.text;
  const svgNS='http://www.w3.org/2000/svg';
  const stage = $('#stage');
  const art = $('#art');
  const canvas = $('#canvas');
  const choices = $('.swatches');
  const label = $('.edition-name');
  const subtitle = $('.edition-en');
  const motion = $('.motion');
  const hint = $('.touch-note');
  const adjust=$('.adjust-art');
  const panel=$('#adjustments');
  const amount=$('#amount');
  const speed=$('#speed');
  const waveButtons=Array.from(panel.querySelectorAll('[data-wave]'));
  const layerButtons=Array.from(panel.querySelectorAll('[data-layer]'));
  let viewLayer=0, values=[100,100,100], holdTimer=0, peeking=false;
  const meterX=$('.meter-x'),meterY=$('.meter-y'),traceLine=$('.signal');
  const preferQuiet = matchMedia('(prefers-reduced-motion: reduce)');
  const names = covers.map(c => c.id);
  let active=html.dataset.page==='home';
  const selectKey = 'portal.cover';
  const pauseKey = 'portal.motion';
  function saved(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function save(key,val) { try { localStorage.setItem(key,val); } catch { /* optional */ } }
  const index=names.indexOf(html.dataset.scene);
  let paused=html.classList.contains('is-paused');
  let inArt=false, obstructed=false, renderer=null, lost=false;
  let lastTime=0, frame=0, changed=true, quality=1, slow=0, samples=0;
  let drag=null, returnTo=null, idleTimer, cueTimer, entryTime=0;
  let previewState=null, returnPlate=null, returnScroll=0, returnTop=0;
  let desiredSpin=[0,0], velocity=[0,0], hand=[.5,.5], lean=[0,0];
  let meterTime=-1, hinted=false, frequency=100, phase=0;
  let composition=[0,0,1], warmUp=false;
  let markFirstFrame;
  const firstFrame=new Promise(resolve=>{markFirstFrame=resolve;});
  const state = { kind:index<0?names.indexOf('trace'):index, amount:1, speed:1, plotting:0, time:0, tilt:[0,0], spin:[0,0], pointer:[.5,.5], impulse:[0,0,10,0], focus:0, density:1 };
  state.framing=composition.slice();
  state.layer=0;
  const gallery=window.buildGallery({
    art,canvas,driver:()=>renderer,
    canPreview:()=>!!renderer&&!active&&!lost&&!inArt&&!obstructed&&!paused&&!document.hidden&&!preferQuiet.matches,
    canAnimate:()=>!paused&&!preferQuiet.matches
  });
  const controls=covers.map((c,i)=>{
    const button=document.createElement('button');
    button.className='swatch';
    button.type='button';
    const glyph=document.createElementNS(svgNS,'svg');
    glyph.setAttribute('class','sigil');
    glyph.setAttribute('aria-hidden','true');
    const use=document.createElementNS(svgNS,'use');
    use.setAttribute('href','#sig-'+c.id);
    glyph.append(use);
    button.dataset.theme=c.id;
    button.append(Object.assign(document.createElement('span'),{className:'sample'}),glyph,
      Object.assign(document.createElement('span'),{className:'switch-name'}));
    button.addEventListener('click',()=>select(i,true,button));
    button.addEventListener('keydown',e=>{
      let n=controls.indexOf(e.currentTarget);
      if(e.key==='ArrowRight') n=(n+1)%covers.length;
      else if(e.key==='ArrowLeft') n=(n+covers.length-1)%covers.length;
      else if(e.key==='Home') n=0;
      else if(e.key==='End') n=covers.length-1;
      else return;
      e.preventDefault();
      controls[n].focus({preventScroll:true});
      select(n,true,controls[n]);
    });
    choices.appendChild(button);
    return button;
  });

  function setPaused(value,remember) {
    paused=value;
    if(remember) {
      save(pauseKey,value?'pause':'play');
      const url=new URL(location.href);
      if(url.searchParams.has('motion')){
        url.searchParams.set('motion',value?'pause':'play');
        try {history.replaceState(history.state,'',url);}catch{}
      }
    }
    motionLabel();
    html.classList.toggle('is-paused',paused);
    document.dispatchEvent(new Event('motionchange'));
    if (paused) {
      flight?.stop();
      gallery.stop();
      velocity=[0,0];
      desiredSpin=state.spin.slice();
      lean=state.tilt.slice();
      hand=state.pointer.slice();
    }
    invalidate();
  }

  function motionLabel(){
    const desc=t(paused?'play':'pause');
    motion.dataset.hint=desc;
    motion.setAttribute('aria-label',desc);
  }
  // Reframe from the live control bounds. The same calculation handles zoom and translation.
  function compose(){
    composition=[0,0,1];
    // On short phones the last line can sit much lower than on a tall
    // display. Measure after font, language, route and layout changes only.
    if(!inArt){
      const title=active&&$('#tagline'),h=art.clientHeight;
      state.shortScreen=h>0&&h<=400;
      if(title&&h&&art.clientWidth/h<1.03){
        const gap=Math.max(11,h*.024),origin=art.getBoundingClientRect().top;
        const start=(title.getBoundingClientRect().bottom-origin+gap)/h;
        const end=($('.stage-foot').getBoundingClientRect().top-origin-gap)/h;
        state.heroBounds=end>start?[start,end]:null;
      }else state.heroBounds=null;
    }
    if(inArt&&art.clientHeight){
      state.foot=1-($('.stage-foot').offsetTop-9)/art.clientHeight;
    }
    if(inArt&&!panel.hidden){
      const w=art.clientWidth,h=art.clientHeight;
      const r=window.portalRadius(w,h,state.kind,state.foot);
      if(w/h<=1.03){
        const y1=$('.stage-head').getBoundingClientRect().bottom+10;
        const y2=panel.offsetTop-12;
        composition=[0,.5-(y1+y2)/(2*h),Math.max(.42,Math.min(1,(y2-y1)/(3.95*r)))];
      } else if(state.kind!==0) {
        const space=panel.offsetLeft-18;
        const k=Math.min(1,space/(4.16*r));
        composition=[Math.min(0,(space-1.98*k*r)/w-.5),0,k];
      }
    }
    invalidate();
  }
  function setPanel(show,returnFocus=false) {
    panel.hidden=!show;
    adjust.setAttribute('aria-expanded',String(show));
    compose();
    if(returnFocus)adjust.focus({preventScroll:true});
    showActions();
  }
  function readSliders(){
    state.speed=speed.valueAsNumber/100;
    if(state.plotting)phase=amount.valueAsNumber;
    else frequency=amount.valueAsNumber;
    if(state.kind===0)values[viewLayer+1]=frequency;
    state.amount=state.plotting?1+phase/180:frequency/100;
    for(const input of [speed,amount]){
      const frac=(input.valueAsNumber-Number(input.min))/(Number(input.max)-Number(input.min));
      input.style.setProperty('--position',frac*100+'%');
      const str=input===amount?(state.plotting?input.value+'°':input.value+'%'):state.speed.toFixed(2)+'×';
      panel.querySelector('output[for="'+input.id+'"]').value=str;
      input.setAttribute('aria-valuetext',str);
    }
    invalidate();
  }
  function setWave(value) {
    state.plotting=value;
    amount.min=value?'-90':'50';
    amount.max=value?'90':'150';
    amount.value=String(value?phase:frequency);
    readSliders();
    for(const b of waveButtons)b.setAttribute('aria-pressed',String(+b.dataset.wave===value));
    localize();
    invalidate();
  }
  // Hold still to compare the ridge and its digital reconstruction. A drag
  // begun before the delay stays a scan. Neither gesture changes saved levels.
  function peek(value){
    clearTimeout(holdTimer);
    if(peeking===value)return;
    peeking=value;
    if(value)hideHint();
    invalidate();
  }
  function setLayer(value){
    peek(false);
    viewLayer=value;
    for(const b of layerButtons)b.setAttribute('aria-pressed',String(+b.dataset.layer===value));
    amount.value=String(values[value+1]);
    readSliders();
    localize();
    invalidate();
  }
  function localize(){
    const c=covers[state.kind], data=c[locale.lang];
    const isCurve=c.id==='trace'&&state.plotting===1;
    label.textContent=data.name;
    subtitle.textContent=locale.isZh?c.en.name:'';
    $('.cover-title').replaceChildren(data.name);
    if(locale.isZh)$('.cover-title').append(Object.assign(document.createElement('i'),{textContent:c.en.name,lang:'en'}));
    $('#gesture').textContent=isCurve?t('curvePrompt'):data.prompt;
    hint.textContent=isCurve?t('curveAction'):data.action;
    $('label[for="amount"]').textContent=isCurve?t('phase'):data.parameter;
    if(c.id==='strata' && viewLayer!==0){
      $('#gesture').textContent=t(viewLayer===1?'cloudPrompt':'photoPrompt');
      $('label[for="amount"]').textContent=t(viewLayer===1?'relief':'exposure');
    }
    controls.forEach((button,i)=>{
      const name=covers[i][locale.lang].name;
      button.setAttribute('aria-label',t('switch',name));
      button.dataset.hint=name;
      button.querySelector('.switch-name').textContent=name;
    });
    if(inArt)stage.setAttribute('aria-label',data.name+' · '+t('openArt'));
    motionLabel();
  }
  document.addEventListener('languagechange',localize);

  function applyScene(n) {
    const c=covers[n];
    state.kind=n;
    html.dataset.scene=c.id;
    if(n!==0)html.classList.remove('show-cloud');
    for(const size of ['mobile','tablet','compact','wide']){
      html.style.setProperty('--'+size+'-thumb','url("assets/art/'+c.id+'-'+size+'.webp")');
    }
    html.style.setProperty('--full-thumb','url("assets/art/'+c.id+'-card.webp")');
    $('meta[name="theme-color"]').content=c.tone;
    controls.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===n)));
    $('.wave-modes').hidden=c.id!=='trace';
    $('.terrain-modes').hidden=c.id!=='strata';
    compose();
    document.dispatchEvent(new Event('scenechange'));
    hinted=false;
    clearTimeout(cueTimer);
    hideHint();
    localize();
    invalidate();
  }

  function reset() {
    state.time=0;
    meterTime=-1;
    speed.value='100';
    frequency=100;
    phase=0;
    values=[100,100,100];
    state.layer=0;
    html.classList.remove('show-cloud');
    setWave(0);
    setLayer(0);
    hand=[.5,.5];lean=[0,0];velocity=[0,0];desiredSpin=[0,0];
    state.tilt=[0,0];state.spin=[0,0];state.pointer=[.5,.5];
    state.impulse=[0,0,10,0];
    state.echo=state.trail=state.departure=state.steer=null;
    invalidate();
  }

  // Release a tap at the last rendered pose. A second tap can interrupt a
  // moving lens or start another wave without erasing the previous sample.
  function strike(x,y){
    if(state.kind===0){
      state.departure=state.impulse[3]>.002?
        window.terrainView(state,canvas.width,canvas.height).cut:null;
    }
    if(state.kind===1)window.aimIris(state,canvas.width,canvas.height,x,y);
    state.trail=state.echo;
    state.echo=state.impulse;
    state.impulse=[x,y,0,1];
    invalidate();
  }

  // The marker leaves the actual scene for the duration of a theme change.
  // The old and new views share one transparent SVG above both snapshots.
  const inks=[
    ['#ffda37','#17140c',.22],['#fbfdff','#acd1ff',.08],
    ['#fff2c6','#100c08',.14],['#ff1530','#fdf6f5',.18]
  ];
  let flight,interrupted;
  function markColors(el,property){
    const color=node=>getComputedStyle(node)[property].match(/[\d.]+/g)?.slice(0,3).map(Number);
    const outside=color(el),inside=color(el.nextElementSibling?.localName==='circle'?el.nextElementSibling:el);
    return outside?.length===3&&inside?.length===3?[inside,outside]:null;
  }
  function locateDot(mode){
    const kind=state.kind;
    if(mode==='art'&&canvas.width&&canvas.height){
      const box=canvas.getBoundingClientRect(),k=box.width/canvas.width;
      const p=window.portalDotAt(state,canvas.width,canvas.height);
      if(k>0)return {kind,x:box.left+p.x*k,y:box.top+p.y*box.height/canvas.height,r:p.r*k};
    }
    if(mode==='heading'){
      const c=$('.index-plate .plate-point circle');
      const m=c?.getScreenCTM();
      if(m){
        const pt=new DOMPoint(c.cx.baseVal.value,c.cy.baseVal.value).matrixTransform(m);
        if(pt.y>$('.site-header').getBoundingClientRect().bottom&&pt.y<innerHeight&&pt.x>0&&pt.x<innerWidth)
          return {kind,x:pt.x,y:pt.y,r:Math.max(2,Math.hypot(m.a,m.b)*c.r.baseVal.value),colors:markColors(c,'fill')};
      }
      const seal=$('.open-palette .seal'),matrix=seal?.getScreenCTM();
      if(matrix&&seal.clientWidth){
        const k=seal.clientWidth/40;
        const p=new DOMPoint(28.16*k,7.41*k).matrixTransform(matrix);
        return {kind,x:p.x,y:p.y,r:2.94*k,seal:true,colors:markColors(seal,'color')};
      }
    }
    const b=controls[kind].getBoundingClientRect();
    return {kind,x:b.left+b.width/2,y:b.top+3,r:3.4};
  }
  function moveDot(n,change){
    const mode=visible()?(renderer&&!lost&&!art.classList.contains('static')?'art':'choices'):'heading';
    const held=flight?.now||(interrupted&&performance.now()-interrupted.at<155&&interrupted.mode===mode?interrupted.point:null);
    // A click can interrupt a view transition just before a viewport
    // change. Never replay desktop pixels into a new mobile layout.
    const a=held&&held.w===innerWidth&&held.h===innerHeight?{...held}:locateDot(mode);
    const ux=a.x/innerWidth,uy=a.y/innerHeight;
    flight?.stop();
    interrupted=null;
    const layer=document.createElementNS(svgNS,'svg');
    layer.setAttribute('class','theme-flight');
    layer.setAttribute('aria-hidden','true');
    layer.setAttribute('focusable','false');
    const make=(tag,name)=>{
      const node=document.createElementNS(svgNS,tag);
      node.setAttribute('class',name);layer.append(node);return node;
    };
    // Keep the lens flare with the bead while it leaves or enters Iris.
    const glow=make('radialGradient','flight-gradient');
    glow.id='flight-glow';
    for(const [offset,color,alpha] of [[0,'#f3feff',1],[.28,'#a1e3ff',.69],[.55,'#577fff',.47],[1,'#3448fc',0]]){
      const stop=document.createElementNS(svgNS,'stop');
      stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);
      stop.setAttribute('stop-opacity',alpha);glow.append(stop);
    }
    const flare=make('g','flight-light');
    for(const [x,y] of [[9,4.8],[11,.24],[.22,4.8]]){
      const ray=document.createElementNS(svgNS,'ellipse');
      ray.setAttribute('rx',x);ray.setAttribute('ry',y);
      ray.setAttribute('fill','url(#flight-glow)');flare.append(ray);
    }
    const trail=make('path','flight-trail'),orb=make('g','flight-dot');
    const part=name=>{
      const el=document.createElementNS(svgNS,'circle');el.setAttribute('class',name);orb.append(el);return el;
    };
    const halo=part('flight-halo'),skin=part('flight-skin'),pin=part('flight-pin');
    halo.setAttribute('pathLength',100);
    const mix=(v,w,t)=>v+(w-v)*t;
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
    const palette=k=>inks[k].slice(0,2).map(color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)));
    const from=a.colors||palette(a.kind);
    let to=palette(n);
    const small=mode!=='art';
    const sourceR=clamp(a.r,2,72),startKind=a.kind;
    let frame,transition,clock,started=0,t=0;
    const handle=flight={now:a,mode,target:n,stop};
    function stop(){
      if(flight!==handle)return;
      flight=null;
      cancelAnimationFrame(frame);
      transition?.skipTransition();
      layer.remove();
      html.classList.remove('dot-moving','dot-seal');
      html.style.removeProperty('--flight-x');html.style.removeProperty('--flight-y');
      state.carrying=false;
      if(mode==='art'&&visible()&&renderer&&!lost)paint();
    }
    function draw(progress,b){
      a.x=ux*innerWidth;a.y=uy*innerHeight;
      const q=progress*progress*(3-2*progress);
      const pulse=Math.sin(Math.PI*q),dx=b.x-a.x,dy=b.y-a.y;
      const len=Math.hypot(dx,dy),d=Math.max(1,len);
      const retreat=b.seal&&a.seal;
      const rise=retreat?15:Math.min(small?64:innerHeight*.19,Math.max(small?22:Math.min(80,innerWidth*.14),len*.32));
      const side=(a.y+b.y)*.5<rise*1.29+32?1:-1;
      const turn=side*(dx<0?-1:1);
      const nx=len>14?-dy/d*turn:(n>startKind?-1:1)*.76;
      const ny=len>14?dx/d*turn:side*.68;
      const mx=retreat?a.x-33:clamp((a.x+b.x)*.5+nx*rise*2,13,innerWidth-13);
      const my=retreat?a.y+23:clamp((a.y+b.y)*.5+ny*rise*2,13,innerHeight-13);
      const xy=u=>[a.x+2*u*(1-u)*(mx-a.x)+u*u*dx,a.y+2*u*(1-u)*(my-a.y)+u*u*dy];
      const [x,y]=xy(q);
      // The sheet fastener contracts to a travelling point, then opens as
      // it lands. The other media differ in their edge, fill and afterglow.
      const r=mix(mix(sourceR,clamp(b.r,2,72),q),small?6.4:clamp(innerWidth*.009,8,14),pulse);
      const colors=from.map((rgb,i)=>rgb.map((v,j)=>Math.round(mix(v,to[i][j],q))));
      const color=i=>'rgb('+colors[i].join(',')+')';
      const edge=clamp(mix(inks[startKind][2],inks[n][2],q)*r,.85,7);
      const glowLevel=(a.glow??Number(startKind===1))*(1-q)**3+Number(n===1)*q**3;
      flare.style.opacity=glowLevel;
      if(glowLevel)flare.setAttribute('transform','translate('+x+' '+y+') rotate(-28) scale('+(r*(small?.53:1))+')');
      handle.now={x,y,w:innerWidth,h:innerHeight,r,kind:q<.5?startKind:n,colors,seal:retreat,glow:glowLevel};
      const begin=Math.max(0,q-.19*pulse),[x0,y0]=xy(begin);
      const control=xy((begin+q)*.5);
      trail.setAttribute('d','M'+x0+' '+y0+'Q'+(2*control[0]-(x0+x)*.5)+' '+(2*control[1]-(y0+y)*.5)+' '+x+' '+y);
      trail.style.stroke=color(0);trail.style.opacity=String(pulse*.83);
      orb.setAttribute('transform','translate('+x+' '+y+')');
      halo.setAttribute('r',r*(1.05+pulse*.57));
      halo.setAttribute('transform','rotate('+(-30+180*Math.sign(n-startKind)*q)+')');
      halo.style.stroke=color(0);halo.style.opacity=String(pulse*.67);
      skin.setAttribute('r',Math.max(.5,r-edge/2));
      skin.style.strokeWidth=edge+'px';skin.style.stroke=color(1);skin.style.fill=color(0);
      pin.setAttribute('r',Math.max(.1,r*.14));
      pin.style.fill=color(1);pin.style.opacity=mix(startKind===2?1:0,n===2?1:0,q);
    }
    function tick(now){
      if(flight!==handle)return;
      const dest=locateDot(mode);
      const progress=clock?.effect.getComputedTiming().progress;
      t=progress??clamp((now-started)/(small?590:735),0,1);
      draw(t,dest);
      if(t<1)frame=requestAnimationFrame(tick);
      else if(!transition)stop();
    }
    html.style.setProperty('--flight-x',a.x+'px');html.style.setProperty('--flight-y',a.y+'px');
    html.classList.toggle('dot-seal',!!a.seal);
    html.classList.add('dot-moving');
    document.body.append(layer);
    draw(0,a);
    if(mode==='art'){state.carrying=true;paint();}
    function apply(){
      if(flight!==handle)return;
      change();
      const end=locateDot(mode);
      to=end.colors||to;
      html.classList.toggle('dot-seal',!!end.seal);
    }
    function play(){
      if(flight!==handle)return;
      clock=document.getAnimations().find(a=>a.animationName==='carryDot');
      started=performance.now();tick(started);
    }
    if(!document.startViewTransition){apply();play();return;}
    transition=document.startViewTransition(apply);
    window.portalTurns.track(transition);
    transition.ready.then(play,()=>{});
    function finish(){
      if(flight!==handle)return;
      if(t<.96&&!paused&&!preferQuiet.matches)interrupted={mode,at:performance.now(),point:handle.now};
      transition=null;stop();
    }
    transition.finished.then(finish,finish);
  }

  function select(n,remember=false,origin=null) {
    if(n<0 || n>=covers.length) return;
    const c=covers[n];
    if (remember) {
      previewState=null;
      save(selectKey,c.id);
      const url=new URL(location.href);
      if(url.searchParams.has('cover')) {
        url.searchParams.set('cover',c.id);
        try { history.replaceState(history.state,'',url); } catch {}
      }
    }
    // The selected swatch also lets the visitor keep a preview as their home cover.
    if(n===state.kind){
      if(flight&&flight.target!==n)flight.stop();
      if(remember&&origin&&visible()&&renderer&&!paused&&!preferQuiet.matches){
        const compact=canvas.width/canvas.height<1.03;
        const x=inArt||compact?.5:[.715,.69,.74,.72][n];
        strike(x,compact?.39:.52);
      }
      return;
    }
    const change=()=>{
      reset();
      applyScene(n);
      $('.announce').textContent=t('active',c[locale.lang].name);
      if(renderer&&!lost&&visible()) paint();
    };
    if(origin&&!preferQuiet.matches&&!paused)moveDot(n,change);
    else {flight?.stop();change();}
  }

  function fallback(reason) {
    markFirstFrame();
    if(reason) console.warn('展示静态封面',reason);
    setPanel(false);
    html.classList.remove('show-cloud');
    html.classList.add('is-static');
    art.classList.add('static');
    renderer?.destroy();
    renderer=null;
    if(frame) cancelAnimationFrame(frame);
    frame=0;
  }

  function init() {
    if(renderer&&!lost)return;
    try {
      renderer=window.buildRenderer(canvas);
      if(!renderer) return fallback();
      html.classList.remove('is-static');
      warmUp=false;
      if(visible()){resize();paint();}
    } catch(err) { fallback(err); }
  }

  function resize() {
    gallery.stop();
    if (!renderer) return;
    compose();
    const width=art.clientWidth, height=art.clientHeight;
    if(!width||!height) return;
    const cap=Math.sqrt(3400000/(width*height));
    const density=Math.min(devicePixelRatio||1,2,cap)*quality;
    const w=Math.max(1,Math.round(width*density)),h=Math.max(1,Math.round(height*density));
    if (w!==canvas.width || h!==canvas.height) {
      canvas.width=w;
      canvas.height=h;
      state.density=density;
      invalidate();
    }
  }

  function paint() {
    if (!renderer || lost) return;
    try {
      if(!renderer.ready(state)){
        art.classList.add('static');
        invalidate();
        return;
      }
      renderer.draw(state);
      art.classList.remove('static');
      if(state.kind===3)readProbe();
      if(!warmUp){
        warmUp=true;
        markFirstFrame();
        const original=renderer;
        const run=()=>{if(renderer===original&&!lost)renderer.preload();};
        if(window.requestIdleCallback)requestIdleCallback(run,{timeout:800});
        else setTimeout(run,180);
      }
      changed=false;
    }
    catch (error) { fallback(error); }
  }
  // Numbers and the 8-second miniature are sampled from the same probe as the GPU reticle.
  function readProbe(){
    const now=performance.now();
    if(!paused && meterTime>=0 && now-meterTime<64)return;
    meterTime=now;
    const [x,y]=window.scopeProbe(state);
    const digits=v=>(v<-.005?'−':'+')+Math.abs(v).toFixed(2);
    meterX.textContent=digits(x);
    meterY.textContent=digits(y);
    let path='';
    for(let i=0;i<=52;i++){
      const [a,b]=window.scopeProbe(state,state.time+(i-52)*.16);
      path+=(i?'L':'M')+i*2+' '+(16-(a+b)*(state.plotting?5.5:9.5)).toFixed(2);
    }
    traceLine.setAttribute('d',path);
  }
  function visible() { return (inArt||active) && !document.hidden && !obstructed; }
  function invalidate() {
    changed=true;
    if (!frame && renderer && !lost && visible()) frame=requestAnimationFrame(step);
  }

  function step(now) {
    frame=0;
    if(!renderer || lost || !visible()){lastTime=0;return;}
    const raw=lastTime?now-lastTime:16.7;
    const dt=Math.min(raw,59)/1000;
    const moving=!paused;
    const direct=paused||preferQuiet.matches;
    if(moving && raw<15 && !changed) {frame=requestAnimationFrame(step);return;}
    lastTime=now;
    if(moving){
      state.time+=dt*state.speed;
      const decay=Math.exp(-2*dt);
      for(const sample of [state.impulse,state.echo,state.trail]){
        if(!sample||sample[3]===0)continue;
        sample[2]+=dt;
        sample[3]=sample[2]>4?0:sample[3]*decay;
      }
      // If the renderer repeatedly misses the budget, reduce pixel cost, never UI resolution.
      if(now-entryTime>1700 && raw<175) {
        samples++;
        slow+=Number(raw>32);
        if(samples===100) {
          if(slow>50 && quality>.63){quality*=.815;resize();}
          samples=slow=0;
        }
      }
    }
    const follow=direct?1:1-Math.exp(-dt*10);
    const grip=direct?1:1-Math.exp(-dt*(drag?28:12));
    for (let i=0;i<2;i++){
      if (!drag && !direct) {
        desiredSpin[i]+=velocity[i]*dt;
        velocity[i]*=Math.exp(-6.2*dt);
      }
      state.pointer[i]+=(hand[i]-state.pointer[i])*follow;
      state.tilt[i]+=(lean[i]-state.tilt[i])*follow;
      state.spin[i]+=(desiredSpin[i]-state.spin[i])*grip;
    }
    if(state.kind===0){
      // Stop at the visible extent of the aperture, avoiding drag dead zones.
      if(viewLayer!==1&&!peeking){
        const left=inArt?-3.6:-.94;
        desiredSpin[0]=Math.min(inArt?2.55:1.94,Math.max(left,desiredSpin[0]));
        desiredSpin[1]=Math.min(2.3,Math.max(-2.15,desiredSpin[1]));
      }
      const layer=peeking?(viewLayer===1?-1:1):viewLayer;
      state.layer+=(layer-state.layer)*(direct?1:1-Math.exp(-10*dt));
      if(Math.abs(layer-state.layer)<.001)state.layer=layer;
      html.classList.toggle('show-cloud',state.layer>.44);
    }
    const target=inArt?1:0;
    state.focus+=(target-state.focus)*(direct?1:1-Math.exp(-10*dt));
    if(Math.abs(state.focus-target)<.001) state.focus=target;
    for(let i=0;i<3;i++){
      const delta=composition[i]-state.framing[i];
      state.framing[i]+=Math.abs(delta)<.001||direct?delta:delta*(1-Math.exp(-15*dt));
    }
    paint();
    if(moving && renderer && !lost && !frame)frame=requestAnimationFrame(step);
    else if(!moving)lastTime=0;
  }

  function interactivePoint(e){
    const r=art.getBoundingClientRect();
    const a=(e.clientX-r.left)/r.width, b=1-(e.clientY-r.top)/r.height;
    hand=[a,b];lean=[2*a-1,2*b-1];
  }
  function preview(e) {
    const now=performance.now();
    if(paused || drag || hinted || preferQuiet.matches || e.pointerType!=='mouse'||inArt||!renderer) return;
    const rect=art.getBoundingClientRect();
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    const right=state.kind===1? .18:.51;
    if(x<rect.width*right || y<.12*rect.height || y>.84*rect.height || now-entryTime<800){
      return hideHint();
    }
    hint.style.transform='translate('+Math.min(x+18,rect.width-hint.offsetWidth-14)+'px,'+(y+18)+'px)';
    hint.classList.add('on');
    clearTimeout(cueTimer);
    cueTimer=setTimeout(()=>{hinted=true;hideHint();},1100);
  }
  function hideHint(){ hint.classList.remove('on'); }
  function move(e){
    if(!renderer) return;
    if(!drag) {
      if(e.pointerType==='mouse'&&!paused&&!preferQuiet.matches) {
        interactivePoint(e);
        preview(e);
        invalidate();
      }
      return;
    }
    if(drag.id!==e.pointerId) return;
    const x=e.clientX-drag.x, y=e.clientY-drag.y;
    const dx=e.clientX-drag.prevX, dy=e.clientY-drag.prevY;
    const k=4.3/Math.max(310,Math.min(art.clientWidth,art.clientHeight));
    if(!drag.moved && Math.hypot(x,y)>(e.pointerType==='touch'?8:4)) {
      drag.moved=true;
      clearTimeout(holdTimer);
    }
    if(drag.moved) {
      interactivePoint(e);
      const px=x*k, py=y*k;
      const h=state.kind===1 ? .72 : 1;
      desiredSpin[0]=drag.origin[0]+px;
      desiredSpin[1]=Math.max(-3*h,Math.min(3*h,drag.origin[1]+py*h));
      const inv=k*1000/Math.max(e.timeStamp-drag.last,8);
      velocity=[dx*inv,dy*inv*h].map(v=>Math.max(-3.3,Math.min(3.3,v)));
      drag.prevX=e.clientX;drag.prevY=e.clientY;drag.last=e.timeStamp;
      invalidate();
    }
  }
  function begin(e) {
    if(!e.isPrimary || e.button!==0 || !renderer) return;
    clearTimeout(cueTimer);
    hinted=true;
    hideHint();
    art.setPointerCapture(e.pointerId);
    art.classList.add('held');
    velocity=[0,0];
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,prevX:e.clientX,prevY:e.clientY,last:e.timeStamp,origin:state.spin.slice(),moved:false};
    if(state.kind===0){
      holdTimer=setTimeout(()=>{
        if(drag?.id===e.pointerId&&!drag.moved&&state.kind===0&&visible())peek(true);
      },285);
    }
    if(!paused&&!preferQuiet.matches)interactivePoint(e);
    invalidate();
  }
  function end(e){
    if(!drag || e.pointerId!==drag.id)return;
    if(e.type==='pointerup'&&!drag.moved&&!peeking&&!paused&&!preferQuiet.matches){
      interactivePoint(e);
      strike(...hand);
    }
    peek(false);
    if(e.type==='pointercancel'||paused||preferQuiet.matches||e.timeStamp-drag.last>65)velocity=[0,0];
    if(e.type==='pointercancel'){hand=[.5,.5];lean=[0,0];}
    if(art.hasPointerCapture(e.pointerId))art.releasePointerCapture(e.pointerId);
    drag=null;
    art.classList.remove('held');
    invalidate();
  }

  function showActions(){
    if(!inArt)return;
    document.body.classList.remove('idle');
    clearTimeout(idleTimer);
    if(!preferQuiet.matches&&!paused&&panel.hidden)idleTimer=setTimeout(()=>{
      if(!stage.matches(':has(button:focus-visible)'))document.body.classList.add('idle');
    },3100);
  }

  function studyPlate(trigger){
    return trigger?.matches('.work-item')?trigger.querySelector('.plate'):null;
  }
  function immerse(n,trigger) {
    if(inArt)return;
    const plate=studyPlate(trigger);
    gallery.transfer(plate,art,()=>enterStudy(n,trigger,!!plate));
  }
  function enterStudy(n,trigger,fromPlate){
    if(inArt)return;
    const sample=gallery.stop();
    hideHint();
    returnPlate=studyPlate(trigger);
    returnTo=trigger||document.activeElement;
    // Opening a study is a preview. Only an explicit choice on the palette
    // should replace the theme the reader selected for the rest of the site.
    returnScroll=window.scrollY;
    returnTop=returnTo?.getBoundingClientRect().top??0;
    if(typeof n==='number'&&n!==state.kind){
      previewState={state:structuredClone(state),frequency,phase,values:values.slice()};
      select(n,false);
    }
    if(fromPlate){
      state.focus=1;
      if(sample?.kind===n&&previewState){
        state.time=sample.time;
        hand=sample.pointer;lean=sample.tilt;
        state.pointer=hand.slice();state.tilt=lean.slice();
      }
    }
    inArt=true;
    stage.setAttribute('role','dialog');
    stage.setAttribute('aria-modal','true');
    stage.setAttribute('aria-label',covers[state.kind][locale.lang].name+' · '+t('openArt'));
    document.body.classList.add('in-art');
    for(const s of document.querySelectorAll('.skip,.site-header,.pages'))s.inert=true;
    $('.stage-head').hidden=false;
    $('.close-art').focus({preventScroll:true});
    showActions();
    if(!renderer&&!html.classList.contains('is-static'))init();
    resize();
    if(fromPlate)paint();
    invalidate();
  }
  function exit() {
    if(!inArt)return;
    gallery.transfer(art,returnPlate,leaveStudy);
  }
  function leaveStudy(){
    if(!inArt)return;
    inArt=false;
    peek(false);
    setPanel(false);
    clearTimeout(idleTimer);
    document.body.classList.remove('in-art','idle');
    if(previewState){
      const prev=previewState;
      previewState=null;
      Object.assign(state,prev.state);
      frequency=prev.frequency;phase=prev.phase;values=prev.values;
      hand=state.pointer.slice();lean=state.tilt.slice();
      desiredSpin=state.spin.slice();velocity=[0,0];
      viewLayer=0;meterTime=-1;
      speed.value=String(Math.round(100*state.speed));
      html.classList.remove('show-cloud');
      for(const b of layerButtons)b.setAttribute('aria-pressed',String(+b.dataset.layer===0));
      setWave(state.plotting);
      applyScene(state.kind);
    } else if(state.kind===0 && viewLayer!==0)setLayer(0);
    $('.stage-head').hidden=true;
    stage.removeAttribute('role');
    stage.removeAttribute('aria-modal');
    stage.removeAttribute('aria-label');
    for(const s of document.querySelectorAll('.skip,.site-header,.pages'))s.inert=false;
    if(returnTo?.isConnected) {
      returnTo.focus({preventScroll:true});
      const anchored=returnTo.closest('.pages');
      const y=anchored?window.scrollY+returnTo.getBoundingClientRect().top-returnTop:returnScroll;
      if(Math.abs(window.scrollY-y)>.4)window.scrollTo({top:Math.max(0,y),behavior:'instant'});
    }
    returnTo=returnPlate=null;
    resize();invalidate();
  }

  function keys(e) {
    if (e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.defaultPrevented||document.querySelector('dialog[open]')) return;
    if((e.key==='d'||e.key==='D')&&renderer&&state.kind===0&&(inArt||active)&&!e.target.closest('input:not([type=range]),textarea')){
      if(!e.repeat)peek(true);
      e.preventDefault();
      return;
    }
    if(e.key==='f'||e.key==='F'){
      if(inArt)exit();else if(active)immerse();
      e.preventDefault();
      return;
    }
    if(!inArt)return;
    showActions();
    if(e.key==='Escape') {
      e.preventDefault();
      if(!panel.hidden)setPanel(false,true);else exit();
      return;
    }
    if(e.key==='r'||e.key==='R'){e.preventDefault();reset();}
    if(e.key===' '&&!e.target.closest('button,input')){
      e.preventDefault();setPaused(!paused,true);
    }
    if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&!e.target.closest('input,.wave-modes,.terrain-modes')){
      const n=(state.kind+(e.key==='ArrowRight'?1:covers.length-1))%covers.length;
      e.preventDefault();
      select(n,true,controls[n]);
    }
    if(e.key==='Tab'){
      const list=Array.from(stage.querySelectorAll('button,input')).filter(b=>b.offsetWidth);
      const current=list.indexOf(document.activeElement);
      if(e.shiftKey && current<=0){e.preventDefault();list.at(-1)?.focus();}
      else if(!e.shiftKey && (current<0||current===list.length-1)){e.preventDefault();list[0]?.focus();}
    }
  }

  art.addEventListener('pointerdown',begin);
  art.addEventListener('pointermove',move);
  art.addEventListener('pointerup',end);
  art.addEventListener('pointercancel',end);
  art.addEventListener('lostpointercapture',end);
  art.addEventListener('pointerleave',()=>{
    hideHint();
    if(!drag && !paused && !preferQuiet.matches){ hand=[.5,.5];lean=[0,0]; }
  });
  stage.addEventListener('pointermove',showActions,{passive:true});
  stage.addEventListener('pointerdown',showActions,{passive:true});
  motion.addEventListener('click',()=>{setPaused(!paused,true);showActions();});
  $('.open-art')?.addEventListener('click',e=>immerse(undefined,e.currentTarget));
  adjust.addEventListener('click',e=>{
    setPanel(panel.hidden);
    if(!panel.hidden&&!e.detail)amount.focus({preventScroll:true});
  });
  for(const input of [amount,speed])input.addEventListener('input',readSliders);
  for(const button of waveButtons)button.addEventListener('click',()=>setWave(+button.dataset.wave));
  for(const button of layerButtons)button.addEventListener('click',()=>setLayer(+button.dataset.layer));
  stage.addEventListener('pointerdown',e=>{
    if(!panel.hidden&&!e.target.closest('#adjustments,.adjust-art,.reset-art'))setPanel(false);
  });
  stage.addEventListener('focusin',showActions);
  $('.reset-art').addEventListener('click',reset);
  $('.close-art').addEventListener('click',exit);
  document.addEventListener('keydown',keys);
  document.addEventListener('keyup',e=>{if(e.key==='d'||e.key==='D')peek(false);});
  function dropPointer(){
    if(drag)end({pointerId:drag.id,type:'pointercancel'});
    peek(false);
  }
  window.addEventListener('blur',dropPointer);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){gallery.stop();dropPointer();}
    lastTime=0;
    invalidate();
  });
  preferQuiet.addEventListener('change',()=>{setPaused(preferQuiet.matches||saved(pauseKey)==='pause',false);showActions();});
  new ResizeObserver(resize).observe(art);
  const measure=new ResizeObserver(compose);
  measure.observe(panel);
  measure.observe($('.stage-head'));
  measure.observe($('.stage-foot'));
  const introSize=new ResizeObserver(compose);
  function watchIntro(){
    introSize.disconnect();
    const intro=active&&$('.intro');
    if(intro){introSize.observe(intro);introSize.observe($('#tagline'));}
  }
  watchIntro();
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    lost=true;
    flight?.stop();
    gallery.stop();
    dropPointer();
    html.classList.remove('show-cloud');
    setPanel(false);
    art.classList.add('static');html.classList.add('is-static');
  });
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;renderer=null;init();});
  readSliders();
  applyScene(state.kind);
  setPaused(paused,false);
  entryTime=performance.now();
  // Let the local poster and navigation paint before the driver creates its context.
  if(active)requestAnimationFrame(()=>setTimeout(init,0));

  window.portalStage={
    firstFrame,immerse,
    setPage(home){
      flight?.stop();
      gallery.stop();
      dropPointer();
      hideHint();
      active=home;
      watchIntro();
      lastTime=0;
      if(!home){
        if(frame)cancelAnimationFrame(frame);
        frame=0;
        return;
      }
      entryTime=performance.now();
      if(!renderer&&!lost&&!html.classList.contains('is-static'))init();
      else if(renderer&&!lost){resize();paint();invalidate();}
    },
    attachPreview(button,plate,index){
      function prepare(event){
        if(!paused&&!renderer&&!lost&&!html.classList.contains('is-static')&&event.pointerType!=='touch')init();
      }
      button.addEventListener('pointerenter',prepare);
      button.addEventListener('pointermove',prepare);
      button.addEventListener('focus',prepare);
      gallery.attach(button,plate,index);
    },
    selectTheme(n,origin){select(n,true,origin);},
    toggleMotion(){setPaused(!paused,true);},
    get paused(){return paused;},
    get inArt(){return inArt;},
    block(value){obstructed=value;if(value){gallery.stop();dropPointer();}lastTime=0;invalidate();}
  };
})();
