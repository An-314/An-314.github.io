// The text, formulas and illustrations are static HTML. These controls are
// progressive enhancements on top of each complete language version.
'use strict';
// The same accessible viewer handles article illustrations and the avatar.
// Resolve the current images and language when opened, including after a redraw.
window.createPhotoViewer=({el,t,signal})=>{
  const number=n=>String(n).padStart(2,'0');
  const reduce=()=>document.documentElement.classList.contains('is-paused')||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lightbox=el('dialog','lightbox');
  const controls=el('div','lightbar'), cap=el('span');
  const close=el('button','round dismiss','×');
  const full=el('button','photo-view'),frame=el('img');
  const prev=el('button','round','←'), next=el('button','round','→');
  for(const b of [prev,next,full,close])b.type='button';
  full.append(frame);controls.append(cap,prev,next,close);
  lightbox.append(controls,full);
  document.body.append(lightbox);
  let current=0,pics=[];
  function setImage(i){
    current=(i+pics.length)%pics.length;
    const img=pics[current];
    full.classList.remove('natural');full.setAttribute('aria-pressed','false');
    frame.src=img.currentSrc||img.src;frame.alt=img.alt;
    cap.textContent=(pics.length>1?number(current+1)+' / '+number(pics.length)+'   ':'')+(img.dataset.caption||img.alt);
    lightbox.setAttribute('aria-label',img.alt);
    if(!reduce())frame.animate([{opacity:.36,scale:'.985'},{opacity:1,scale:'1'}],{duration:235,easing:'ease-out'});
  }
  function switchZoom(){
    const zoom=full.classList.toggle('natural');full.setAttribute('aria-pressed',String(zoom));
    if(zoom){full.scrollLeft=(full.scrollWidth-full.clientWidth)/2;full.scrollTop=(full.scrollHeight-full.clientHeight)/2;}
  }
  full.addEventListener('click',switchZoom);
  close.addEventListener('click',()=>lightbox.close());
  prev.addEventListener('click',()=>setImage(current-1));next.addEventListener('click',()=>setImage(current+1));
  lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close();});
  lightbox.addEventListener('keydown',e=>{
    if(pics.length>1&&!full.classList.contains('natural')&&['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();setImage(current+(e.key==='ArrowRight'?1:-1));
    }
  });
  signal.addEventListener('abort',()=>lightbox.remove(),{once:true});
  lightbox.addEventListener('close',()=>{if(!lightbox.open){pics=[];frame.removeAttribute('src');}});
  return (pictures,index=0)=>{
    if(!pictures.length||lightbox.open||signal.aborted)return;
    pics=pictures;
    prev.hidden=next.hidden=pics.length<2;
    close.setAttribute('aria-label',t('closeImage'));full.setAttribute('aria-label',t('zoom'));
    prev.setAttribute('aria-label',t('prevPage'));next.setAttribute('aria-label',t('nextPage'));
    setImage(index);
    lightbox.showModal();
    close.focus({preventScroll:true});
  };
};

