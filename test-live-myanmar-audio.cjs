/* Actual live audio, no fake media or mocked TTS. */
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const {execFileSync}=require('node:child_process');
const BASE='https://eric9435.github.io/wortweg-370/';
const PACK='https://raw.githubusercontent.com/Eric9435/wortweg-370/myanmar-neural-audio/';
(async()=>{
 const response=await fetch(PACK+'manifest-v1.json',{cache:'no-cache'});
 assert.ok(response.ok,'Live neural pack is published');
 const m=await response.json();
 assert.equal(m.sample,false,'Full audio pack required');
 assert.equal(m.failedTranslations,0,'No failed audio generation');
 assert.match(m.provider,/Nara/);
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||execFileSync('which',['google-chrome'],{encoding:'utf8'}).trim(),headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage();
  if(process.argv.includes('--full')){
   await page.goto(BASE+'?audio-audit='+Date.now(),{waitUntil:'domcontentloaded',timeout:60000});
   const bank=await page.evaluate(()=>JSON.parse(document.getElementById('data').textContent).bank);
   const norm=t=>String(t||'').trim().normalize('NFC');
   let failures=0;
   for(const [lang,root] of [['de','https://raw.githubusercontent.com/Eric9435/wortweg-370/german-neural-audio/'],['my',PACK]]){
    const manifest=await (await fetch(root+'manifest-v1.json?audit='+Date.now(),{cache:'no-store'})).json();
    const keys=[...new Set(bank.map(w=>norm(lang==='de'?w.de:w.mm||w.my)))];
    assert.equal(manifest.sample,false);assert.equal(manifest.failedTranslations,0);
    const missing=keys.filter(k=>!manifest.entries[k]);assert.equal(missing.length,0,JSON.stringify(missing.slice(0,20)));
    const groups={};for(const k of keys){const [sh,offset,length,ipa]=manifest.entries[k];if(lang==='de')assert.ok(ipa,k);(groups[sh]??=[]).push([k,offset,length]);}
    let decoded=0,checked=0;const work=Object.entries(groups);let cursor=0;
    await Promise.all(Array.from({length:6},async()=>{const p=await browser.newPage();try{await p.goto(BASE+'?audio-worker='+Date.now(),{waitUntil:'domcontentloaded',timeout:60000});while(cursor<work.length){const [sh,entries]=work[cursor++];const result=await p.evaluate(async({root,sh,entries,size})=>{
      const errors=[];let passed=0;const res=await fetch(root+sh,{cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status+' '+sh);const bytes=await res.arrayBuffer();if(bytes.byteLength!==size)throw Error('Wrong shard size '+sh);const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');if(sh!=='pack-'+digest.slice(0,20)+'.bin')throw Error('Shard hash mismatch '+sh);const ctx=new OfflineAudioContext(1,1,22050);
      for(const [word,o,n] of entries){try{if(o<0||n<100||o+n>bytes.byteLength)throw Error('Invalid byte range');const b=await ctx.decodeAudioData(bytes.slice(o,o+n));let peak=0;for(let ch=0;ch<b.numberOfChannels;ch++){for(const s of b.getChannelData(ch)){if(!Number.isFinite(s))throw Error('Non-finite samples');peak=Math.max(peak,Math.abs(s));}}if(b.duration<0.08||peak<0.0001)throw Error('Silent or too short');passed++;}catch(e){errors.push({word,error:String(e)});}}return {passed,errors};
     },{root,sh,entries,size:manifest.shards[sh]});decoded+=result.passed;checked+=entries.length;failures+=result.errors.length;if(result.errors.length)console.error(lang,JSON.stringify(result.errors));if(checked%500<entries.length||checked===keys.length)console.log(lang,'decoded',decoded,'checked',checked,'expected',keys.length);}}finally{await p.close();}}));
    console.log('FULL AUDIO AUDIT',JSON.stringify({lang,expected:keys.length,checked,decoded,failed:checked-decoded}));assert.equal(checked,keys.length);assert.equal(decoded,keys.length);
   }assert.equal(failures,0);return;
  }
  await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  page.on('console',msg=>{if(msg.type()==='error')console.log('BROWSER',msg.text().slice(0,200))});
  await page.evaluateOnNewDocument(()=>{
   // Observe actual audio buffers; retain the genuine native Web Audio behavior.
   window.__wwAudioTrace=[];
   const proto=AudioBufferSourceNode.prototype, start=proto.start;
   proto.start=function(...args){
    const b=this.buffer;let peak=0;
    if(b)for(const v of b.getChannelData(0))peak=Math.max(peak,Math.abs(v));
    const trace={duration:b?.duration||0,peak,ended:false};
    window.__wwAudioTrace.push(trace);
    this.addEventListener('ended',()=>trace.ended=true,{once:true});
    return start.apply(this,args);
   };
   // Force the app's downloadable German path rather than relying on a headless OS voice.
   if(window.speechSynthesis)Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]});
  });
  await page.goto(BASE+'index.html?test=real-audio&fresh='+Date.now(),{waitUntil:'networkidle2',timeout:90000});
  // Pages may still be publishing when the push workflow starts.
  for(let retry=0;retry<10&&!await page.$('#ww-bank-speed');retry++){
   await new Promise(resolve=>setTimeout(resolve,10000));
   await page.reload({waitUntil:'networkidle2',timeout:90000});
  }
  await page.waitForFunction(()=>window.WortWegAudio?.speakAsync&&window.WortWegBank?.openLevel&&document.querySelector('.ww-bank-player-en'),{timeout:60000});
  try{
   await page.evaluate(()=>{window.WortWeg.navigate('bank');window.WortWegBank.showLevels();});
   await page.waitForFunction(()=>{const e=document.querySelector('#ww-bank-level-chooser [data-level="B1"]');return document.querySelector('#bank.active')&&e?.getClientRects().length&&getComputedStyle(e).visibility==='visible';},{timeout:30000});
   await page.click('#ww-bank-level-chooser [data-level="B1"]');
   await page.waitForSelector('#ww-bank-listen',{visible:true,timeout:30000});
  }catch(e){console.error('NAVIGATION DIAGNOSTICS',await page.evaluate(()=>{const info=sel=>{const el=document.querySelector(sel);if(!el)return null;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {html:el.outerHTML.slice(0,350),display:s.display,visibility:s.visibility,width:r.width,height:r.height,hidden:el.hidden};};return {url:location.href,page:document.body.dataset.page,active:[...document.querySelectorAll('.section.active')].map(e=>e.id),view:window.WortWegBank?.getView(),bank:info('#bank'),chooser:info('#ww-bank-level-chooser'),b1:info('#ww-bank-level-chooser [data-level="B1"]'),listen:info('#ww-bank-listen')};}));throw e;}
  await page.$eval('#ww-bank-listen',el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.click('#ww-bank-listen');
  const first=await page.evaluate(()=>document.querySelector('.ww-bank-player-my').textContent.trim().normalize('NFC'));
  assert.ok(m.entries[first],'First B1 word has real neural audio');
  const layout=await page.evaluate(()=>{const p=document.getElementById('ww-bank-player'),r=p.getBoundingClientRect();return {width:r.width,height:r.height,viewportWidth:innerWidth,viewportHeight:innerHeight,buttons:p.querySelectorAll('button').length,languages:[...p.querySelector('.ww-bank-player-stage').children].filter(e=>e.lang).map(e=>e.lang)};});
  assert.ok(Math.abs(layout.width-layout.viewportWidth)<2&&Math.abs(layout.height-layout.viewportHeight)<2,JSON.stringify(layout));assert.equal(layout.buttons,1);assert.deepEqual(layout.languages,['de','my','en']);console.log('PASS full-window German / Myanmar / English layout',JSON.stringify(layout));
  await page.waitForFunction(()=>window.__wwAudioTrace.filter(x=>x.ended).length>=2,{timeout:120000});
  const firstPair=await page.evaluate(()=>window.__wwAudioTrace.slice(0,2));
  assert.ok(firstPair.every(x=>x.duration>0.1&&x.peak>0.001&&x.ended),'German and Myanmar produced non-silent completed audio buffers');
  await page.evaluate(()=>document.querySelector('[aria-label="Close listening player"]').click());
  console.log('PASS actual B1 German → Myanmar playback',JSON.stringify(firstPair));
  await page.select('#ww-bank-speed','2.5');
  await page.evaluate(()=>{
   window.__wwAudioTrace.length=0;
   document.querySelector('#ww-listen-prefs input').value='1';
   document.querySelector('#ww-bank-listen').click();
  });
  await page.waitForFunction(()=>window.__wwAudioTrace.filter(x=>x.ended).length>=2,{timeout:30000});
  const fastPair=await page.evaluate(()=>window.__wwAudioTrace.slice(0,2));
  await page.evaluate(()=>document.querySelector('[aria-label="Close listening player"]').click());
  for(const [i,clip] of fastPair.entries()){
   assert.ok(clip.ended&&clip.peak>0.001&&Math.abs(clip.duration*2.5-firstPair[i].duration)<0.001,JSON.stringify({firstPair,fastPair}));
  }
  console.log('PASS 2.5× German and Myanmar B1 audio',JSON.stringify(fastPair));
  const tests=await page.evaluate(async entries=>{
   const words=JSON.parse(document.getElementById('data').textContent).bank;
   const samples=[];
   for(const level of ['A1','A2','B1','B2','C1','C2']){
    const word=words.find(w=>w.level===level&&entries[String(w.mm||w.my||'').trim().normalize('NFC')]);
    if(!word)throw Error('Missing published sample for '+level);
    const t=String(word.mm||word.my).trim().normalize('NFC');
    const before=window.__wwAudioTrace.length;
    const ok=await window.WortWegAudio.speakAsync(t,'my','neural');
    await new Promise(r=>setTimeout(r,80));
    const audio=window.__wwAudioTrace[before];
    samples.push({level,word:word.de,my:t,ok,audio});
   }
   for(const name of ['Anlage entwickeln','die Anwendung','die Voraussetzung erfüllen']){
    const word=words.find(w=>w.de===name);if(!word)throw Error('Missing regression word '+name);
    const t=String(word.mm||word.my||'').trim().normalize('NFC');
    if(!entries[t])throw Error('Missing audio entry '+name);
    const before=window.__wwAudioTrace.length;
    const ok=await window.WortWegAudio.speakAsync(t,'my','neural');
    await new Promise(r=>setTimeout(r,80));
    samples.push({level:'B1 regression',word:name,my:t,ok,audio:window.__wwAudioTrace[before]});
   }
   return samples;
  },m.entries);
  for(const item of tests){
   assert.ok(item.ok&&item.audio?.ended&&item.audio.duration>0.1&&item.audio.peak>0.001,JSON.stringify(item));
   console.log('PASS live neural audio '+item.level,JSON.stringify(item));
  }
  const offlineWord=tests.find(t=>t.level==='B1').my;
  const dl=await page.evaluate(t=>window.WortWegAudio.downloadMyanmarPack([t]),offlineWord);
  assert.equal(dl.covered,1);
  await page.setOfflineMode(true);
  const offline=await page.evaluate(async t=>{
   const before=window.__wwAudioTrace.length;
   const ok=await window.WortWegAudio.speakAsync(t,'my','neural');
   await new Promise(r=>setTimeout(r,80));
   return {ok,audio:window.__wwAudioTrace[before]};
  },offlineWord);
  assert.ok(offline.ok&&offline.audio?.ended&&offline.audio.peak>0.001);
  console.log('PASS cached Burmese audio without Internet',JSON.stringify(offline));
  console.log('Technical audio tests passed. Human pronunciation review remains separate.');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
