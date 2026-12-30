/* A local, north-up relief map. Only mounting this page requests the
   numeric terrain. Pins, centres and rivers all use the same projection. */
(() => {
  'use strict';
  const {PI,cos,sin,atan,tan,asinh,sinh,min,max,round,floor,abs,sqrt}=Math;
  const rad=PI/180;
  const clamp=(v,a,b)=>min(b,max(a,v));
  const region={z:6,x:48,y:22,tiles:6};
  const tiles=2**region.z;
  const xAt=lon=>((lon+180)/360*tiles-region.x)/region.tiles;
  const yAt=lat=>((.5-asinh(tan(rad*lat))/(2*PI))*tiles-region.y)/region.tiles;
  const latitude=y=>atan(sinh(PI*(1-2*(region.y+y*region.tiles)/tiles)));
  const from64=str=>{
    const s=atob(str),bytes=new Uint8Array(s.length);
    for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
    return bytes;
  };
  // Lowland, plateau, light on a ridge, sea, rivers, reference lines.
  const ink={
    strata:   ['#e9e3d4','#a29e8e','#403e36','#b7c4ba','#567e79','#45423c'],
    nocturne: ['#11142b','#414774','#918ab8','#0b0d1c','#a1bcf8','#e4e7ff'],
    print:    ['#fcf2d9','#c3b598','#393328','#b6b4a8','#514a3f','#1d201d'],
    trace:    ['#0e0e0e','#454545','#adadad','#070707','#f0f0f0','#e7e7e7']
  };
  const blend=(a,b,f)=>a.map((v,i)=>round(v+(b[i]-v)*f));
  const rgb=hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16));
  function ramp(scene){
    const [a,b,c,sea]=ink[scene].map(rgb);
    return Array.from({length:256},(_,i)=>!i?sea:i<127?blend(a,b,i/127):blend(b,c,(i-127)/128));
  }

  let model,texture;
  function loadModel(){
    return model??=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='assets/atlas/relief.js';
      script.onload=()=>resolve(window.portalRelief);
      script.onerror=reject;document.head.append(script);
    }).then(async source=>{
      if(Object.keys(region).some(key=>region[key]!==source[key]))throw Error('Incompatible terrain grid');
      const rivers=new Path2D();
      for(const run of source.rivers){
        rivers.moveTo(xAt(run[0]),yAt(run[1]));
        for(let i=2;i<run.length;i+=2)rivers.lineTo(xAt(run[i]),yAt(run[i+1]));
      }
      let samples,n=source.size;
      try{
        const packed=new Blob([from64(source.field)]);
        samples=new Uint8Array(await new Response(packed.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
        if(samples.length!==n*n)throw Error('Unexpected height count');
      }catch{
        n=source.previewSize;samples=from64(source.preview);
      }
      // Light from the northwest. Recover metres before differencing so
      // the low plains remain quieter than the mountain chains.
      const height=Float32Array.from({length:256},(_,i)=>((i-1)/2.77)**2);
      const tone=new Uint8Array(n*n);
      let start=performance.now();
      for(let y=0;y<n;y++){
        const row=y*n,up=max(0,y-1)*n,down=min(n-1,y+1)*n;
        const gain=.00086*(n/1536)/cos(latitude(y/n));
        for(let x=0;x<n;x++){
          const i=row+x,v=samples[i];
          if(!v)continue;
          const dx=(height[samples[row+min(n-1,x+1)]]-height[samples[row+max(0,x-1)]])*gain;
          const dy=(height[samples[down+x]]-height[samples[up+x]])*gain;
          const light=(dx+dy)/sqrt(1+dx*dx+dy*dy);
          const grain=(((i*2713)^(row*173+x*1039))&15)-7;
          tone[i]=clamp(9+v*.56+light*119+grain*.44,1,255);
        }
        if(y%64===63&&performance.now()-start>11){
          await new Promise(resolve=>setTimeout(resolve,0));start=performance.now();
        }
      }
      return {rivers,n,tone};
    }).catch(error=>{model=null;throw error;});
  }

  // Keep at most one coloured layer. Panning and zooming just sample it.
  function landscape({n,tone},scene){
    if(texture?.scene===scene)return texture.layer;
    const layer=document.createElement('canvas');layer.width=layer.height=n;
    const g=layer.getContext('2d',{alpha:false});
    const field=g.createImageData(n,n);
    const palette=ramp(scene),pixels=field.data;
    for(let i=0;i<n*n;i++){
      const color=palette[tone[i]],k=i*4;
      pixels[k]=color[0];pixels[k+1]=color[1];pixels[k+2]=color[2];pixels[k+3]=255;
    }
    g.putImageData(field,0,0);
    texture={scene,layer};
    return layer;
  }

  window.mountAtlas=({area,meta,el,choose,local,signal,data,makeCard})=>{
    const {places}=data;
    meta.textContent=choose(places.length+(places.length===1?' place':' places'),places.length+' 座城市');
    const shell=el('section','atlas'),directory=el('div','place-index');
    const panel=el('div','travel-card');
    panel.id='place-card';
    panel.setAttribute('aria-live','polite');
    panel.setAttribute('aria-atomic','true');
    const byId=new Map(places.map(p=>[p.id,p]));
    const featured=places.find(p=>p.trip===data.journeys[0]?.id&&p.trip) || places.find(p=>p.trip) || places[0];
    shell.setAttribute('aria-label',choose('Places in my life','我的足迹'));
    const figure=el('figure','atlas-figure'),view=el('div','atlas-window');
    const canvas=el('canvas','terrain'),ctx=canvas.getContext('2d',{alpha:false});
    const controls=el('div','atlas-tools'),distance=el('span','atlas-scale'),north=el('span','atlas-north','N');
    const markers=el('div','map-pins');
    const help=el('span','sr',choose('Drag or use the arrow keys to pan. Use plus or minus to zoom, Home to see all places.','可拖动或按方向键平移，用加减键缩放，按 Home 键查看全图。'));
    help.id='map-help';
    const caption=el('figcaption','atlas-caption');
    const credit=el('a','','© Mapzen, OpenStreetMap, and others · Natural Earth · GeoNames');
    credit.href='assets/atlas/sources.txt';credit.target='_blank';credit.rel='noopener';
    credit.title=choose('Map data and licences','地图数据与许可');
    caption.append(el('span','',choose('City centres','城市中心点')),credit);
    canvas.setAttribute('aria-hidden','true');
    view.setAttribute('role','group');
    view.setAttribute('aria-label',choose('Relief map with city markers','城市足迹地形图'));
    view.setAttribute('aria-describedby',help.id);view.tabIndex=0;
    for(const item of [north,distance])item.setAttribute('aria-hidden','true');
    const buttons=new Map(),pins=new Map(),points=new Map();
    function tool(id,title,icon){
      const b=el('button','atlas-tool '+id);
      b.type='button';b.setAttribute('aria-label',title);b.title=title;b.dataset.tool=id;
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55"><path d="'+icon+'"/></svg>';
      controls.append(b);return b;
    }
    const plus=tool('zoom-in',choose('Zoom in','放大'),'M5 12h14M12 5v14');
    const minus=tool('zoom-out',choose('Zoom out','缩小'),'M5 12h14');
    const fit=tool('zoom-fit',choose('Show all places','查看全图'),'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6M9 12h6m-3-3v6');
    const event=new AbortController();
    const on=(node,type,fn,options={})=>node.addEventListener(type,fn,{...options,signal:event.signal});
    let W=0,H=0,dpr=1,field,frame=0,drag,selected='',zoom=1,x=.5,y=.5;
    let scale=0,base=0,stopped=false;
    const root=document.documentElement;
    const reduced=()=>!window.portalTurns.canAnimate();
    const home={x:xAt(108.35),y:yAt(37.47),zoom:1};
    for(const [i,place] of places.entries()){
      const copy=local(place),row=el('div','place-row'),b=el('button','atlas-place');
      b.type='button';b.dataset.place=place.id;
      const num=el('span','place-no',String(i+1).padStart(2,'0'));
      num.setAttribute('aria-hidden','true');
      const city=el('strong','place-name',copy.place),role=el('span','place-role',copy.role);
      b.setAttribute('aria-controls',panel.id);
      b.append(num,city,role);row.append(b);
      directory.append(row);
      const pin=el('button','map-pin');pin.type='button';pin.dataset.place=place.id;
      const target=el('span','map-bead');
      target.setAttribute('aria-hidden','true');
      pin.append(target,el('span','place-tag',copy.place));
      pin.setAttribute('aria-label',copy.place+' · '+copy.role);
      pin.setAttribute('aria-controls',panel.id);
      pin.title=copy.place+' · '+copy.role;
      markers.append(pin);
      const point={x:xAt(place.lon),y:yAt(place.lat),zoom:1.72};
      points.set(place.id,point);buttons.set(place.id,b);pins.set(place.id,pin);
      for(const node of [pin,b]){
        on(node,'click',()=>select(place.id===selected?'':place.id));
        const highlight=inside=>{for(const ref of [b,pin])ref.classList.toggle('linked',inside);};
        on(node,'pointerenter',()=>highlight(true));on(node,'pointerleave',()=>highlight(false));
        on(node,'focus',()=>highlight(true));on(node,'blur',()=>highlight(false));
      }
    }
    view.append(canvas,markers,controls,north,distance,help);
    const locator=el('div','atlas-locator');
    figure.append(view,caption);
    locator.append(figure,directory);
    shell.append(locator,panel);area.append(shell);

    function bounds(){
      scale=base*zoom;
      const u=W/scale*.5,v=H/scale*.5;
      x=clamp(x,u,1-u);y=clamp(y,v,1-v);
    }
    function paint(){
      if(!W||!H||stopped)return;
      bounds();
      const left=W/2-x*scale,top=H/2-y*scale;
      const scene=root.dataset.scene;
      for(const [id,pin] of pins){
        const p=points.get(id);
        const a=left+p.x*scale,b=top+p.y*scale;
        const hidden=a<12||b<13||a>W-12||b>H-12;
        pin.hidden=hidden;
        if(hidden)continue;
        // Keep labels on the same side while a pin travels towards the centre.
        const clearance=min(W*.39,99);
        pin.classList.toggle('to-left',a>W-clearance||(a>clearance&&p.x>home.x));
        pin.classList.toggle('below',b<46);
        pin.style.transform='translate('+a.toFixed(2)+'px,'+b.toFixed(2)+'px)';
      }
      plus.disabled=zoom>=3.499;minus.disabled=zoom<=1.001;
      view.classList.toggle('magnified',zoom>1.01);
      const km=cos(latitude(y))*40075.01669*region.tiles/tiles/scale;
      const length=[500,300,200,100,50,25,10,5,1].find(a=>a<km*min(103,W*.256))||1;
      distance.textContent=length+choose(' km',' 公里');
      distance.style.width=(length/km).toFixed(2)+'px';
      if(!field||!ctx)return;
      const colors=ink[scene];
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.drawImage(landscape(field,scene),left,top,scale,scale);
      ctx.save();ctx.translate(left,top);ctx.scale(scale,scale);
      ctx.lineWidth=(.63+.21*(zoom-1))/scale;ctx.strokeStyle=colors[4];
      ctx.globalAlpha=scene==='print'?.47:.53;
      ctx.lineJoin='round';ctx.stroke(field.rivers);ctx.restore();
      // Tick positions live in geographical coordinates, not CSS pixels.
      ctx.save();ctx.font='10px Plex,monospace';ctx.fillStyle=ctx.strokeStyle=colors[5];
      ctx.lineWidth=.62;ctx.beginPath();
      if(scene==='trace'||scene==='nocturne')ctx.setLineDash([2,4]);
      const increment=zoom>2.1?2.5:5;
      for(let lon=90;lon<=125;lon+=increment){
        const a=left+xAt(lon)*scale;
        if(a<17||a>W-20)continue;
        ctx.moveTo(a,0);ctx.lineTo(a,H);
        ctx.textAlign='center';ctx.globalAlpha=.72;
        if(a>60&&a<W-71&&W>465)ctx.fillText(lon+'°E',a,18);
      }
      for(let lat=20;lat<=50;lat+=increment){
        const b=top+yAt(lat)*scale;
        if(b<17||b>H-20)continue;
        ctx.moveTo(0,b);ctx.lineTo(W,b);
        ctx.textAlign='left';ctx.globalAlpha=.72;
        if(b>75&&b<H-56&&W>465)ctx.fillText(lat+'°N',10,b-5);
      }
      ctx.globalAlpha=scene==='trace'?.32:.21;ctx.stroke();ctx.restore();
    }

    function go(to,animate=true){
      cancelAnimationFrame(frame);
      if(!animate||reduced()){
        ({x,y,zoom}=to);paint();return;
      }
      const start=performance.now(),xx=x,yy=y,z=zoom;
      function step(now){
        if(stopped)return;
        const t=clamp((now-start)/460,0,1);
        const a=1-(1-t)**3.2;
        x=xx+(to.x-xx)*a;y=yy+(to.y-yy)*a;zoom=z+(to.zoom-z)*a;
        paint();
        if(t<1&&!reduced())frame=requestAnimationFrame(step);
        else if(t<1)go(to,false);
      }
      frame=requestAnimationFrame(step);
    }
    function pick(id,update){
      const city=byId.get(id)||places.find(place=>place.trip&&place.trip===id);
      selected=city?.id||'';
      const shown=city||featured;
      shell.id=selected||'travel-map';
      shell.toggleAttribute('data-spot',!!selected);
      for(const lists of [buttons,pins]){
        for(const [key,node] of lists){
          node.setAttribute('aria-pressed',String(key===selected));
          node.classList.toggle('featured',key===shown?.id);
        }
      }
      if(shown&&panel.dataset.city!==shown.id){
        const previous=!!panel.firstChild;
        panel.dataset.city=shown.id;
        const nextCard=makeCard(shown);
        if(previous&&!reduced())nextCard.classList.add('arriving');
        panel.replaceChildren(nextCard);
      }
      if(update){
        const next=new URL(location.href);next.hash=selected;
        try{
          history.replaceState(history.state,'',next.href);
          document.dispatchEvent(new Event('filterchange'));
        }catch{/* Some embedded file viewers disallow changing the URL. */}
      }
    }
    function select(id,update=true,animate=true){
      pick(id,update);go(points.get(selected)||home,animate);
    }
    function resize(){
      const w=view.clientWidth,h=view.clientHeight;
      if(!w||!h)return;
      W=w;H=h;dpr=min(window.devicePixelRatio||1,2);
      canvas.width=Math.ceil(W*dpr);canvas.height=Math.ceil(H*dpr);
      const span=W<480?.811:.733;
      base=max(W/span,H/.956);
      paint();
    }
    const observer=new ResizeObserver(resize);observer.observe(view);
    function zoomBy(f){go({x,y,zoom:clamp(zoom*f,1,3.5)});}
    on(plus,'click',()=>zoomBy(1.43));on(minus,'click',()=>zoomBy(1/1.43));
    on(fit,'click',()=>select(''));
    on(view,'keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      const q=min(W,H)*.195/scale;
      const moves={ArrowRight:[q,0],ArrowLeft:[-q,0],ArrowUp:[0,-q],ArrowDown:[0,q]};
      if(e.key==='+'||e.key==='=')zoomBy(1.43);
      else if(e.key==='-')zoomBy(1/1.43);
      else if(e.key==='Home'||e.key==='Escape')select('');
      else if(Object.hasOwn(moves,e.key)){
        const [u,v]=moves[e.key];go({x:x+u,y:y+v,zoom});
      }else return;
      e.preventDefault();
    });
    on(view,'pointerdown',e=>{
      if(e.target.closest('button')||e.button!==0||!e.isPrimary)return;
      cancelAnimationFrame(frame);
      view.setPointerCapture(e.pointerId);view.classList.add('grabbing');
      drag={id:e.pointerId,a:e.clientX,b:e.clientY,x,y};
    });
    on(view,'pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      x=drag.x-(e.clientX-drag.a)/scale;
      y=drag.y-(e.clientY-drag.b)/scale;
      cancelAnimationFrame(frame);frame=requestAnimationFrame(paint);
    });
    on(view,'lostpointercapture',()=>{drag=null;view.classList.remove('grabbing');});
    on(view,'dblclick',e=>{
      if(e.target.closest('button'))return;
      const r=canvas.getBoundingClientRect();
      go({x:x+(e.clientX-r.left-W/2)/scale,y:y+(e.clientY-r.top-H/2)/scale,zoom:min(zoom*1.48,3.5)});
    });
    on(document,'scenechange',paint);
    on(window,'hashchange',()=>select(location.hash.slice(1),false));
    select(location.hash.slice(1),false,false);resize();
    loadModel().then(source=>{
      if(stopped)return;
      field=source;paint();
      view.dataset.ready='true';view.dataset.grid=String(source.n);
    }).catch(()=>{
      if(stopped)return;
      view.dataset.ready='error';
      caption.prepend(el('span','map-warning',choose('Terrain unavailable','地形加载失败')));
    });
    function dispose(){
      stopped=true;cancelAnimationFrame(frame);
      event.abort();observer.disconnect();signal.removeEventListener('abort',dispose);
    }
    signal.addEventListener('abort',dispose,{once:true});
    return dispose;
  };
})();
