/* WortWeg's device-local German speech pack. Native German voices remain preferred. */
(() => {
  'use strict';
  const CACHE = 'wortweg370-voice-v1';
  const ASSETS = [
    {path: './vendor/mespeak/mespeak.js', bytes: 2464329, type: 'text/javascript'},
    {path: './vendor/mespeak/mespeak_config.json', bytes: 570487, type: 'application/json'},
    {path: './vendor/mespeak/de.json', bytes: 27996, type: 'application/json'}
  ];
  const TOTAL = ASSETS.reduce((sum, item) => sum + item.bytes, 0);
  const url = path => new URL(path, document.baseURI).href;
  let state = {state: 'checking', message: 'Checking German speech…', progress: 0};
  let downloadPromise, enginePromise, context, source, speechId = 0, bannerTimer;
  let automaticDownload = false;
  // Speech volume follows the existing device-local settings without changing
  // its key or coupling German audio to authentication or the network.
  function voiceVolume() {
    try {
      const settings = JSON.parse(localStorage.getItem('wortweg370-settings-v1') || '{}');
      const raw = Number(settings.voiceVolume);
      return Number.isFinite(raw) && settings.voiceVolume !== undefined && settings.voiceVolume !== null
        ? Math.max(0, Math.min(100, raw)) / 100 : .5;
    } catch { return .5; }
  }

  function germanVoice() {
    try {
      return window.speechSynthesis?.getVoices()
        .filter(v => /^de(?:[-_]|$)/i.test(v.lang))
        .sort((a, b) => Number(b.localService) - Number(a.localService) ||
          Number(/^de[-_]de$/i.test(b.lang)) - Number(/^de[-_]de$/i.test(a.lang)))[0];
    } catch { return undefined; }
  }
  function getStatus() { return {...state, nativeAvailable: Boolean(germanVoice())}; }
  function setState(next) {
    state = {...state, ...next};
    window.dispatchEvent(new CustomEvent('wortweg:audio-status', {detail: getStatus()}));
    updateBanner();
  }
  const banner = document.createElement('aside');
  banner.className = 'audio-download-banner';
  banner.id = 'audio-download-banner';
  banner.hidden = true;
  banner.innerHTML = '<div class="audio-banner-heading"><span>German pronunciation</span><button class="audio-banner-close" type="button" aria-label="Dismiss speech download message">×</button></div><p class="audio-banner-message" role="status" aria-live="polite"></p><progress max="100" value="0" aria-label="German speech download progress" hidden></progress><button type="button" class="btn small audio-banner-retry" hidden>Retry download</button>';
  document.body.append(banner);
  banner.querySelector('.audio-banner-close').onclick = () => { banner.hidden = true; };
  banner.querySelector('.audio-banner-retry').onclick = () => download({show: true}).catch(() => {});
  function updateBanner() {
    banner.querySelector('.audio-banner-message').textContent = state.message;
    const bar = banner.querySelector('progress');
    bar.value = state.progress;
    bar.hidden = state.state !== 'downloading';
    banner.querySelector('.audio-banner-retry').hidden = state.state !== 'error';
  }
  function showBanner() {
    clearTimeout(bannerTimer);
    banner.hidden = false;
    if (state.state === 'ready') bannerTimer = setTimeout(() => { banner.hidden = true; }, 8000);
  }
  async function cachedAsset(cache, asset) {
    const response = await cache.match(url(asset.path));
    if (!response || !response.ok) return null;
    const blob = await response.blob();
    return blob.size === asset.bytes ? blob : null;
  }
  async function packPresent() {
    if (!('caches' in window)) return false;
    try {
      const cache = await caches.open(CACHE);
      for (const asset of ASSETS) if (!await cachedAsset(cache, asset)) return false;
      return true;
    } catch { return false; }
  }
  async function completedNotification() {
    try {
      const settings = JSON.parse(localStorage.getItem('wortweg370-settings-v1') || '{}');
      if (!settings.notifications || !('Notification' in window) || Notification.permission !== 'granted') return;
      const registration = await navigator.serviceWorker?.getRegistration();
      if (registration) await registration.showNotification('German speech download complete', {
        body: 'German pronunciation is ready for offline use in WortWeg 370.',
        icon: './icon.svg?v=11', tag: 'wortweg-audio', data: {page: 'settings'}
      });
    } catch { /* The in-app completion message is always available. */ }
  }
  async function download(options = {}) {
    if (downloadPromise) { if (options.show) showBanner(); return downloadPromise; }
    downloadPromise = (async () => {
      if (!('caches' in window)) throw new Error('Offline speech storage is unavailable in this browser.');
      const cache = await caches.open(CACHE);
      let saved = 0, fetched = false;
      const existing = new Map();
      for (const asset of ASSETS) {
        const blob = await cachedAsset(cache, asset);
        if (blob) { saved += blob.size; existing.set(asset.path, true); }
      }
      if (saved === TOTAL) {
        setState({state: 'ready', message: 'German speech ready for offline use.', progress: 100});
        if (options.show) showBanner();
        return true;
      }
      setState({state: 'downloading', message: 'Downloading German speech… ' + Math.floor(saved / TOTAL * 100) + '%', progress: Math.floor(saved / TOTAL * 100)});
      showBanner();
      for (const asset of ASSETS) {
        if (existing.has(asset.path)) continue;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 90000);
        let blob;
        try {
          const response = await fetch(url(asset.path), {signal: controller.signal});
          if (!response.ok) throw new Error('Speech file unavailable.');
          if (response.body?.getReader) {
            const reader = response.body.getReader(), chunks = [];
            let received = 0;
            while (true) {
              const {done, value} = await reader.read();
              if (done) break;
              chunks.push(value);
              received += value.byteLength;
              const progress = Math.min(99, Math.floor((saved + received) / TOTAL * 100));
              setState({state: 'downloading', message: 'Downloading German speech… ' + progress + '%', progress});
            }
            blob = new Blob(chunks, {type: asset.type});
          } else blob = await response.blob();
          if (blob.size !== asset.bytes) throw new Error('Speech download incomplete.');
          await cache.put(url(asset.path), new Response(blob, {headers: {'Content-Type': asset.type}}));
          fetched = true;
          saved += blob.size;
        } finally { clearTimeout(timeout); }
      }
      if (!await packPresent()) throw new Error('Speech pack could not be saved.');
      setState({state: 'ready', message: 'German speech ready for offline use.', progress: 100});
      showBanner();
      if (fetched) completedNotification();
      return true;
    })().catch(error => {
      const message = !('caches' in window) ? error.message :
        error.name === 'QuotaExceededError' ? 'Not enough storage for German speech. Free some space, then retry.' :
        'German speech download paused. Check your connection and tap Retry.';
      setState({state: 'error', message});
      showBanner();
      throw error;
    }).finally(() => { downloadPromise = undefined; });
    return downloadPromise;
  }
  async function engine() {
    if (enginePromise) return enginePromise;
    enginePromise = (async () => {
      await download();
      const cache = await caches.open(CACHE);
      const blobs = [];
      for (const asset of ASSETS) {
        const blob = await cachedAsset(cache, asset);
        if (!blob) throw new Error('German speech needs to be downloaded again.');
        blobs.push(blob);
      }
      if (!window.meSpeak) {
        const scriptUrl = URL.createObjectURL(blobs[0]);
        try {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            const timer = setTimeout(() => { script.remove(); reject(new Error('Speech engine could not start.')); }, 20000);
            script.onload = () => { clearTimeout(timer); script.remove(); resolve(); };
            script.onerror = () => { clearTimeout(timer); script.remove(); reject(new Error('Speech engine could not load.')); };
            script.src = scriptUrl;
            document.head.append(script);
          });
        } finally { URL.revokeObjectURL(scriptUrl); }
      }
      const configUrl = URL.createObjectURL(blobs[1]), voiceUrl = URL.createObjectURL(blobs[2]);
      try {
        window.meSpeak.loadConfig(configUrl);
        await new Promise((resolve, reject) => {
          const start = Date.now();
          function check() {
            if (window.meSpeak.isConfigLoaded()) resolve();
            else if (Date.now() - start > 10000) reject(new Error('Speech configuration could not load.'));
            else setTimeout(check, 50);
          }
          check();
        });
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('German speech could not load.')), 10000);
          window.meSpeak.loadVoice(voiceUrl, ok => { clearTimeout(timer); ok ? resolve() : reject(new Error('German speech could not load.')); });
        });
        if (!window.meSpeak.isVoiceLoaded('de')) throw new Error('German voice unavailable.');
      } finally { URL.revokeObjectURL(configUrl); URL.revokeObjectURL(voiceUrl); }
      return window.meSpeak;
    })().catch(error => { enginePromise = undefined; throw error; });
    return enginePromise;
  }
  function unlockAudio() {
    const Constructor = window.AudioContext || window.webkitAudioContext;
    if (!Constructor) return;
    if (!context || context.state === 'closed') context = new Constructor();
    if (context.state === 'suspended') context.resume().catch(() => {});
  }
  function validRate(rate) {
    return Number.isFinite(rate) && rate >= .75 && rate <= 2.5 ? rate : 1;
  }

  // Time-scale short speech clips with waveform similarity overlap-add (WSOLA).
  // Playing an AudioBufferSource faster directly would also raise its pitch.
  function stretchSpeech(buffer, rate) {
    if (rate === 1) return buffer;
    const {sampleRate, numberOfChannels, length} = buffer;
    const frames = Math.round(length / rate);
    const hop = Math.min(Math.round(sampleRate * .012), Math.floor(Math.min(frames, length) / 4));
    if (hop < 2) return buffer;
    const result = context.createBuffer(numberOfChannels, frames, sampleRate);
    const input = [], output = [];
    for (let ch = 0; ch < numberOfChannels; ch++) {
      input.push(buffer.getChannelData(ch));
      output.push(result.getChannelData(ch));
      output[ch].set(input[ch].subarray(0, 2 * hop));
    }

    // Match overlapping waveforms on one channel and align all channels alike.
    // Search at roughly 12 kHz to keep the work small on phones.
    const step = Math.max(1, Math.round(sampleRate / 12000));
    const radius = Math.round(sampleRate * .007);
    const src = input[0], dst = output[0];
    for (let pos = hop; pos + hop < frames; pos += hop) {
      const size = Math.min(2 * hop, frames - pos);
      const center = Math.round(pos * (length - size) / (frames - size));
      const lo = Math.max(0, center - radius), hi = Math.min(length - size, center + radius);
      let best = center, bestScore = -Infinity;
      for (let start = lo; start <= hi; start += step) {
        let dot = 0, energy = 0;
        for (let j = 0; j < hop; j += step) {
          const x = dst[pos + j], y = src[start + j];
          dot += x * y;
          energy += x * x + y * y;
        }
        const score = 2 * dot / (energy + 1e-10) - .02 * Math.abs(start - center) / radius;
        if (score > bestScore) { best = start; bestScore = score; }
      }
      for (let ch = 0; ch < numberOfChannels; ch++) {
        const a = output[ch], b = input[ch];
        for (let j = 0; j < hop; j++) {
          a[pos + j] += (b[best + j] - a[pos + j]) * (j + 1) / hop;
        }
        a.set(b.subarray(best + hop, best + size), pos + hop);
      }
    }
    return result;
  }

  async function playClip(bytes, id, done, rate) {
    if (!context) throw Error('Audio playback unavailable.');
    const buffer = await context.decodeAudioData(bytes);
    if (id !== speechId) return;
    if (context.state === 'suspended') await context.resume();
    if (id !== speechId) return;
    if (context.state !== 'running') throw Error('Tap Listen to enable audio.');
    source = context.createBufferSource();
    source.buffer = stretchSpeech(buffer, rate);
    const gain = context.createGain?.();
    if (gain) {
      gain.gain.setValueAtTime(voiceVolume(), context.currentTime);
      source.connect(gain);
      gain.connect(context.destination);
    } else source.connect(context.destination);
    source.onended = () => { if (id === speechId) done(true); };
    source.start();
  }

  async function offlineSpeak(text, id, done, rate) {
    try {
      if (!context) throw new Error('Audio playback is unavailable in this browser.');
      const synthesizer = await engine();
      if (id !== speechId) return;
      const wav = synthesizer.speak(text, {voice: 'de', speed: 145, rawdata: 'array'});
      if (!wav?.length) throw new Error('German pronunciation could not be generated.');
      await playClip(new Uint8Array(wav).buffer, id, done, rate);
    } catch (error) {
      if (id !== speechId) return;
      if (state.state !== 'error') setState({...state, message: error.message});
      showBanner();done(false);
    }
  }
  let pendingSpeech;
  function cancelSpeech(){
    ++speechId;
    if(pendingSpeech){const finish=pendingSpeech;pendingSpeech=undefined;finish(false);}
    try{source?.stop();}catch{}source=undefined;
    try{window.speechSynthesis?.cancel();}catch{}
  }
  function speak(text, complete, rate = 1) {
    rate = validRate(rate);
    text = String(text || '').trim();
    if (!text) {complete?.(false);return;}
    cancelSpeech();
    const id = ++speechId;
    const done=ok=>{if(id!==speechId||pendingSpeech!==complete)return;pendingSpeech=undefined;complete?.(ok);};
    pendingSpeech=complete;
    try { source?.stop(); } catch {}
    source = undefined;
    try { unlockAudio(); } catch {}
    try { window.speechSynthesis?.cancel(); } catch {}
    const voice = germanVoice();
    if (voice && 'SpeechSynthesisUtterance' in window) {
      let timer, switched = false;
      const fallback = () => {
        clearTimeout(timer);
        if (id !== speechId || switched) return;
        switched = true;
        try { window.speechSynthesis.cancel(); } catch {}
        offlineSpeak(text, id, done, rate);
      };
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = .78 * rate;
        utterance.pitch = 1;
        utterance.volume = voiceVolume();
        utterance.onstart = () => clearTimeout(timer);
        utterance.onend = () => {clearTimeout(timer);if(!switched)done(true);};
        utterance.onerror = event => {
          if (!['canceled', 'interrupted'].includes(event.error)) fallback();
        };
        timer = setTimeout(fallback, 2500);
        window.speechSynthesis.speak(utterance);
        return;
      } catch { fallback(); return; }
    }
    offlineSpeak(text, id, done, rate);
  }
  // Public, versioned speech assets: no API keys or personal data in the client.
  const MY_CACHE='wortweg370-voice-my-neural-v1';
  const MY_ROOT='https://raw.githubusercontent.com/Eric9435/wortweg-370/myanmar-neural-audio/';
  let myManifestPromise, myManifestTime=0, myLastShard, myLastBytes;
  const myText=t=>String(t||'').trim().normalize('NFC');
  async function myResource(path){
    const address=MY_ROOT+path;
    let store;
    let saved;
    try{store=await window.caches?.open(MY_CACHE);saved=await store?.match(address);if(saved&&path!=='manifest-v1.json')return saved;}catch{}
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),30000);
    try{
      // A unique manifest URL bypasses both the service worker cache and stale CDN/browser responses.
      const requestURL=path==='manifest-v1.json'?address+'?fresh='+Date.now():address;
      const response=await window.fetch(requestURL,{signal:controller.signal,credentials:'omit',cache:path==='manifest-v1.json'?'no-store':'default'});
      if(!response.ok)throw Error('Neural Myanmar audio is not available yet. Try again after the neural pack is published.');
      if(store)try{await store.put(address,response.clone());}catch{}
      return response;
    }catch(error){if(saved)return saved;throw error;}finally{clearTimeout(timeout);}
  }
  async function myManifest(force=false){
    if(force||!myManifestPromise||Date.now()-myManifestTime>60000){myManifestTime=Date.now();myManifestPromise=(async()=>{
      const m=await (await myResource('manifest-v1.json')).json();
      if(m.version!==1||!m.entries||!m.shards)throw Error('Invalid Myanmar audio pack.');
      return m;
    })().catch(e=>{myManifestPromise=undefined;throw e;});}
    return myManifestPromise;
  }
  async function downloadMyanmarPack(texts,onprogress=()=>{}){
    const m=await myManifest(),paths=new Set();
    let covered=0;
    for(const text of texts){const entry=m.entries[myText(text)];if(entry){paths.add(entry[0]);covered++;}}
    if(!covered)throw Error('No matching Myanmar audio in the pack.');
    if(!window.caches)throw Error('Offline storage is unavailable in this browser.');
    let n=0;
    for(const path of paths){await myResource(path);onprogress(++n,paths.size);}
    const store=await window.caches.open(MY_CACHE);
    for(const path of paths)if(!await store.match(MY_ROOT+path))throw Error('Not enough offline storage. Free some space and retry.');
    return {covered,total:texts.length,provider:m.provider,files:paths.size};
  }
  async function packedMyanmar(text,id,done,rate){
    try{
      let m=await myManifest();
      if(id!==speechId)return;
      const key=myText(text);
      if(!m.entries[key])m=await myManifest(true);
      if(id!==speechId)return;
      const entry=m.entries[key];
      if(!entry)throw Error('Myanmar audio index is out of date or unavailable. Reconnect and reopen Listening.');
      const [path,offset,length]=entry;
      if(myLastShard!==path){const bytes=await(await myResource(path)).arrayBuffer();if(id!==speechId)return;myLastShard=path;myLastBytes=bytes;}
      if(id!==speechId)return;
      await playClip(myLastBytes.slice(offset,offset+length),id,done,rate);
    }catch(error){if(id===speechId){window.dispatchEvent(new CustomEvent('wortweg:myanmar-audio-error',{detail:String(error.message||error)}));done(false);}}
  }
  // Device-independent, standard German neural vocabulary pack.
  const DE_ROOT='https://raw.githubusercontent.com/Eric9435/wortweg-370/german-neural-audio/';
  const DE_CACHE='wortweg370-voice-de-neural-v1';
  let deManifestPromise,deManifestTime=0,deLastShard,deLastBytes;
  async function deResource(path){
    const address=DE_ROOT+path;let store,saved;
    try{store=await window.caches?.open(DE_CACHE);saved=await store?.match(address);if(saved&&path!=='manifest-v1.json')return saved;}catch{}
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const requestURL=path==='manifest-v1.json'?address+'?fresh='+Date.now():address;
      const response=await window.fetch(requestURL,{signal:controller.signal,credentials:'omit',cache:path==='manifest-v1.json'?'no-store':'default'});
      if(!response.ok)throw Error('German neural audio not published yet.');
      if(store)try{await store.put(address,response.clone());}catch{}
      return response;
    }catch(error){if(saved)return saved;throw error;}finally{clearTimeout(timeout);}
  }
  async function deManifest(force=false){
    if(force||!deManifestPromise||Date.now()-deManifestTime>60000){
      deManifestTime=Date.now();
      deManifestPromise=(async()=>{const m=await(await deResource('manifest-v1.json')).json();if(m.version!==1||!m.entries)throw Error('Invalid German audio pack.');return m;})().catch(e=>{deManifestPromise=undefined;throw e;});
    }
    return deManifestPromise;
  }
  async function germanIPA(text){try{return (await deManifest()).entries[myText(text)]?.[3]||'';}catch{return '';}}
  async function downloadGermanPack(texts,onprogress=()=>{}){
    const m=await deManifest(),paths=new Set();let covered=0;
    for(const text of texts){const entry=m.entries[myText(text)];if(entry){paths.add(entry[0]);covered++;}}
    if(!covered)throw Error('No matching German neural audio in the pack.');
    if(!window.caches)throw Error('Offline storage unavailable.');
    let n=0;for(const path of paths){await deResource(path);onprogress(++n,paths.size);}
    const store=await window.caches.open(DE_CACHE);
    for(const path of paths)if(!await store.match(DE_ROOT+path))throw Error('Not enough offline storage.');
    return {covered,total:texts.length,provider:m.provider,files:paths.size};
  }
  async function packedGerman(text,id,done,rate){
    try{
      let m=await deManifest();if(id!==speechId)return;
      const key=myText(text);if(!m.entries[key])m=await deManifest(true);if(id!==speechId)return;
      const entry=m.entries[key];if(!entry)throw Error('German neural clip unavailable.');
      const [path,offset,length]=entry;
      if(deLastShard!==path){const bytes=await(await deResource(path)).arrayBuffer();if(id!==speechId)return;deLastShard=path;deLastBytes=bytes;}
      if(id!==speechId)return;
      await playClip(deLastBytes.slice(offset,offset+length),id,done,rate);
    }catch(error){if(id===speechId){window.dispatchEvent(new CustomEvent('wortweg:german-neural-fallback',{detail:String(error.message||error)}));done(false);}}
  }
  function speakGermanNeural(text,rate){
    return new Promise(resolve=>{
      cancelSpeech();try{unlockAudio();}catch{}
      const id=++speechId;pendingSpeech=resolve;
      packedGerman(text,id,ok=>{
        if(id!==speechId||pendingSpeech!==resolve)return;
        pendingSpeech=undefined;
        if(ok)resolve(true);else speak(text,resolve,rate);
      },rate);
    });
  }
  function myanmarVoice(){
    try{return window.speechSynthesis?.getVoices().filter(v=>/^(my|mya|bur)(?:[-_]|$)/i.test(v.lang)).sort((a,b)=>Number(b.localService)-Number(a.localService))[0];}catch{return undefined;}
  }
  function speakAsync(text,lang='de',preferred='auto',rate=1){
    rate=validRate(rate);
    return new Promise(resolve=>{
      if(lang!=='my'){if(preferred==='neural')speakGermanNeural(text,rate).then(resolve);else speak(text,resolve,rate);return;}
      cancelSpeech();
      if(!myText(text)){resolve(false);return;}
      try{unlockAudio();}catch{}
      const id=++speechId;pendingSpeech=resolve;
      let timer,switched=false;
      const done=ok=>{clearTimeout(timer);if(id!==speechId||pendingSpeech!==resolve)return;pendingSpeech=undefined;resolve(ok);};
      const fallback=()=>{clearTimeout(timer);if(id!==speechId||switched)return;switched=true;try{window.speechSynthesis?.cancel();}catch{}packedMyanmar(text,id,done,rate);};
      const voice=myanmarVoice();
      if(preferred==='neural'||!voice||!window.SpeechSynthesisUtterance){fallback();return;}
      try{
        const u=new SpeechSynthesisUtterance(String(text));u.voice=voice;u.lang=voice.lang;u.rate=.88*rate;u.volume=voiceVolume();
        u.onstart=()=>{clearTimeout(timer);timer=setTimeout(fallback,45000);};u.onend=()=>{if(!switched)done(true);};u.onerror=fallback;
        timer=setTimeout(fallback,6000);window.speechSynthesis.speak(u);
      }catch{fallback();}
    });
  }
  function installed() {
    return Boolean(navigator.standalone || window.matchMedia?.('(display-mode: standalone)').matches);
  }
  async function automatic() {
    if (automaticDownload) return;
    if (installed() || !germanVoice()) {
      automaticDownload = true;
      try { await download(); } catch {}
    }
  }
  window.WortWegAudio = {speak, speakAsync, cancel:cancelSpeech, hasMyanmarVoice:()=>Boolean(myanmarVoice()), downloadMyanmarPack, downloadGermanPack, germanIPA, download: () => download({show: true}), getStatus,
    test: () => speak('Guten Tag. Willkommen bei WortWeg.'), hasGermanVoice: () => Boolean(germanVoice())};
  window.addEventListener('appinstalled', () => download({show: true}).catch(() => {}));
  window.addEventListener('online', () => {
    if (state.state === 'error' && (installed() || !germanVoice())) download().catch(() => {});
  });
  window.speechSynthesis?.addEventListener?.('voiceschanged', () => {
    if (!['ready', 'downloading', 'error'].includes(state.state)) {
      setState({state: germanVoice() ? 'native' : 'missing', message: germanVoice() ?
        'German phone voice available. You can also download offline speech for this app.' : 'German speech will download for this app.'});
    } else setState({});
  });
  (async () => {
    if (await packPresent()) setState({state: 'ready', message: 'German speech ready for offline use.', progress: 100});
    else {
      setState({state: germanVoice() ? 'native' : 'missing', message: germanVoice() ?
        'German phone voice available. You can also download offline speech for this app.' : 'German speech will download for this app.'});
      setTimeout(automatic, 1200);
    }
  })();
})();
