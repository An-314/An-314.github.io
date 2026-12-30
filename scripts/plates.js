/* Running illustrations on index pages use the same interrupted arc as
   the four full-size studies. No canvas or animation loop is needed here. */
window.mountPlate=signal=>{
  'use strict';
  const bar=document.querySelector('.section-bar');
  if(!bar)return;
  const root=document.documentElement;
  const plate=document.createElement('div');
  plate.className='index-plate';
  plate.setAttribute('aria-hidden','true');
  bar.querySelector('h1').after(plate);
  const path=(d,props='')=>'<path d="'+d+'" '+props+'/>';
  const circle=(x,y,r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
  const range=(count,item)=>Array.from({length:count},(_,i)=>item(i)).join('');
  const wrap=(w,h,items)=>'<svg viewBox="0 0 '+w+' '+h+'" fill="none" xmlns="http://www.w3.org/2000/svg">'+items+'</svg>';

  function trace(){
    let ticks='M0 36H400', curve='',shadow='';
    for(let i=0;i<=40;i++){
      const x=i*10,y=i%5===0?6:2;
      ticks+='M'+x+' '+(36-y)+'v'+2*y;
    }
    for(let x=0;x<=400;x++){
      const s=(x-215)/107;
      const gain=26*Math.exp(-s*s*1.6);
      const y=36+gain*Math.sin(s*13.7)*Math.cos(s*3.19);
      const v=36+gain*.74*Math.sin(s*15.1+1.2);
      curve+=(x?'L':'M')+x+' '+y.toFixed(2);
      shadow+=(x?'L':'M')+x+' '+v.toFixed(2);
    }
    const registers=range(25,i=>{
      const x=i*5.45-59,y=17.1+12.6*Math.sin(6.7*i);
      const alpha=.12+.72*Math.pow(Math.cos(i*1.16),4);
      return '<rect x="'+x+'" y="'+y+'" width="5.52" height="'+(35-y*.84)+'" fill="'+(i<12?'#194afa':'#fb1537')+'" opacity="'+alpha.toFixed(2)+'"/>';
    });
    return wrap(400,72,
      '<g transform="translate(198,0)"><g class="plate-echo">'+registers+'</g></g>'+
      path(ticks,'stroke="currentColor" opacity=".52" stroke-width=".75"')+
      path(shadow,'stroke="currentColor" opacity=".59" stroke-dasharray="1.5 2"')+
      path(curve,'class="axis-wave" stroke="var(--accent)" stroke-width="1.86"')+
      '<g class="cursor">'+path('M9 -8A12 12 0 1 1 3 -11.62','stroke="var(--red)" stroke-width="1.45"')+
      '<g class="plate-point">'+circle(6.9,-10.2,2.9,'var(--red)')+'</g>'+circle(0,0,1.9,'var(--red)')+'</g>');
  }
  function strata(){
    const slope=(x,k)=>{
      const y=x-k*1.86;
      const peak=(cx,width)=>Math.exp(-(Math.abs((y-cx)/width)**1.27));
      const ridge=59*peak(145,45)+21*peak(206,23)+20*peak(93,46)+6*peak(60,18);
      const noise=2.13*Math.sin(y*.177+k*.16)+1.43*Math.sin(y*.49)+.61*Math.sin(y*1.11);
      return (96-(ridge+noise)*Math.pow(1.-k/20,1.16)-1).toFixed(2);
    };
    const mountains=range(21,j=>path(range(173,i=>(i?'L':'M')+(i*2)+' '+slope(i*2,j)),
      'stroke="currentColor" stroke-width="'+(j===0?1.7:.88)+'"'));
    return wrap(344,96,'<g class="survey">'+circle(171,45,40,'var(--signal)')+
      path('M202 19.7A40 40 0 1 1 181.6 6.45','stroke="currentColor" stroke-width="1.26"')+
      '<g class="plate-point">'+circle(192.75,11.45,5,'currentColor')+circle(192.75,11.45,3.45,'var(--signal)')+'</g></g>'+mountains);
  }
  function iris(){
    const filament=range(16,i=>{
      const dy=(i-7.5)*.713;
      return '<ellipse cx="226" cy="76" rx="'+(182+1.64*dy)+'" ry="'+(32+dy)+'" '+
        'transform="rotate('+(-12+.72*dy)+' 226 76)" stroke="'+(i%2?'#b7c5ff':'#5568ff')+'" '+
        'stroke-width="'+(i===7?1.42:.74)+'" opacity="'+(i===7?.8:.09+.16*Math.sin((i/16)*Math.PI))+'"/>';
    });
    return wrap(452,152,'<g class="corona">'+filament+
      '<g class="lamp plate-point">'+path('M336 36l27 -13M347 19l5 20','stroke="#b4ceff" stroke-width=".76"')+
      circle(349.5,29.5,4.25,'#fff')+'</g></g>');
  }
  function print(){
    const leaves=range(29,i=>{
      const s=i/28,theta=.89+4.55*s;
      const x=65+45*Math.cos(theta),y=48+25*Math.sin(theta);
      const angle=theta*57.296+36;
      return '<ellipse cx="'+x+'" cy="'+y+'" rx="22" ry="'+(4+8*Math.sin(s*3.14))+'" '+
        'transform="rotate('+angle+' '+x+' '+y+')" fill="'+(i===7||i===8?'var(--folio)':'var(--ink)')+'" '+
        'stroke="var(--paper)" stroke-width=".77"/>';
    });
    return wrap(136,97,'<g class="stitch">'+path('M93 27A45 25 0 0 1 93 69','stroke="currentColor" stroke-width="2"')+
      leaves+'<g class="plate-point">'+circle(110,48,8.7,'var(--ink)')+circle(110,48,7,'var(--folio)')+circle(110,48,1.7,'currentColor')+'</g></g>');
  }
  const renderers={trace,strata,print,nocturne:iris};
  let current='';
  function draw(){
    if(current===root.dataset.scene)return;
    current=root.dataset.scene;
    // All geometry above is authored locally. No user text goes into SVG.
    plate.innerHTML=renderers[current]();
    update(.537);
  }
  function update(pos){
    if(current==='trace'){
      const axis=plate.querySelector('.axis-wave');
      const pt=axis.getPointAtLength(pos*axis.getTotalLength());
      plate.querySelector('.cursor').style.transform='translate('+pt.x+'px,'+pt.y+'px)';
    }
    plate.style.setProperty('--scan-offset',((pos-.5)*126).toFixed(2)+'px');
    plate.style.setProperty('--tilt-offset',((pos-.5)*13).toFixed(2)+'deg');
  }
  function point(event){
    if(root.classList.contains('is-paused'))return;
    const row=event.target.closest('.entry,.work-item,.portal-target,.filters button,.record-link,.topic-index a,.rail a,.profile-links a,.atlas-place,.map-pin');
    if(!row)return;
    const list=[...row.parentElement.querySelectorAll('.entry,.work-item,.portal-target,.filters button,.record-link,.topic-index a,.rail a,.profile-links a,.atlas-place,.map-pin')];
    update(.14+.72*(list.indexOf(row)+.5)/list.length);
  }
  draw();
  document.addEventListener('scenechange',draw,{signal});
  for(const event of ['pointerover','focusin'])document.addEventListener(event,point,{passive:true,signal});
  document.addEventListener('motionchange',()=>{if(root.classList.contains('is-paused'))update(.537);},{signal});
};
