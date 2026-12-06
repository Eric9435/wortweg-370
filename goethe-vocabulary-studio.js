(()=>{'use strict';
const $=id=>document.getElementById(id), key='wortweg-goethe-private-v1', pageSize=30;
const node=(tag,text='',cls='')=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el};
const norm=s=>String(s||'').normalize('NFC').replace(/\s+/g,' ').trim();
const fold=s=>norm(s).toLocaleLowerCase('de');
const short=(s,n)=>typeof s==='string'?s.slice(0,n):'';
let screen='home';
let supplemental=[], headwords=[], baseline=[], levelFilter='ALL', examMembership=new Map(), independentAudit=null;
const levels=['A1','A2','B1'];
const refLevel=r=>levels.includes(r.referenceLevel)?r.referenceLevel:'B1';
const refLabel=r=>r.referenceLevels?.length?'Personal reference · '+r.referenceLevels.map(l=>l+(r.referencePages?.[l]?' p. '+r.referencePages[l]:'')).join(' / '):r.examLevels?.length?'Exam reference · '+r.examLevels.join(' / '):'WortWeg · '+r.level;
const ready=r=>Boolean(r.en?.trim()&&r.my?.trim());
let pack=null,notes={},progress={},entries=[],page=1,filtered=[],session=null,main=new Map(),noun=new Map(),verbs=new Map(),verbMy=new Map(),verbEn=new Map(),special=new Map(),catalogReady=false;
function valid(p){return !!(p&&['wortweg-private-goethe-v1','wortweg-private-goethe-v2'].includes(p.schema)&&Array.isArray(p.entries)&&p.entries.length>0&&p.entries.length<=10000&&p.entries.every(r=>r&&typeof r.de==='string'&&r.de.trim()&&r.de.length<=150&&(r.page==null||(Number.isInteger(r.page)&&r.page>=1&&r.page<=200))&&(p.schema==='wortweg-private-goethe-v1'||levels.includes(r.referenceLevel))))}
function mergePack(old,incoming,selected){
 const rows=new Map();
 for(const [p,isNew] of [[old,false],[incoming,true]])for(const r of p?.entries||[]){
  const lv=p.schema==='wortweg-private-goethe-v1'?'B1':refLevel(r);
  const x={...r,de:norm(r.de),referenceLevel:lv}, k=lv+'\u0000'+norm(r.de);
  const prev=rows.get(k);rows.set(k,prev?{...prev,...x,en:x.en||prev.en,my:x.my||x.mm||prev.my||prev.mm}:x);
 }
 const result={schema:'wortweg-private-goethe-v2',entries:[...rows.values()]};
 if(!valid(result))throw Error('Merged pack exceeds limits or contains invalid rows');
 return result;
}
function parsePersonal(text,selected){
 const t=text.replace(/^\uFEFF/,'').trim();if(t.startsWith('{')||t.startsWith('['))return JSON.parse(t);
 const entries=t.split(/\r?\n/).filter(line=>line.trim()&&!/^(de|german|deutsch)\t(en|english|englisch)(\t|$)/i.test(line)).map(line=>{const [de,en='',my='']=line.split('\t');return {de:norm(de),en:en.trim(),my:my.trim(),referenceLevel:selected}});
 return {schema:'wortweg-private-goethe-v2',entries};
}
function serialize(){return {pack,notes,progress}}
function persist(){try{localStorage.setItem(key,JSON.stringify(serialize()));return true}catch{$('status').textContent='Storage unavailable or full. Export your personal progress before closing.';return false}}
function restore(){try{const s=JSON.parse(localStorage.getItem(key)||'null');if(s&&typeof s==='object'){if(valid(s.pack))pack=s.pack;notes=s.notes&&typeof s.notes==='object'?s.notes:{};progress=s.progress&&typeof s.progress==='object'?s.progress:{}}}catch{}}
function byKey(map,k,v){if(!map.has(k))map.set(k,v)}
async function loadJSON(path){try{const r=await fetch(path);return r.ok?await r.json():null}catch{return null}}
async function catalog(){
 const [html,v,m,specialSource,live,headwordData,...glosses]=await Promise.all([fetch('./index.html').then(r=>r.ok?r.text():'').catch(()=>''),loadJSON('./assets/german-verbs-lifetime.json'),loadJSON('./assets/german-verbs-myanmar.json'),fetch('./special-vocabulary.js').then(r=>r.ok?r.text():'').catch(()=>''),loadJSON('./content/v1/pack.json'),loadJSON('./assets/exam-headword-supplement.json'),...Array.from({length:6},(_,i)=>loadJSON('./assets/verb-lifetime-0'+i+'.json'))]);
 try{const b=JSON.parse(html.match(/<script\s+type="application\/json"\s+id="data">([\s\S]*?)<\/script>/)[1]);for(const w of [...(b.bank||[]),...(b.curated||[])])byKey(main,norm(w.de),w);baseline=(b.bank||[]).filter(w=>levels.includes(w.level)).map(w=>({de:w.de,en:w.en,my:w.mm,level:w.level,builtIn:true}));catalogReady=main.size>0}catch{}
 supplemental=(live?.lessons||[]).filter(l=>l.id?.startsWith('exam-gap-')&&levels.includes(l.level)).flatMap(l=>l.words.map(w=>({...w,level:l.level,builtIn:true,supplement:true})));
 independentAudit=headwordData?.independentAudit||null;examMembership=new Map(Object.entries(headwordData?.examMembership||{}).map(([de,lv])=>[norm(de),lv.filter(x=>levels.includes(x))]));
 headwords=headwordData?.schema===1&&Array.isArray(headwordData.entries)?headwordData.entries.filter(w=>typeof w.de==='string'&&w.de.trim()&&levels.includes(w.level)).map(w=>({de:w.de,level:w.level,en:short(w.en,800),my:short(w.my,800),meaningSource:short(w.meaningSource,160),headwordSource:short(w.headwordSource,160),legacyDe:short(w.legacyDe,150),builtIn:true,headword:true})):[];
 for(const w of headwords){if(!w.legacyDe||w.legacyDe===w.de)continue;for(const store of [notes,progress]){if(Object.hasOwn(store,w.legacyDe)&&!Object.hasOwn(store,w.de))Object.defineProperty(store,w.de,{value:{...store[w.legacyDe]},writable:true,enumerable:true,configurable:true})}}
 for(const w of window.WortWegNounExpansion?.entries||[])byKey(noun,norm(w.de),w);
 try{const source=JSON.parse(specialSource.match(/const CATEGORIES=(\[[\s\S]*?\]);/)[1]);for(const c of source)for(const w of c.words||[])byKey(special,norm(w.de),w)}catch{}
 for(const w of v?.rows||[])byKey(verbs,norm(w[0]),w);
 for(const w of m?.rows||[])byKey(verbMy,norm(w[0]),w[1]);
 for(const g of glosses)for(const w of g?.entries||[])if(typeof w[3]==='string'&&w[3].trim())byKey(verbEn,norm(w[0]),w[3]);
 rebuild();render();
}
function rebuild(){
 const merged=new Map();entries=[];
 for(const raw of [...baseline,...supplemental,...headwords,...(pack?.entries||[])]){
  const de=norm(raw.de);if(!de)continue;
  const prev=merged.get(de);
  const refs=new Set(prev?.referenceLevels||[]),referencePages={...prev?.referencePages};
  if(!raw.builtIn){const lv=refLevel(raw);refs.add(lv);if(raw.page)referencePages[lv]=raw.page;}
  merged.set(de,{...prev,...raw,de,en:raw.en||prev?.en,my:raw.my||raw.mm||prev?.my,referenceLevels:[...refs],referencePages,builtIn:!!raw.builtIn&&!refs.size});
 }
 for(const raw of merged.values()){
 const de=raw.de;
 const id=de;const base=main.get(de),n=noun.get(de),sp=special.get(de);
 const verbKey=de.replace(/^sich /,'');const v=verbs.get(verbKey);
 const local=Object.hasOwn(notes,id)?notes[id]:{};
 const mm=short(raw.my||raw.mm,800)||base?.mm||base?.my||n?.my||sp?.my||verbMy.get(verbKey)||'';
 const en=short(raw.en,800)||base?.en||n?.en||sp?.en||verbEn.get(verbKey)||'';
 entries.push({id,de,page:raw.page,forms:short(raw.forms,400),example:short(raw.example,1800),group:!!raw.group,existing:!!base,en:local.en??en,my:local.my??mm,level:raw.level||base?.level||n?.level||refLevel(raw),referenceLevels:raw.referenceLevels,referencePages:raw.referencePages,examLevels:examMembership.get(de)||[],supplement:!!raw.supplement,headword:!!raw.headword,verb:v?{v1:v[0],v2:v[1],v3:v[2],aux:v[3]}:null,source:raw.headword?(raw.headwordSource||'PDF-derived German headword'):raw.supplement?'WortWeg exam supplement':base?'WortWeg main bank':n?'WortWeg noun expansion':sp?'WortWeg special vocabulary':v?'WortWeg verb reference':'New reference entry',mySource:local.my!==undefined?'Personal note':raw.my||raw.mm?(raw.meaningSource||'Supplemental translation · review'):base?.mm||base?.my?'Main bank':n?.my?'Noun expansion':sp?.my?'Special vocabulary':mm?'Machine-assisted verb gloss · verify':'Not available',enSource:local.en!==undefined?'Personal note':raw.en?(raw.meaningSource||'Supplemental translation · review'):base?.en||n?.en||sp?.en?'Existing WortWeg glossary':en?'Verb dictionary gloss · verify':'Not available'});
 }
}
function stat(label,value){const d=node('div','','stat');d.append(node('strong',String(value)),node('span',label,'muted'));return d}
function stats(){const d=$('stats');d.replaceChildren(stat('Available study entries',entries.length),stat('Imported reference words',entries.filter(r=>r.referenceLevels.length).length),stat('New exam supplement',entries.filter(r=>r.supplement).length),stat('Added German headwords',entries.filter(r=>r.headword).length),stat('Added words with both meanings',entries.filter(r=>r.headword&&ready(r)).length),stat('Existing main-bank words',catalogReady?entries.filter(r=>r.existing).length:'—'),stat('New to main bank',catalogReady?entries.filter(r=>!r.existing).length:'—'),stat('Both meanings present',entries.filter(r=>r.en&&r.my).length),stat('Known',entries.filter(r=>progress[r.id]?.known).length));for(const lv of levels){const exam=entries.filter(r=>r.examLevels.includes(lv)),target=independentAudit?.levels?.[lv]?.reference;if(target)d.append(stat(lv+' independent alphabetical reference',exam.length+' / '+target+' ('+Math.round(100*exam.length/target)+'%)'),stat(lv+' reference words with both meanings',exam.filter(ready).length+' / '+target));const refs=entries.filter(r=>r.referenceLevels.includes(lv));const covered=refs.filter(r=>r.existing||r.supplement||r.headword).length;d.append(stat(lv+' imported reference · already in bank or supplement',refs.length?covered+' / '+refs.length+' ('+Math.round(100*covered/refs.length)+'%)':'Not imported'));}}
function status(){const missing=entries.filter(r=>!ready(r)).length;$('status').textContent=(catalogReady?'Main bank loaded. '+(supplemental.length?'Exam supplement loaded. ':'Exam supplement not available; try online. '):'Loading built-in vocabulary; if offline, reopen after first connection. ')+missing+' entries need at least one meaning. '+(pack?'Personal reference imported; verify against the PDF. ':'Independent alphabetical cross-check available. Thematic groups, senses and translation accuracy are not certified; compare official PDFs.');}
function row(r){
 const d=node('article','','entry'),h=node('h3',r.de),b=node('span',refLabel(r),'badge');d.append(h,b,node('p',(catalogReady?(r.existing?'Existing · ':'New to main bank · '):'Unconfirmed · ')+r.source+' · '+r.level,'muted'));
 if(r.forms&&r.forms!==r.de)d.append(node('p',r.forms));if(r.verb)d.append(node('p','V1 '+r.verb.v1+' · V2 '+r.verb.v2+' · V3 '+r.verb.v3+' · '+r.verb.aux,'muted'));
 if(r.example)d.append(node('p','Source example (check page): '+r.example,'muted'));
 const fields=node('div','','fields');for(const [field,label] of [['en','English'],['my','Myanmar']]){const l=node('label',label+' · '+(field==='en'?r.enSource:r.mySource));const input=node('input');input.value=r[field];input.placeholder='Add verified meaning';input.setAttribute('aria-label',label+' meaning for '+r.de);input.addEventListener('change',()=>{if(!Object.hasOwn(notes,r.id))Object.defineProperty(notes,r.id,{value:{},writable:true,enumerable:true,configurable:true});notes[r.id][field]=input.value.trim();r[field]=input.value.trim();persist();stats();status()});l.append(input);fields.append(l)}d.append(fields);
 const a=node('div','','actions'),sp=node('button','Hear German');sp.onclick=()=>speak(r.de);const dict=node('a','Dictionary ↗');dict.href='https://www.dict.cc/?s='+encodeURIComponent(r.de.replace(/^(der|die|das) /,''));dict.target='_blank';dict.rel='noopener noreferrer';const mark=node('button',progress[r.id]?.known?'Known ✓':'Mark known');mark.onclick=()=>{record(r,!progress[r.id]?.known);render()};a.append(sp,dict,mark);d.append(a);return d
}
function speak(t){try{if(window.WortWegAudio?.speak){window.WortWegAudio.speak(t);return}const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';speechSynthesis.cancel();speechSynthesis.speak(u)}catch{$('status').textContent='German speech is unavailable on this device.'}}
function screenView(){const actual=!entries.length?'home':screen;for(const id of ['studioHero','studioImport','studioMenu'])$(id).hidden=actual!=='home';$('studioMenu').hidden=actual!=='home'||!entries.length;$('workspace').hidden=actual!=='browse';$('practice').hidden=actual!=='practice';$('studioBack').hidden=actual==='home';$('studioBack').textContent=actual==='practice'?'‹ Vocabulary':'‹ Studio';}
function openView(view,filter){screen=view;if(filter!==undefined){$('filter').value=filter;$('search').value='';page=1;}render();window.scrollTo(0,0);}
function render(){stats();status();screenView();if(!entries.length)return;const q=fold($('search').value),f=$('filter').value;filtered=entries.filter(r=>(levelFilter==='ALL'||(f==='exam'?r.examLevels.includes(levelFilter):r.level===levelFilter||r.referenceLevels.includes(levelFilter)))&&(f==='all'||(f==='exam'&&r.examLevels.length)||(f==='reference'&&r.referenceLevels.length)||(f==='supplement'&&r.supplement)||(f==='headwords'&&r.headword)||(f==='existing'&&catalogReady&&r.existing)||(f==='new'&&catalogReady&&!r.existing)||(f==='missing'&&(!r.en||!r.my))||(f==='review'&&!progress[r.id]?.known)||(f==='known'&&progress[r.id]?.known))&&(!q||[r.de,r.en,r.my,r.forms].some(x=>fold(x).includes(q))));
 page=Math.max(1,Math.min(page,Math.ceil(filtered.length/pageSize)||1));$('items').replaceChildren(...filtered.slice((page-1)*pageSize,page*pageSize).map(row));$('count').textContent=filtered.length+' matching entries';$('page').textContent=page+' / '+(Math.ceil(filtered.length/pageSize)||1);$('prev').disabled=page===1;$('next').disabled=page*pageSize>=filtered.length;$('start').disabled=!filtered.some(r=>r.en&&r.my);$('mcq').disabled=new Set(filtered.filter(ready).map(r=>r.en)).size<4;}
function record(r,known){const old=Object.hasOwn(progress,r.id)?progress[r.id]:{};Object.defineProperty(progress,r.id,{value:{known,attempts:(old.attempts||0)+1,updated:new Date().toISOString()},writable:true,enumerable:true,configurable:true});persist();}
function shuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function start(mode){let pool=filtered.filter(ready);if(!pool.length||(mode==='mcq'&&new Set(pool.map(r=>r.en)).size<4))return;session={mode,pool:shuffle(pool).sort((a,b)=>Number(!!progress[a.id]?.known)-Number(!!progress[b.id]?.known)),i:0,revealed:false};screen='practice';screenView();draw();window.scrollTo(0,0);}
function draw(){const card=$('card');card.replaceChildren();if(!session)return;const r=session.pool[session.i];if(!r){card.append(node('h2','Session complete'),node('p','Your practice history is saved locally.'));$('reveal').disabled=$('miss').disabled=$('know').disabled=true;return}
 $('practiceCount').textContent=(session.i+1)+' / '+session.pool.length+' · '+(session.mode==='mcq'?'Multiple choice':'Flashcards');card.append(node('span',refLabel(r),'badge'),node('h2',r.de));const audio=node('button','Hear German');audio.onclick=()=>speak(r.de);card.append(audio);$('reveal').disabled=false;$('know').disabled=$('miss').disabled=true;
 if(session.mode==='mcq'){const alternatives=shuffle(session.pool.filter(x=>x.en&&x.en!==r.en)).filter((x,i,a)=>a.findIndex(y=>y.en===x.en)===i).slice(0,3);const opts=shuffle([r,...alternatives]);const choices=node('div','','actions');for(const o of opts){const b=node('button',o.en);b.onclick=()=>{for(const t of choices.children)t.disabled=true;card.append(node('p',o.id===r.id?'Correct ✓':'Review: '+r.en));session.revealed=true;session.correct=o.id===r.id;$('know').disabled=!session.correct;$('miss').disabled=false;$('reveal').disabled=true;answer(r)};choices.append(b)}card.append(choices);$('reveal').disabled=true;}
}
function answer(r){$('card').append(node('p','English: '+(r.en||'Not yet supplied')),node('p','Myanmar: '+(r.my||'Not yet supplied')),node('p',r.forms||r.de));if(r.example)$('card').append(node('p',r.example,'muted'));}
function next(known){if(!session||!session.revealed)return;const r=session.pool[session.i];if(!r)return;record(r,session.mode==='mcq'?Boolean(known&&session.correct):known);session.i++;session.revealed=false;session.correct=false;draw();stats();}
$('reveal').onclick=()=>{if(!session||session.revealed)return;const r=session.pool[session.i];if(!r)return;session.revealed=true;answer(r);$('reveal').disabled=true;$('know').disabled=$('miss').disabled=false};
$('know').onclick=()=>next(true);$('miss').onclick=()=>next(false);$('end').onclick=()=>{session=null;openView('browse')};$('start').onclick=()=>start('flash');$('mcq').onclick=()=>start('mcq');$('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()};$('search').oninput=$('filter').onchange=()=>{page=1;render()};
$('import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>5000000)throw Error('File too large');const selected=$('importLevel').value;const data=parsePersonal(await file.text(),selected);const candidate=data.pack||data;if(data.pack===null&&data.notes&&data.progress){notes={...notes,...data.notes};progress={...progress,...data.progress};rebuild();persist();render();return}if(!valid(candidate))throw Error('Invalid personal JSON/TSV vocabulary pack');pack=mergePack(pack,candidate,selected);if(data.pack){notes=data.notes&&typeof data.notes==='object'?{...notes,...data.notes}:notes;progress=data.progress&&typeof data.progress==='object'?{...progress,...data.progress}:progress}rebuild();persist();page=1;render()}catch(err){$('status').textContent='Import failed: '+err.message}finally{e.target.value=''}};
$('backup').onclick=()=>{if(!entries.length){$('status').textContent='No study entries yet.';return}const url=URL.createObjectURL(new Blob([JSON.stringify(serialize())],{type:'application/json'}));const a=node('a');a.href=url;a.download='WortWeg-A1-B1-personal-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
$('studioBack').onclick=()=>{if(screen==='practice'){session=null;openView('browse')}else openView('home')};document.querySelectorAll('[data-studio-filter]').forEach(b=>b.onclick=()=>openView('browse',b.dataset.studioFilter));window.addEventListener('keydown',e=>{if(e.key==='Escape'&&screen!=='home')$('studioBack').click()});$('studyLevel').onchange=()=>{levelFilter=$('studyLevel').value;page=1;render()};restore();rebuild();render();catalog();})();