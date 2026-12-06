const fs=require('node:fs');
async function exercise(source,html,index,live,headwords){
 const assert=(x,m)=>{if(!x)throw Error(m)};
 class El{
  constructor(tag='div',text=''){this.tagName=tag;this.children=[];this._text=text;this.value='';this.hidden=false;this.disabled=false;this.dataset={};this.handlers={}}
  set textContent(v){this._text=String(v);this.children=[]}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join(' ')}
  append(...x){this.children.push(...x)} replaceChildren(...x){this._text='';this.children=x}
  setAttribute(k,v){this[k]=v} addEventListener(k,f){this.handlers[k]=f}
  click(){if(!this.disabled)this.onclick?.()}
 }
 const elements={};for(const m of html.matchAll(/id="([^"]+)"/g))elements[m[1]]=new El();
 elements.filter.value='all';elements.studyLevel.value='ALL';elements.importLevel.value='B1';
 const menus=[...html.matchAll(/data-studio-filter="([^"]+)"/g)].map(m=>{const e=new El('button');e.dataset.studioFilter=m[1];return e});
 const doc={getElementById:id=>elements[id],createElement:tag=>new El(tag),querySelectorAll:()=>menus};
 const saved=new Map(),storage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};
 const audio=[];const win={scrollTo(){},addEventListener(){},WortWegNounExpansion:{entries:[]},WortWegAudio:{speak(t){audio.push(t)}}};
 const fetch=async path=>{const val=path==='./index.html'?index:path==='./content/v1/pack.json'?live:path==='./assets/exam-headword-supplement.json'?headwords:null;return {ok:val!==null,text:async()=>val,json:async()=>JSON.parse(val)}};
 const init=new Function('document','window','localStorage','fetch',source);init(doc,win,storage,fetch);
 for(let i=0;i<30;i++)await Promise.resolve();
 const e=id=>elements[id],menu=v=>menus.find(m=>m.dataset.studioFilter===v).click();
 const data=JSON.parse(live),supp=data.lessons.filter(l=>l.id.startsWith('exam-gap-')).flatMap(l=>l.words);
 assert(supp.length>=88,'exam supplement data must include at least 88 words');
 assert(!e('studioMenu').hidden,'built-in study should open without importing');
 const hd=JSON.parse(headwords),added=hd.entries;
 assert(hd.independentAudit&&hd.examMembership,'independent exam reference data');
 menu('exam');for(const lv of ['A1','A2','B1']){e('studyLevel').value=lv;e('studyLevel').onchange();const target=hd.independentAudit.levels[lv].reference;assert(e('count').textContent.startsWith(target+' '),lv+' independent reference matches rendered count');assert(e('stats').textContent.includes(lv+' independent alphabetical reference'),'coverage shown '+lv);}
 e('studyLevel').value='A1';e('studyLevel').onchange();e('search').value='Geburtsjahr';e('search').oninput();assert(e('count').textContent.startsWith('1 '),'new adult A1 word searchable');e('studyLevel').value='ALL';e('studyLevel').onchange();
 assert(added.length>=2342,'added German vocabulary exists');
 assert(new Set(added.map(w=>w.de)).size===added.length,'headwords unique');
 assert(added.every(w=>w.en?.trim()&&w.my?.trim()&&/\p{Script=Myanmar}/u.test(w.my)),'all added words have bilingual study glosses');
 menu('headwords');assert(e('count').textContent.startsWith(added.length+' '),'all added words visible without import');
 e('studyLevel').value='B1';e('studyLevel').onchange();
 assert(e('count').textContent.startsWith(added.filter(w=>w.level==='B1').length+' '),'added B1 level filter');
 e('search').value='abbiegen';e('search').oninput();assert(e('count').textContent.startsWith('1 '),'new German word searchable');
 const headrow=e('items').children[0];const nodes=n=>[n,...n.children.flatMap(nodes)];const sample=added.find(w=>w.de==='abbiegen');assert(nodes(headrow).some(n=>n.value===sample.en)&&nodes(headrow).some(n=>n.value===sample.my),'both added glosses rendered');assert(!e('start').disabled,'translated headword can be practised');e('start').click();e('reveal').click();assert(e('card').textContent.includes(sample.en)&&e('card').textContent.includes(sample.my),'added word flashcard includes both glosses');e('end').click();const headrow2=e('items').children[0];headrow2.children[headrow2.children.length-1].children[0].click();assert(audio.pop()==='abbiegen','added word audio');
 headrow.children[headrow.children.length-1].children[2].click();assert(JSON.parse(storage.getItem('wortweg-goethe-private-v1')).progress.abbiegen.known===true,'added word known status persists');
 e('studyLevel').value='ALL';e('studyLevel').onchange();
 menu('supplement');assert(e('count').textContent.startsWith(supp.length+' '),'all supplement words visible');
 e('studyLevel').value='A1';e('studyLevel').onchange();
 const expected=data.lessons.find(l=>l.id==='exam-gap-a1').words.length;
 assert(e('count').textContent.startsWith(expected+' '),'A1 level filter');
 e('search').value='abholen';e('search').oninput();assert(e('count').textContent.startsWith('1 '),'German search');
 const row=e('items').children[0];const walk=n=>[n,...n.children.flatMap(walk)];assert(walk(row).some(n=>n.value==='pick up'),'English gloss');
 const action=row.children[row.children.length-1];action.children[0].click();assert(audio[0]==='abholen','German audio callback');
 e('start').click();assert(!e('practice').hidden,'flashcards start');
 e('reveal').click();assert(e('card').textContent.includes('pick up'),'flashcard answer');e('know').click();
 assert(JSON.parse(storage.getItem('wortweg-goethe-private-v1')).progress.abholen.known===true,'flashcard progress saved');
 e('end').click();e('search').value='';e('search').oninput();e('mcq').click();
 const card=e('card');const opts=card.children[card.children.length-1];const current=card.children[1].textContent;
 const correct=supp.find(w=>w.de===current).en;const wrong=opts.children.find(b=>b.textContent!==correct);
 assert(opts.children.length===4,'MCQ four distinct choices');wrong.click();
 assert(e('know').disabled&&!e('miss').disabled,'wrong MCQ cannot be marked correct');e('miss').click();
 assert(JSON.parse(storage.getItem('wortweg-goethe-private-v1')).progress[current].known===false,'wrong MCQ review saved');
 e('end').click();e('studioBack').click();
 async function importText(t,lv){e('importLevel').value=lv;await e('import').onchange({target:{files:[{size:t.length,text:async()=>t}],value:''}})}
 await importText('de\ten\tmy\nabholen\tpick up\tသွားကြိုသည်\nTestwort\tTest word\tစမ်းသပ်စကားလုံး','A1');
 await importText('abholen\tpick up\tသွားကြိုသည်','A2');
 await importText(JSON.stringify({schema:'wortweg-private-goethe-v1',entries:[{de:'abholen',page:16,en:'pick up',my:'သွားကြိုသည်'}]}),'B1');
 const backup=JSON.parse(storage.getItem('wortweg-goethe-private-v1'));
 assert(backup.pack.schema==='wortweg-private-goethe-v2'&&backup.pack.entries.length===4,'multi-level reference imports merge without replacing');
 assert(backup.progress.abholen!==undefined,'legacy progress preserved');
 assert(e('stats').textContent.includes('A1 imported reference'),'coverage counters present');
 menu('reference');e('studyLevel').value='ALL';e('studyLevel').onchange();assert(e('count').textContent.startsWith('2 '),'reference dedup across levels');
 e('search').value='abholen';e('search').oninput();assert(e('items').textContent.includes('B1 p. 16'),'reference page provenance');
 const before=storage.getItem('wortweg-goethe-private-v1');await importText('{"schema":"bad","entries":[]}','A1');assert(storage.getItem('wortweg-goethe-private-v1')===before,'invalid import does not overwrite');
 return {supplement:supp.length,flashcard:'PASS',search:'PASS',audioCallback:'PASS',mcq:'PASS',importMerge:'PASS',coverage:'PASS',persistence:'PASS'};
}
exercise(...["goethe-vocabulary-studio.js","goethe-vocabulary-studio.html","index.html","content/v1/pack.json","assets/exam-headword-supplement.json"].map(p=>fs.readFileSync(p,'utf8'))).then(r=>console.log('PASS Goethe A1-B1 studio',r)).catch(e=>{console.error(e);process.exitCode=1});