window.mountReader=({locale,content,t,local,el,symbol,$,$$,localLink,headline,signal})=>{
  const {posts}=content;
  const article=$('.article'), prose=$('.prose'), tools=$('.article-tools');
  const title=$('#read-title'), metadata=$('.read-category');
  const params=new URL(location.href).searchParams;
  const {groupList,slug,topicName}=window.portalTopics;
  const original=title.textContent;
  const privateCopy=article.dataset.private==='true';
  const buttons=[];
  const lang=(en,zh)=>locale.isZh?zh:en;
  const metaLinks=el('div','byline');
  const toc=el('details','toc');
  const top=el('summary'),tocNav=el('nav','toc-list');
  const headings=[...prose.querySelectorAll('h2,h3,h4,h5,h6')];
  toc.append(top,tocNav);
  tools.append(metaLinks);
  if(headings.length)tools.append(toc);
  // Keep chapter labels legible even when the heading contains a matrix.
  for(const heading of headings){
    const a=el('a','depth-'+heading.tagName.slice(1));
    a.href='#'+heading.id;
    const copy=heading.cloneNode(true);
    for(const eq of copy.querySelectorAll('.katex'))eq.replaceWith(eq.querySelector('annotation')?.textContent.replaceAll('\\times','×')||'…');
    a.textContent=copy.textContent;
    tocNav.append(a);
  }
  const wide=matchMedia('(min-width:82em)');
  const adapt=()=>{toc.open=wide.matches;};
  adapt();wide.addEventListener('change',adapt,{signal});
  tocNav.addEventListener('click',e=>{if(e.target.closest('a')&&!wide.matches)toc.open=false;});
  if(headings.length){
    let active=-1;
    function highlight(){
      const idx=Math.max(0,headings.findLastIndex(h=>h.getBoundingClientRect().top<innerHeight*.34));
      if(active===idx)return;
      tocNav.children[active]?.removeAttribute('aria-current');
      const current=tocNav.children[idx];
      current.setAttribute('aria-current','location');
      if(wide.matches&&toc.open){
        const a=current.getBoundingClientRect(), b=tocNav.getBoundingClientRect();
        if(a.top<b.top||a.bottom>b.bottom)tocNav.scrollTop+=a.top-b.top-24;
      }
      active=idx;
    }
    document.addEventListener('scroll',highlight,{signal,passive:true});
    requestAnimationFrame(highlight);
  }
  for(const block of prose.querySelectorAll('.code-figure')){
    const text=block.querySelector('code');
    const b=el('button','copy-code');b.type='button';
    block.querySelector('.code-bar').append(b);buttons.push(b);
    let timer;
    b.addEventListener('click',async()=>{
      clearTimeout(timer);
      try{
        await navigator.clipboard.writeText(text.textContent);
        b.textContent=t('copied');
      }catch{
        const range=document.createRange();range.selectNodeContents(text);
        const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
        b.textContent=t('selectCode');
      }
      timer=setTimeout(()=>{b.textContent=t('copyCode');},1800);
    });
  }
  const images=[...prose.querySelectorAll('img')];
  const slides=[...prose.querySelectorAll('.slides img')];
  const pics=privateCopy&&slides.length?slides:images;
  const openPhoto=pics.length?window.createPhotoViewer({el,t,signal}):null;
  images.forEach(img=>{
    const i=privateCopy?pics.findIndex(p=>p.src===img.src):pics.indexOf(img);
    if(i<0)return;
    img.tabIndex=0;img.setAttribute('role','button');
    const show=()=>openPhoto(pics,i);
    img.addEventListener('click',show);
    img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}});
  });
  // Expose over-wide equations, tables and examples to keyboard users too.
  function overflow(){
    for(const block of prose.querySelectorAll('pre,.table-frame,.katex-display,.inline-matrix')){
      if(block.scrollWidth>block.clientWidth+2)block.tabIndex=0;
      else block.removeAttribute('tabindex');
    }
  }
  for(const eq of prose.querySelectorAll('.katex:not(.katex-display .katex)')){
    if(eq.querySelector('annotation')?.textContent.includes('\\begin{bmatrix}'))eq.classList.add('inline-matrix');
  }
  const resize=new ResizeObserver(overflow);resize.observe(prose);
  signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
  document.fonts.ready.then(()=>{if(!signal.aborted)overflow();});
  if(location.hash&&!article.dataset.hydrated){
    const initial=location.hash;
    document.fonts.ready.then(()=>requestAnimationFrame(()=>{
      if(signal.aborted||location.hash!==initial)return;
      try{document.getElementById(decodeURIComponent(initial.slice(1)))?.scrollIntoView({behavior:'instant'});}catch{}
    }));
  }
  article.dataset.hydrated='true';
  return {render(post,categoryName){
    for(const button of buttons)button.textContent=t('copyCode');
    for(const img of images)img.setAttribute('aria-label',t('zoom')+' · '+img.alt);
    top.replaceChildren(el('span','',t('contents')),el('span','switch-glyph'));
    tocNav.setAttribute('aria-label',t('contents'));
    metaLinks.replaceChildren();
    const footer=$('.article-footer'),back=$('.back-notes');
    footer.hidden=true;
    if(privateCopy||!post){
      document.title=original+' · '+content.name;
      metadata.textContent=lang('Local archive','本地归档');
      metaLinks.append(el('span','','2023.10.07'));
      return;
    }
    const filter=params.get('filter'),via=params.get('via'),topic=params.get('topic');
    const group=['series','tags'].includes(via)&&post[via==='series'?'groups':'tags'].includes(topic);
    const filtered=filter&&post.category===filter;
    const list=group?groupList(posts,via,topic):filtered?posts.filter(p=>p.category===filter):posts;
    const view=group?{via,topic}:filtered?{filter}:{};
    const pageOf=p=>Math.floor(list.indexOf(p)/Math.max(1,Number(content.pageSize.notes)||8))+1;
    const paging=p=>pageOf(p)>1?{p:pageOf(p)}:{};
    if(group){
      localLink(back,via+'.html');
      back.querySelector('span').textContent=via==='series'?topicName(topic,locale.isZh):topic;
    }else{
      localLink(back,'notes.html',{...view,...paging(post)});
      back.querySelector('span').textContent=t('notes');
    }
    title.replaceChildren(headline(post,local(post).title));
    metadata.textContent=categoryName(post.category)+'  /  '+post.date.replaceAll('-','.');
    document.title=local(post).title+' · '+content.name;
    document.querySelector('meta[name=description]').content=local(post).summary;
    if($('#english-text')){
      const switchText=el('button','post-language',lang('中文原文','English translation'));
      switchText.type='button';switchText.lang=lang('zh-CN','en');
      switchText.addEventListener('click',()=>{
        $('.language').click();$('.post-language')?.focus({preventScroll:true});
      });
      metaLinks.append(switchText);
    }else metaLinks.append(el('span','post-language',t('original')));
    for(const tag of post.tags)metaLinks.append(localLink(el('a','tag-link','#'+tag),'tags.html#'+slug(tag)));
    if(!locale.isZh&&post.original!==post.en.title&&!$('#english-text')){
      const label=el('p','post-original',post.original);label.lang='zh-CN';
      metaLinks.prepend(label);
    }
    const end=el('div','reader-extras');
    const contents=el('details','fold');
    const tocLabel=el('summary','',lang('All posts','全部文章'));
    tocLabel.append(el('span','switch-glyph'));contents.append(tocLabel);
    for(const item of posts){
      const a=localLink(el('a','reader-link'),item.file);
      const stamp=el('time','',item.date.replaceAll('-','.'));stamp.dateTime=item.date;
      a.append(stamp,el('span','',local(item).title));
      if(item.id===post.id)a.setAttribute('aria-current','page');
      contents.append(a);
    }
    const extras=el('div','article-share');
    // A file or preview address cannot be shared. Use the established public
    // permalink and never pass the local path or query string to another site.
    const target='https://an-314.github.io/'+encodeURIComponent(post.legacy)+'/';
    const copy=el('button','',lang('Copy permalink','复制原链接'));
    copy.type='button';
    copy.addEventListener('click',async()=>{
      try{await navigator.clipboard.writeText(target);copy.textContent=t('copied');setTimeout(()=>{copy.textContent=lang('Copy permalink','复制原链接');},1600);}
      catch{
        const field=el('input');field.readOnly=true;field.value=target;field.setAttribute('aria-label',lang('Permalink','文章链接'));
        copy.replaceWith(field);field.focus();field.select();
      }
    });
    extras.append(copy);
    for(const [label,href] of [['Twitter','https://twitter.com/intent/tweet?'+new URLSearchParams({text:local(post).title,url:target})],['Facebook','https://www.facebook.com/sharer/sharer.php?'+new URLSearchParams({u:target})]]){
      const a=el('a','',label);
      a.href=href;a.target='_blank';a.rel='noopener noreferrer';
      a.setAttribute('aria-label',lang('Share on '+label,'分享到 '+label));
      extras.append(a);
    }
    end.append(extras,contents);footer.before(end);
    signal.addEventListener('abort',()=>end.remove(),{once:true});
    if(list.length>1){
      const target=list[(list.indexOf(post)+1)%list.length];
      const a=localLink($('.next-post'),target.file,{...view,...paging(target)});
      a.replaceChildren(document.createTextNode(local(target).title),symbol('arrow'));
      footer.hidden=false;
    }
  }};
};
