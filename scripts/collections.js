// Section indexes share navigation, labels, link handling and live theme state.
(() => {
  'use strict';
  const data=window.portalLibrary;
  const slug=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
  const pretty={Mathamatics:['Mathematics','数学'],DSA:['Data structures & algorithms','数据结构与算法'],Markup:['Markup','标记语言'],'Helloworld!':['Hello World!','Hello World!']};
  const topicName=(s,zh)=>pretty[s]?.[zh?1:0]||s;
  const sections={
    notes:[['notes','posts'],['series','seriesIndex'],['tags','tags']],
    work:[['work','works'],['courses','courses']],
    about:[['about','profile'],['interests','interests'],['footprints','footprints']]
  };
  const groupField=via=>via==='series'?'groups':'tags';
  const groupList=(posts,via,label)=>posts.filter(p=>p[groupField(via)]?.includes(label)).reverse();
  window.portalTopics={slug,topicName,groupList};
  // The plots share a fixed transverse frame. Only the density profile and
  // the polar yield rotate. All paths use local coordinates, not data files.
  const polar=(r,a)=>(r*Math.cos(a)).toFixed(2)+' '+(r*Math.sin(a)).toFixed(2);
  function flowDial(shape){
    let scale='',ticks='',profile='';
    for(let i=0;i<120;i++){
      const a=i*Math.PI/60;
      ticks+='M'+polar(i%10===0?99:i%5===0?103:106,a)+'L'+polar(109,a);
    }
    for(let i=-4;i<=4;i++){
      const x=i*21, y=Math.sqrt(104*104-x*x).toFixed(1);
      scale+='M'+x+' -'+y+'V'+y+'M-'+y+' '+x+'H'+y;
    }
    if(shape){
      // A fixed low-discrepancy Gaussian sample keeps the texture continuous
      // while the two principal widths change. The rings are isodensity lines.
      let cloud='';
      for(let i=0;i<1500;i++){
        const r=27*Math.sqrt(-2*Math.log(1-.989*(i+.5)/1500));
        cloud+='M'+polar(r,i*2.39996323)+'h.02';
      }
      let contours='';
      for(let i=1;i<=16;i++)contours+='<circle r="'+i*4.5+'"/>';
      profile='<g class="flow-density">'+
        '<circle class="flow-field" r="72" fill="url(#density-ink)"/>'+
        '<path class="flow-cloud" d="'+cloud+'"/><g class="flow-contours">'+contours+'</g>'+
        '<circle class="flow-edge" r="72"/></g>'+
        '<g class="flow-push"><path d="M-92 0h184M-84 -4l-8 4 8 4M84 -4l8 4-8 4"/></g>';
    }else{
      profile='<path class="flow-yield" fill="url(#yield-ink)"/><path class="flow-rays"/>'+
        '<circle class="flow-uniform" r="72"/><path class="flow-edge"/>'+
        '<path class="flow-axis"/>';
    }
    const id=shape?'density-ink':'yield-ink';
    return '<svg class="flow-dial" viewBox="-116 -116 232 232" fill="none" aria-hidden="true" focusable="false">'+
      '<defs><radialGradient id="'+id+'" r="50%"><stop class="flow-inner"/>'+
      '<stop class="flow-outer" offset="1"/></radialGradient></defs>'+
      '<path class="flow-grid" d="'+scale+'"/><circle class="flow-rim" r="109"/>'+
      '<path class="flow-ticks" d="'+ticks+'"/><path class="flow-cross" d="M-111 0H111M0 -111V111"/>'+
      '<g class="flow-plane">'+profile+
        '<circle class="flow-origin" r="2.1"/><g class="flow-handle">'+
        '<circle class="flow-halo" r="8"/><circle class="flow-bead" r="4.8"/>'+
        '<circle class="flow-grip" r="17" fill="transparent"/></g></g></svg>';
  }
  function plotFlow(graph,epsilon,v){
    const set=(selector,name,value)=>graph.querySelector(selector).setAttribute(name,value);
    // For a centred Gaussian, (σy² − σx²)/(σy² + σx²) = ε₂ in its principal frame.
    const x=Math.sqrt(1-epsilon),y=Math.sqrt(1+epsilon);
    set('.flow-density','transform','scale('+x+' '+y+')');
    set('.flow-shape .flow-handle','transform','translate('+(72*x)+' 0)');
    set('.flow-push','opacity',Math.min(1,epsilon*6));
    const peak=72*(1+2*v);
    set('.flow-angle .flow-handle','transform','translate('+peak+' 0)');
    set('.flow-axis','d',v?'M-'+peak+' 0H'+peak:'');
    // The polar radius (not the area) represents the normalized particle
    // yield. Sample azimuth uniformly to keep the spokes equally spaced.
    let outline='',rays='';
    for(let i=0;i<240;i++){
      const a=i*Math.PI/120;
      const r=72*(1+2*v*Math.cos(2*a));
      const end=polar(r,a);
      outline+=(i?'L':'M')+end;
      if(i%2===0)rays+='M'+polar(r*.22,a)+'L'+end;
    }
    set('.flow-yield','d',outline+'Z');
    set('.flow-rays','d',rays);
    set('.flow-angle .flow-edge','d',outline+'Z');
  }

  // Each mark is a single small line drawing. The cut in the arc follows the
  // same orientation as the signature in the header.
  const marks={
    scripst:'M13 8h18l5 5v26H13zM30 8v7h6M18 21h13m-13 5h8m-8 5h10',
    ratchet:'M10 15h28M8 32h28M20 7l-6 34M34 7l-6 34M11 24h28',
    dps:'M7 37h34M8 32l9-10 6 3L38 8M29 8h9v9M14 36v-4m8 4v-6m8 6V24m8 12V20'
  };
  function mark(name,el){
    const box=el('span','project-icon');
    box.setAttribute('aria-hidden','true');
    box.innerHTML='<svg viewBox="0 0 68 68" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path class="orb" d="M61 20a30 30 0 1 1-9-10"/><path class="glyph" transform="translate(10,10)" d="'+marks[name]+'"/></svg>';
    return box;
  }
  // Two drawings use a common open arc. The pen leaves a looped trace;
  // the sheets of a notebook pivot at the same registration point.
  function serviceMark(id,el){
    const pen=id==='hedgedoc';
    const art=el('span','service-mark '+(pen?'memo-mark':'book-mark'));
    art.setAttribute('aria-hidden','true');
    const paths=Array.from({length:10},(_,i)=>{
      const d=pen?'M16 58C22 24 115 16 110 44S36 97 16 58Z':'M39 81 24 36 77 12 99 61Z';
      const angle=pen?i*12-47:i*5.8-13;
      return '<path transform="rotate('+angle+' '+(pen?'64 52':'39 81')+')" d="'+d+'"/>';
    }).join('');
    art.innerHTML='<svg viewBox="0 0 136 112" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round">'+
      '<g class="leaves">'+paths+'</g><g class="pin" transform="translate('+(pen?'65 53':'39 81')+')">'+
      '<path d="M8 -5A9.5 9.5 0 1 1 4 -9" stroke-width="2"/><circle cx="0" cy="0" r="4.4" stroke="none" fill="currentColor"/></g></svg>';
    return art;
  }
  // Small architectural prints for the two homes. The pagoda and the
  // circular pavilion share the line weights and sky of the travel cards.
  function skyline(city){
    const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
    const pen=d=>'<path class="etch" d="'+d+'"/>';
    const cut=d=>'<path class="cut" d="'+d+'"/>';
    const wall=d=>'<path d="'+d+'"/>';
    const pagoda=city==='xian';
    const tower=pagoda?
      wall('M-7 100L0 57 7 100Z')+wall('M-16 111V100H16V111Z')+
      repeat(7,i=>{
        const w=42+i*7.6,top=108+i*40,h=40+(i===6?18:0);
        const ledge=w+13;
        return '<g transform="translate(0 '+top+')">'+
          wall('M-'+(w-4)+' 0H'+(w-4)+'L'+w+' '+h+'H-'+w+'Z')+
          wall('M-'+ledge+' 3L-'+(w-6)+' -5H'+(w-6)+'L'+ledge+' 3V9H-'+ledge+'Z')+
          pen('M-'+ledge+' 7H'+ledge+'M-'+w+' 12H'+w)+
          repeat(7,k=>pen('M'+((k-3)*(w-6)/3)+' 13v'+(h-15)))+
          cut('M-7 '+(h-2)+'V25a7 7 0 1 1 14 0V'+(h-2)+'Z')+
          pen('M-'+(w+2)+' '+(h-2)+'H'+(w+2))+'</g>';
      })+wall('M-109 405H109L147 452H-147Z'):
      '<circle cx="0" cy="72" r="9"/>'+wall('M-12 101L-5 77H5L12 101Z')+
      repeat(3,i=>{
        const w=131+42*i,top=[100,206,289][i],h=i===0?84:60;
        const r=i?(w-69):10;
        return '<g transform="translate(0 '+top+')">'+
          wall('M-'+r+' 0H'+r+'Q'+(w*.67)+' '+(h*.84)+' '+w+' '+h+'Q0 '+(h+23)+' -'+w+' '+h+'Q-'+(w*.67)+' '+(h*.84)+' -'+r+' 0Z')+
          wall('M-'+(w-27)+' '+h+'H'+(w-27)+'V'+(h+56)+'H-'+(w-27)+'Z')+
          repeat(17,j=>{const f=j/8-1;return pen('M'+(r*f)+' 2Q'+(w*.67*f)+' '+(h*.8)+' '+((w-7)*f)+' '+(h+9-8*f*f))})+
          pen('M-'+w+' '+h+'Q0 '+(h+23)+' '+w+' '+h+' M-'+(w-28)+' '+(h+14)+'Q0 '+(h+32)+' '+(w-28)+' '+(h+14))+
          repeat(13,k=>pen('M'+((k-6)*(w-31)/6)+' '+(h+15)+'v36'))+'</g>';
      })+wall('M-203 396H203L260 440H-260Z')+pen('M-208 403H208M-226 416H226M-247 430H247');
    const base=pagoda?
      repeat(29,k=>wall('M'+(k*38-30)+' 446v-22h24v22Z'))+
      wall('M-20 443H1020V534H-20Z')+pen('M-20 449H1020M-20 455H1020')+
      repeat(26,k=>cut('M'+(k*40-13)+' 470v12h6v-12Z')):
      wall('M-20 443H1020V540H-20Z')+repeat(29,k=>wall('M'+(k*38-31)+' 451v-26h5v26Z'))+
      wall('M-20 430H1020V434H-20Z')+pen('M-20 451H1020M-20 474H1020M-20 480H1020');
    return '<g class="city-ink"><g transform="translate('+(pagoda?338:397)+' 0)">'+tower+'</g>'+base+'</g>';
  }
  // An illustrated placeholder, not a photograph or a geographical model.
  // Each edition prints the same ridgelines with its own ink and sky.
  function travelPrint(el,city){
    const urban=city==='xian'||city==='beijing';
    const surface=el('span','travel-print');
    surface.setAttribute('aria-hidden','true');
    const {cos,sin}=Math;
    const layers=[];
    for(let i=0;i<6;i++){
      const points=[];
      for(let x=-20;x<=1020;x+=5){
        const t=x/1000,p=i*1.63;
        const ridge=sin(5.3*t+p)*46+sin(12.3*t-p)*21+sin(23.4*t+p)*9+cos(51.3*t+p)*4;
        const y=(urban?301+i*42+ridge*.59:193+i*66+ridge)+cos(127*t+i)*1.44;
        points.push(x+','+y.toFixed(1));
      }
      const d='M'+points.join(' ');
      const runs=Array.from({length:14},(_,n)=>
        '<path d="'+d+'" transform="translate(0 '+(3+n*4.3)+')"/>').join('');
      layers.push('<g class="fold-'+i+'"><path class="mass" d="'+d+'V610H-20Z"/>'+
        '<g class="rulings">'+runs+'</g></g>');
    }
    const stars=Array.from({length:82},(_,i)=>
      '<circle cx="'+(i*106.52%980+10).toFixed(1)+'" cy="'+(137+123*sin(i*43)).toFixed(1)+'" r="'+(.5+i%4*.31)+'"/>').join('');
    if(urban)layers.splice(4,0,skyline(city));
    surface.innerHTML='<svg viewBox="0 0 1000 560" xmlns="http://www.w3.org/2000/svg" focusable="false" fill="none">'+
      '<g class="sky-points">'+stars+'</g><g transform="translate(663 182)">'+
      '<circle class="travel-sun" r="105"/><g class="travel-orbit">'+
      '<path d="M116 -36A122 122 0 1 1 78 -94"/><circle cx="107" cy="-59" r="8"/></g></g>'+
      layers.join('')+'</svg>';
    return surface;
  }
  window.mountCollections=({page,content,locale,t,local,el,symbol,$,$$,localLink,headline,signal})=>{
    const {posts}=content;
    const choose=(en,zh)=>locale.isZh?zh:en;
    const text=(row,i=0)=>row[i+Number(locale.isZh)];
    const link=(label,file,params={},cls='')=>localLink(el('a',cls,label),file,params);
    const area=$('.records');
    const meta=$('#collection-meta');
    function external(label,url,cls=''){
      const a=el('a',cls,label);
      a.href=url;
      if(!url.startsWith('mailto:')){a.target='_blank';a.rel='noopener noreferrer';}
      return a;
    }
    function jump(label,href){
      const a=el('a','',label);a.href=href;
      return a;
    }
    function indexRail(){
      const rail=$('.rail');
      if(!rail)return;
      const sub=sections[window.portalTurns.parent(page)];
      rail.replaceChildren();
      if(page==='research'){
        const fields=[['current','Current','当前研究'],['thesis','Thesis','本科毕设'],['internship','Internship','实习'],['neutrinos','Neutrinos','中微子实验']];
        for(const [id,en,zh] of fields)rail.append(jump(choose(en,zh),'#'+id));
        return;
      }
      for(const [name,key] of sub){
        const a=link(t(key),name+'.html');
        if(page===name)a.setAttribute('aria-current','page');
        const n={notes:posts.length,courses:data.courses.length,
          tags:new Set(posts.flatMap(p=>p.tags||[])).size,series:new Set(posts.flatMap(p=>p.groups||[])).size}[name];
        if(n)a.append(el('sup','',String(n).padStart(2,'0')));
        rail.append(a);
      }
      if(page==='interests')rail.append(jump(t('hobbies'),'#off-campus'));
    }
    // Keep prose as plain text, linking only the named person or paper.
    function paragraph(copy,key){
      const p=el('p'),person=data.people[key],reference=person||data.references[key];
      const name=reference&&local(reference);
      const pos=name?copy.indexOf(name):-1;
      if(pos<0){p.textContent=copy;return p;}
      const a=external(name,person?local(person.href):reference.href,person?'mentor':'citation');
      a.title=person?choose(name+' · Faculty page',name+' · 个人主页'):reference.title;
      if(!person)a.setAttribute('aria-label',name+' · '+reference.title);
      p.append(copy.slice(0,pos),a,copy.slice(pos+name.length));
      return p;
    }
    function affiliation(id,label=false){
      const item=data.locations[id];
      const a=external('',item.href,'affiliation institution-'+id);
      a.setAttribute('aria-label',item.name);
      a.title=item.name;
      const img=el('img');
      img.alt=label?'':item.name;
      img.src='assets/institutions/'+item.src;
      img.width=item.w;img.height=item.h;img.decoding='async';
      if(label)a.append(el('span','affiliation-name',item.name));
      else img.fetchPriority='low';
      a.append(img);
      return a;
    }
    function coursework(){
      const section=el('section','profile-block coursework');
      section.id='coursework';
      const h=el('h2','',t('coursework'));
      const notes=link(choose('Course notes','课程笔记'),'courses.html',{},'index-link');
      notes.append(symbol('arrow'));
      const head=el('div','subject-head');
      const projects=el('aside','course-projects');
      projects.id='course-projects';
      const grade=choose('Course project graded A or A+','课程项目获得了 A 或 A+');
      const mark=el('sup','project-mark');
      mark.setAttribute('aria-hidden','true');
      projects.append(mark,el('span','',grade));
      const selected=new Set(data.courseProjects);
      head.append(h,notes,projects);
      section.append(head);
      const list=el('div','subject-groups');
      for(const group of data.coursework){
        const column=el('section','subject-group'),subjects=el('ul','subject-list');
        column.id=group.id;
        column.append(el('h3','',local(group)));
        for(const subject of group.subjects){
          const li=el('li'),title=text(subject),ref=subject[2];
          if(ref){
            // The linked notebook may focus on one topic in the course.
            const notebook=data.courses.find(row=>row.id===ref);
            const topic=notebook?local(notebook):title;
            const a=link(title,'courses.html#course-'+ref);
            a.title=choose('Course notes for '+topic,topic+' · 课程笔记');
            a.setAttribute('aria-label',title+' · '+(topic===title?t('courses'):a.title));
            li.append(a);
          }else li.textContent=title;
          if(selected.has(subject[1])){
            const indicator=el('sup','project-mark');
            indicator.title=grade;
            indicator.setAttribute('role','img');
            indicator.setAttribute('aria-label',grade);
            li.append(indicator);
          }
          subjects.append(li);
        }
        column.append(subjects);
        list.append(column);
      }
      section.append(list);return section;
    }
    function stack(){
      const section=el('section','profile-block tech-stack');
      section.id='stack';
      const heading=el('h2','',t('stack'));
      const content=el('div','stack-layout');
      const tools=el('dl','stack-list');
      for(const group of data.stack){
        const line=el('div'),terms=el('dd');
        const names=group.items.map(tool=>typeof tool==='string'?tool:local(tool));
        for(const [i,name] of names.entries()){
          if(i)terms.append(el('span','separator',' · '));
          terms.append(el('span','stack-item',name));
        }
        line.append(el('dt','',local(group)),terms);
        tools.append(line);
      }
      const aside=el('aside','ai-aside');
      const lead=el('span','ai-lead',choose('But now,','但是现在，'));
      const punch=el('strong','ai-punch');
      punch.lang='en';
      punch.append(el('span','','AI CAN '),el('span','','DO IT ALL!'));
      const tick=el('span','ai-underline');
      tick.setAttribute('aria-hidden','true');
      tick.innerHTML='<svg viewBox="0 0 160 23" fill="none" aria-hidden="true"><path pathLength="1" d="M4 13 Q66 0 156 5 Q102 6 60 18 Q91 11 135 12"/></svg>';
      aside.append(lead,punch,tick);
      content.append(tools,aside);
      section.append(heading,content);
      return section;
    }
    function about(){
      $('#identity').replaceChildren(document.createTextNode(choose('Ji’an Liu','刘骥安')),el('span','',choose('刘骥安','Ji’an Liu')));
      const nav=$('.profile-links'), contact=$('.contacts'), connected=$('.connections');
      for(const box of [nav,contact,connected])box.replaceChildren();
      for(const [label,href] of [[t('education'),'#education'],[t('coursework'),'#coursework'],[t('stack'),'#stack'],[t('honors'),'#awards'],[t('community'),'#community'],[t('interests'),'interests.html'],[t('footprints'),'footprints.html']]){
        const a=href.startsWith('#')?jump(label,href):link(label,href);
        a.append(symbol('arrow'));nav.append(a);
      }
      for(const [name,href] of data.contacts)contact.append(external(name==='Email'?choose('Email','邮箱'):name,href));
      const education=el('section','profile-block');
      education.id='education';
      education.append(el('h2','',t('education')));
      timelineList(education,data.study,'zhu');
      const exams=el('div','short-record language-exams');
      exams.id='english';
      exams.append(el('span','spec',choose('English','英语水平')),el('p','',data.languageExams.join(' · ')));
      education.append(exams);
      const awards=el('section','profile-block awards');
      awards.id='awards';
      awards.append(el('h2','',t('honors')));
      for(const [heading,rows] of [[choose('Scholarships','奖学金'),data.honors],[choose('Competitions','竞赛获奖'),data.awards]]){
        const group=el('section','award-group');
        group.append(el('h3','',heading));
        timelineList(group,rows);
        awards.append(group);
      }
      const community=el('section','profile-block community');
      community.id='community';
      community.append(el('h2','',t('community')));
      for(const entry of data.community){
        const row=el('div','short-record');
        const copy=local(entry),detail=el('div','community-role');
        detail.append(el('h3','',copy.title),el('p','',copy.copy));
        if(entry.trip){
          const a=link(t('footprints'),'footprints.html#'+entry.trip,{},'index-link');
          a.append(symbol('arrow'));detail.append(a);
        }
        row.append(el('span','spec',entry.date),detail);community.append(row);
      }
      area.append(education,coursework(),stack(),awards,community);
      const friends=el('div','friends');friends.id='friends';
      friends.append(el('h3','',t('friends')));
      for(const [name,href] of data.friends)friends.append(external(name,href));
      const other=el('div','friends');
      other.append(el('h3','',choose('Explore','更多')),link(t('software'),'work.html'),link(t('courses'),'courses.html'),link(t('posts'),'notes.html'),link(t('portal'),'portal.html'));
      connected.append(friends,other);
    }
    // Keep the campus service and the public course repositories separate.
    function notebook(compact=false){
      const entry=data.notebook, title=local(entry);
      const section=el('section',compact?'notebook compact':'notebook');
      section.id='notebook';
      const heading=el('div','notebook-title');
      const host=external(new URL(entry.href).hostname,entry.href,'campus-link');
      host.append(symbol('arrow'));
      heading.append(el('h2',compact?'sr':'',title.title),host);
      const info=el('div','notebook-info');
      const access=el('p','campus-access',title.access);
      info.append(access);
      if(!compact){
        const index=link(choose(data.courses.length+' courses on GitHub','查看 '+data.courses.length+' 门课程的 GitHub 目录'),'courses.html',{},'index-link');
        index.append(symbol('arrow'));
        info.append(index);
      }
      section.append(heading,info);
      return section;
    }
    // Render the campus bookmarks locally. No request to a restricted
    // service is made until a visitor follows its link.
    function portal(){
      meta.textContent=choose('Tsinghua University','清华大学');
      const notice=el('p','campus-notice');
      notice.append(symbol('campus'),t('campusOnly'));
      const list=el('div','services');
      const status=el('div','sr');status.setAttribute('role','status');
      status.setAttribute('aria-live','polite');
      for(const [i,service] of data.services.entries()){
        const entry=service.notebook?data.notebook:service;
        const {href}=entry,title=local(entry).title;
        const row=el('article','service');row.id=service.id;
        const open=external('',href,'portal-target');
        const art=serviceMark(service.id,el);
        const copy=el('div','service-text');
        copy.append(el('h2','',title),el('p','service-role',local(service).role));
        const address=el('span','service-host',new URL(href).host);
        const number=el('span','service-number',String(i+1).padStart(2,'0'));
        number.setAttribute('aria-hidden','true');
        open.append(number,art,copy,address,symbol('arrow'));
        const button=el('button','copy-address');
        button.type='button';
        const label=t('copyAddress')+' · '+title;
        button.setAttribute('aria-label',label);
        button.title=label;
        const tip=el('span','',t('copyAddress'));
        button.append(symbol('duplicate'),tip);
        let reset;
        button.addEventListener('click',async()=>{
          let ok=false;
          try{await navigator.clipboard.writeText(href);ok=true;}catch{
            // Some file readers disable the asynchronous clipboard API.
            const temp=el('textarea','sr');temp.value=href;temp.readOnly=true;
            document.body.append(temp);temp.focus({preventScroll:true});temp.select();
            try{ok=document.execCommand('copy');}catch{}
            temp.remove();button.focus({preventScroll:true});
          }
          if(!button.isConnected)return;
          clearTimeout(reset);
          if(!ok){
            const input=el('input','manual-address');input.type='text';input.readOnly=true;input.value=href;
            input.setAttribute('aria-label',title+' · '+t('selectCode'));
            row.querySelector('.manual-address')?.remove();
            row.append(input);input.focus({preventScroll:true});input.select();
            input.addEventListener('blur',()=>input.remove(),{once:true});
          }
          const result=ok?t('copied'):t('selectCode');
          status.textContent=title+' · '+result;
          tip.textContent=result;
          button.toggleAttribute('data-copied',ok);
          if(ok)button.firstElementChild.replaceWith(symbol('copied'));
          reset=setTimeout(()=>{
            if(!button.isConnected)return;
            button.removeAttribute('data-copied');
            button.firstElementChild.replaceWith(symbol('duplicate'));
            tip.textContent=t('copyAddress');status.textContent='';
          },2100);
        });
        row.append(open,button);list.append(row);
      }
      const related=link(choose('Course notes on GitHub','在 GitHub 上查看课程笔记'),'courses.html',{},'index-link');
      related.append(symbol('arrow'));
      const foot=el('p','public-notes');
      foot.append(el('span','',choose('Off campus?','不在校园网内？')),related);
      area.append(notice,list,foot,status);
    }
    function software(){
      const count=data.software.length, n=data.courses.length;
      meta.textContent=choose(n+' courses  /  '+count+' projects',n+' 门课  /  '+count+' 个项目');
      area.append(notebook());
      const lead=el('div','selection-heading');
      const all=external('',data.contacts[0][1]+'?tab=repositories','index-link');
      const label=choose('All repositories','全部仓库');
      all.setAttribute('aria-label',label+' · GitHub');
      all.append(el('span','long-label',label),el('span','small-label','GitHub'),symbol('arrow'));
      lead.append(el('h2','',choose('Selected projects','精选项目')),all);
      const list=el('div','project-list');
      data.software.forEach(item=>{
        const row=el('article','record-link software-row');
        row.id=item.icon;
        const label=el('div','record-name');
        label.append(el('h3','',local(item).title),el('p','spec',item.stack));
        const actions=el('div','project-actions');
        const repo=external('GitHub',item.href,'repo-link');
        repo.setAttribute('aria-label',local(item).title+' · GitHub');
        repo.append(symbol('arrow'));
        if(item.demo){
          const run=external(choose('Open calculator','打开计算器'),item.demo,'demo-link');
          run.append(symbol('arrow'));actions.append(run);
        }
        actions.append(repo);
        row.append(mark(item.icon,el),label,el('p','record-description',local(item).summary),actions);
        list.append(row);
      });
      area.append(lead,list);
    }
    function courses(){
      meta.textContent='AnZrew’s Notes';
      area.append(notebook(true));
      const terms=[...new Set(data.courses.map(c=>c.term))];
      for(const term of terms){
        const [year,id]=term.split('-'),syllabus=el('section','term'),side=el('div','term-heading');
        const season=t(id==='2'?'autumn':'spring');
        const heading=el('h2','',year+' ');
        heading.append(el('span','',season));
        side.append(heading);
        if(term==='2026-2')side.append(el('small','in-progress',t('progress')));
        const table=el('div','course-list');
        for(const c of data.courses.filter(c=>c.term===term)){
          const a=external('',c.href,'record-link course');
          a.id='course-'+c.id;
          const teacher=el('span','instructor',c.teacher);
          teacher.lang='zh-CN';
          const title=el('strong','',local(c));
          a.append(title,teacher,symbol('arrow'));
          table.append(a);
        }
        syllabus.id='term-'+term;
        syllabus.append(side,table);
        area.append(syllabus);
      }
    }
    function topics(){
      const field=groupField(page), box=el('div','topics'),nav=el('nav','topic-index'),groups=el('div','topic-groups');
      const labels=[...new Set(posts.flatMap(p=>p[field]||[]))].sort((a,b)=>a.localeCompare(b,'en'));
      nav.setAttribute('aria-label',t(page==='tags'?'tags':'seriesIndex'));
      meta.textContent=choose('Browse by '+(page==='tags'?'tag':'series'),page==='tags'?'按标签浏览':'按系列浏览');
      for(const label of labels){
        const entries=groupList(posts,page,label), group=el('section','term topic-group');
        const name=page==='series'?topicName(label,locale.isZh):label;
        group.id=slug(label);
        const anchor=el('a','',name);anchor.href='#'+group.id;
        anchor.append(el('sup','',String(entries.length)));
        nav.append(anchor);
        const heading=el('h2','',name);
        group.append(heading);
        for(const p of entries){
          const a=link('',p.file,{via:page,topic:label},'record-link topic-post');
          const time=el('time','',p.date.replaceAll('-','.'));time.dateTime=p.date;
          const strong=el('strong');strong.append(headline(p,local(p).title));
          a.append(time,strong,symbol('arrow'));group.append(a);
        }
        groups.append(group);
      }
      box.append(nav,groups);area.append(box);
    }
    function timelineList(dest,rows,person){
      rows.forEach(row=>{
        const div=el('div','short-record');
        const when=row[0]==='High school'?choose('High school','高中阶段'):row[0];
        const copy=text(row,1),p=paragraph(copy,person);
        if(row[0]==='High school'){
          const at=copy.search(/[（(]/);
          if(at>0)p.replaceChildren(copy.slice(0,at),el('em','award-aside',copy.slice(at)));
        }
        div.append(el('span','spec',when),p);
        dest.append(div);
      });
    }
    function documents(){
      const box=el('div','documents');
      for(const file of data.documents){
        const base='assets/research/'+file.file, name=local(file).title;
        const unit=el('div','paper-unit');
        const open=external('',base+'.pdf','paper-link');
        open.type='application/pdf';
        open.hreflang='zh-CN';
        open.title=choose('Open '+name.toLowerCase()+' in Chinese (PDF)','打开'+name+'（PDF）');
        const preview=el('img','paper-thumb');
        preview.src=base+'.png';
        preview.width=file.file.endsWith('_slide')?480:340;
        preview.height=file.file.endsWith('_slide')?270:480;
        preview.alt='';
        preview.loading='lazy';
        const copy=el('span','paper-copy');
        const pages=file.pages+choose(' pages',' 页');
        copy.append(el('strong','',name),el('small','',pages+' · '+(file.bytes/1e6).toFixed(1)+' MB'));
        const openLabel=el('span','paper-format','PDF');
        if(!locale.isZh)openLabel.append(el('span','file-lang','· ZH'));
        openLabel.append(symbol('arrow'));
        open.append(preview,copy,openLabel);
        unit.append(open);
        box.append(unit);
        // Local files are already on disk. Chrome ignores the download attribute
        // on file:// and can otherwise replace the current research page.
        if(location.protocol==='file:')continue;
        const save=el('a','file-save',choose('Download','下载'));
        save.href=base+'.pdf';save.download=file.file+'.pdf';
        save.setAttribute('aria-label',choose('Download '+name+' (PDF)','下载'+name+'（PDF）'));
        unit.append(save);
      }
      return box;
    }
    // Keep the reader's experiment intact when translating the page.
    const initialFlow={epsilon:.40,angle:20,flipped:false};
    const flow={...initialFlow,expanded:false};
    let dialTop;
    if(page==='research')document.addEventListener('beforelanguagechange',()=>{
      const box=$('.flow-graph')?.getBoundingClientRect();
      const middle=(innerHeight+$('.site-header').getBoundingClientRect().bottom)/2;
      if(box&&box.top<middle&&box.bottom>middle)dialTop=box.top;
    },{signal});
    function ellipticFlow(){
      const figure=el('figure','flow-figure');
      figure.id='elliptic-flow';
      figure.setAttribute('aria-labelledby','flow-title');
      const caption=el('figcaption','flow-head');
      const title=el('h3','',choose('Elliptic flow','椭圆流'));
      title.id='flow-title';
      const reset=el('button','flow-reset',choose('Reset','复位'));
      reset.type='button';
      reset.prepend(symbol('restore'));
      caption.append(title,reset,el('span','flow-model',choose('Model · Drag a dot to rotate','简化模型 · 拖动圆点旋转')));
      const controls=el('div','flow-controls');
      function control(key,name,max,step){
        const row=el('div','flow-control');
        const input=el('input');
        input.type='range';input.id='flow-'+key;input.min='0';input.max=max;input.step=step;
        const label=el('label','',name);
        label.htmlFor=input.id;
        const value=el('span','flow-value');
        value.setAttribute('aria-hidden','true');
        row.append(label,value,input);
        controls.append(row);
        input.addEventListener('input',()=>{
          flow[key]=input.valueAsNumber;
          update();
        });
        return {input,value};
      }
      const eccentricity=control('epsilon',choose('Eccentricity ε₂','初态偏心率 ε₂'),.6,.01);
      const orientation=control('angle',choose('Axis angle Ψ₂','短轴方向 Ψ₂'),180,1);
      const graph=el('div','flow-graph');
      const shape=el('div','flow-shape'),angle=el('div','flow-angle');
      shape.innerHTML=flowDial(true);
      angle.innerHTML=flowDial(false);
      const start=el('span','flow-key',choose('Initial shape','初态几何'));
      const end=el('span','flow-key',choose('Emission angles','粒子出射方向'));
      const eps=el('span','flow-readout'),v2=el('span','flow-readout');
      shape.append(start,eps);angle.append(end,v2);
      graph.append(shape,symbol('arrow'),angle);
      const reason=el('div','flow-explanation');
      const result=el('output','flow-result');
      result.setAttribute('for','flow-epsilon flow-angle');
      const more=el('details','flow-details');
      more.open=flow.expanded;
      more.addEventListener('toggle',()=>{if(more.isConnected)flow.expanded=more.open;});
      more.append(el('summary','',choose('How to read the plots','如何读图')));
      more.append(el('div','',choose(
        'Look along the beam. The left plot shows a Gaussian density in the transverse plane. Its widths along the short and long axes are σ₁ and σ₂. Rotating the axes by 180° gives the same shape. On the right, the radius gives the particle yield at each angle relative to the dashed circle, which shows uniform emission.',
        '沿束流方向看，左图是横平面上呈高斯分布的初态密度，沿短轴和长轴的标准差分别为 σ₁ 和 σ₂。转过 180° 后，两条轴与原来重合。右图的虚线圆代表各向同性发射，实线半径与虚线半径之比，就是该方向的粒子产额相对于平均值的倍数。')));
      const equations=el('div','flow-equations');
      equations.lang='en';
      equations.append(el('span','','ε₂ = (σ₂² − σ₁²) / (σ₂² + σ₁²)'),el('span','','v₂ = 0.25 ε₂'),el('span','','dN/dφ ∝ 1 + 2v₂ cos[2(φ − Ψ₂)]'));
      const note=el('div','',choose(
        'This example keeps only the second harmonic and assumes a linear response. I chose 0.25 for illustration. The plots contain no LHCb measurements.',
        '这里只保留二阶谐波，假设椭圆流与初态偏心率成正比。系数 0.25 是为演示选取的，图中没有使用 LHCb 的测量数据。'));
      more.append(equations,note,external(choose('Further reading on hydrodynamic response','延伸阅读 · 流体力学响应'),'https://arxiv.org/abs/1511.03896','flow-reference'));
      reason.append(result,more);
      figure.append(caption,graph,controls,reason);

      const planes=graph.querySelectorAll('.flow-plane');
      let plotted;
      function update(){
        const {epsilon,angle}=flow;
        for(const [control,n,text] of [[eccentricity,epsilon,epsilon.toFixed(2)],[orientation,angle,angle+'°']]){
          control.input.value=n;
          control.input.style.setProperty('--fill',n/control.input.max*100+'%');
          control.input.setAttribute('aria-valuetext',text);
          control.value.textContent=text;
        }
        // Ψ₂ is periodic in π, but the handle must follow a full turn.
        const bearing=angle+(flow.flipped?180:0);
        for(const plane of planes)plane.setAttribute('transform','rotate('+(-bearing)+')');
        if(epsilon===plotted)return;
        plotted=epsilon;
        const v=.25*epsilon;
        const ratio=((1+2*v)/(1-2*v)).toFixed(2);
        eps.textContent='ε₂ = '+epsilon.toFixed(2);
        v2.textContent='v₂ = '+v.toFixed(4).replace(/0$/,'');
        const message=epsilon?choose(
          'Pressure falls more steeply along the short axis, so the fluid expands faster that way. In this model the particle yield along the short axis is '+ratio+' times that along the long axis.',
          '沿短轴方向，压强下降得更快，流体膨胀也更快。模型中，沿短轴方向的粒子产额是沿长轴方向的 '+ratio+' 倍。'):choose(
          'With a circular initial shape, this model gives the same particle yield in every direction. Rotating the axes leaves the circle unchanged.',
          '初态为圆形时，模型中各方向的粒子产额相同。此时旋转坐标轴，分布也不会改变。');
        if(result.textContent!==message)result.textContent=message;
        plotFlow(graph,epsilon,v);
      }
      reset.addEventListener('click',()=>{Object.assign(flow,initialFlow);update();});
      // The two handles track the same unoriented axis (period π). Capturing
      // on the fixed dial avoids losing a drag when the moving point crosses 0.
      for(const dial of graph.querySelectorAll('.flow-dial')){
        const grip=dial.querySelector('.flow-grip');
        // Some touch browsers resolve pan gestures at the SVG viewport,
        // ignoring touch-action on its individual circles. Only claim the dot.
        grip.addEventListener('touchstart',e=>{
          if(e.cancelable&&e.touches.length===1)e.preventDefault();
        },{passive:false});
        grip.addEventListener('pointerdown',e=>{
          if(e.button||!e.isPrimary)return;
          dial.setPointerCapture(e.pointerId);
        });
        dial.addEventListener('pointermove',e=>{
          if(!dial.hasPointerCapture(e.pointerId))return;
          const r=dial.getBoundingClientRect();
          const dx=e.clientX-r.left-r.width/2,dy=r.top+r.height/2-e.clientY;
          if(Math.hypot(dx,dy)<8)return;
          const degrees=(Math.round(Math.atan2(dy,dx)*180/Math.PI)+360)%360;
          flow.flipped=degrees>180;
          flow.angle=flow.flipped?degrees-180:degrees;
          update();
        });
      }
      update();
      return figure;
    }
    function research(){
      meta.classList.add('institutions');
      const slash=el('span','institution-separator','/');
      const dot=el('span','institution-separator',' · ');
      meta.replaceChildren(affiliation('cern',true),slash,affiliation('lhcb',true),dot,affiliation('thu',true));
      const intro=el('div','research-intro');
      const overview=local(data.researchIntro);
      intro.append(el('p','lead',overview.lead),el('p','',overview.text));
      area.append(intro);
      const timeline=el('div','timeline');
      const references={current:'zhu',neutrinos:'xu',waveforms:'fsmp'};
      const entry=(id,sub=false)=>{
        const i=data.timeline.findIndex(item=>item.id===id);
        const item=data.timeline[i],copy=local(item);
        const row=el('section','research-row'+(sub?' subproject':''));
        row.id=id;
        const label=el('div','research-date');
        // The original numerical fragments still work in saved links.
        label.id='study-'+(i+1);
        const date=el('div','spec');
        const kind={current:choose('Current research','当前研究'),thesis:choose('Undergraduate thesis','本科毕业论文'),internship:choose('Internship','实习经历')};
        const line=el('div','date-line');
        const overview=id==='neutrinos';
        if(overview)line.append(el('h2','research-kind',copy.title));
        else if(kind[id])line.append(el('strong','research-kind',kind[id]));
        line.append(el('span','',item.date));
        if(id==='internship')line.append(affiliation('ihep'));
        if(overview){
          const experiments=el('span','experiment-marks');
          experiments.append(affiliation('juno'),affiliation('jinping'));
          line.append(el('span','experiment-names',item.stack),experiments);
        }
        date.append(line);
        label.append(date);
        const body=el('div','study-text');
        if(!overview)body.append(el(sub?'h3':'h2','',copy.title),el('p','spec',item.stack));
        body.append(paragraph(copy.summary,references[id]));
        if(copy.detail)body.append(el('p','',copy.detail));
        if(id==='thesis')body.append(documents());
        row.append(label,body);
        if(id==='current')row.append(ellipticFlow());
        return row;
      };
      const group=el('section','neutrino-group');
      const header=entry('neutrinos');
      // One heading in the date column introduces both projects.
      group.append(header,entry('gamma',true),entry('waveforms',true));
      group.setAttribute('aria-labelledby','neutrino-title');
      header.querySelector('h2').id='neutrino-title';
      timeline.append(entry('current'),entry('thesis'),entry('internship'),group);
      const meetings=el('section','brief');
      meetings.id='conferences';
      meetings.append(el('h2','',t('meetings')));
      timelineList(meetings,data.meetings);
      area.append(timeline,meetings);
    }
    const openAvatar=page==='interests'&&window.createPhotoViewer({el,t,signal});
    function footprints(){
      disposeAtlas=window.mountAtlas({area,meta,el,choose,local,signal,data,makeCard});
    }
    function makeCard(place){
      const city=local(place);
      const trip=data.journeys.find(row=>row.id===place.trip);
      const copy=trip?local(trip):city;
      const coords=place.lat.toFixed(2)+'° N  '+place.lon.toFixed(2)+'° E';
      const article=el('article','journey');
      const info=el('div','journey-info');
      const post=el('button','postcard');
      post.type='button';post.setAttribute('aria-pressed','false');
      const sheet=el('span','post-sheet');
      const front=el('span','post-face post-front'),back=el('span','post-face post-back');
      const caption=el('span','post-caption');
      const toBack=choose('Read the back','翻到背面'),toFront=choose('See the front','翻回正面');
      const position=el('p','spec',coords);position.lang='en';
      info.append(position,el('h2','',city.place),el('p','journey-title',copy.title||city.role));
      if(trip?.photo){
        const img=el('img','trip-photo');img.alt=copy.alt;img.src=trip.photo;img.loading='lazy';
        front.append(img);
      }else{
        front.append(travelPrint(el,place.id));
        if(trip)front.append(el('span','photo-slot',choose('Photograph to come','照片待补')));
      }
      const stamp=el('span','post-stamp');
      stamp.setAttribute('aria-hidden','true');
      stamp.innerHTML='<svg viewBox="0 0 80 80" fill="none"><use href="#mark"/></svg>';
      const address=el('span','post-address');
      address.append(stamp,el('span','post-city',city.place),el('span','',copy.region));
      if(trip)address.append(el('span','',trip.date));
      const writing=el('span','post-writing');
      if(trip)writing.textContent=copy.story||choose('Field notes to come','旅行见闻待写');
      else{
        const other=el('span','local-name',choose(place.zh.place,place.en.place));
        other.lang=choose('zh-CN','en');
        writing.classList.add('city-letter');
        writing.append(other,el('span','',city.role));
      }
      back.append(writing,address);
      back.setAttribute('aria-hidden','true');
      sheet.append(front,back);
      const direction=el('span','post-action',toBack);
      const label=place.en.place.toUpperCase()+' / '+(trip?.date||place.en.region.toUpperCase());
      caption.append(el('span','post-label',label),direction);
      post.append(sheet,caption);
      post.addEventListener('click',()=>{
        const showBack=post.getAttribute('aria-pressed')!=='true';
        post.setAttribute('aria-pressed',String(showBack));
        front.setAttribute('aria-hidden',String(showBack));
        back.setAttribute('aria-hidden',String(!showBack));
        direction.textContent=showBack?toFront:toBack;
      });
      article.append(info,post);return article;
    }
    function interests(){
      meta.textContent=choose('Science, games & music','科学、游戏与音乐');
      area.append(el('h2','sr',choose('Fields of interest','感兴趣的学科')));
      for(const row of data.interests){
        const card=el('section','interest'),copy=el('div');
        if(text(row,2))copy.append(el('p','quote',text(row,2)));
        copy.append(el('p','',text(row,4)));
        card.append(el('h3','',text(row)),copy);area.append(card);
      }
      area.append(el('p','aside-note','i use arch btw.'));
      const off=el('section','off-campus');
      off.id='off-campus';
      off.append(el('h2','hobby-title',t('hobbies')));
      const story=el('section','ark-story'),a=local(data.arknights);
      story.id='arknights';
      const art=el('figure','ark-figure');
      const original=external('',data.avatar,'avatar-original');
      const image=el('img');
      image.width=1254;image.height=1254;
      image.alt=t('avatarAlt');image.dataset.caption=a.quote;
      image.loading='lazy';image.decoding='async';image.src=data.avatar;
      const caption=el('span','avatar-caption',choose('My avatar','我的头像'));
      caption.append(symbol('arrow'));
      original.append(image,caption);
      original.setAttribute('aria-label',choose('My avatar · open the full image','我的头像 · 查看原图'));
      if(typeof HTMLDialogElement!=='undefined'&&HTMLDialogElement.prototype.showModal){
        original.setAttribute('aria-haspopup','dialog');
        original.addEventListener('click',e=>{
          if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
          e.preventDefault();
          openAvatar([image]);
        });
      }
      art.append(original,el('figcaption','avatar-story',a.caption));
      const words=el('div','ark-prose');
      const quote=el('blockquote','ark-quote');
      quote.append(el('strong','',a.quote));
      words.append(el('h3','',a.title),el('p','',a.paragraphs[0]),quote);
      for(const line of a.paragraphs.slice(1))words.append(el('p','',line));
      story.append(art,words);
      const concert=el('section','classical'),music=local(data.classical);
      concert.id='classical';
      const intro=el('div','listening-intro');
      intro.append(el('h3','',music.title),el('p','',music.text));
      const programme=el('ol','programme');
      for(const [i,work] of data.listening.entries()){
        const track=el('li','composition');
        track.id=work.id;
        const details=local(work);
        const no=el('span','track-no','0'+(i+1));
        no.setAttribute('aria-hidden','true');
        const name=el('div','composition-name');
        const title=el('cite','',details.title);
        if(work.id==='chen'&&!locale.isZh)title.lang='fr';
        name.append(el('span','composer',details.composer),title);
        const credit=el('span','instrument',details.instrument);
        if(work.opus)credit.prepend(el('span','opus',work.opus));
        track.append(no,name,credit);programme.append(track);
      }
      concert.append(intro,programme);off.append(story,concert);area.append(off);
    }
    // pushState scrolls the target into view but does not set CSS :target.
    // Keep the indicator on the exact result for browser and in-page links.
    function markFragment(){
      if(!area)return;
      let id='';
      try{id=decodeURIComponent(location.hash.slice(1));}catch{}
      const target=id&&document.getElementById(id);
      for(const section of area.querySelectorAll('.topic-group,.research-row,.profile-block,.software-row,.notebook,.brief,.off-campus,.ark-story,.classical,.composition,.service,.subject-group,.course,.journey,.course-projects,.language-exams')){
        section.toggleAttribute('data-spot',section===target||!!target&&section.contains(target));
      }
      if(page==='interests'){
        const inOff=!!target?.closest?.('.off-campus');
        const here=$('.rail [data-local="interests.html"]'),there=$('.rail [href="#off-campus"]');
        if(inOff){here.removeAttribute('aria-current');there.setAttribute('aria-current','location');}
        else{there.removeAttribute('aria-current');here.setAttribute('aria-current','page');}
      }
      if(page==='research'){
        const spot=target?.closest?.('.research-row');
        const key=spot?.closest('.neutrino-group')?'neutrinos':spot?.id;
        for(const anchor of $$('.rail a')){
          if(anchor.hash==='#'+key)anchor.setAttribute('aria-current','location');
          else anchor.removeAttribute('aria-current');
        }
      }
    }
    if(area)window.addEventListener('hashchange',markFragment,{signal});
    let disposeAtlas;
    const renderers={about,portal,work:software,series:topics,tags:topics,courses,research,interests,footprints};
    return {render(){
      indexRail();
      disposeAtlas?.();
      area?.replaceChildren();
      renderers[page]?.();
      markFragment();
      // A language change can alter the number of lines above the graph.
      // Hold its position if the reader was already looking at the dials.
      const savedTop=dialTop;
      dialTop=undefined;
      if(area&&(location.hash||savedTop!=null)){
        const before=location.href;
        requestAnimationFrame(()=>{
          if(signal.aborted||location.href!==before)return;
          if(savedTop!=null){
            scrollBy({top:$('.flow-graph').getBoundingClientRect().top-savedTop,behavior:'instant'});
            return;
          }
          try{document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({behavior:'instant'});}catch{}
        });
      }
    }};
  };
})();
