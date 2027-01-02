(function(){
  'use strict';
  var root=document.documentElement;
  var keys={theme:'monophenomenalism-reading-theme',font:'monophenomenalism-reader-font',size:'monophenomenalism-reader-size',spacing:'monophenomenalism-reader-spacing'};
  var defaults={theme:'light',font:'serif',size:17,spacing:'normal'};
  function allowed(value,values,fallback){return values.indexOf(value)!==-1?value:fallback;}
  function normalize(p){
    var size=parseInt(p.size,10);
    return {theme:allowed(p.theme,['light','sepia','dark'],defaults.theme),font:allowed(p.font,['serif','book','sans'],defaults.font),size:Number.isFinite(size)?Math.min(28,Math.max(15,size)):defaults.size,spacing:allowed(p.spacing,['compact','normal','wide'],defaults.spacing)};
  }
  function load(){
    var p={};
    try{Object.keys(keys).forEach(function(k){p[k]=localStorage.getItem(keys[k]);});}catch(e){}
    return normalize(p);
  }
  var state=load();
  function apply(){
    root.dataset.theme=state.theme;
    root.dataset.readerFont=state.font;
    root.dataset.readerSpacing=state.spacing;
    root.style.setProperty('--reader-size',state.size+'px');
  }
  function save(){
    try{Object.keys(keys).forEach(function(k){localStorage.setItem(keys[k],String(state[k]));});}catch(e){}
  }
  // Apply before first paint, retaining the existing saved light/dark choice.
  apply();
  document.addEventListener('DOMContentLoaded',function(){
    var toolbar=document.querySelector('.reading-toolbar'),themeButton=document.querySelector('.theme-toggle');
    if(!toolbar||!themeButton)return;
    var english=root.lang==='en';
    var t=english?{
      contents:'Contents',settings:'Reading settings',close:'Close',theme:'Theme',light:'Light',sepia:'Sepia',dark:'Dark',
      lightTheme:'Light theme',darkTheme:'Dark theme',font:'Typeface',serif:'Serif',book:'Book',sans:'Sans-serif',
      size:'Text size',minus:'Decrease text size',plus:'Increase text size',spacing:'Line spacing',compact:'Compact',normal:'Normal',wide:'Roomy',
      reset:'Reset settings',parts:'Parts',part:'Part',chapter:'Chapters in this part',full:'Complete contents',top:'Beginning of this part',previous:'Previous part',next:'Next part',returnList:'Back to the list of implications'
    }:{
      contents:'Оглавление',settings:'Настройки чтения',close:'Закрыть',theme:'Тема',light:'Светлая',sepia:'Сепия',dark:'Тёмная',
      lightTheme:'Светлая тема',darkTheme:'Тёмная тема',font:'Шрифт',serif:'С засечками',book:'Книжный',sans:'Без засечек',
      size:'Размер текста',minus:'Уменьшить размер текста',plus:'Увеличить размер текста',spacing:'Межстрочный интервал',compact:'Плотный',normal:'Обычный',wide:'Свободный',
      reset:'Сбросить настройки',parts:'Части работы',part:'Часть',chapter:'Главы этой части',full:'Полное содержание',top:'Начало этой части',previous:'Предыдущая часть',next:'Следующая часть',returnList:'Назад к списку следствий'
    };
    function el(tag,cls,text){
      var x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;
    }
    function button(text,label,cls){
      var x=el('button','reader-button'+(cls?' '+cls:''),text);x.type='button';
      if(label){x.setAttribute('aria-label',label);x.title=label;}return x;
    }
    // Existing heading IDs remain untouched. Only unanchored headings gain stable,
    // predictable IDs in the live DOM; article HTML, text and links are unchanged.
    var sectionHeadings=Array.from(document.querySelectorAll('h2,h3,h4'));
    var counts={};
    sectionHeadings.forEach(function(h){
      var level=h.tagName.toLowerCase();counts[level]=(counts[level]||0)+1;
      if(!h.id){
        var id='mf-reader-'+level+'-'+counts[level];
        while(document.getElementById(id))id+='-x';
        h.id=id;
      }
    });
    var articleTitle=document.querySelector('h1');
    if(articleTitle&&!articleTitle.id)articleTitle.id='mf-reader-top';
    if(/^#mf-reader-/.test(location.hash)){
      var target=document.getElementById(location.hash.slice(1));
      if(target)requestAnimationFrame(function(){target.scrollIntoView({block:'start'});});
    }
    var oldContents=document.querySelector('details');
    var icons={
      previous:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',
      home:'<path d="M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10"/>',
      contents:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
      settings:'<path d="M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4"/>',
      theme:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" stroke="none"/>'
    };
    function icon(name){
      var span=el('span');span.setAttribute('aria-hidden','true');
      span.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">'+icons[name]+'</svg>';
      return span;
    }
    var back=toolbar.querySelector('.back');
    if(back){
      var original=back.textContent.trim();
      var label=original.replace(/^←\s*/,'')||(english?'Home':'На главную');
      back.setAttribute('aria-label',label);back.title=label;
      back.replaceChildren(icon('home'),el('span','reader-visually-hidden',original));
    }
    var controls=el('div','reader-controls');
    var match=location.pathname.match(/\/(model|monophenomenalism|working_map)(_en)?-([123])\.html$/);
    function partControl(direction,delta){
      var b=button('',t[direction],'reader-part-arrow');b.append(icon(direction));
      var number=match?Number(match[3])+delta:0;
      b.disabled=!match||number<1||number>3;
      if(!b.disabled)b.addEventListener('click',function(){
        location.assign(match[1]+(match[2]||'')+'-'+number+'.html');
      });
      return b;
    }
    var previous=partControl('previous',-1),next=partControl('next',1);
    var contentsButton=button('',t.contents,'reader-contents');contentsButton.append(icon('contents'));
    var minus=button('−',t.minus,'reader-size'),fontButton=button('A',t.font,'reader-type'),plus=button('+',t.plus,'reader-size');
    var settingsButton=button('',t.settings,'reader-more');settingsButton.append(icon('settings'));
    themeButton.classList.add('reader-button');themeButton.replaceChildren(icon('theme'));themeButton.hidden=false;
    var sizeValue=el('output','reader-visually-hidden');sizeValue.setAttribute('aria-live','polite');
    if(match)controls.append(previous,next);
    controls.append(contentsButton,minus,fontButton,plus,themeButton,settingsButton,sizeValue);toolbar.append(controls);
    var progress=el('div','reader-progress');progress.setAttribute('aria-hidden','true');progress.append(el('span'));toolbar.append(progress);
    var resizePending=false;
    function updateGeometry(){
      var height=Math.ceil(toolbar.getBoundingClientRect().height);
      root.style.setProperty('--reader-scroll-offset',(height+12)+'px');
      var max=Math.max(0,document.documentElement.scrollHeight-innerHeight);
      root.style.setProperty('--reader-progress',(max?Math.min(100,Math.max(0,scrollY/max*100)):100)+'%');
      resizePending=false;
    }
    function scheduleGeometry(){if(!resizePending){resizePending=true;requestAnimationFrame(updateGeometry);}}
    if(typeof ResizeObserver==='function')new ResizeObserver(scheduleGeometry).observe(toolbar);
    addEventListener('scroll',scheduleGeometry,{passive:true});addEventListener('resize',scheduleGeometry,{passive:true});
    var active=null,panels=[];
    function setPanel(next,preserve){
      var y=scrollY,sticky=toolbar.getBoundingClientRect().top<=1;
      panels.forEach(function(p){
        var open=p===next;p.node.hidden=!open;p.opener.setAttribute('aria-expanded',String(open));
      });
      active=next;updateGeometry();
      // Keep the text in flow. Counter automatic scroll anchoring if the
      // toolbar expands while stuck to the top of a long article.
      if(preserve!==false&&sticky)requestAnimationFrame(function(){
        if(Math.abs(scrollY-y)>1)scrollTo(0,y);
        updateGeometry();
      });
    }
    function makePanel(id,title,opener){
      var d=el('div','reader-panel');d.id=id;d.hidden=true;
      d.setAttribute('role','region');d.setAttribute('aria-label',title);
      opener.setAttribute('aria-expanded','false');opener.setAttribute('aria-controls',id);
      var p={node:d,opener:opener};panels.push(p);toolbar.append(d);
      opener.addEventListener('click',function(){setPanel(active===p?null:p,true);});
      return p;
    }
    var fontPanel=makePanel('mf-reader-font',t.font,fontButton);
    var themePanel=makePanel('mf-reader-theme',t.theme,themeButton);
    var settings=makePanel('mf-reader-settings',t.settings,settingsButton),choices={},labels={};
    function group(panel,name,title,values){
      var field=el('fieldset'),legend=el('legend',null,title),row=el('div','reader-options');field.append(legend,row);
      choices[name]={};labels[name]={};
      values.forEach(function(pair){
        var b=button(pair[1]);b.setAttribute('aria-pressed','false');choices[name][pair[0]]=b;labels[name][pair[0]]=pair[1];
        b.addEventListener('click',function(){state[name]=pair[0];update(true);});row.append(b);
      });
      panel.node.append(field);return legend;
    }
    var fontLegend=group(fontPanel,'font',t.font,[['serif',t.serif],['book',t.book],['sans',t.sans]]);
    group(themePanel,'theme',t.theme,[['light',t.light],['sepia',t.sepia],['dark',t.dark]]);
    group(settings,'spacing',t.spacing,[['compact',t.compact],['normal',t.normal],['wide',t.wide]]);
    var reset=button(t.reset,null,'reader-reset');settings.node.append(reset);
    minus.addEventListener('click',function(){state.size=Math.max(15,state.size-1);update(true);});
    plus.addEventListener('click',function(){state.size=Math.min(28,state.size+1);update(true);});
    reset.addEventListener('click',function(){state=Object.assign({},defaults);update(true);});
    function update(persist){
      apply();if(persist)save();
      Object.keys(choices).forEach(function(name){Object.keys(choices[name]).forEach(function(value){choices[name][value].setAttribute('aria-pressed',String(state[name]===value));});});
      sizeValue.textContent=t.size+': '+state.size+' px';minus.disabled=state.size<=15;plus.disabled=state.size>=28;
      fontLegend.textContent=t.font+' · '+state.size+' px';
      fontButton.title=t.font+': '+labels.font[state.font];
      fontButton.setAttribute('aria-label',fontButton.title);
      themeButton.title=t.theme+': '+labels.theme[state.theme];themeButton.setAttribute('aria-label',themeButton.title);
      scheduleGeometry();
    }
    addEventListener('storage',function(e){if(e.key===null||Object.keys(keys).some(function(k){return keys[k]===e.key;})){state=load();update(false);}});
    var contents=makePanel('mf-reader-contents',t.contents,contentsButton),nav=contents.node;
    if(match){
      var partsLabel=el('p','reader-label',t.parts),parts=el('nav','reader-parts');parts.setAttribute('aria-label',t.parts);
      for(var i=1;i<=3;i++){
        var a=el('a','reader-button',t.part+' '+i);a.href=match[1]+(match[2]||'')+'-'+i+'.html';
        if(i===Number(match[3]))a.setAttribute('aria-current','page');parts.append(a);
      }
      nav.append(partsLabel,parts);
      // A legacy part keeps its address and original navigation. Offer the complete reader.
      var full=el('p','reader-label'),fullLink=el('a',null,english?'Read the complete work':'Читать работу целиком');
      fullLink.href=match[1]+(match[2]||'')+'.html#reader-part-'+match[3];full.append(fullLink);nav.append(full);
    }
    var outline=el('ul','reader-outline');
    function outlineItem(text,href,level){
      var li=el('li',level?'reader-level-'+level:''),a=el('a',null,text);a.href=href;li.append(a);outline.append(li);
      a.addEventListener('click',function(){setPanel(null,false);});
    }
    if(oldContents&&oldContents.querySelector('a[href]')){
      nav.append(el('p','reader-label',t.full));
      Array.from(oldContents.querySelectorAll('a[href]')).forEach(function(a){outlineItem(a.textContent.trim(),a.getAttribute('href'),a.dataset.level||null);});
      // Keep a real, usable HTML contents disclosure when JavaScript is disabled.
      if(oldContents.classList.contains('unified-reader-contents'))oldContents.hidden=true;
    }else{
      nav.append(el('p','reader-label',t.chapter));
      if(articleTitle&&articleTitle.id)outlineItem(t.top,'#'+articleTitle.id,2);
      sectionHeadings.forEach(function(h){var title=h.textContent.trim();if(title)outlineItem(title,'#'+h.id,Number(h.tagName.slice(1)));});
    }
    nav.append(outline);
    document.addEventListener('keydown',function(e){
      if(e.key==='Escape'&&active){var opener=active.opener;e.preventDefault();setPanel(null,true);opener.focus({preventScroll:true});}
    });
    document.addEventListener('click',function(e){
      if(active&&!toolbar.contains(e.target))setPanel(null,true);
    });
    function currentOutline(){
      outline.querySelectorAll('a').forEach(function(a){var link=new URL(a.href,location.href);if(link.pathname===location.pathname&&link.hash&&link.hash===location.hash)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    }
    addEventListener('hashchange',currentOutline);currentOutline();
    // A one-use, same-tab handoff only for an intentional click in the first
    // part's implication list. Ordinary deep links never create a return button.
    var handoffKey='mf-reader-consequence-return';
    var record=null;
    try{
      var saved=sessionStorage.getItem(handoffKey);
      sessionStorage.removeItem(handoffKey);
      if(saved)record=JSON.parse(saved);
    }catch(e){}
    function sameDocument(a,b){return a.origin===b.origin&&a.pathname===b.pathname&&a.search===b.search;}
    if(!match&&document.body.classList.contains('unified-reader')&&/\/model(?:_en)?\.html$/.test(location.pathname)){
      // The list and its explanations now share one page. Native hash history is
      // retained; only intentional list clicks produce the familiar return control.
      var localReturn=null,localTarget='';
      function clearLocalReturn(){if(localReturn){localReturn.remove();localReturn=null;}localTarget='';}
      document.addEventListener('click',function(e){
        var a=e.target.closest&&e.target.closest('a.consequence-link[id]');
        if(!a||!e.isTrusted||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
        var target=new URL(a.href,location.href),here=new URL(location.href);
        if(!sameDocument(target,here)||!/^#consequence-[0-9-]+$/.test(target.hash)||!document.getElementById(target.hash.slice(1)))return;
        clearLocalReturn();localTarget=target.hash;
        var origin='#'+a.id;
        var circle=el('a','mf-consequence-return');circle.id='mf-consequence-return';circle.href=origin;
        circle.setAttribute('aria-label',t.returnList);circle.title=t.returnList;
        circle.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        document.body.append(circle);localReturn=circle;
      });
      addEventListener('hashchange',function(){if(localReturn&&location.hash!==localTarget)clearLocalReturn();});
      addEventListener('pagehide',clearLocalReturn);
    }else if(match&&match[1]==='model'&&match[3]==='1'){
      document.addEventListener('click',function(e){
        var a=e.target.closest&&e.target.closest('a.consequence-link[id]');
        if(!a||!e.isTrusted||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
        var target=new URL(a.href,location.href),from=new URL(location.href);
        if(target.origin!==from.origin||target.pathname!==from.pathname.replace(/-1\.html$/,'-2.html')&&target.pathname!==from.pathname.replace(/-1\.html$/,'-3.html')||!/^#consequence-[0-9-]+$/.test(target.hash))return;
        var fallback=new URL(from.href);fallback.hash=a.id;
        try{
          sessionStorage.setItem(handoffKey,JSON.stringify({at:Date.now(),source:from.href,target:target.href,fallback:fallback.href}));
        }catch(e){}
      });
    }else if(match&&match[1]==='model'&&record){
      try{
        var age=Date.now()-record.at,source=new URL(record.source),destination=new URL(record.target),fallback=new URL(record.fallback),prior=new URL(document.referrer),here=new URL(location.href);
        if(age>=0&&age<30000&&destination.href===here.href&&source.origin===here.origin&&source.pathname===here.pathname.replace(/-[23]\.html$/,'-1.html')&&sameDocument(source,prior)&&sameDocument(source,fallback)&&/^#consequence-list-[0-9-]+$/.test(fallback.hash)&&/^#consequence-[0-9-]+$/.test(here.hash)&&document.getElementById(here.hash.slice(1))&&!document.getElementById('mf-portal-return')){
          var circle=el('a','mf-consequence-return');circle.id='mf-consequence-return';circle.href=fallback.href;
          circle.setAttribute('aria-label',t.returnList);circle.title=t.returnList;
          circle.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          document.body.append(circle);
          circle.addEventListener('click',function(e){
            if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&history.length>1){
              e.preventDefault();history.back();
            }
          });
          addEventListener('pagehide',function(){circle.remove();},{once:true});
          addEventListener('hashchange',function(){if(location.hash!==here.hash)circle.remove();});
        }
      }catch(e){}
    }
    update(false);updateGeometry();
  });
}());

// Optional reverse citations, outside the authored prose and print edition.
document.addEventListener('DOMContentLoaded', function () {
  const title = document.querySelector('h1');
  if (!title || !document.querySelector('.reading-toolbar')) return;
  const en = document.documentElement.lang === 'en';
  const labels = en ? {
    map:'Meaning map', quotation:'Phenomenon · exact quotation', objections:'Criticism',
    Justresearch:'Research · Justresearch', 'second-reading':'Research · Second reading', yavlenie:'Explanations'
  } : {
    map:'Карта смыслов', quotation:'Явление · точная цитата', objections:'Критика',
    Justresearch:'Исследования · Обычное дело', 'second-reading':'Исследования · Второе чтение', yavlenie:'Пояснения'
  };
  const path = location.pathname;
  if (!/\/(?:model|working_map|monophenomenalism)(?:_en)?(?:-[123])?\.html$/.test(path)) return;
  const unified = document.body.classList.contains('unified-reader');
  const top = document.querySelector('.complete-text-link') || title;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'mf-related';
  toggle.setAttribute('aria-pressed','false');
  const show = en ? 'Show related materials' : 'Показать связанные материалы';
  toggle.textContent = show;
  const style = document.createElement('style');
  style.textContent = '.mf-related{font:inherit;font-size:.88em;color:inherit;text-align:start}button.mf-related{background:none;border:1px solid currentColor;border-radius:.5em;cursor:pointer;padding:.4em .8em;margin:.4em 0}details.mf-related{border-inline-start:2px solid currentColor;padding-inline-start:.85em;margin:.6em 0 1.1em}details.mf-related summary{cursor:pointer}details.mf-related ul{margin:.2em 0 .6em;padding-inline-start:1.4em}@media print{.mf-related{display:none!important}}';
  document.head.append(style);
  top.after(toggle);
  const elements = [];
  function safeLink(url,label,archive=false) {
    const a = document.createElement('a');
    a.textContent = label;
    const prefix = archive ? 'https://github.com/ProstoStone/' : 'https://prostostone.github.io/';
    if (url.startsWith(prefix)) a.href = url;
    return a;
  }
  function mount(links) {
    const groups = new Map();
    for (const [key,rows] of Object.entries(links)) {
      const [file,fragment] = key.split('#');
      const part = unified && file.match(/-([123])\.html$/)?.[1];
      if (file !== path && !(part && file.replace(/-[123]\.html$/,'.html')===path)) continue;
      const id = decodeURIComponent(fragment||'');
      let target = id ? document.getElementById(id) : toggle;
      if (part) {
        const start = document.getElementById('reader-part-'+part);
        const end = document.getElementById('reader-part-'+(Number(part)+1));
        if (!start) continue;
        if (!id) target = start;
        else target = [id,'part-'+part+'-'+id,'part-'+part+'-'+id.replace(/^mf-reader-/,'')]
          .map(k=>document.getElementById(k)).find(el=>el && (start.compareDocumentPosition(el)&4)
            && (!end || (el.compareDocumentPosition(end)&4)));
      }
      if (!target) continue;
      const host = target.closest('h1,h2,h3,h4,p,li') || target;
      if (!groups.has(host)) groups.set(host,new Map());
      for (const row of rows) groups.get(host).set(JSON.stringify(row),row);
    }
    for (const [host,items] of groups) {
      const box = document.createElement('details');
      box.className = 'mf-related';
      const summary = document.createElement('summary');
      summary.textContent = (host===toggle ? (en?'This page':'К этой странице') : (en?'This section':'К этому разделу'))+' · '+items.size;
      box.append(summary);
      for (const [kind,label] of Object.entries(labels)) {
        const rows = [...items.values()].filter(r=>r[0]===kind);
        if (!rows.length) continue;
        const heading = document.createElement('strong');
        heading.textContent = label;
        const list = document.createElement('ul');
        for (const [,name,url,archive] of rows) {
          const li = document.createElement('li');
          li.append(safeLink(url,name));
          if (archive) li.append(' · ',safeLink(archive,en?'Archived source':'Источник в архиве',true));
          list.append(li);
        }
        box.append(heading,list);
      }
      if (host.matches('li')) host.append(box);
      else host.after(box);
      elements.push(box);
    }
  }
  toggle.onclick = async () => {
    if (!elements.length) {
      toggle.disabled = true;
      toggle.textContent = en?'Loading…':'Загрузка…';
      try {
        const response = await fetch('/workspace/registry/health.json');
        if (!response.ok) throw Error();
        mount((await response.json()).links);
      } catch {
        toggle.textContent = en?'Retry loading materials':'Загрузить материалы повторно';
        return;
      } finally {toggle.disabled=false}
      if (!elements.length) {
        toggle.textContent = en?'No links recorded for this page':'Для этой страницы пока нет связей';
        return;
      }
    }
    const visible = toggle.getAttribute('aria-pressed')!=='true';
    for (const box of elements) box.hidden = !visible;
    toggle.textContent = visible ? (en?'Hide related materials':'Скрыть связанные материалы') : show;
    toggle.setAttribute('aria-pressed',String(visible));
  };
});
