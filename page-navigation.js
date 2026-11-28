/* WortWeg · consistent Back / Close navigation across learning screens.
   Additive only: core screen routing, study history and account state untouched. */
(()=>{
 'use strict';
 if(window.WortWegPageNavigation)return;
 const main=document.querySelector('main');
 if(!main)return;
 const pages=()=>[...main.querySelectorAll(':scope > .section')];
 const visibleMain=()=>pages().find(p=>p.classList.contains('active'))||null;
 let routeStack=[],lastRoute=null,pending=false;
 const observedRoots=new WeakSet();
 function trackRoute(){
   const id=visibleMain()?.id;
   if(!id||lastRoute===id)return;
   if(lastRoute==='bank'&&id!=='bank')window.WortWegBank?.showLevels?.(false);
   if(lastRoute==='seen'&&id!=='seen')window.WortWegSeenWords?.showLevels?.(false);
   const prev=routeStack[routeStack.length-2];
   if(prev===id)routeStack.pop();
   else if(routeStack[routeStack.length-1]!==id)routeStack.push(id);
   if(routeStack.length>35)routeStack=routeStack.slice(-35);
   lastRoute=id;
   window.scrollTo?.(0,0);
 }
 function navigate(id){
   if(!id||!document.getElementById(id))id='dashboard';
   if(window.WortWeg?.navigate)window.WortWeg.navigate(id);
   else pages().forEach(p=>p.classList.toggle('active',p.id===id));
   window.scrollTo?.(0,0);
   trackRoute();
 }
 const clickExisting=el=>{if(!el)return false;el.click();return true;};
 function closeReader(){window.WortWegReadingStudio?.close?.();}
 function isGrammarVisible(){return !!document.querySelector('#wg-academy:not([hidden])');}
 function isFlashVisible(){return !!document.querySelector('#ww-flashcards:not([hidden])');}
 function reader(){return document.querySelector('.wwr-overlay .wwr-window');}
 function modalClose(){
   if(reader()){closeReader();return true;}
   if(isGrammarVisible()){
     clickExisting(document.querySelector('#wg-academy .wg-back'));
     return true;
   }
   if(isFlashVisible()){
     clickExisting(document.querySelector('#ww-flashcards .ww-flash-close'));
     return true;
   }
   return false;
 }
 function goBack(source){
   if(source==='reader'){
     // First dismiss an expanded word explanation; otherwise dismiss reader.
     if(clickExisting(document.querySelector('.wwr-overlay .wwx-card:not([hidden]) [aria-label="Close word detail"]')))return;
     closeReader();return;
   }
   if(source==='grammar'){
     if(clickExisting(document.querySelector('#wg-academy .wg-body .wg-link')))return;
     modalClose();return;
   }
   if(source==='flashcards'){modalClose();return;}
   const active=visibleMain();
   if(active?.id==='bank'&&window.WortWegBank?.back?.())return;
   if(active?.id==='seen'&&window.WortWegSeenWords?.back?.())return;
   if(active?.id==='quiz'){navigate('study');return;}
   if(active?.id==='settings'&&document.querySelector('#ww-settings-detail:not([hidden])')){
     if(clickExisting(document.getElementById('ww-settings-back')))return;
   }
   if(active?.id==='ww-topic-detail'&&document.querySelector('#ww-topic-quiz:not([hidden])')){
     if(clickExisting(document.getElementById('ww-topic-show')))return;
   }
   if(active?.id==='ww-special-vocab'&&window.WortWegSpecialVocabulary?.back?.())return;
   trackRoute();
   const previous=routeStack[routeStack.length-2];
   navigate(previous&&previous!==active?.id?previous:'dashboard');
 }
 function closePage(source){
   if(source==='reader'){closeReader();return;}
   if(source==='grammar'||source==='flashcards'){modalClose();navigate('dashboard');return;}
   navigate('dashboard');
 }
 const titles={
  study:'Practice',quiz:'Quiz',topics:'Topics',bank:'Word bank',
  review:'Review',stats:'Progress',settings:'Settings',
  'ww-topic-detail':'Topic lesson','ww-special-vocab':'Special vocabulary',
  'ww-curriculum':'Learning plan'
 };
 function titleFor(target,source){
  if(source!=='main')return source==='reader'?'Reading':source==='grammar'?'Grammar':'Flashcards';
  if(target?.id==='bank'&&target.dataset.wwBankView==='words')return 'Vocabulary';
  if(target?.id==='seen'&&target.dataset.wwLevelView==='words')return 'Word history';
  if(target?.id==='settings'){
   const detail=document.querySelector('#ww-settings-detail:not([hidden])');
   if(detail)return document.getElementById('ww-settings-heading')?.textContent?.trim()||'Settings';
  }
  return titles[target?.id]||target?.getAttribute('aria-label')||'Learning';
 }
 function openAnnotation(){
  const launcher=document.getElementById('ww-whiteboard-launcher');
  if(launcher){launcher.click();return;}
  // The toolbar is loaded independently and may still be initializing.
  window.WortWegWhiteboard?.open?.();
 }
 function makeBar(source,target){
   const bar=document.createElement('nav');
   bar.className='ww-page-nav';
   bar.setAttribute('aria-label','Page navigation');
   bar.dataset.pageSource=source;
   const back=document.createElement('button');
   back.type='button';back.className='ww-page-nav-back';
   back.setAttribute('aria-label','Back to previous page');
   back.textContent='‹ Back';back.addEventListener('click',()=>goBack(source));
   const label=document.createElement('span');
   label.className='ww-page-nav-label';
   label.textContent=titleFor(target,source);
   const close=document.createElement('button');
   close.type='button';close.className='ww-page-nav-close';
   close.setAttribute('aria-label','Close current page');
   close.textContent='✕ Close';close.addEventListener('click',()=>closePage(source));
   if(source==='main'){
    const tools=document.createElement('button');tools.type='button';
    tools.className='ww-page-nav-tools';tools.setAttribute('aria-label','Open annotation tools');
    tools.setAttribute('title','Annotation tools');
    tools.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 20 4.5-1 11-11a2 2 0 0 0-3-3l-11 11L4 20Z"/><path d="m14.5 6.5 3 3"/></svg>';
    tools.addEventListener('click',openAnnotation);
    bar.append(back,label,tools);
   }else bar.append(back,label,close);
   return bar;
 }
 function ensure(target,source){
   if(!target)return;
   const existing=[...target.children].find(el=>el.classList?.contains('ww-page-nav'));
   if(existing){const label=existing.querySelector('.ww-page-nav-label'),next=titleFor(target,source);if(label&&label.textContent!==next)label.textContent=next;return;}
   target.prepend(makeBar(source,target));
   target.classList.add('ww-has-page-nav');
 }
 function refresh(){
   pending=false;
   if(!window.document?.body)return;
   // The Dashboard is the navigation destination, not a closable page.
   pages().filter(p=>p.id&&p.id!=='dashboard').forEach(p=>ensure(p,'main'));
   // A standalone quiz has one navigation bar, not its own Back plus a global Close.
   document.getElementById('backToSetup')?.remove();
   ensure(reader(),'reader');
   const grammarRoot=document.getElementById('wg-academy');
   const flashRoot=document.getElementById('ww-flashcards');
   ensure(grammarRoot,'grammar');
   ensure(flashRoot,'flashcards');
   // Flashcards repeatedly replace their own children; subscribe even when
   // the module was dynamically added after the navigation loader.
   if(grammarRoot&&!observedRoots.has(grammarRoot)){
     observer.observe(grammarRoot,{childList:true});observedRoots.add(grammarRoot);
   }
   if(flashRoot&&!observedRoots.has(flashRoot)){
     observer.observe(flashRoot,{childList:true});observedRoots.add(flashRoot);
   }
   // The former global reader shortcut must never float over unrelated pages.
   document.getElementById('wwr-launcher')?.remove();
   trackRoute();
 }
 function queue(){
   if(!window.document?.body||pending)return;pending=true;
   requestAnimationFrame(refresh);
 }
 const style=document.createElement('link');
 style.rel='stylesheet';style.href='./page-navigation.css?v=1';document.head.append(style);
 const observer=new MutationObserver(records=>{
   // Rebuild navigation only for actual screens/overlays. Answer-button changes
   // during a 900+ question quiz must never rescan the entire application.
   if(records.some(record=>{
     if(record.type==='attributes')return record.target?.classList?.contains('section');
     const target=record.target;
     if(target===main||target===document.body)return true;
     if(target?.id==='ww-flashcards'||target?.id==='wg-academy')return true;
     if(target?.classList?.contains('wwr-overlay'))return true;
     return false;
   }))queue();
 });
 observer.observe(main,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
 observer.observe(document.body,{childList:true});
 refresh();

 window.addEventListener('hashchange',queue);
 document.addEventListener('click',event=>{
   if(event.target.closest('.ww-page-nav'))return;
   queue();
 },true);
 window.WortWegPageNavigation={refresh,back:goBack,close:closePage,getHistory:()=>routeStack.slice()};
})();