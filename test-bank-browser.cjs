const fs=require('node:fs');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const html=fs.readFileSync('index.html','utf8');
const bank=JSON.parse(html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]).bank;
assert.equal(bank.length,10876,'The shipped Word Bank contains all 10,876 A1-C2 entries');
const errors=[];
const dom=new JSDOM(html,{
 url:'https://eric9435.github.io/wortweg-370/',
 runScripts:'dangerously',
 beforeParse(w){
  w.scrollTo=()=>{};w.structuredClone=structuredClone;
  w.addEventListener('error',e=>errors.push(e.message));
 }
});
const w=dom.window;
const $=id=>w.document.getElementById(id);
let lastSpoken=null;w.WortWegAudio={speak:de=>{lastSpoken=de;}};
w.eval(fs.readFileSync('bank-browser.js','utf8'));
w.WortWeg.navigate('bank');
assert.deepEqual(errors,[],'Original application and bank browser load without errors');
const visible=()=>w.document.querySelectorAll('#wordList .ww-bank-entry');
const summary=()=>w.WortWegBank.getSummary();
const change=(el,val,type='change')=>{el.value=val;el.dispatchEvent(new w.Event(type,{bubbles:true}));};
assert.equal(w.WortWegBank.getView(),'levels');
assert.equal(visible().length,0,'No word cards loaded on the chooser');
const pickLevel=lv=>$('ww-bank-level-chooser').querySelector('[data-level="'+lv+'"]').click();
for(const lv of ['A1','A2','B1','B2','C1','C2','ALL']){
 const expected=bank.filter(x=>lv==='ALL'||x.level===lv);
 pickLevel(lv);
 assert.equal(w.WortWegBank.getView(),'words');
 assert.equal($('ww-bank-level-chooser').hidden,true);
 assert.equal(summary().total,10876);
 assert.equal(summary().matches,expected.length);
 assert.equal(summary().shown,expected.length);
 assert.equal(summary().mode,'continuous');
 assert.equal(summary().pages,null);
 assert.equal(visible().length,expected.length,lv+' all entries in one list');
 assert.deepEqual([...visible()].map(x=>x.dataset.wordId),expected.map(x=>String(x.id)),lv+' exact full ordered list');
 assert.equal($('wordSearch').closest('.form-grid').hidden,true);
 assert.equal($('practiceBank').closest('.spread').hidden,true);
 assert.equal($('ww-bank-page-size'),null);
 assert.equal($('ww-bank-goethe-filter'),null);
 assert.equal($('ww-bank-more'),null);
 assert.equal(w.document.querySelector('.ww-goethe-bank-summary'),null);
 assert.equal(w.WortWegBank.back(),true);
 assert.equal(w.WortWegBank.getView(),'levels');
 assert.equal(visible().length,0);
}
pickLevel('B1');
$('ww-bank-listen').click();
assert.equal($('ww-bank-player').hidden,false);
assert.ok($('ww-bank-player').textContent.includes('Myanmar voice is not detected'));
assert.equal(w.document.querySelector('.ww-bank-player-de').textContent,bank.find(x=>x.level==='B1').de);
assert.equal($('ww-bank-player').querySelector('select').value,'all');
$('ww-bank-player').querySelector('[aria-label="Close listening player"]').click();
assert.equal($('ww-bank-player').hidden,true);
const spoken=visible()[0];spoken.querySelector('button').click();
assert.equal(lastSpoken,bank.find(x=>String(x.id)===spoken.dataset.wordId).de);
w.WortWegBank.back();
$('ww-bank-goethe-open').click();
assert.equal(summary().shown,w.WortWegBank.getGoetheSummary().matchedRecords);
assert.ok(summary().shown>900);
assert.ok([...visible()].every(n=>n.classList.contains('ww-goethe-official')&&n.querySelector('.ww-goethe-badge')));
assert.equal(w.WortWegBank.getGoethePage(bank[0]),14);
assert.equal(w.WortWegBank.getGoethePage(bank[2]),null);
w.WortWegBank.openLevel('ALL',false,true);
assert.equal($('wordSearch').closest('.form-grid').hidden,false);
const last=bank[bank.length-1];change($('wordSearch'),last.de,'input');
assert.ok([...visible()].some(n=>n.dataset.wordId===String(last.id)));
change($('wordSearch'),'impossible-query-zxv987','input');
assert.equal(summary().shown,0);
assert.ok($('wordList').textContent.includes('No matching words'));
assert.ok(fs.readFileSync('sw.js','utf8').includes("'./bank-browser.js','./bank-browser.css'"));
assert.ok(fs.readFileSync('mobile/scripts/prepare.mjs','utf8').includes("'bank-browser.css','bank-browser.js'"));
assert.ok(html.includes('if(window.WortWegBank?.render)return window.WortWegBank.render();'));
assert.deepEqual(errors,[]);
dom.window.close();
console.log('PASS: all six CEFR levels and full catalogue, one uninterrupted list, hidden controls, Goethe labels, audio, search, offline/native assets.');
