/* Read display preferences before CSS is applied, including for offline links. */
(() => {
  'use strict';
  const root=document.documentElement;
  const url=new URL(location.href);
  if(root.dataset.page==='home'){
    const old=url.hash.slice(1);
    const target={writing:'notes',research:'research',work:'work',about:'about',portal:'portal'}[old];
    const note=old.startsWith('read/') && old.length>5;
    if(typeof target==='string'||note){
      const next=new URL(note?'note.html':target+'.html',url);
      next.search=url.search;
      if(note)next.searchParams.set('id',old.slice(5));
      location.replace(next);
      return;
    }
  }
  function saved(key) { try{return localStorage.getItem('portal.'+key);}catch{return null;} }
  const valid=['trace','print','nocturne','strata'];
  const requested=url.searchParams.get('cover');
  const theme=valid.includes(requested)?requested:saved('cover');
  if(valid.includes(theme))root.dataset.scene=theme;
  root.lang=(url.searchParams.get('lang')||saved('lang'))==='zh'?'zh-CN':'en';
  const paused=matchMedia('(prefers-reduced-motion: reduce)').matches||
    (url.searchParams.get('motion')||saved('motion'))==='pause';
  root.classList.toggle('is-paused',paused);
  const order=['home','research','notes','work','about','portal'];
  function pageAt(href){
    const file=new URL(href||location.href,location.href).pathname.split('/').pop();
    if(/^read-[a-z0-9-]+\.html$/.test(file))return 'note';
    return file?file.replace(/\.html$/,'').replace(/^index$/,'home'):'home';
  }
  const parents={note:'notes',tags:'notes',series:'notes',courses:'work',studies:'home',interests:'about',footprints:'about'};
  const parent=page=>parents[page]||page;
  function postAt(href){
    const url=new URL(href||location.href,location.href);
    const slug=url.pathname.split('/').pop().match(/^read-([a-z0-9-]+)\.html$/);
    return slug?slug[1]:url.searchParams.get('id')||'';
  }
  function tabAt(key){return order.indexOf(parent(key));}
  let running=null;
  // Bind only the title shared by the current list and the story. A long
  // archive, unrelated search hit or off-screen title must never fly in.
  let story='';
  // Only carry visible artwork. Enlarging a snapshot of the tiny header
  // button from a scrolled page would turn it into a pixelated ring.
  function connectOptic(){
    document.querySelector('.iris-bridge')?.classList.remove('iris-bridge');
    if(!root.dataset.optic||!root.classList.contains('page-turn'))return;
    const home=root.dataset.page==='home';
    const node=document.querySelector(home?'#art':'.section-bar .index-plate');
    const r=node?.getBoundingClientRect();
    if(!r||!r.width||!r.height)return;
    const top=home?0:document.querySelector('.site-header')?.getBoundingClientRect().bottom||0;
    if(r.bottom-top>r.height*.54&&innerHeight-r.top>r.height*.54)node.classList.add('iris-bridge');
  }
  function connectTitle(){
    connectOptic();
    document.querySelector('.story-carry')?.classList.remove('story-carry');
    if(!story)return;
    const node=Array.from(document.querySelectorAll('.story-title')).find(n=>n.dataset.post===story);
    if(!node)return;
    const r=node.getBoundingClientRect();
    if(r.bottom>0&&r.top<innerHeight&&r.width)node.classList.add('story-carry');
  }
  function prepare(previous,next,reverse,article){
    const delta=tabAt(next)-tabAt(previous);
    const back=reverse??(delta<0||(!delta&&previous==='note'&&next==='notes'));
    root.dataset.direction=back?'back':'forward';
    root.style.setProperty('--tab-start',(-100*delta)+'%');
    root.classList.toggle('tab-change',delta!==0);
    const reading=(previous==='notes'&&next==='note')||(previous==='note'&&next==='notes');
    story=reading&&article?postAt(article):'';
    root.classList.toggle('reading-turn',!!story);
    const optical=root.dataset.scene==='nocturne'&&!story;
    if(optical)root.dataset.optic=previous==='home'?'leave':next==='home'?'return':'inside';
    else delete root.dataset.optic;
    if(!story&&!optical&&!document.querySelector('.turn-rule')){
      const rail=document.createElement('canvas');
      rail.width=rail.height=1;
      rail.className='turn-rule';
      rail.setAttribute('aria-hidden','true');
      document.body.append(rail);
    }
    root.classList.add('page-turn');
    connectTitle();
  }
  function watch(transition,enter){
    running=transition;
    if(enter)root.classList.add('turn-in');
    transition.ready.then(()=>{
      if(running!==transition||!root.classList.contains('turn-in')||
        root.classList.contains('reading-turn')||!canAnimate())return;
      window.paintPortalTurn?.(transition);
    },()=>{});
    const clean=()=>{
      if(running!==transition)return;
      running=null;
      root.classList.remove('page-turn','turn-in','tab-change','reading-turn');
      story='';
      connectTitle();
      document.querySelector('.turn-rule')?.remove();
      delete root.dataset.optic;
      root.style.removeProperty('--tab-start');
      delete root.dataset.direction;
    };
    transition.finished.then(clean,clean);
  }
  function canAnimate(){
    return !root.classList.contains('is-paused')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  // Native cross-document motion also works when opened as local files.
  addEventListener('pageswap',e=>{
    if(!e.viewTransition)return;
    if(!canAnimate()){
      e.viewTransition.ready.catch(()=>{});
      e.viewTransition.skipTransition();
      return;
    }
    const to=e.activation?.entry?.url;
    prepare(root.dataset.page,pageAt(to),undefined,root.dataset.page==='note'?location.href:to);
    watch(e.viewTransition,false);
  });
  addEventListener('pagereveal',e=>{
    if(!e.viewTransition)return;
    if(!canAnimate()){
      e.viewTransition.ready.catch(()=>{});
      e.viewTransition.skipTransition();
      return;
    }
    const from=window.navigation?.activation?.from?.url||document.referrer;
    prepare(pageAt(from),root.dataset.page,undefined,root.dataset.page==='note'?location.href:from);
    watch(e.viewTransition,true);
  });
  // Some engines redirect all pointer hits to <html> while snapshots are
  // displayed. Keep the handle available even without activeViewTransition.
  let extra=null;
  function track(transition){
    extra=transition;
    const clear=()=>{if(extra===transition)extra=null;};
    transition.finished.then(clear,clear);
  }
  function interrupt(){
    const live=document.activeViewTransition||extra||running;
    live?.skipTransition();
    return !!live;
  }
  window.portalTurns={pageAt,parent,postAt,prepare,connectTitle,watch,track,interrupt,canAnimate,skip(){running?.skipTransition();}};
})();
