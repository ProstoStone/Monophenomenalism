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
      reset:'Reset settings',parts:'Parts',part:'Part',chapter:'Chapters in this part',full:'Complete contents',top:'Beginning of this part'
    }:{
      contents:'Оглавление',settings:'Настройки чтения',close:'Закрыть',theme:'Тема',light:'Светлая',sepia:'Сепия',dark:'Тёмная',
      lightTheme:'Светлая тема',darkTheme:'Тёмная тема',font:'Шрифт',serif:'С засечками',book:'Книжный',sans:'Без засечек',
      size:'Размер текста',minus:'Уменьшить размер текста',plus:'Увеличить размер текста',spacing:'Межстрочный интервал',compact:'Плотный',normal:'Обычный',wide:'Свободный',
      reset:'Сбросить настройки',parts:'Части работы',part:'Часть',chapter:'Главы этой части',full:'Полное содержание',top:'Начало этой части'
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
    var settingsButton=button('Aa',t.settings,'reader-type');
    var contentsButton=button(t.contents,t.contents,'reader-contents');
    toolbar.insertBefore(contentsButton,themeButton);
    toolbar.insertBefore(settingsButton,themeButton);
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
    function makeDialog(id,title,opener){
      var d=el('dialog','reader-dialog');d.id=id;
      d.setAttribute('aria-labelledby',id+'-heading');opener.setAttribute('aria-haspopup','dialog');opener.setAttribute('aria-controls',id);
      var head=el('div','reader-dialog-head'),h=el('h2',null,title);h.id=id+'-heading';
      var close=button('×',t.close,'reader-close');head.append(h,close);d.append(head);document.body.append(d);
      function shut(){
        if(typeof d.close==='function'&&d.open)d.close();
        else d.removeAttribute('open');
      }
      close.addEventListener('click',shut);
      d.addEventListener('click',function(e){
        if(e.target!==d)return;var r=d.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shut();
      });
      opener.addEventListener('click',function(){
        if(d.open)return;
        if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
        close.focus({preventScroll:true});
      });
      return {node:d,shut:shut};
    }
    var settings=makeDialog('mf-reader-settings',t.settings,settingsButton),panel=settings.node,choices={};
    function group(name,title,values){
      var field=el('fieldset'),legend=el('legend',null,title),row=el('div','reader-options');field.append(legend,row);
      choices[name]={};
      values.forEach(function(pair){
        var b=button(pair[1]);b.setAttribute('aria-pressed','false');choices[name][pair[0]]=b;
        b.addEventListener('click',function(){state[name]=pair[0];update(true);});row.append(b);
      });
      panel.append(field);
    }
    group('theme',t.theme,[['light',t.light],['sepia',t.sepia],['dark',t.dark]]);
    group('font',t.font,[['serif',t.serif],['book',t.book],['sans',t.sans]]);
    var sizeField=el('fieldset'),sizeLegend=el('legend',null,t.size),sizeRow=el('div','reader-size-row');
    var minus=button('A−',t.minus),plus=button('A+',t.plus),sizeValue=el('output');
    sizeValue.setAttribute('aria-live','polite');sizeRow.append(minus,sizeValue,plus);sizeField.append(sizeLegend,sizeRow);panel.append(sizeField);
    minus.addEventListener('click',function(){state.size=Math.max(15,state.size-1);update(true);});
    plus.addEventListener('click',function(){state.size=Math.min(28,state.size+1);update(true);});
    group('spacing',t.spacing,[['compact',t.compact],['normal',t.normal],['wide',t.wide]]);
    var reset=button(t.reset,null,'reader-reset');panel.append(reset);
    reset.addEventListener('click',function(){state=Object.assign({},defaults);update(true);});
    function update(persist){
      apply();if(persist)save();
      Object.keys(choices).forEach(function(name){Object.keys(choices[name]).forEach(function(value){choices[name][value].setAttribute('aria-pressed',String(state[name]===value));});});
      sizeValue.textContent=state.size+' px';minus.disabled=state.size<=15;plus.disabled=state.size>=28;
      var dark=state.theme==='dark';themeButton.textContent=dark?'☀':'☾';themeButton.title=dark?t.lightTheme:t.darkTheme;
      themeButton.setAttribute('aria-label',dark?t.lightTheme:t.darkTheme);themeButton.setAttribute('aria-pressed',String(dark));
      scheduleGeometry();
    }
    themeButton.hidden=false;
    themeButton.addEventListener('click',function(){state.theme=state.theme==='dark'?'light':'dark';update(true);});
    addEventListener('storage',function(e){if(e.key===null||Object.keys(keys).some(function(k){return keys[k]===e.key;})){state=load();update(false);}});
    var contents=makeDialog('mf-reader-contents',t.contents,contentsButton),nav=contents.node;
    var match=location.pathname.match(/\/(model|monophenomenalism|working_map)(_en)?-([123])\.html$/);
    if(match){
      var partsLabel=el('p','reader-label',t.parts),parts=el('nav','reader-parts');parts.setAttribute('aria-label',t.parts);
      for(var i=1;i<=3;i++){
        var a=el('a','reader-button',t.part+' '+i);a.href=match[1]+(match[2]||'')+'-'+i+'.html';
        if(i===Number(match[3]))a.setAttribute('aria-current','page');parts.append(a);
      }
      nav.append(partsLabel,parts);
    }
    var outline=el('ul','reader-outline');
    function outlineItem(text,href,level){
      var li=el('li',level?'reader-level-'+level:''),a=el('a',null,text);a.href=href;li.append(a);outline.append(li);
      a.addEventListener('click',function(){
        contents.shut();
      });
    }
    if(oldContents&&oldContents.querySelector('a[href]')){
      nav.append(el('p','reader-label',t.full));
      Array.from(oldContents.querySelectorAll('a[href]')).forEach(function(a){outlineItem(a.textContent.trim(),a.getAttribute('href'),null);});
    }else{
      nav.append(el('p','reader-label',t.chapter));
      if(articleTitle&&articleTitle.id)outlineItem(t.top,'#'+articleTitle.id,2);
      sectionHeadings.forEach(function(h){var title=h.textContent.trim();if(title)outlineItem(title,'#'+h.id,Number(h.tagName.slice(1)));});
    }
    nav.append(outline);
    function currentOutline(){
      outline.querySelectorAll('a').forEach(function(a){var link=new URL(a.href,location.href);if(link.pathname===location.pathname&&link.hash&&link.hash===location.hash)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    }
    addEventListener('hashchange',currentOutline);currentOutline();
    update(false);updateGeometry();
  });
}());
