/* Special Vocabulary: catalog, navigation, translations, quiz and profile isolation. */
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const source=fs.readFileSync('special-vocabulary.js','utf8');
new vm.Script(source,{filename:'special-vocabulary.js'});
const html='<!doctype html><html><head></head><body class="ww-game-interface"><main>'+
'<section id="dashboard" class="section active"></section></main></body></html>';
const dom=new JSDOM(html,{url:'https://example.org/',runScripts:'outside-only'});
const w=dom.window;w.scrollTo=()=>{};
w.WortWegAccountSnapshot={uid:'accountA'};
let spoken='';
w.WortWegAudio={speak:de=>spoken=de};
const existingProgress={answered:40,correct:31};
w.WortWeg={navigate:id=>w.document.querySelectorAll('.section').forEach(s=>s.classList.toggle('active',s.id===id)),getProgress:()=>existingProgress};
w.eval(source);
const $=id=>w.document.getElementById(id);
const api=w.WortWegSpecialVocabulary;
assert.ok(api,'API is available');
assert.deepEqual(Array.from(api.getCategories(),c=>c.id),
 ['conjunctions','prepositions','interjections','directions','numbers','clock']);
assert.equal(api.getCategories().reduce((n,c)=>n+c.count,0),347);
assert.ok(fs.readFileSync('home-refresh.js','utf8').includes('WortWegSpecialVocabulary'));
for(const asset of ['special-vocabulary.js','special-vocabulary.css']){
 assert.ok(fs.readFileSync('sw.js','utf8').includes(asset),'PWA cache contains '+asset);
 assert.ok(fs.readFileSync('mobile/scripts/prepare.mjs','utf8').includes(asset),'Android bundle contains '+asset);
}
api.open();
assert.ok($('ww-special-vocab').classList.contains('active'),'Screen navigates correctly');
assert.equal($('ww-special-categories').hidden,false,'Category chooser opens first');assert.equal($('ww-special-list').hidden,true,'Words not stacked beneath chooser');$('ww-special-categories').querySelector('[data-category="all"]').click();assert.equal($('ww-special-categories').hidden,true,'Choosing a category replaces chooser');
assert.equal($('ww-special-list').querySelectorAll('.ww-special-card').length,1,
 'Window-by-window view renders exactly one word');
assert.ok($('ww-special-list').textContent.includes('WINDOW BY WINDOW'));
assert.ok($('ww-special-pagination').textContent.includes('Word 1 of 347'));
const firstWord=$('ww-special-list').querySelector('.ww-special-word strong').textContent;
const navButtons=$('ww-special-pagination').querySelectorAll('button');
assert.equal(navButtons.length,2,'One-word window has previous and next controls');
assert.equal(navButtons[0].disabled,true,'Previous is disabled in first window');
navButtons[1].click();
assert.equal($('ww-special-list').querySelectorAll('.ww-special-card').length,1,
 'Navigating never displays multiple words');
assert.notEqual($('ww-special-list').querySelector('.ww-special-word strong').textContent,firstWord,
 'Next advances to the next vocabulary window');
assert.ok($('ww-special-pagination').textContent.includes('Word 2 of 347'));
$('ww-special-pagination').querySelectorAll('button')[0].click();
assert.equal($('ww-special-list').querySelector('.ww-special-word strong').textContent,firstWord,
 'Previous returns to the first vocabulary window');
const setCategory=id=>{api.back();$('ww-special-categories').querySelector('[data-category="'+id+'"]').click();};
function search(value){const input=$('ww-special-search');input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}))}
setCategory('conjunctions');search('deshalb');
assert.equal($('ww-special-list').querySelectorAll('.ww-special-card').length,1,'Search filters selected category');
assert.ok($('ww-special-list').textContent.includes('အဲ့ဒါကြောင့်'),'Myanmar translation is visible');
w.document.querySelector('#ww-special-list .ww-special-sound').click();
assert.equal(spoken,'deshalb','German pronunciation supported');
$('ww-special-practice').click();
assert.ok(!$('ww-special-quiz').hidden,'MCQ practice opens');assert.ok($('ww-special-list').hidden,'Quiz replaces word view');
assert.ok($('ww-special-quiz').textContent.includes('deshalb'));
const correct=[...w.document.querySelectorAll('.ww-special-option')].find(b=>b.textContent==="therefore / that's why");
assert.ok(correct,'Correct English meaning appears');
correct.click();
assert.ok($('ww-special-quiz').textContent.includes('Correct'));
assert.equal(api.getProgress().learned,1);
assert.equal(w.WortWeg.getProgress().answered,40,'Existing quiz history unchanged');
w.document.querySelector('#ww-special-quiz .ww-special-exit').click();
setCategory('numbers');search('siebzehn');
assert.equal($('ww-special-list').querySelectorAll('.ww-special-card').length,1,'German number filtering');
$('ww-special-practice').click();
const wrong=[...w.document.querySelectorAll('.ww-special-option')].find(b=>b.textContent!=='seventeen');
wrong.click();
assert.equal(api.getProgress().mistakes,1,'Wrong answers tracked separately');
w.document.querySelector('#ww-special-quiz .ww-special-exit').click();
assert.equal($('ww-special-review').disabled,false,'Review mistakes available');
$('ww-special-review').click();
assert.ok($('ww-special-quiz').textContent.includes('siebzehn'));
const correctAgain=[...w.document.querySelectorAll('.ww-special-option')].find(b=>b.textContent==='seventeen');
correctAgain.click();
assert.equal(api.getProgress().mistakes,0,'Correct review clears mistake');
assert.equal(api.getProgress().learned,2,'Correct answer marks as learned');
w.WortWegAccountSnapshot={uid:'accountB'};
w.dispatchEvent(new w.CustomEvent('wortweg:account',{detail:{uid:'accountB'}}));
assert.equal(api.getProgress().learned,0,'Second account progress isolated');
w.WortWegAccountSnapshot={uid:'accountA'};
w.dispatchEvent(new w.CustomEvent('wortweg:account',{detail:{uid:'accountA'}}));
assert.equal(api.getProgress().learned,2,'First account progress restored');
assert.ok(w.localStorage.getItem('wortweg370-special-vocabulary-v1:accountA'));
dom.window.close();
console.log('PASS: 347 entries, six categories, exactly one word window at a time, next/previous, translation search, audio, MCQ, review, account isolation, offline packaging.');
