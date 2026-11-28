(()=>{'use strict';
const $=id=>document.getElementById(id), key='wortweg-goethe-private-v1', pageSize=30;
const node=(tag,text='',cls='')=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el};
const norm=s=>String(s||'').normalize('NFC').replace(/\s+/g,' ').trim();
const fold=s=>norm(s).toLocaleLowerCase('de');
const short=(s,n)=>typeof s==='string'?s.slice(0,n):'';
let screen='home';
let pack=null,notes={},progress={},entries=[],page=1,filtered=[],session=null,main=new Map(),noun=new Map(),verbs=new Map(),verbMy=new Map(),verbEn=new Map(),special=new Map(),catalogReady=false;
function valid(p){return p&&p.schema==='wortweg-private-goethe-v1'&&Array.isArray(p.entries)&&p.entries.length>0&&p.entries.length<=5000&&p.entries.every(r=>typeof r.de==='string'&&r.de.trim()&&r.de.length<=120&&Number.isInteger(r.page)&&r.page>=8&&r.page<=102)}
function serialize(){return {pack,notes,progress}}
function persist(){try{localStorage.setItem(key,JSON.stringify(serialize()));return true}catch{$('status').textContent='Storage unavailable or full. Export your personal progress before closing.';return false}}
function restore(){try{const s=JSON.parse(localStorage.getItem(key)||'null');if(valid(s?.pack)){pack=s.pack;notes=s.notes&&typeof s.notes==='object'?s.notes:{};progress=s.progress&&typeof s.progress==='object'?s.progress:{}}}catch{}}
function byKey(map,k,v){if(!map.has(k))map.set(k,v)}
async function loadJSON(path){try{const r=await fetch(path);return r.ok?await r.json():null}catch{return null}}
async function catalog(){
 const [html,v,m,specialSource,...glosses]=await Promise.all([fetch('./index.html').then(r=>r.ok?r.text():'').catch(()=>''),loadJSON('./assets/german-verbs-lifetime.json'),loadJSON('./assets/german-verbs-myanmar.json'),fetch('./special-vocabulary.js').then(r=>r.ok?r.text():'').catch(()=>''),...Array.from({length:6},(_,i)=>loadJSON('./assets/verb-lifetime-0'+i+'.json'))]);
 try{const b=JSON.parse(html.match(/<script\s+type="application\/json"\s+id="data">([\s\S]*?)<\/script>/)[1]);for(const w of [...(b.bank||[]),...(b.curated||[])])byKey(main,norm(w.de),w);catalogReady=main.size>0}catch{}
 for(const w of window.WortWegNounExpansion?.entries||[])byKey(noun,norm(w.de),w);
 try{const source=JSON.parse(specialSource.match(/const CATEGORIES=(\[[\s\S]*?\]);/)[1]);for(const c of source)for(const w of c.words||[])byKey(special,norm(w.de),w)}catch{}
 for(const w of v?.rows||[])byKey(verbs,norm(w[0]),w);
 for(const w of m?.rows||[])byKey(verbMy,norm(w[0]),w[1]);
 for(const g of glosses)for(const w of g?.entries||[])if(typeof w[3]==='string'&&w[3].trim())byKey(verbEn,norm(w[0]),w[3]);
 rebuild();if(pack)render();
}
function rebuild(){
 if(!pack){entries=[];return}
 const seen=new Set();entries=[];
 for(const raw of pack.entries){
 const de=norm(raw.de);if(seen.has(de))continue;seen.add(de);
 const id=de;const base=main.get(de),n=noun.get(de),sp=special.get(de);
 const verbKey=de.replace(/^sich /,'');const v=verbs.get(verbKey);
 const local=Object.hasOwn(notes,id)?notes[id]:{};
 const mm=short(raw.my||raw.mm,800)||base?.mm||base?.my||n?.my||sp?.my||verbMy.get(verbKey)||'';
 const en=short(raw.en,800)||base?.en||n?.en||sp?.en||verbEn.get(verbKey)||'';
 entries.push({id,de,page:raw.page,forms:short(raw.forms,400),example:short(raw.example,1800),group:!!raw.group,existing:!!base,en:local.en??en,my:local.my??mm,level:base?.level||n?.level||'B1 reference',verb:v?{v1:v[0],v2:v[1],v3:v[2],aux:v[3]}:null,source:base?'WortWeg main bank':n?'WortWeg noun expansion':sp?'WortWeg special vocabulary':v?'WortWeg verb reference':'New reference entry',mySource:local.my!==undefined?'Personal note':raw.my||raw.mm?'Supplemental translation · review':base?.mm||base?.my?'Main bank':n?.my?'Noun expansion':sp?.my?'Special vocabulary':mm?'Machine-assisted verb gloss · verify':'Not available',enSource:local.en!==undefined?'Personal note':raw.en?'Supplemental translation · review':base?.en||n?.en||sp?.en?'Existing WortWeg glossary':en?'Verb dictionary gloss · verify':'Not available'});
 }
}
function stat(label,value){const d=node('div','','stat');d.append(node('strong',String(value)),node('span',label,'muted'));return d}
function stats(){const d=$('stats');d.replaceChildren(stat('Imported entries',entries.length),stat('Existing main-bank words',catalogReady?entries.filter(r=>r.existing).length:'—'),stat('New to main bank',catalogReady?entries.filter(r=>!r.existing).length:'—'),stat('Both meanings present',entries.filter(r=>r.en&&r.my).length),stat('Known',entries.filter(r=>progress[r.id]?.known).length));}
function status(){if(!pack)return;const missing=entries.filter(r=>!r.en||!r.my).length;$('status').textContent=(catalogReady?'Main bank merged. ':'Main bank not yet available; new/existing counts are unconfirmed. ')+missing+' entries need at least one meaning. Import stays on this device. Source-derived headwords and examples need checking against the PDF.'}
function row(r){
 const d=node('article','','entry'),h=node('h3',r.de),b=node('span','Goethe B1 · p. '+r.page,'badge');d.append(h,b,node('p',(catalogReady?(r.existing?'Existing · ':'New to main bank · '):'Unconfirmed · ')+r.source+' · '+r.level,'muted'));
 if(r.forms&&r.forms!==r.de)d.append(node('p',r.forms));if(r.verb)d.append(node('p','V1 '+r.verb.v1+' · V2 '+r.verb.v2+' · V3 '+r.verb.v3+' · '+r.verb.aux,'muted'));
 if(r.example)d.append(node('p','Source example (check page): '+r.example,'muted'));
 const fields=node('div','','fields');for(const [field,label] of [['en','English'],['my','Myanmar']]){const l=node('label',label+' · '+(field==='en'?r.enSource:r.mySource));const input=node('input');input.value=r[field];input.placeholder='Add verified meaning';input.setAttribute('aria-label',label+' meaning for '+r.de);input.addEventListener('change',()=>{if(!Object.hasOwn(notes,r.id))Object.defineProperty(notes,r.id,{value:{},writable:true,enumerable:true,configurable:true});notes[r.id][field]=input.value.trim();r[field]=input.value.trim();persist();stats();status()});l.append(input);fields.append(l)}d.append(fields);
 const a=node('div','','actions'),sp=node('button','Hear German');sp.onclick=()=>speak(r.de);const dict=node('a','Dictionary ↗');dict.href='https://www.dict.cc/?s='+encodeURIComponent(r.de.replace(/^(der|die|das) /,''));dict.target='_blank';dict.rel='noopener noreferrer';const mark=node('button',progress[r.id]?.known?'Known ✓':'Mark known');mark.onclick=()=>{record(r,!progress[r.id]?.known);render()};a.append(sp,dict,mark);d.append(a);return d
}
function speak(t){try{const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';speechSynthesis.cancel();speechSynthesis.speak(u)}catch{$('status').textContent='German speech is unavailable on this device.'}}
function screenView(){const actual=!pack?'home':screen;for(const id of ['studioHero','studioImport','studioMenu'])$(id).hidden=actual!=='home';$('studioMenu').hidden=actual!=='home'||!pack;$('workspace').hidden=actual!=='browse';$('practice').hidden=actual!=='practice';$('studioBack').hidden=actual==='home';$('studioBack').textContent=actual==='practice'?'‹ Vocabulary':'‹ Studio';}
function openView(view,filter){screen=view;if(filter!==undefined){$('filter').value=filter;$('search').value='';page=1;}render();window.scrollTo(0,0);}
function render(){stats();status();screenView();if(!pack)return;const q=fold($('search').value),f=$('filter').value;filtered=entries.filter(r=>(f==='all'||(f==='existing'&&catalogReady&&r.existing)||(f==='new'&&catalogReady&&!r.existing)||(f==='missing'&&(!r.en||!r.my))||(f==='review'&&!progress[r.id]?.known)||(f==='known'&&progress[r.id]?.known))&&(!q||[r.de,r.en,r.my,r.forms].some(x=>fold(x).includes(q))));
 page=Math.max(1,Math.min(page,Math.ceil(filtered.length/pageSize)||1));$('items').replaceChildren(...filtered.slice((page-1)*pageSize,page*pageSize).map(row));$('count').textContent=filtered.length+' matching entries';$('page').textContent=page+' / '+(Math.ceil(filtered.length/pageSize)||1);$('prev').disabled=page===1;$('next').disabled=page*pageSize>=filtered.length;$('start').disabled=!filtered.some(r=>r.en&&r.my);$('mcq').disabled=filtered.filter(r=>r.en&&r.my).length<4;}
function record(r,known){const old=Object.hasOwn(progress,r.id)?progress[r.id]:{};Object.defineProperty(progress,r.id,{value:{known,attempts:(old.attempts||0)+1,updated:new Date().toISOString()},writable:true,enumerable:true,configurable:true});persist();}
function shuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function start(mode){let pool=filtered.filter(r=>r.en&&r.my);if(!pool.length)return;session={mode,pool:shuffle(pool).sort((a,b)=>Number(!!progress[a.id]?.known)-Number(!!progress[b.id]?.known)),i:0,revealed:false};screen='practice';screenView();draw();window.scrollTo(0,0);}
function draw(){const card=$('card');card.replaceChildren();if(!session)return;const r=session.pool[session.i];if(!r){card.append(node('h2','Session complete'),node('p','Your practice history is saved locally.'));$('reveal').disabled=$('miss').disabled=$('know').disabled=true;return}
 $('practiceCount').textContent=(session.i+1)+' / '+session.pool.length+' · '+(session.mode==='mcq'?'Multiple choice':'Flashcards');card.append(node('span','Goethe B1 · p. '+r.page,'badge'),node('h2',r.de));const audio=node('button','Hear German');audio.onclick=()=>speak(r.de);card.append(audio);$('reveal').disabled=false;$('know').disabled=$('miss').disabled=true;
 if(session.mode==='mcq'){const alternatives=shuffle(entries.filter(x=>x.en&&x.en!==r.en)).filter((x,i,a)=>a.findIndex(y=>y.en===x.en)===i).slice(0,3);const opts=shuffle([r,...alternatives]);const choices=node('div','','actions');for(const o of opts){const b=node('button',o.en);b.onclick=()=>{for(const t of choices.children)t.disabled=true;card.append(node('p',o.id===r.id?'Correct ✓':'Review: '+r.en));session.revealed=true;$('know').disabled=$('miss').disabled=false;$('reveal').disabled=true;answer(r)};choices.append(b)}card.append(choices);$('reveal').disabled=true;}
}
function answer(r){$('card').append(node('p','English: '+(r.en||'Not yet supplied')),node('p','Myanmar: '+(r.my||'Not yet supplied')),node('p',r.forms||r.de));if(r.example)$('card').append(node('p',r.example,'muted'));}
function next(known){if(!session||!session.revealed)return;const r=session.pool[session.i];if(!r)return;record(r,known);session.i++;session.revealed=false;draw();stats();}
$('reveal').onclick=()=>{if(!session||session.revealed)return;const r=session.pool[session.i];if(!r)return;session.revealed=true;answer(r);$('reveal').disabled=true;$('know').disabled=$('miss').disabled=false};
$('know').onclick=()=>next(true);$('miss').onclick=()=>next(false);$('end').onclick=()=>{session=null;openView('browse')};$('start').onclick=()=>start('flash');$('mcq').onclick=()=>start('mcq');$('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()};$('search').oninput=$('filter').onchange=()=>{page=1;render()};
$('import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>5000000)throw Error('File too large');const data=JSON.parse(await file.text());const candidate=data.pack||data;if(!valid(candidate))throw Error('Not a valid WortWeg personal reference pack');pack=candidate;if(data.pack){notes=data.notes&&typeof data.notes==='object'?data.notes:notes;progress=data.progress&&typeof data.progress==='object'?data.progress:progress}rebuild();persist();page=1;render()}catch(err){$('status').textContent='Import failed: '+err.message}finally{e.target.value=''}};
$('backup').onclick=()=>{if(!pack){$('status').textContent='Import a personal pack first.';return}const url=URL.createObjectURL(new Blob([JSON.stringify(serialize())],{type:'application/json'}));const a=node('a');a.href=url;a.download='WortWeg-B1-personal-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
$('studioBack').onclick=()=>{if(screen==='practice'){session=null;openView('browse')}else openView('home')};document.querySelectorAll('[data-studio-filter]').forEach(b=>b.onclick=()=>openView('browse',b.dataset.studioFilter));window.addEventListener('keydown',e=>{if(e.key==='Escape'&&screen!=='home')$('studioBack').click()});restore();rebuild();render();catalog();})();