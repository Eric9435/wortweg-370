/* Deterministic append-only sync from Goethe study source to the shared Word Bank.
 * All existing numerical IDs and order are retained; generated glosses stay marked draft.
 * Run node scripts/sync-exam-vocabulary.cjs; --check verifies the committed output. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p));
const write=(p,s)=>fs.writeFileSync(path.join(root,p),s,'utf8');
const levels=['A1','A2','B1','B2','C1','C2'];
const norm=s=>String(s??'').normalize('NFC').trim().replace(/\s+/g,' ');
const block=/<script type="application\/json" id="data">([\s\S]*?)<\/script>/;
function merge(original,head,pack,verbData){
 const data=JSON.parse(JSON.stringify(original)),old=original.bank,bank=data.bank;
 assert.ok(bank.every((w,i)=>w.id===i+1),'Original IDs must be contiguous and in original order');
 const byDe=new Map();for(const w of bank)if(!byDe.has(norm(w.de)))byDe.set(norm(w.de),w);
 const verbs=new Set((verbData.rows||[]).map(r=>norm(r[0])));
 const live=(pack.lessons||[]).filter(l=>l.id?.startsWith('exam-gap-')).flatMap(l=>l.words.map(w=>({...w,level:l.level,liveId:w.id})));
 const source=[...live,...head.entries],added=[];
 for(const raw of source){
  const de=norm(raw.de);assert.ok(de&&raw.en?.trim()&&/\p{Script=Myanmar}/u.test(raw.my||raw.mm||'')&&levels.includes(raw.level),'Invalid supplemental entry: '+de);
  let w=byDe.get(de);
  if(!w){
   const article=/^(der|die|das) /.exec(de)?.[1];
   const base=de.replace(/^sich /,'');
   const type=article?'noun':verbs.has(base)?'verb':/\s/.test(de)?'phrase':'vocabulary';
   w={id:bank.length+1,de,en:raw.en,mm:raw.my||raw.mm,pron:'',pronSource:'speech; written hint pending review',level:raw.level,type,source:'goethe-exam-supplement',meaningSource:raw.meaningSource||'WortWeg exam gap supplement'};
   bank.push(w);byDe.set(de,w);added.push(w);
  }
  if(raw.liveId&&!w.legacyLiveId)w.legacyLiveId=raw.liveId;
 }
 for(const [de,lv] of Object.entries(head.examMembership||{})){
  const w=byDe.get(norm(de));assert.ok(w,'Missing cross-checked Goethe word: '+de);w.examLevels=lv.slice();
 }
 assert.ok(bank.every((w,i)=>w.id===i+1),'Stable numeric IDs');
 for(let i=0;i<old.length;i++){for(const key of ['id','de','en','mm','pron','level','type'])assert.equal(bank[i][key],old[i][key],'Existing vocabulary record altered: '+old[i].id+' '+key);}
 const counts=Object.fromEntries(levels.map(lv=>[lv,bank.filter(w=>w.level===lv).length]));
 const coverage={};for(const lv of ['A1','A2','B1']){
  const expected=head.independentAudit.levels[lv].reference;
  const matched=bank.filter(w=>w.examLevels?.includes(lv));
  assert.equal(matched.length,expected,lv+' reference membership');
  assert.ok(matched.every(w=>w.en?.trim()&&w.mm?.trim()),lv+' bilingual reference');
  coverage[lv]=expected;
 }
 return {data,added:added.length,counts,coverage,total:bank.length};
}
function run(check=false){
 const html=read('index.html'),match=html.match(block);assert.ok(match,'Embedded word bank missing');
 const current=JSON.parse(match[1]);
 const result=merge(current,json('assets/exam-headword-supplement.json'),json('content/v1/pack.json'),json('assets/german-verbs-lifetime.json'));
 const next=html.replace(block,()=>'<script type="application/json" id="data">'+JSON.stringify(result.data).replace(/</g,'\\u003c')+'</script>');
 if(check){assert.equal(next,html,'Run the sync script to update the shared bank');assert.equal(result.added,0);}
 else if(next!==html)write('index.html',next);
 const summary={schema:1,scope:'Main Word Bank records; each record counted once by its primary CEFR level. Cross-level Goethe membership is tracked separately.',total:result.total,levels:result.counts,goetheAlphabeticalReference:result.coverage,originalIdsPreserved:Math.min(10876,result.total),source:'assets/exam-headword-supplement.json + content/v1/pack.json'};
 const report=JSON.stringify(summary,null,2)+'\n';
 if(check)assert.equal(read('assets/vocabulary-bank-summary.json'),report,'Summary mismatch');else write('assets/vocabulary-bank-summary.json',report);
 console.log(JSON.stringify({added:result.added,...summary},null,2));
 return result;
}
module.exports={merge,run};
if(require.main===module)run(process.argv.includes('--check'));
