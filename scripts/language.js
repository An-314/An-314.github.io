// All UI strings live here. Editorial text and names belong to content.js.
(() => {
  'use strict';
  const labels = {
    title: ['Personal site','个人主页'],
    description: ['Ji’an Liu · Particle physics at Tsinghua University, software projects and course notes.','刘骥安 · 清华大学粒子物理研究、开源项目与课程笔记。'],
    home: ['Home','首页'], notes: ['Notes','随笔'], works: ['Work','项目'], about: ['About','关于'],
    portal:['Portal','入口'], portalTitle:['Portal','个人入口'], coursework:['Coursework','所学课程'], stack:['Tech stack','技术栈'],
    campusOnly:['Both services require a connection to the Tsinghua University campus network.','以下两个站点仅限清华大学校园网内访问。'],
    copyAddress:['Copy link','复制地址'],
    sections: ['In this section','分栏导航'], posts: ['All posts','文章列表'], seriesIndex:['Series','系列'], tags:['Tags','标签'],
    software:['Projects','项目'], studies:['Themes','主题画廊'], courses:['Course notes','课程笔记'],
    footprints:['Footprints','足迹'], community:['Community','社会工作'],
    research:['Research','研究'], interests:['Interests','兴趣'], profile:['Profile','个人页'],
    education:['Education','教育经历'], meetings:['Conferences','会议与交流'], honors:['Awards','荣誉与奖励'],
    hobbies:['Off campus','课余'], music:['Music','音乐'],
    avatarAlt:['A dark, angular structure with a line of red light in a snowy landscape','雪原上棱角分明的深色巨构，边缘亮着一道红光'],
    avatarStory:['Why this image?','头像的由来'], friends:['Friends','友链'], contact:['Contact','联系'], school:['Tsinghua University','清华大学'],
    progress:['In progress','整理中'], autumn:['Autumn','秋'], spring:['Spring','春'],
    contents:['Contents','目录'], copyCode:['Copy','复制'], copied:['Copied','已复制'], selectCode:['Select & copy','请手动复制'],
    original:['In Chinese','中文原文'], zoom:['Enlarge image','查看大图'], closeImage:['Close image','关闭大图'],
    course:['Course','课程'], repository:['Code','项目'], tool:['Tool','工具'], section:['Page','页面'], study:['Research','研究'],
    skip: ['Skip to content','跳至正文'], nav: ['Site navigation','主导航'], back: ['Back to top','回到顶部'],
    greeting: ['Hello, I’m','你好，我是'], explore: ['Read notes','阅读随笔'],
    search: ['Search','搜索'], find: ['Search the site','搜索全站'],
    closeSearch: ['Close search','关闭搜索'], closeNote: ['Close note','关闭文章'],
    language: ['切换至中文','Switch to English'], languageButton:['中 · 切换至中文','EN · Switch to English'], switchLabel: ['中','EN'],
    openArt: ['Full view','沉浸欣赏'], closeArt: ['Exit full view','退出沉浸欣赏'],
    reset: ['Reset','复位画面'], tune: ['Adjust','调节画面'], speed: ['Speed','速度'],
    wave: ['Waveform','波形'], surface: ['Interference','干涉'], curve: ['Lissajous','李萨如'],
    terrain: ['Terrain view','地形视图'], image: ['Image','底片'], cut: ['Lens','显影'], cloud: ['Points','点云'],
    exposure: ['Exposure','曝光'], relief: ['Relief','地形起伏'],
    cloudPrompt: ['Drag to turn. Hold to see the image.','拖动旋转点云，长按查看山景。'], photoPrompt: ['Hold the image to reveal the point cloud.','长按山景，查看点云。'],
    closeThemes: ['Close theme picker','关闭主题选择'], pagination: ['Pages','分页'], page: ['Page {x}','第 {x} 页'],
    prevPage: ['Previous page','上一页'], nextPage: ['Next page','下一页'], showMore: ['Show more','更多结果'],
    missing: ['Note not found','没有找到这篇文章'], missingHelp: ['This link may be out of date. Return to Notes to browse all entries.','这条链接可能已经过期。可以返回文章页浏览所有文章。'],
    category: ['Filter notes','文章分类'], all: ['All','全部'], sketch: ['Studies','手记'], thought: ['Essays','随想'],
    series: ['Interactive gallery','交互作品'], next: ['Up next','下一篇'], sample: ['Sample text','排版样稿'],
    try: ['Open {x}','试试「{x}」'], noResult: ['No matches found','没有找到相关内容'],
    showAll: ['Show everything','查看全部'], count: ['{x} results','{x} 项结果'], one: ['1 result','1 项结果'],
    note: ['Note','文章'], piece: ['Work','作品'], current: ['Theme','主题'],
    choose: ['Change theme','切换主题'], switch: ['Switch to {x}','切换到{x}'],
    active: ['Current theme is {x}','当前主题为{x}'], pause: ['Pause motion','暂停动效'], play: ['Play motion','播放动效'],
    still: ['Still image','静态画面'], reading: ['Read','阅读'], channel: ['Trace mode','迹线模式'],
    phase: ['Phase offset','相位差'], curvePrompt: ['Drag to turn the figure. Adjust the phase to change its shape.','拖动旋转曲线，调节相位差改变图形。'],
    curveAction: ['Drag to rotate','拖动旋转'],
    hold: ['Hold','暂停'], live: ['Run','运行'], mode: ['View','模式']
  };
  const root=document.documentElement;
  let lang=root.lang==='zh-CN'?'zh':'en';
  function text(key,value='') {
    const pair=labels[key];
    return pair ? pair[lang==='zh'?1:0].replace('{x}',String(value)) : key;
  }
  const switches=document.querySelectorAll('.language');
  function translate(){
    root.lang=lang==='zh'?'zh-CN':'en';
    document.title=window.portalContent.name+' · '+text('title');
    document.querySelector('meta[name=description]').content=text('description');
    for(const [selector,prop,attr] of [['[data-t]','t',''],['[data-label]','label','aria-label'],['[data-placeholder]','placeholder','placeholder'],['[data-tip]','tip','data-hint']]){
      for (const item of document.querySelectorAll(selector)) {
        const key=item.dataset[prop];
        const msg=text(key)+(prop==='tip'&&item.dataset.key?'  '+item.dataset.key:'');
        if(attr)item.setAttribute(attr,msg);
        else item.textContent=msg;
      }
    }
    for(const button of switches)button.lang=lang==='zh'?'en':'zh-CN';
  }
  translate();
  for(const button of switches)button.addEventListener('click',()=>{
    document.dispatchEvent(new Event('beforelanguagechange'));
    lang=lang==='zh'?'en':'zh';
    try {localStorage.setItem('portal.lang',lang);} catch {}
    const next=new URL(location.href);
    if(next.searchParams.has('lang')){
      next.searchParams.set('lang',lang);
      try {history.replaceState(history.state,'',next);} catch {}
    }
    translate();
    document.dispatchEvent(new Event('languagechange'));
  });
  window.portalLanguage={text,translate,get lang(){return lang;},get isZh(){return lang==='zh';}};
})();
