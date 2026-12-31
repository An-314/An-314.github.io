(() => {
  'use strict';
  const $ = s=>document.querySelector(s);
  const $$ = s=>Array.from(document.querySelectorAll(s));
  const html=document.documentElement;
  const content=window.portalContent;
  const {name,posts,covers}=content;
  const locale=window.portalLanguage;
  const t=locale.text;
  const local=item=>item[locale.lang];
  const stage=window.portalStage;
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let page=html.dataset.page;
  const palette=$('#palette');
  const menu=$('.main-nav');
  const links=$$('.main-nav a');
  const search=$('#search');
  const query=$('#query');
  const results=$('.search-list');
  const svgNS='http://www.w3.org/2000/svg';

  function el(tag,cls='',txt=''){
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(txt)e.textContent=txt;
    return e;
  }
  function symbol(id) {
    const svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('class','icon');
    svg.setAttribute('aria-hidden','true');
    const use=document.createElementNS(svgNS,'use');
    use.setAttribute('href','#'+id);
    svg.append(use);
    return svg;
  }
  let archive, illustration;
  function mount(){
    page=html.dataset.page;
    const route=window.portalTurns.parent(page);
    const current=links.findIndex(a=>a.dataset.t===(route==='work'?'works':route));
    for(const link of links)link.removeAttribute('aria-current');
    links[current]?.setAttribute('aria-current','page');
    menu.style.setProperty('--offset',current*100+'%');
    for(const node of document.querySelectorAll('[data-name]'))node.textContent=name;
    archive=window.mountArchive({page,projects,locale,content,t,local,stage,el,symbol,$,$$,localLink,urlFor,openProject});
    illustration=new AbortController();
    window.mountPlate(illustration.signal);
  }

  // Carry explicit settings on local file links as different browsers do not
  // all share storage between file URLs. Keep normal web addresses short.
  const offline=location.protocol==='file:';
  function urlFor(file,params={}){
    const url=new URL(file,location.href);
    const source=new URL(location.href);
    for(const [key,value] of Object.entries(params)){
      if(value!=null&&value!=='')url.searchParams.set(key,value);
    }
    for(const [key,value] of [['cover',html.dataset.scene],['lang',locale.lang],['motion',stage.paused?'pause':'play']]){
      if(offline||source.searchParams.has(key))url.searchParams.set(key,value);
    }
    return url.href;
  }
  function syncLinks(){
    for(const a of $$('a[href]')){
      const target=a.getAttribute('href');
      if(!a.dataset.local&&!/^(?:index|work|note|notes|about|series|tags|research|interests|footprints|portal|courses|studies|read-[\w-]+)\.html(?:[?#]|$)/.test(target))continue;
      a.dataset.local ||= target;
      a.href=urlFor(a.dataset.local);
    }
  }
  function localLink(a,file,params={}){
    const search=new URLSearchParams(params).toString();
    a.dataset.local=file+(search?'?'+search:'');
    a.href=urlFor(a.dataset.local);
    return a;
  }

  const projects=content.projects.flatMap(p=>{
    if(p.study){
      const index=covers.findIndex(c=>c.id===p.study);
      return index<0?[]:[{item:covers[index],index}];
    }
    // Editorial records can point to external sites or additional local
    // pages. A study is the only project type that needs the WebGL viewer.
    if(typeof p.href!=='string'||!p.href.trim()||!p.en||!p.zh)return [];
    let dest;
    try{dest=new URL(p.href,location.href);}catch{return [];}
    if(!['http:','https:'].includes(dest.protocol)&&!(offline&&dest.protocol==='file:'))return [];
    return [{item:p,index:-1,href:dest.href}];
  });
  function openProject(project,trigger){
    if(project.index>=0)stage.immerse(project.index,trigger);
    else location.assign(project.href);
  }

  // Compatibility with the earlier /note.html?id=… reader.
  const oldPost=page==='note'&&!$('.article')?.dataset.id&&posts.find(p=>p.id===window.portalTurns.postAt());
  if(oldPost?.file){
    const url=new URL(oldPost.file,location.href);
    url.search=location.search;url.searchParams.delete('id');url.hash=location.hash;
    location.replace(url);return;
  }
  mount();

  let anchor=null;
  const closings=new WeakMap();
  function present(d,trigger) {
    if(closings.has(d)){
      clearTimeout(closings.get(d));
      closings.delete(d);
    }
    d.classList.remove('closing');
    anchor=trigger||document.activeElement;
    if(!d.open)d.showModal();
    stage.block(true);
  }
  function dismiss(d,after=null,instantly=false) {
    if(!d.open){after?.();return;}
    if(closings.has(d)) {
      if(!instantly)return;
      clearTimeout(closings.get(d));
    }
    const done=()=>{
      closings.delete(d);
      d.classList.remove('closing');
      d.close();
      stage.block(false);
      if(anchor?.isConnected)anchor.focus({preventScroll:true});
      anchor=null;
      after?.();
    };
    if(calm.matches||html.classList.contains('is-paused')||instantly)done();
    else{
      d.classList.add('closing');
      closings.set(d,setTimeout(done,175));
    }
  }

  // On internal pages the small arc in the header opens a visual theme
  // picker. The artwork fills the screen only when a study is requested.
  const choose=$('.open-palette');
  const sampler=el('div','theme-monitor');
  sampler.setAttribute('aria-hidden','true');
  const tray=$('.palette-options');
  tray.before(sampler);
  const options=covers.map((c,i)=>{
    const button=el('button','option');
    button.type='button';
    const image=el('img');
    image.alt='';
    image.width=330;
    image.height=196;
    image.loading='lazy';
    image.src='assets/art/'+c.id+'-card.webp';
    const caption=el('span','option-name');
    const plate=el('span','option-plate');
    const number=el('span','option-no',String(i+1).padStart(2,'0'));
    number.setAttribute('aria-hidden','true');
    const wave=symbol('sig-'+c.id);
    wave.setAttribute('class','sigil');
    plate.style.setProperty('--source','url("'+image.src+'")');
    plate.append(image);
    caption.append(el('strong'),symbol('orbit'));
    button.append(number,plate,wave,caption);
    const sample=image.cloneNode();
    sample.hidden=i!==0;
    sampler.append(sample);
    const highlight=()=>{
      for(const img of sampler.children)img.hidden=img!==sample;
      palette.style.setProperty('--lit',((i+.5)/covers.length*100)+'%');
    };
    button.addEventListener('focus',highlight);
    button.addEventListener('pointerenter',highlight);
    button.addEventListener('pointermove',e=>{
      if(html.dataset.scene!=='strata'||calm.matches||stage.paused||e.pointerType!=='mouse')return;
      const rect=plate.getBoundingClientRect();
      if(!rect.width)return;
      plate.style.setProperty('--scan-x',(e.clientX-rect.left)+'px');
      plate.style.setProperty('--scan-y',(e.clientY-rect.top)+'px');
    });
    button.addEventListener('click',()=>{
      const aperture=button.getBoundingClientRect();
      dismiss(palette,()=>stage.selectTheme(i,aperture),true);
    });
    tray.append(button);
    return button;
  });
  tray.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    const i=options.indexOf(e.target);
    if(i<0)return;
    const columns=getComputedStyle(tray).gridTemplateColumns.split(' ').length;
    const step=columns===2?2:1;
    const key={Home:0,End:options.length-1,ArrowLeft:i-1,ArrowRight:i+1,ArrowDown:i+step,ArrowUp:i-step}[e.key];
    if(!Number.isInteger(key))return;
    e.preventDefault();
    options[(key+options.length)%options.length].focus();
  });
  if(palette){
    choose.addEventListener('click',()=>{
      present(palette,choose);
      palette.querySelector('[aria-pressed=true]').focus();
    });
    $('.palette-motion').addEventListener('click',()=>stage.toggleMotion());
  }
  function paletteLabels(){
    if(!palette)return;
    options.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(html.dataset.scene===covers[i].id));
      b.querySelector('strong').textContent=local(covers[i]).name;
    });
    const text=t(stage.paused?'play':'pause');
    $('.palette-motion span').textContent=text;
    $('.palette-motion use').setAttribute('href',stage.paused?'#play':'#pause');
  }
  function updateChrome(){
    paletteLabels();
    syncLinks();
  }
  document.addEventListener('languagechange',()=>{
    archive.translate();
    updateChrome();
  });
  document.addEventListener('motionchange',updateChrome);
  document.addEventListener('scenechange',updateChrome);
  updateChrome();

  const navigate=window.installNavigation({
    stage, locale,
    before(){
      if(stage.inArt||document.querySelector('dialog[open]'))return false;
      return true;
    },
    change(next,fragment){
      archive.destroy();
      illustration.abort();
      $('.pages')?.remove();
      $('.intro')?.remove();
      html.dataset.page=next;
      const home=next==='home';
      $('#main').append(fragment);
      window.placePortalPage(home);
      locale.translate();
      mount();
      stage.setPage(home);
      updateChrome();
    }
  });

  // Cross-language search uses one record per item. Only a bounded set of
  // interactive rows is built on each pass, even for a large archive.
  const library=window.portalLibrary;
  const goPage=(file,params)=>()=>navigate(urlFor(file,params));
  const label=(en,zh)=>({en:{title:en},zh:{title:zh}});
  const pages=[
    ['about','About Ji’an Liu','关于刘骥安','AnZreww An-314 contact mail Twitter GitHub 邮箱'],
    ['about#friends','Friends','友链','友人 links '+library.friends.flat().join(' ')],
    ['research','Research','研究','CERN LHCb THU particle physics 粒子物理 高能物理 '+JSON.stringify(library.researchIntro)],
    ['research#elliptic-flow','Elliptic flow · Interactive model','椭圆流 · 交互示意图','v2 v₂ epsilon2 ε₂ eccentricity azimuthal anisotropy collective expansion two-particle correlations cumulant hydrodynamics 初态几何 偏心率 集体流 集体动力学演化 各向异性流 椭圆流 末态观测量 交互示意图 二粒子关联 累积量 赝快度'],
    ['research#conferences','Conferences','会议与交流','meetings '+JSON.stringify(library.meetings)],
    ['portal','Personal portal','个人入口','campus services 个人门户 清华 校园网'],
    ['portal#hedgedoc','HedgeDoc · Personal memos','HedgeDoc · 个人备忘录','doc.anzreww.top:8888 hedgedoc memo 备忘 个人门户 校园网'],
    ['portal#course-notes','Portal · Course notes','个人入口 · 课程笔记','notes.anzreww.top 校园网 清华'],
    ['about#stack','Tech stack','技术栈','programming skills 科研计算 编程 开发 系统 运维 排版 '+JSON.stringify(library.stack)],
    ['about#coursework','Coursework','所学课程','相关课程 学过的课 courses studies curriculum'],
    ['about#course-projects','A / A+ · Course projects','A / A+ · 课程项目','A+ A/A+ 课程项目 成绩 course grades'],
    ...library.coursework.map(g=>['about#'+g.id,g.en+' · Coursework',g.zh+' · 所学课程',JSON.stringify(g.subjects)]),
    ['about#english','English · CET-4 and CET-6','英语水平 · CET-4 与 CET-6','CET4 CET6 英语 四六级 四级 六级 语言能力 English '+library.languageExams.join(' ')],
    ['about#education','Education','教育经历','学历 '+JSON.stringify(library.study)],
    ['about#awards','Awards & scholarships','荣誉与奖励','honours honors 竞赛 奖学金 获奖 '+JSON.stringify([library.honors,library.awards])],
    ['about#community','Community service','社会工作','volunteer service 科协 支教 志愿 '+JSON.stringify(library.community)],
    ...library.places.map(p=>['footprints#'+p.id,p.en.place+' · '+p.en.role,p.zh.place+' · '+p.zh.role,
      [p.id,p.en.place.replace('’',"'"),p.en.region,p.zh.region,'地图 足迹 map travel'].join(' ')]),
    ['footprints','Footprints','足迹','travel atlas map places hometown home base photographs postcards trips 足迹地图 家乡 故乡 常驻地 旅行 城市 照片 见闻 明信片 '+JSON.stringify(library.journeys)],
    ['interests','Interests & hobbies','兴趣与爱好','mathematics physics science '+JSON.stringify(library.interests)],
    ['interests#arknights',library.arknights.en.title,library.arknights.zh.title,'off campus avatar 头像 课余 方舟世界观 '+JSON.stringify(library.arknights)],
    ['interests#classical',library.classical.en.title,library.classical.zh.title,'off campus 课余 music violin '+JSON.stringify(library.classical)],
    ['notes','All posts','全部文章','blog 文章 博客'],['series','Series','系列','分类'],['tags','Tags','标签','keywords'],
    ['work','Selected projects','精选项目','repositories GitHub 软件 项目'],
    ['work#notebook','Course notes · notes.anzreww.top','课程笔记 · notes.anzreww.top','campus network 清华 校园网 '+JSON.stringify(library.notebook)],
    ['courses','Course index','课程目录','course notes GitHub study 学期 课程笔记'],
    ['studies','Theme gallery','主题画廊','artwork visuals 交互实验 视觉主题 作品']
  ];
  const noteRecords=posts.map(p=>({item:p,kind:'note',key:['note notes 随笔 文章',p.keywords,p.category,
    ...[p.en,p.zh].flatMap(v=>[v.title,v.summary,...(v.body||[])])].join(' '),
    go:p.file?goPage(p.file):goPage('note.html',{id:p.id})}));
  const software=library.software.map(item=>({item,kind:item.demo?'tool':'repository',
    key:'work software 网站 项目 '+JSON.stringify(item),go:()=>window.open(item.demo||item.href,'_blank','noopener,noreferrer')}));
  const catalog=[
    ...noteRecords.slice(0,3),...software.slice(0,3),...noteRecords.slice(3),...software.slice(3),
    ...projects.map(project=>{
      const c=project.item;
      return {item:c,kind:'piece',key:['work artwork 作品',c.en.name,c.zh.name,c.keywords].join(' '),
        go:trigger=>openProject(project,trigger)};
    }),
    ...library.courses.map(c=>({item:label(c.en,c.zh),kind:'course',key:'course notes 课程 笔记 '+JSON.stringify(c),go:()=>window.open(c.href,'_blank','noopener,noreferrer')})),
    ...library.listening.map(item=>({item:label(item.en.composer+' · '+item.en.title,item.zh.composer+' · '+item.zh.title),
      kind:'music',key:'music classical 古典乐 古典音乐 '+JSON.stringify(item),go:goPage('interests.html#'+item.id)})),
    ...library.timeline.map(item=>({item,kind:'study',
      key:JSON.stringify(item)+(item.id==='waveforms'?' '+library.references.fsmp.title:'')+(item.id==='thesis'?' undergraduate thesis slides defense 本科 毕设 答辩 论文 幻灯片 PDF':''),
      go:goPage('research.html#'+item.id)})),
    ...pages.map(([file,en,zh,keywords])=>({item:label(en,zh),kind:'section',key:[en,zh,keywords].join(' '),go:goPage(file.replace(/^([^#]+)/,'$1.html'))}))
  ].map(row=>({...row,key:row.key.toLowerCase(),headline:[row.item.en.title||row.item.en.name,row.item.zh.title||row.item.zh.name].join(' ').toLowerCase()}));
  let cursor=-1;
  function markResult(i){
    cursor=i;
    for(const [n,item] of $$('.result').entries())item.classList.toggle('selected',n===i);
  }
  function renderResults(limit=24){
    const terms=query.value.trim().toLocaleLowerCase().split(/\s+/);
    const matches=catalog.filter(item=>{
      const cat=content.categories?.[item.item.category];
      const index=item.key+' '+(cat?cat.en.toLowerCase()+' '+cat.zh:(item.item.category?t(item.item.category).toLowerCase():''));
      return terms.every(t=>index.includes(t));
    });
    if(terms[0]){
      const score=row=>terms.reduce((s,k)=>s+(row.headline.includes(k)?1:0),0);
      matches.sort((a,b)=>score(b)-score(a));
    }
    results.replaceChildren();
    results.scrollTop=0;
    markResult(-1);
    $('.search-count').textContent=t(matches.length===1?'one':'count',matches.length);
    if(!matches.length) {
      const empty=el('p','empty-results',t('noResult'));
      const reset=el('button','',t('showAll'));
      reset.addEventListener('click',()=>{query.value='';renderResults();query.focus();});
      empty.append(reset);
      results.append(empty);
    }
    matches.slice(0,limit).forEach((item,i)=>{
      const row=el('button','result');
      const record=local(item.item);
      row.append(el('span','',t(item.kind)),document.createTextNode(record.title||record.name));
      if(locale.isZh&&record.name)row.append(el('i','',item.item.en.name));
      row.addEventListener('click',()=>{
        const previous=anchor;
        dismiss(search,()=>item.go(previous),true);
      });
      row.addEventListener('pointermove',()=>markResult(i));
      row.addEventListener('focus',()=>markResult(i));
      results.append(row);
    });
    if(matches.length>limit){
      const more=el('button','result more-results',t('showMore'));
      more.addEventListener('click',()=>{
        renderResults(limit+24);
        $$('.result')[limit]?.focus();
      });
      results.append(more);
    }
  }
  function openSearch(){
    if(search.open||palette?.open||stage.inArt)return;
    renderResults();
    present(search,$('.open-search'));
    query.focus();
    query.select();
  }
  $('.open-search').addEventListener('click',openSearch);
  query.addEventListener('input',()=>renderResults());
  $('.search-line').addEventListener('submit',e=>{
    e.preventDefault();
    $$('.result')[Math.max(0,cursor)]?.click();
  });
  search.addEventListener('keydown',e=>{
    if(e.isComposing||!['ArrowDown','ArrowUp'].includes(e.key))return;
    const list=$$('.result');
    if(!list.length)return;
    e.preventDefault();
    const dir=e.key==='ArrowDown'?1:-1;
    const index=cursor<0?(dir>0?0:list.length-1):(cursor+dir+list.length)%list.length;
    markResult(index);
    list[index].scrollIntoView({block:'nearest'});
    if(document.activeElement!==query)list[index].focus();
  });
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.isComposing||e.altKey||stage.inArt||search.open||palette?.open)return;
    const slash=e.key==='/'&&!e.ctrlKey&&!e.metaKey;
    const combo=(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k';
    if(document.querySelector('dialog[open]')||e.target.closest('textarea,input,[contenteditable=true]'))return;
    if(slash||combo||(!e.ctrlKey&&!e.metaKey&&e.key==='s')){e.preventDefault();openSearch();return;}
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    const tab=/^[1-6]$/.test(e.key)&&links[Number(e.key)-1];
    if(tab){e.preventDefault();navigate(tab.href);return;}
    if(['g','t'].includes(e.key)){
      e.preventDefault();
      window.open(library.contacts[e.key==='g'?0:1][1],'_blank','noopener,noreferrer');
    }
  });
  for(const d of [palette,search].filter(Boolean)){
    const close=()=>dismiss(d);
    d.addEventListener('cancel',e=>{e.preventDefault();close();});
    d.querySelector('.dismiss').addEventListener('click',close);
    let fromOutside=false;
    d.addEventListener('pointerdown',e=>{fromOutside=e.target===d;});
    d.addEventListener('click',e=>{if(fromOutside&&e.target===d)close();});
  }
})();
