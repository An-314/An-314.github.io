/* Separate, bookmarkable documents. List state belongs to the address,
   never to a hidden section or a reader dialog. */
(() => {
  'use strict';
  window.mountArchive=({page,projects,locale,content,t,local,stage,el,symbol,$,$$,localLink,urlFor,openProject})=>{
    const html=document.documentElement;
    const {posts,covers}=content;
    const qs=()=>new URL(location.href).searchParams;
    const categories=['all',...new Set(posts.map(p=>p.category))];
    const category=()=>categories.includes(qs().get('filter'))?qs().get('filter'):'all';
    const pageSize=Math.max(1,Math.trunc(Number(content.pageSize?.[page==='studies'?'work':page])||8));
    const categoryName=key=>content.categories?.[key]?.[locale.lang]||t(key);
    const filterParams=key=>key==='all'?{}:{filter:key};
    const pageParams=n=>n>1?{p:String(n)}:{};
    const subset=()=>category()==='all'?posts:posts.filter(p=>p.category===category());
    const life=new AbortController();
    const {signal}=life;
    const context={page,projects,locale,content,t,local,stage,el,symbol,$,$$,localLink,urlFor,openProject,signal,headline};
    const collection=window.mountCollections(context);
    // Retain an untouched copy for each language. Rebuild only the active
    // reader when changing languages, preserving the paragraph in view.
    const compiled=page==='note'&&$('.article').dataset.id;
    const enTemplate=compiled&&$('#english-text')?.content.firstElementChild;
    const zhTemplate=enTemplate?$('.prose').cloneNode(true):null;
    let readingLife,reader,readAnchor;
    function mountText(){
      if(reader&&(!enTemplate||$('.prose').lang===(locale.isZh?'zh-CN':'en')))return;
      readingLife?.abort();
      if(enTemplate){
        $('.prose').replaceWith((locale.isZh?zhTemplate:enTemplate).cloneNode(true));
        $('.article-tools').replaceChildren();
      }
      readingLife=new AbortController();
      reader=window.mountReader({...context,signal:readingLife.signal});
    }
    const articleLink=(el,p,params)=>p.file?localLink(el,p.file,params):localLink(el,'note.html',{id:p.id,...params});
    let tab=null, savedPosition=0;
    function observe(target,fn){
      const observer=new ResizeObserver(fn);
      observer.observe(target);
      signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
    }

    function headline(post,title){
      const mark=el('span','story-title',title);
      if(post)mark.dataset.post=post.id;
      return mark;
    }

    function numberOfPages(list){return Math.max(1,Math.ceil(list.length/pageSize));}
    function pageIndex(list){
      return Math.max(1,Math.min(numberOfPages(list),Math.trunc(Number(qs().get('p'))||1)));
    }
    function pageLinks(list,params){
      const nav=$('.pagination');
      const total=numberOfPages(list), index=pageIndex(list);
      nav.replaceChildren();
      nav.hidden=total===1;
      if(nav.hidden)return;
      const link=(n,text,aria)=>{
        const a=localLink(el('a','',text),page+'.html',{...params,...pageParams(n)});
        a.setAttribute('aria-label',aria);
        if(n===index)a.setAttribute('aria-current','page');
        nav.append(a);
      };
      if(index>1)link(index-1,'←',t('prevPage'));
      const ordered=[1,index-1,index,index+1,total].filter(n=>n>0&&n<=total);
      let last=0;
      for(const n of new Set(ordered)){
        if(n-last>1)nav.append(el('span','','…'));
        link(n,String(n),t('page',n));
        last=n;
      }
      if(index<total)link(index+1,'→',t('nextPage'));
    }
    function tabPosition(){
      if(!tab)return;
      const active=$('.filters [aria-pressed="true"]');
      if(!active)return;
      // offsetWidth rounds each tab to whole pixels. Keep the fractional
      // widths and ignore press transforms when following the active tab.
      let dx=0;
      for(const button of tab.parentElement.querySelectorAll('button')){
        const width=parseFloat(getComputedStyle(button).width);
        if(button===active){
          tab.style.width=width+'px';
          tab.style.transform='translateX('+dx+'px)';
          break;
        }
        dx+=width;
      }
    }
    function setupFilters(){
      const filters=$('.filters');
      tab=el('span','filter-mark');
      tab.setAttribute('aria-hidden','true');
      filters.append(tab);
      for(const key of categories){
        const button=el('button');
        button.type='button';
        button.addEventListener('click',()=>{
          if(category()===key)return;
          const to=urlFor('notes.html',filterParams(key));
          try {history.pushState(null,'',to);}
          catch {location.assign(to);return;}
          document.dispatchEvent(new Event('filterchange'));
          listNotes(true);
        });
        filters.append(button);
      }
      observe(filters,tabPosition);
      document.addEventListener('scenechange',()=>requestAnimationFrame(()=>{if(!signal.aborted)tabPosition();}),{signal});
      if(location.protocol==='file:')window.addEventListener('popstate',()=>listNotes(false),{signal});
    }
    const arrivals={
      strata:[{clipPath:'polygon(0 0,14% 0,0 100%,0 100%)'},
        {clipPath:'polygon(0 0,114% 0,100% 100%,0 100%)'}],
      nocturne:[{opacity:.18,filter:'blur(2.5px)',transform:'translateY(6px)'},{opacity:1,filter:'none',transform:'none'}],
      print:[{opacity:0,transform:'translateY(8px) rotate(-1.45deg)'},{opacity:1,transform:'translateY(-1px) rotate(.24deg)',offset:.66},{opacity:1,transform:'none'}],
      trace:[{opacity:.1,clipPath:'inset(0 0 100%)'},{opacity:1,clipPath:'inset(0)'}]
    };
    function listNotes(animate){
      const selected=category();
      $$('.filters button').forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(selected===categories[i]));
        const label=categoryName(categories[i]);
        if(b.textContent!==label)b.textContent=label;
      });
      tabPosition();
      const list=subset(), index=pageIndex(list);
      const start=(index-1)*pageSize;
      const params={...filterParams(selected),...pageParams(index)};
      const journal=$('.journal');
      journal.style.counterReset='entries '+start;
      journal.replaceChildren();
      for(const p of list.slice(start,start+pageSize)){
        const a=articleLink(el('a','entry'),p,params);
        a.dataset.type=p.category;
        const title=el('strong');
        title.append(headline(p,local(p).title));
        const tag=el('span','tag',categoryName(p.category));
        if(p.date){const time=el('time','',p.date.replaceAll('-','.'));time.dateTime=p.date;tag.append(time);}
        a.append(tag,title,
          el('span','summary',local(p).summary),symbol('arrow'));
        journal.append(a);
        if(animate&&!stage.paused&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
          const theme=html.dataset.scene;
          const row=Math.min(5,journal.childElementCount-1);
          a.animate(arrivals[theme],{
            duration:{trace:125,print:293,nocturne:321,strata:285}[theme],
            delay:row*(theme==='trace'?16:21),fill:'backwards',
            easing:theme==='trace'?'steps(9,end)':'cubic-bezier(.22,.7,.26,1)'
          });
        }
      }
      if(!journal.childElementCount)journal.append(el('p','empty-results',t('noResult')));
      pageLinks(list,filterParams(selected));
    }

    function listProjects(){
      const gallery=$('.gallery');
      const start=(pageIndex(projects)-1)*pageSize;
      gallery.replaceChildren();
      projects.slice(start,start+pageSize).forEach(project=>{
        const {item:c,index,href}=project;
        const study=index>=0;
        const button=el(study?'button':'a','work-item');
        if(study){
          button.type='button';
          button.dataset.art=c.id;
        }else button.href=href;
        const frame=el('span','plate');
        frame.style.backgroundColor=c.tone||'var(--paper)';
        if(study||c.thumbnail){
          const img=el('img');
          img.alt='';
          img.src=study?'assets/art/'+c.id+'-card.webp':c.thumbnail;
          img.loading='lazy';
          img.decoding='async';
          frame.append(img);
        }else{
          frame.append(el('span','plain-title',local(c).name));
        }
        const action=el('span','round');
        action.append(symbol(study?'expand':'arrow'));
        frame.append(action);
        const text=el('span','work-copy');
        const title=local(c).name;
        text.append(el('strong','',title),el('i','',locale.isZh?c.en.name:''));
        if(study){
          button.setAttribute('aria-label',title+(locale.isZh?' '+c.en.name:'')+' · '+t('openArt'));
          stage.attachPreview(button,frame,index);
          button.addEventListener('click',()=>openProject(project,button));
        }
        button.append(frame,text);
        gallery.append(button);
      });
      if(!projects.length)gallery.append(el('p','empty-results',t('noResult')));
      pageLinks(projects,{});
    }

    function renderNote(){
      const post=posts.find(p=>p.id===window.portalTurns.postAt());
      if(compiled){mountText();reader.render(post,categoryName);return;}
      const title=post?local(post).title:t('missing');
      $('#read-title').replaceChildren(headline(post,title));
      const prose=$('.prose');
      prose.replaceChildren();
      document.title=title+' · '+content.name;
      $('.article-footer').hidden=true;
      if(!post){prose.append(el('p','',t('missingHelp')));return;}
      const filtered=subset();
      const list=filtered.includes(post)?filtered:posts;
      const filter=list===posts?{}:filterParams(category());
      const pageOf=p=>Math.floor(list.indexOf(p)/Math.max(1,Math.trunc(content.pageSize?.notes||8)))+1;
      localLink($('.back-notes'),'notes.html',{...filter,...pageParams(pageOf(post))});
      $('.read-category').textContent=categoryName(post.category)+(post.sample?'　/　'+t('sample'):'');
      for(const paragraph of local(post).body)prose.append(el('p','',paragraph));
      const cover=covers.findIndex(c=>c.id===post.cover);
      if(cover!==-1){
        const tryIt=el('button','try-it',t('try',local(covers[cover]).name));
        tryIt.type='button';
        tryIt.append(symbol('expand'));
        tryIt.addEventListener('click',()=>stage.immerse(cover,tryIt));
        prose.append(tryIt);
      }
      if(list.length>1){
        const next=list[(list.indexOf(post)+1)%list.length];
        const link=articleLink($('.next-post'),next,{...filter,...pageParams(pageOf(next))});
        link.replaceChildren(document.createTextNode(local(next).title),symbol('arrow'));
        $('.article-footer').hidden=false;
      }
      document.querySelector('meta[name=description]').content=local(post).summary;
    }
    if(page==='notes')setupFilters();
    if(page==='note'){
      document.addEventListener('beforelanguagechange',()=>{
        savedPosition=scrollY/Math.max(1,html.scrollHeight-innerHeight);
        readAnchor=null;
        if(!enTemplate||scrollY<110)return;
        const items=$$('.prose > *'), line=Math.min(180,innerHeight*.28);
        const anchor=items.findIndex(n=>n.getBoundingClientRect().bottom>line);
        if(anchor<0)return;
        const box=items[anchor].getBoundingClientRect();
        readAnchor={anchor,ratio:(line-box.top)/Math.max(1,box.height),line};
      },{signal});
      // The bead in the header serves as a reading position indicator.
      function progress(){
        const k=scrollY/Math.max(1,html.scrollHeight-innerHeight);
        html.style.setProperty('--position-angle',Math.min(1,Math.max(0,k))*360+'deg');
      }
      document.addEventListener('scroll',progress,{passive:true,signal});
      observe($('.article'),progress);
    }
    // All three lines are real text from the first layout pass. Only the ink
    // moves, so the WebGL artwork can reserve its final space immediately.
    const signature=page==='home'&&$('#tagline');
    const destinations=[['research','research'],['work','works'],['interests','interests']];
    function previewRole(line){
      $('.main-nav [data-preview]')?.removeAttribute('data-preview');
      if(!line)return;
      const tab=window.portalTurns.parent(line.dataset.role);
      $('.main-nav [data-t="'+(tab==='work'?'works':tab)+'"]')?.setAttribute('data-preview','');
    }
    function introduce(change=false){
      previewRole(null);
      const lines=local(content).tagline;
      const nodes=lines.map((copy,i)=>{
        const [route,label]=destinations[i];
        const line=localLink(el('a','phrase'),route+'.html');
        line.dataset.role=route;
        line.setAttribute('aria-label',copy+' '+t(label));
        const ink=el('span','phrase-ink',copy);
        const cue=symbol('arrow');
        cue.classList.add('role-cue');
        line.style.setProperty('--glyphs',Array.from(copy).length);
        line.append(ink,cue);
        if(!locale.isZh&&i<lines.length-1)line.append(' ');
        return line;
      });
      signature.replaceChildren(...nodes);
      if(!window.portalTurns.canAnimate()||stage.inArt)signature.removeAttribute('data-enter');
      else signature.dataset.enter=change?'theme':'page';
    }
    if(signature){
      // Preview the parent tab without moving aria-current away from Home.
      const highlight=e=>previewRole(e.target.closest('.phrase'));
      signature.addEventListener('pointerover',highlight,{signal});
      signature.addEventListener('pointerleave',()=>previewRole(signature.querySelector(':focus-visible')),{signal});
      signature.addEventListener('focusin',e=>{
        if(e.target.matches(':focus-visible'))signature.removeAttribute('data-enter');
        highlight(e);
      },{signal});
      signature.addEventListener('focusout',()=>previewRole(null),{signal});
      signal.addEventListener('abort',()=>previewRole(null),{once:true});
      signature.addEventListener('animationstart',event=>{
        if(event.target.matches('.phrase-ink'))event.target.parentElement.setAttribute('data-revealed','');
      },{signal});
      // Start only after the first frame has reached the compositor. A
      // slow terrain download must never prevent the poster from speaking.
      if(document.readyState!=='complete'&&window.portalTurns.canAnimate()){
        signature.setAttribute('data-wait','');
        const start=()=>{
          clearTimeout(fallback);
          if(!signal.aborted)signature.removeAttribute('data-wait');
        };
        const fallback=setTimeout(start,1100);
        Promise.all([stage.firstFrame,document.fonts.ready]).then(()=>{
          requestAnimationFrame(()=>requestAnimationFrame(start));
        });
      }
      document.addEventListener('scenechange',()=>introduce(true),{signal});
      document.addEventListener('motionchange',()=>{
        if(stage.paused)signature.removeAttribute('data-enter');
      },{signal});
      signature.addEventListener('animationend',event=>{
        if(event.target===signature.lastElementChild?.firstElementChild)
          signature.removeAttribute('data-enter');
      },{signal});
    }
    function translate(){
      const pageKey={home:'title',notes:'notes',work:'works',studies:'studies',courses:'courses',tags:'tags',series:'seriesIndex',about:'about',research:'research',interests:'interests',footprints:'footprints',portal:'portal'}[page];
      if(pageKey)document.title=content.name+' · '+t(pageKey);
      if(signature)introduce();
      if(page==='about'){
        const intro=local(content).bio;
        const at=intro.indexOf(locale.isZh?'我曾经':'Competing in');
        const paragraphs=at>0?[intro.slice(0,at).trim(),intro.slice(at)]:[intro];
        $('#bio').replaceChildren(...paragraphs.map(s=>el('p','',s)));
      }
      if(page==='notes')listNotes(false);
      if(page==='studies')listProjects();
      collection.render();
      if(page==='note')renderNote();
    }
    translate();
    return {destroy(){
      readingLife?.abort();
      life.abort();
      html.style.removeProperty('--position-angle');
    },translate(){
      translate();
      if(page==='note'){
        const text=readAnchor&&$$('.prose > *')[readAnchor.anchor];
        const box=text?.getBoundingClientRect();
        const top=box?scrollY+box.top+readAnchor.ratio*box.height-readAnchor.line:
          savedPosition*(html.scrollHeight-innerHeight);
        scrollTo({top:Math.max(0,top),behavior:'instant'});
      }
    }};
  };
})();
