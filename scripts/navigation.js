/* Progressive navigation for the main sections and compiled articles. The active fragment
   is the only one in the DOM. File links, reloads, new tabs and deep links
   use the HTML files directly, without a service worker or server rewrites. */
(() => {
  'use strict';
  window.installNavigation=({stage,locale,before,change})=>{
    if(!/^https?:$/.test(location.protocol))return url=>location.assign(url);
    const root=document.documentElement;
    const turns=window.portalTurns;
    const directory=new URL('.',location.href);
    const core=['index','research','notes','work','about','portal'].map(f=>f+'.html');
    const files=[...core,...['note','tags','series','studies','courses','interests','footprints'].map(f=>f+'.html'),
      ...window.portalContent.posts.map(p=>p.file).filter(Boolean)];
    const cache=new Map(),positions=new Map();
    let job=0;
    let last=new URL(location.href);
    const fileAt=url=>url.pathname.split('/').pop()||'index.html';
    const eligible=url=>new URL('.',url).href===directory.href&&files.includes(fileAt(url));
    function load(name){
      if(!cache.has(name)){
        const ready=fetch(new URL(name,directory),{credentials:'same-origin'}).then(async response=>{
          if(!response.ok||response.redirected)throw Error('Open the original link');
          const source=new DOMParser().parseFromString(await response.text(),'text/html');
          const fragment=source.querySelector('main > .pages,main > .intro');
          if(!fragment||source.documentElement.dataset.page!==turns.pageAt(name))throw Error('No matching page');
          return fragment;
        });
        cache.set(name,ready);
        ready.catch(()=>cache.delete(name));
      }
      return cache.get(name);
    }
    // On in-page navigation only the fragment is imported. The standalone
    // document also loads the same script when opened directly or offline.
    let flowReady;
    function ensureFlow(){
      if(window.mountEllipticFlow)return;
      if(!flowReady)flowReady=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=new URL('scripts/flow.js',directory);
        script.onload=()=>window.mountEllipticFlow?resolve():reject(Error('Figure unavailable'));
        script.onerror=reject;
        document.head.append(script);
      });
      return flowReady;
    }
    function warm(){
      if(navigator.connection?.saveData)return;
      for(const file of core)load(file).catch(()=>{});
    }
    if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:1200});
    else setTimeout(warm,420);
    const key=url=>[fileAt(url),...['p','filter','id','via','topic','term'].map(k=>url.searchParams.get(k)||'')].join('|');
    const tidy=url=>{
      const current=new URL(location.href);
      for(const [k,value] of [['cover',root.dataset.scene],['lang',locale.lang],['motion',stage.paused?'pause':'play']]){
        if(current.searchParams.has(k)||url.searchParams.has(k))url.searchParams.set(k,value);
      }
      return url;
    };
    if('scrollRestoration' in history)history.scrollRestoration='manual';
    const scrollTarget=()=>document.scrollingElement?.scrollTop||0;
    function remember(){
      positions.set(key(last),scrollTarget());
      if(positions.size>128)positions.delete(positions.keys().next().value);
    }
    window.addEventListener('pagehide',remember);
    document.addEventListener('filterchange',()=>{last=new URL(location.href);});
    async function navigate(href,pop=false,trigger=null){
      const dest=new URL(href,location.href);
      if(!eligible(dest)||!before()){
        if(pop)location.reload();else location.assign(href);
        return;
      }
      const serial=++job;
      turns.skip();
      remember();
      const previous=root.dataset.page;
      const next=turns.pageAt(dest);
      const returning=previous==='note'&&turns.parent(next)==='notes'&&trigger?.matches('.back-notes');
      const y=pop||returning?positions.get(key(dest))||0:0;
      if(!pop&&key(dest)===key(last)&&!dest.hash&&!location.hash){
        window.scrollTo({top:0,behavior:turns.canAnimate()?'smooth':'instant'});
        return;
      }
      let content;
      try { [content]=await Promise.all([load(fileAt(dest)),next==='research'&&ensureFlow()]); }
      catch { if(serial===job){if(pop)location.reload();else location.assign(dest);} return; }
      if(serial!==job)return;
      const node=document.importNode(content,true);
      const back=previous===next && next!=='note'?
        Number(dest.searchParams.get('p')||1)<Number(last.searchParams.get('p')||1):undefined;
      let applied=false;
      function swap(){
        if(serial!==job||applied)return;
        applied=true;
        try{
          if(pop)history.replaceState(history.state,'',tidy(dest));
          else history.pushState({site:true},'',dest);
          last=new URL(location.href);
          change(next,node);
          window.scrollTo({top:y,behavior:'instant'});
          if(dest.hash&&(!pop||!positions.has(key(dest))))scrollHash(dest);
          if(!trigger?.isConnected||!trigger.closest('.site-header')){
            document.querySelector('#main').focus({preventScroll:true});
          }
        } catch(error) {
          console.warn('Using standalone document',error);
          location.replace(dest);
        }
      }
      if(!document.startViewTransition||!turns.canAnimate()){
        swap();
        return;
      }
      turns.prepare(previous,next,back,next==='note'?dest:last);
      // Capture a single point twice. The browser interpolates its actual
      // endpoints even when the masthead reflows between the two documents.
      const point=trigger?.matches('#tagline .phrase')&&document.createElement('span');
      if(point){
        point.className='role-point';
        point.setAttribute('aria-hidden','true');
        trigger.append(point);
      }
      const transition=document.startViewTransition(()=>{
        if(serial!==job)return;
        root.classList.add('turn-in');
        swap();
        turns.connectTitle();
        if(point)document.querySelector('.main-nav a[aria-current="page"]')?.append(point);
      });
      turns.watch(transition,false);
      if(point)transition.finished.then(()=>point.remove(),()=>point.remove());
      transition.finished.catch(swap);
    }
    document.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
      const a=event.target.closest('a[data-local]');
      if(!a||a.hasAttribute('download')||a.target||!eligible(new URL(a.href))||!before())return;
      event.preventDefault();
      navigate(a.href,false,a);
    });
    function scrollHash(url,behavior='instant'){
      try{document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView({behavior});}catch{}
    }
    window.addEventListener('popstate',()=>{
      const dest=new URL(location.href);
      if((dest.hash||last.hash)&&key(last)===key(dest)){
        last=dest;
        if(dest.hash)scrollHash(dest,'auto');
        else window.scrollTo({top:positions.get(key(dest))||0,behavior:'instant'});
        return;
      }
      navigate(dest.href,true);
    });
    return navigate;
  };
})();
