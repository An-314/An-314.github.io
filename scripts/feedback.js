/* Short, local responses belong to the object that received the input.
   Pointer and keyboard presses share a treatment, respecting motion controls. */
(() => {
  'use strict';
  const root=document.documentElement;
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const controls='.main-nav a,.signature,.explore,.round,.swatch,.filters button,.wave-modes button,.terrain-modes button,.option,.palette-motion,.try-it,.pagination a,.back-notes,.next-post,.profile-links a,.entry,.work-item,.result,.record-link,.avatar-original,.portal-target,.copy-address,.mentor,.subject-list a,.portrait,.paper-link,.file-save,.demo-link,.campus-link,.index-link,.rail a,.topic-index a,.toc a,.contacts a,.copy-code,.connections a,footer a';
  const active=new WeakMap();
  function press(button,fromKey=false){
    if(!button||calm.matches||root.classList.contains('is-paused')||button.disabled)return;
    const old=active.get(button);
    old?.cancel();
    const scene=root.dataset.scene;
    const tab=button.closest('.main-nav');
    const large=button.matches('.option,.try-it,.back-notes,.next-post,.result');
    let frames,duration,easing;
    if(scene==='trace'){
      // A short key stroke followed by a brief separation of the two channels.
      const travel=tab?'0 1px':'0 2px';
      const fringe='brightness(1.12) drop-shadow(-2px 0 0 #1748ffbc) drop-shadow(2px 0 0 #ff1532b0)';
      frames=[
        {translate:travel,filter:'contrast(140%)'},
        {translate:travel,filter:fringe,offset:.42},
        {translate:'0 0',filter:'contrast(135%)',offset:.68},
        {translate:'0 0',filter:'none'}
      ];
      duration=212;
      easing='steps(6,end)';
    }else if(scene==='strata'){
      // The contact prints a diagonal strip of yellow across the control.
      frames=[{translate:'0 0'},{translate:tab?'1px -1px':'4px -2px',offset:.32},{translate:'0 0'}];
      duration=363;
      easing='cubic-bezier(.26,.68,.27,1)';
      addLight(button,'contact',duration);
    }else if(scene==='print'){
      // Simulate the page being pressed flat, then lifting off the stock.
      const sign=button.matches(':nth-child(even)')?1:-1;
      const angle=sign*(large||tab?2.1:6.2);
      frames=[
        {translate:'0 0',rotate:'0deg'},
        {translate:'2px 3px',rotate:angle+'deg',offset:.21},
        {translate:'-1px -2px',rotate:(-angle*.57)+'deg',offset:.6},
        {translate:'0 0',rotate:'0deg'}
      ];
      duration=357;
      easing='cubic-bezier(.28,.82,.25,1)';
    }else{
      // A pearl of light tracks the edge of the selected optic.
      frames=[{filter:'brightness(1)'},{filter:'brightness(1.7) drop-shadow(0 0 6px #788aff)',offset:.28},{filter:'brightness(1)'}];
      duration=545;
      easing='ease-out';
      addLight(button,'reflection',duration);
    }
    const motion=button.animate(frames,{duration,easing});
    active.set(button,motion);
    if(fromKey&&button.matches('.swatch'))motion.currentTime=duration*.14;
  }
  function addLight(button,kind,ms){
    if(!button.matches('.round,.swatch,.main-nav a,.filters button,.option,.terrain-modes button'))return;
    button.querySelector('.press-mark')?.remove();
    const mark=document.createElement('span');
    mark.ariaHidden='true';
    mark.className='press-mark '+kind;
    button.append(mark);
    const frames=kind==='contact'?
      [{backgroundPosition:'180% 0',opacity:0},{opacity:.9,offset:.26},{backgroundPosition:'-80% 0',opacity:0}]:
      [{rotate:'-92deg',opacity:.16},{opacity:1,offset:.26},{rotate:'174deg',opacity:0}];
    const animation=mark.animate(frames,{duration:ms,easing:'cubic-bezier(.23,.63,.28,1)'});
    animation.finished.then(()=>mark.remove(),()=>mark.remove());
  }
  // A snapshot blocks native hit testing even with pointer-events:none.
  // Drop it at pointer-down, then resolve the newly exposed control twice.
  // Only a genuine click that ends over the same target is handed on.
  // New chapters also contain file links, repository links and in-page jumps.
  const hitTarget='button:not(:disabled),a[data-local],.rail a[href],.profile-links a[href],.records a[href]';
  const at=e=>document.elementFromPoint(e.clientX,e.clientY);
  let interrupted=null;
  document.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    interrupted=null;
    let node=e.target;
    if(node===root&&e.isTrusted&&window.portalTurns.interrupt()){
      node=at(e);
      if(node?.closest('#art')){
        // Keep the original pointer id for capture, dragging and cancellation.
        node.dispatchEvent(new PointerEvent('pointerdown',e));
        return;
      }
      const target=node?.closest(hitTarget);
      if(!target||target.closest('[inert]'))return;
      interrupted={target,x:e.clientX,y:e.clientY,id:e.pointerId};
    }
    const button=node?.closest(controls);
    if(button?.matches('.software-row'))press(node.closest('a')?.querySelector('.icon'));
    else if(button?.matches('.entry,.work-item,.record-link'))press(button.querySelector('.icon'));
    else press(button);
  },true);
  document.addEventListener('pointercancel',()=>{interrupted=null;},true);
  document.addEventListener('pointermove',e=>{
    if(!interrupted||interrupted.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-interrupted.x,e.clientY-interrupted.y)>9)interrupted=null;
  },{capture:true,passive:true});
  document.addEventListener('click',e=>{
    const held=interrupted;
    interrupted=null;
    if(held&&e.isTrusted&&e.target===root&&e.button===0&&
       (!e.pointerId||e.pointerId===held.id)&&at(e)?.closest(hitTarget)===held.target){
      held.target.focus({preventScroll:true});
      held.target.dispatchEvent(new MouseEvent('click',e));
      e.preventDefault();
      return;
    }
    if(e.detail===0){
      const button=e.target.closest(controls);
      press(button?.matches('.entry,.work-item,.record-link')?button.querySelector('.icon'):button,true);
    }
  },true);
  document.addEventListener('scenechange',()=>{
    const picked=document.querySelector('.swatch[aria-pressed=true]');
    if(picked?.offsetWidth)press(picked);
  });
})();
