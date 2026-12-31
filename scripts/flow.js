// Interactive figure for /research.html#elliptic-flow. No event data or fits.
(() => {
  'use strict';
  const pi=Math.PI, rad=pi/180;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

  // Two unit discs at x = ±d. Integrate the uniform overlap in one
  // quadrant, using u=x+d and 0 < y < sqrt(1-u²). The three integrals
  // are moments of u, NOT x. Recenter before forming the eccentricity.
  function lens(d){
    const r=Math.sqrt(1-d*d),a=Math.acos(d);
    const m0=(a-d*r)/2,m1=r**3/3,m2=(a+d*(1-2*d*d)*r)/8;
    const xx=(m2-2*d*m1)/m0+d*d,yy=(m0-m2)/(3*m0);
    return {d,xx,yy,e:(yy-xx)/(yy+xx)};
  }
  function initial(e){
    if(e===0)return lens(0);
    let lo=0,hi=.85;
    for(let i=0;i<36;i++){
      const d=(lo+hi)/2;
      if(lens(d).e<e)lo=d;else hi=d;
    }
    return lens((lo+hi)/2);
  }

  // Gaussian self-similar expansion, hep-ph/0108067, Eqs. (6–11).
  // Length unit: transverse rms width per axis, velocity unit: sqrt(T0/m).
  // Match the first two transverse moments only. Z0 and the stopping
  // temperature are illustrative choices, not inputs from the thesis.
  function trajectory(e,h=.01){
    const {d,xx,yy}=initial(e),scale=Math.sqrt((xx+yy)/2);
    const x0=Math.sqrt(xx)/scale,y0=Math.sqrt(yy)/scale,z0=.60;
    const volume=x0*y0*z0,freeze=.30;
    const temperature=([x,y,z])=>(volume/(x*y*z))**(2/3);
    const rhs=state=>{
      const [x,y,z,u,v,w]=state,T=temperature(state);
      return [u,v,w,T/x,T/y,T/z];
    };
    const add=(s,k,dt)=>s.map((value,i)=>value+dt*k[i]);
    function step(s,dt){
      const a=rhs(s),b=rhs(add(s,a,dt/2)),c=rhs(add(s,b,dt/2)),d=rhs(add(s,c,dt));
      return s.map((val,i)=>val+dt*(a[i]+2*b[i]+2*c[i]+d[i])/6);
    }
    const path=[[x0,y0,z0,0,0,0]];
    while(temperature(path.at(-1))>freeze)path.push(step(path.at(-1),h));
    path.pop();
    let lo=0,hi=h;
    for(let i=0;i<30;i++){
      const dt=(lo+hi)/2;
      if(temperature(step(path.at(-1),dt))>freeze)lo=dt;else hi=dt;
    }
    const tf=(path.length-1)*h+(lo+hi)/2;
    function at(fraction){
      const t=clamp(fraction,0,1)*tf,index=Math.floor(t/h);
      const s=step(path[index],t-index*h);
      const [x,y,z,u,v,w]=s,T=temperature(s);
      // Convolve linear collective motion with a local thermal Gaussian
      // at the chosen instant. Integrating over all pT gives polarYield.
      const sx=Math.sqrt(T+u*u),sy=Math.sqrt(T+v*v);
      const v2=(sx-sy)/(sx+sy);
      return {x,y,z,u,v,w,T,sx,sy,v2,c2:v2*v2,spatial:(y*y-x*x)/(x*x+y*y)};
    }
    return {d,x0,y0,tf,at};
  }
  function polarYield({sx,sy},angle){
    return sx*sy/((sy*Math.cos(angle))**2+(sx*Math.sin(angle))**2);
  }
  const pairTerm=delta=>Math.cos(2*delta);
  const harmonic=(frame,delta)=>2*frame.c2*pairTerm(delta);
  if(typeof module!=='undefined'&&module.exports){
    module.exports={lens,initial,trajectory,polarYield,pairTerm,harmonic};
    return;
  }

  const fmt=x=>Number(x.toFixed(2));
  const point=(x,y)=>fmt(x)+' '+fmt(y);
  const polar=(r,a)=>point(r*Math.cos(a),-r*Math.sin(a));
  const rotate=angle=>'rotate('+(-angle)+')';
  const move=(x,y)=>'translate('+point(x,y)+')';
  const set=(node,attr,value)=>node.setAttribute(attr,value);
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text};
  function ticks(radius,length,count,major){
    let path='';
    for(let i=0;i<count;i++){
      const a=i*2*pi/count;
      path+='M'+polar(radius-(i%major?length*.42:length),a)+'L'+polar(radius,a);
    }
    return path;
  }
  function discDots(){
    // An even screen of ink, not simulated nucleons.
    let dots='';
    for(let j=-12;j<=12;j++)for(let i=-12;i<=12;i++){
      const x=6.3*(i+(j%2)/2),y=j*5.46;
      if(Math.hypot(x,y)<64)dots+='M'+point(x,y)+'h.1';
    }
    return dots;
  }
  const gradient=id=>'<radialGradient id="'+id+'"><stop class="fl-core"/>'+
    '<stop class="fl-mid" offset=".58"/><stop class="fl-skin" offset="1"/></radialGradient>';
  const handle='<g class="flow-handle"><circle class="fl-halo" r="8"/><circle class="fl-bead" r="4.8"/>'+
    '<circle class="flow-grip" r="19" fill="transparent"/></g>';
  const axes='<path class="fl-cross" d="M-116 0H116M0 -116V116"/>';
  function dial(body){
    return '<svg class="flow-dial" viewBox="-144 -127 288 254" fill="none" aria-hidden="true" focusable="false">'+body+'</svg>';
  }
  function geometry(){
    return dial('<defs>'+gradient('fl-overlap')+
      '<g id="fl-ion"><circle class="fl-nucleus" r="80"/><path class="fl-dots" d="'+discDots()+'" transform="scale(1.2)"/>'+
      '<path class="fl-ionticks" d="'+ticks(80,4,120,10)+'"/></g></defs>'+
      axes+'<g class="flow-plane">'+
      '<use class="fl-left" href="#fl-ion"/><use class="fl-right" href="#fl-ion"/>'+
      '<path class="fl-lens" fill="url(#fl-overlap)"/><path class="fl-hatch"/>'+
      '<path class="fl-b"/><path class="fl-centers"/>'+
      '<path class="fl-axis" d="M-104 0H104"/>'+handle+'</g><text class="fl-b-label">b</text>');
  }
  function field(){
    let curves='';
    for(let i=1;i<=16;i++)curves+='<circle r="'+(i*3.5)+'" opacity="'+(1-.031*i)+'"/>';
    return dial('<defs>'+gradient('fl-heat')+'</defs>'+axes+
      '<g class="flow-plane"><g class="fl-cloud"><circle class="fl-plasma" fill="url(#fl-heat)" r="61"/>'+
      '<g class="fl-isobars">'+curves+'</g></g><ellipse class="fl-start"/>'+
      '<path class="fl-arrows"/><path class="fl-fast"/><circle class="fl-center" r="2"/></g>');
  }
  function distribution(){
    return dial('<defs>'+gradient('fl-spectrum')+'</defs>'+
      '<circle class="fl-rim" r="113"/><path class="fl-ticks" d="'+ticks(113,8,120,10)+'"/>'+
      axes+'<g class="flow-plane"><path class="fl-yield" fill="url(#fl-spectrum)"/>'+
      '<path class="fl-ray"/><circle class="fl-uniform" r="66"/><path class="fl-edge"/>'+
      '<path class="fl-wedge"/><path class="fl-arc"/><path class="fl-track-a"/>'+
      '<path class="fl-track-b"/>'+handle+'<circle class="fl-origin" r="2.6"/></g>'+
      '<text class="fl-a">A</text><text class="fl-bt">B</text>');
  }

  function paintGeometry(g,d){
    const x=80*d,h=80*Math.sqrt(1-d*d);
    set(g('.fl-left'),'transform',move(-x,0));
    set(g('.fl-right'),'transform',move(x,0));
    set(g('.fl-lens'),'d','M0 '+(-h)+'A80 80 0 0 1 0 '+h+'A80 80 0 0 1 0 '+(-h)+'Z');
    let hatch='';
    for(let y=3;y<h;y+=3){
      const r=Math.sqrt(6400-y*y)-x;
      hatch+='M'+point(-r,y)+'H'+fmt(r)+'M'+point(-r,-y)+'H'+fmt(r);
    }
    set(g('.fl-hatch'),'d',hatch);
    set(g('.fl-b'),'d','M'+(-x)+' 0H'+x);
    set(g('.fl-centers'),'d','M'+(-x)+' -5v10M'+x+' -5v10');
    set(g('.fl-b-label'),'opacity',x>6?1:0);
    set(g('.flow-handle'),'transform',move(104,0));
  }
  function paintField(g,track,frame){
    const {x,y,u,v,T}=frame;
    set(g('.fl-start'),'rx',48*track.x0);
    set(g('.fl-start'),'ry',48*track.y0);
    set(g('.fl-cloud'),'transform','scale('+x+' '+y+')');
    set(g('.fl-plasma'),'opacity',Math.sqrt(T));
    // Each arrow follows a fixed comoving point. Its length is proportional
    // to the local *velocity*, not to pressure or acceleration.
    let arrows='',fast='';
    for(const [n,r] of [[8,.38],[16,.76],[24,1]]){
      for(let i=0;i<n;i++){
        const a=(i+(n===16 ? .5 : 0))*2*pi/n,c=r*Math.cos(a),s=r*Math.sin(a);
        const x1=48*x*c,y1=48*y*s,dx=37*u*c,dy=37*v*s;
        const x2=x1+dx,y2=y1+dy,len=Math.hypot(dx,dy);
        if(len<.7)continue;
        const k=Math.min(.4,4.5/len),ex=k*dx,ey=k*dy;
        const arrow='M'+point(x1,y1)+'L'+point(x2,y2)+
          'M'+point(x2-ex+.52*ey,y2-ey-.52*ex)+'L'+point(x2,y2)+'L'+point(x2-ex-.52*ey,y2-ey+.52*ex);
        if(n!==16&&i%(n/2)===0&&u>v)fast+=arrow;else arrows+=arrow;
      }
    }
    set(g('.fl-arrows'),'d',arrows);
    set(g('.fl-fast'),'d',fast);
  }
  function paintYield(g,frame){
    let edge='',rays='';
    for(let i=0;i<240;i++){
      const a=i*pi/120,end=polar(66*polarYield(frame,a),a);
      edge+=(i?'L':'M')+end;
      if(i%2===0)rays+='M'+polar(7,a)+'L'+end;
    }
    set(g('.fl-yield'),'d',edge+'Z');
    set(g('.fl-edge'),'d',edge+'Z');
    set(g('.fl-ray'),'d',rays);
  }
  // Translate labels in the laboratory frame to keep them upright.
  const labelAt=(node,r,a)=>set(node,'transform','translate('+polar(r,a)+')');
  const trackA=9;
  function paintAngles(g,state){
    const {angle,delta,side}=state,a=trackA*rad,b=a+side*delta*rad;
    for(const plane of g.planes)set(plane,'transform',rotate(angle));
    labelAt(g('.fl-b-label'),16,(angle+90)*rad);
    set(g('.fl-track-a'),'d','M0 0L'+polar(94,a));
    set(g('.fl-track-b'),'d','M0 0L'+polar(94,b));
    const arc=delta?'M'+polar(30,a)+'A30 30 0 0 '+(side<0?1:0)+' '+polar(30,b):'';
    set(g('.fl-wedge'),'d',delta?arc+'L0 0Z':'');
    set(g('.fl-arc'),'d',arc);
    set(g('.fl-last .flow-handle'),'transform','translate('+polar(94,b)+')');
    // Put the letters just outside the dial, away from the draggable bead.
    const gap=side*Math.max(0,(12-delta)/2);
    labelAt(g('.fl-a'),122,angle*rad+a-gap*rad);
    labelAt(g('.fl-bt'),122,angle*rad+b+gap*rad);
  }

  // Fixed vertical scale; do not magnify a small correlation on every frame.
  function plot(){
    return '<svg viewBox="-42 -39 335 101" class="fl-chart" fill="none" aria-hidden="true" focusable="false">'+
      '<path class="fl-chart-grid" d="M0 -30H280M0 30H280M140 -30V30M0 -30V30M280 -30V30"/>'+
      '<path class="fl-zero" d="M0 0H280"/>'+
      '<g text-anchor="end"><text x="-7" y="-26">+6%</text><text x="-7" y="4">0</text><text x="-7" y="34">−6%</text></g>'+
      '<g text-anchor="middle"><text x="0" y="50">0</text><text x="140" y="50">π/2</text><text x="280" y="50">π</text></g>'+
      '<text text-anchor="end" x="-15" y="50">Δφ</text>'+
      '<path class="fl-curve-fill"/><path class="fl-curve"/>'+
      '<path class="fl-cursor" d="M0 -31V31"/><circle class="fl-mark" r="4"/></svg>';
  }
  function paintPlot(g,frame){
    let curve='';
    for(let i=0;i<=140;i++)curve+=(i?'L':'M')+point(i*2,-500*harmonic(frame,i*pi/140));
    set(g('.fl-curve'),'d',curve);
    set(g('.fl-curve-fill'),'d',curve+'V0H0Z');
  }
  const defaults={epsilon:.4,angle:18,time:100,delta:60,side:1};
  window.mountEllipticFlow=({el,symbol,choose:tr,state,signal})=>{
    if(state.time==null)Object.assign(state,defaults);
    const figure=el('figure','flow-figure');
    figure.id='elliptic-flow';
    set(figure,'aria-labelledby','flow-title');
    const caption=el('figcaption','flow-head');
    const title=el('h3','',tr('From geometry to elliptic flow','椭圆流是怎样形成的？'));
    title.id='flow-title';
    const play=el('button','flow-play');
    const reset=el('button','flow-reset',tr('Reset','复位'));
    play.type=reset.type='button';
    reset.prepend(symbol('restore'));
    const bar=el('div','fl-actions');
    bar.append(play,reset);
    caption.append(title,el('span','flow-model',tr('Teaching model · No experimental data','教学模型 · 非实验数据')),bar);

    const graph=el('div','flow-graph');
    const sliders={};
    function stage(num,name,art,key,label,max,step,cls){
      const panel=el('section','fl-stage '+cls);
      const h=el('h4','fl-heading',name);
      h.prepend(el('span','fl-index','0'+num));
      if(num!==3)h.append(symbol('arrow'));
      const view=el('div','fl-view');
      view.innerHTML=art();
      const info=el('div','fl-info');
      const readout=el('span','flow-readout');
      info.append(readout);
      const control=el('div','flow-control');
      const text=el('label','',label);
      const value=el('span','flow-value');
      const input=el('input');
      input.type='range';
      input.id=text.htmlFor='flow-'+key;
      input.min='0';input.max=String(max);input.step=String(step);
      input.addEventListener('input',()=>select(key,input.valueAsNumber));
      control.append(text,value,input);
      sliders[key]={input,value};
      const copy=el('p','fl-copy');
      panel.append(h,view,info,control,copy);
      graph.append(panel);
      return {view,info,readout,copy};
    }
    const first=stage(1,tr('Initial geometry','初态几何'),geometry,'epsilon',tr('Eccentricity ε₂','偏心率 ε₂'),.60,.01,'fl-first');
    const middle=stage(2,tr('Collective expansion','集体动力学演化'),field,'time',tr('Elapsed time','演化进度'),100,1,'fl-middle');
    const last=stage(3,tr('Final observables','末态观测量'),distribution,'delta',tr('Pair angle Δφ','粒子对夹角 Δφ'),180,1,'fl-last');
    const angleHint=el('span','fl-tip',tr('Drag to rotate','拖动圆点旋转'));
    first.info.append(angleHint);
    last.info.append(el('span','fl-tip',tr('Drag B to change Δφ','拖动 B 改变夹角')));
    const spatial=el('span','flow-readout');
    middle.info.append(spatial);
    const angleInput=first.view;
    angleInput.id='flow-angle';
    angleInput.tabIndex=0;
    set(angleInput,'role','slider');
    set(angleInput,'aria-valuemin',0);set(angleInput,'aria-valuemax',360);
    set(angleInput,'aria-label',tr('Rotate the whole event in degrees','整体旋转碰撞事件，单位为度'));

    const analysis=el('div','fl-analysis');
    // Overlay a native range for touch, keyboard and mouse input on the curve.
    function scrub(key,artwork,label){
      const box=el('div','fl-scrub');
      box.innerHTML=artwork;
      const range=el('input');
      const {input}=sliders[key];
      range.type='range';range.min=input.min;range.max=input.max;range.step=input.step;
      set(range,'aria-label',label);
      range.addEventListener('input',()=>select(key,range.valueAsNumber));
      sliders[key].plot=range;
      box.append(range);
      return box;
    }
    const chart=el('div','fl-plot');
    chart.append(el('div','fl-chart-title',tr('Pair harmonic','二阶关联项')+'   2c₂{2} cos(2Δφ)'),
      scrub('delta',plot(),tr('Pair angle on the correlation curve','在关联曲线上改变粒子对夹角')));
    const pairing=el('div','fl-pairing');
    const pairTitle=el('h4','',tr('How do we measure v₂?','怎样从粒子对测出 v₂？'));
    const how=el('p','',tr(
      'Rotate the collision. Both tracks turn, but their separation stays fixed. We can average cos 2Δφ over many pairs without knowing the collision orientation.',
      '试着旋转初态。A、B 两条径迹一起转，夹角却不变。即使不知道碰撞的朝向，也能对大量粒子对的 cos 2Δφ 求平均，提取椭圆流。'));
    const scores=el('dl','fl-scores');
    function score(en,zh,formula,cls){
      const cell=el('div',cls),value=el('span');
      const item=el('dd','',formula+' = ');
      item.append(value);
      cell.append(el('dt','',tr(en,zh)),item);
      scores.append(cell);
      return value;
    }
    const one=score('One pair','这一对的贡献','cos 2Δφ','fl-single');
    const mean=score('Pair average','所有粒子对的平均','c₂{2}','fl-average');
    const measured=score('Two-particle flow','二粒子流','v₂{2}','fl-result');
    pairing.append(pairTitle,how,scores);
    analysis.append(chart,pairing);
    figure.append(caption,graph,analysis);

    const nodes=new Map();
    const g=selector=>{
      if(!nodes.has(selector))nodes.set(selector,figure.querySelector(selector));
      return nodes.get(selector);
    };
    g.planes=graph.querySelectorAll('.flow-plane');

    let track,frame,previous={};
    function select(key,value){
      state[key]=value;
      if(key==='time')pause();
      update();
    }
    function control(key,label){
      const {input,value,plot}=sliders[key];
      input.value=String(state[key]);
      input.style.setProperty('--fill',state[key]/Number(input.max)*100+'%');
      set(input,'aria-valuetext',label);
      if(plot){
        plot.value=input.value;
        set(plot,'aria-valuetext',label);
      }
      write(value,label);
    }
    function update(){
      const {epsilon,angle,time,delta}=state;
      const shape=epsilon!==previous.epsilon,tick=shape||time!==previous.time;
      if(shape){
        track=trajectory(epsilon);
        paintGeometry(g,track.d);
        control('epsilon',epsilon.toFixed(2));
        write(first.copy,epsilon?tr(
          'Seen along the beam, two nuclei of radius R pass with their centres a distance b apart. The dot marks the short axis of the overlap.',
          '沿束流方向看，两个半径为 R 的原子核中心相距 b。圆点标出了杏仁形重叠区的短轴。'):tr(
          'The nuclei meet head-on. For two smooth discs, the overlap is circular and has no preferred direction.',
          '两核正碰。两个光滑圆盘完全重合，重叠区呈圆形，没有优先方向。'));
        write(middle.copy,epsilon?tr(
          'Pressure drops more steeply along the short axis. The arrows show how the fluid picks up speed in that direction as it expands and cools.',
          '沿短轴方向，压强下降得更快，流体加速也更快。箭头表示流速，膨胀时介质逐渐冷却。'):tr(
          'Pressure drops equally in all directions in this plane. The fluid expands and cools without building elliptic flow.',
          '横向各个方向的压强梯度大小相同。介质膨胀、冷却，却没有形成椭圆流。'));
      }
      if(shape||angle!==previous.angle){
        set(angleInput,'aria-valuenow',angle);
        set(angleInput,'aria-valuetext',angle+'°');
        write(first.readout,'b/2R = '+track.d.toFixed(2)+' · '+(epsilon?'Ψ₂ '+angle%180+'°':'Ψ₂ —'));
      }
      if(angle!==previous.angle||delta!==previous.delta||state.side!==previous.side)paintAngles(g,state);
      if(tick){
        frame=track.at(time/100);
        paintField(g,track,frame);
        paintYield(g,frame);
        paintPlot(g,frame);
        write(middle.readout,'T/T₀ = '+frame.T.toFixed(2));
        write(spatial,'ε₂(t) = '+frame.spatial.toFixed(2));
        write(last.readout,'v₂ = '+frame.v2.toFixed(3));
        write(mean,frame.c2>0&&frame.c2<.00005?frame.c2.toExponential(1):frame.c2.toFixed(4));
        write(measured,Math.sqrt(frame.c2).toFixed(3));
        control('time',Math.round(time)+'%');
        write(last.copy,!epsilon||!time?tr(
          'The angular distribution is circular. Particles are equally likely to emerge in any direction, so v₂ vanishes.',
          '粒子的方位角分布呈圆形。各个方向出射的粒子一样多，此时 v₂ 为零。'):tr(
          'If particles decouple now, more fly out along the initial short axis. Radius indicates yield. The dashed circle shows isotropic emission.',
          '若此刻冻结，沿初始短轴出射的粒子更多。半径表示各方向的粒子产额，虚线圆表示各向同性。'));
      }
      if(delta!==previous.delta){
        control('delta',delta+'°');
        const weight=pairTerm(rad*delta);
        write(one,(Math.abs(weight)<1e-9?0:weight).toFixed(3).replace('-','−'));
      }
      if(tick||delta!==previous.delta){
        const x=delta*280/180;
        set(g('.fl-cursor'),'transform',move(x,0));
        set(g('.fl-mark'),'cx',x);
        set(g('.fl-mark'),'cy',-500*harmonic(frame,delta*rad));
      }
      previous={epsilon,angle,time,delta,side:state.side};
    }

    function drag(view,change){
      const grip=view.querySelector('.flow-grip');
      let id;
      grip.addEventListener('touchstart',event=>{
        if(event.cancelable&&event.touches.length===1)event.preventDefault();
      },{passive:false});
      grip.addEventListener('pointerdown',event=>{
        if(event.button!==0||id!=null)return;
        id=event.pointerId;
        event.preventDefault();
        view.setPointerCapture(id);
        view.classList.add('is-dragging');
      });
      view.addEventListener('pointermove',event=>{
        if(event.pointerId!==id)return;
        const box=view.getBoundingClientRect();
        const a=Math.atan2(box.top+box.height/2-event.clientY,event.clientX-box.left-box.width/2);
        change(Math.round(a/rad));
        update();
      });
      view.addEventListener('lostpointercapture',()=>{
        id=undefined;
        view.classList.remove('is-dragging');
      });
    }
    drag(first.view,a=>{state.angle=(a+360)%360});
    drag(last.view,a=>{
      const offset=(a-state.angle-trackA+720)%360;
      state.side=offset<=180?1:-1;
      state.delta=Math.min(offset,360-offset);
    });
    angleInput.addEventListener('keydown',event=>{
      const a=state.angle;
      const targets={ArrowRight:a+1,ArrowUp:a+1,ArrowLeft:a-1,ArrowDown:a-1,Home:0,End:360,PageUp:a+15,PageDown:a-15};
      if(!Object.hasOwn(targets,event.key))return;
      event.preventDefault();
      event.stopPropagation();
      state.angle=clamp(targets[event.key],0,360);
      update();
    });

    // One deliberately triggered pass. Respect both the site's motion
    // switch and reduced motion, with direct stepping in either case.
    let raf=0,anchor;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const motion=()=>!reduced.matches&&!window.portalStage?.paused;
    function playLabel(){
      const icon=state.playing?'pause':motion()?'play':'arrow';
      const label=state.playing?tr('Pause','暂停'):!motion()?tr('Step','步进'):
        state.time===0||state.time===100?tr('Play expansion','播放演化'):tr('Resume','继续演化');
      play.replaceChildren(symbol(icon),el('span','',label));
    }
    function pause(){
      cancelAnimationFrame(raf);
      state.playing=false;
      playLabel();
    }
    function advance(now){
      if(!state.playing||signal.aborted)return;
      if(document.hidden||!motion()){pause();return}
      if(anchor==null)anchor=now-state.time*55;
      state.time=clamp((now-anchor)/55,0,100);
      update();
      if(state.time>=100)pause();else raf=requestAnimationFrame(advance);
    }
    function start(){
      if(state.time===100)state.time=0;
      if(!motion()){
        state.playing=false;
        state.time=Math.min(100,state.time+10);
      }else{
        state.playing=true;
        anchor=null;
        raf=requestAnimationFrame(advance);
      }
      playLabel();update();
    }
    play.addEventListener('click',()=>state.playing?pause():start());
    reset.addEventListener('click',()=>{
      Object.assign(state,defaults);
      pause();update();
    });
    document.addEventListener('motionchange',pause,{signal});
    reduced.addEventListener('change',pause,{signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal});
    const observer=new IntersectionObserver(entries=>{
      if(!entries[0].isIntersecting&&state.playing)pause();
    });
    observer.observe(figure);
    signal.addEventListener('abort',()=>{cancelAnimationFrame(raf);observer.disconnect()},{once:true});
    if(state.playing)start();else{playLabel();update()}
    return figure;
  };
})();
