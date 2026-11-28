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
  await page.goto(BASE+'?v=132&test=real-audio',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.WortWegAudio?.speakAsync&&window.WortWegBank?.openLevel&&document.querySelector('.ww-bank-player-en'),{timeout:60000});
  await page.evaluate(()=>{window.WortWeg.navigate('bank');window.WortWegBank.openLevel('B1');});
  await page.waitForSelector('#ww-bank-listen',{visible:true,timeout:30000});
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
   for(const name of ['Anlage entwickeln','die Anwendung']){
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
