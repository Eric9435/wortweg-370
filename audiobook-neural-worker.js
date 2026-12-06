/* WortWeg local German neural TTS. Piper model assets only are downloaded.
 * Thorsten and Kerstin voices: https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0/de/de_DE
 * Piper WASM: https://github.com/diffusionstudio/piper-wasm
 * ONNX Runtime: https://github.com/microsoft/onnxruntime
 */
'use strict';
const ROOT='https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/de/de_DE/';
const ORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
const PHON='https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
const MODELS={
 emotional:{path:'thorsten_emotional/medium/de_DE-thorsten_emotional-medium.onnx',sha:'c1764e652266cd6dcebf1b95c61973df5970a5f5272e94b655ff1ddf9a99d1ff'},
 narrator:{path:'thorsten/high/de_DE-thorsten-high.onnx',sha:'9df1c43c61149ef9b39e618e2b861fbe41e1fcea9390b2dac62e8761573ea4f1'},
 kerstin:{path:'kerstin/low/de_DE-kerstin-low.onnx',sha:'d352a7641892cebf2903859af94e9ba81a141110215fe3943bcda7f7da401b7a'}
};
const CACHE='wortweg-german-neural-models-v1';
const MIRROR='https://raw.githubusercontent.com/Eric9435/wortweg-370/german-voice-models-v1/';
let loaded=null,runtime=false,busy=false;
function status(id,message){self.postMessage({id,kind:'status',message});}
async function asset(url,hash){
 let cache;try{cache=await caches.open(CACHE);}catch{}
 for(let attempt=0;attempt<2;attempt++){
  let response=attempt===0?await cache?.match(url):null;
  const cached=!!response;
  if(!response)response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('Voice model download failed ('+response.status+').');
  const bytes=await response.arrayBuffer();
  if(hash){const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(actual!==hash){try{await cache?.delete(url);}catch{}if(cached)continue;throw Error('Voice model checksum failed.');}}
  if(!cached&&cache)try{await cache.put(url,new Response(bytes));}catch{}
  return bytes;
 }
 throw Error('Voice model checksum failed.');
}
async function checksum(bytes){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
async function mirrorModel(key,spec,id){
 const url=ROOT+spec.path;
 let cache;try{cache=await caches.open(CACHE);}catch{}
 if(cache){
  const [modelResponse,configResponse]=await Promise.all([cache.match(url),cache.match(url+'.json')]);
  if(modelResponse&&configResponse){
   const bytes=await modelResponse.arrayBuffer();
   if(await checksum(bytes)===spec.sha){status(id,'Using saved German voice model…');return {bytes,config:JSON.parse(await configResponse.text())};}
   await cache.delete(url);
  }
 }
 try{
  const request=async path=>{
   const res=await fetch(MIRROR+path,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
   if(!res.ok)throw Error('GitHub voice asset unavailable ('+res.status+').');
   return res;
  };
  const manifest=await (await request('manifest-v1.json')).json();
  const entry=manifest.models?.[key];
  if(manifest.version!==1||entry?.sha256!==spec.sha||!Number.isInteger(entry.bytes)||entry.bytes<1000000||entry.bytes>150*1024*1024||entry.config!==key+'/config.json'||!/^[a-f0-9]{64}$/.test(entry.configSha256)||!Array.isArray(entry.parts)||entry.parts.length<1||entry.parts.length>7)throw Error('Invalid GitHub voice manifest.');
  const configBytes=await (await request(entry.config)).arrayBuffer();
  if(await checksum(configBytes)!==entry.configSha256)throw Error('Voice config checksum mismatch.');
  const config=JSON.parse(new TextDecoder().decode(configBytes));
  const result=new Uint8Array(entry.bytes);let offset=0;
  for(let i=0;i<entry.parts.length;i++){
   const part=entry.parts[i];
   if(part.path!==key+'/part-'+String(i).padStart(2,'0')+'.bin'||!Number.isInteger(part.bytes)||part.bytes<1||part.bytes>24*1024*1024||offset+part.bytes>result.length||!/^[a-f0-9]{64}$/.test(part.sha256))throw Error('Invalid voice chunk.');
   status(id,'Loading GitHub voice model · '+Math.floor(100*offset/result.length)+'%');
   const chunk=await (await request(part.path)).arrayBuffer();
   if(chunk.byteLength!==part.bytes||await checksum(chunk)!==part.sha256)throw Error('Voice chunk checksum mismatch.');
   result.set(new Uint8Array(chunk),offset);offset+=chunk.byteLength;
  }
  if(offset!==result.length||await checksum(result.buffer)!==spec.sha)throw Error('Reassembled voice checksum mismatch.');
  if(cache)try{await cache.put(url,new Response(result.buffer));await cache.put(url+'.json',new Response(configBytes));}catch{}
  status(id,'GitHub voice model verified · 100%');
  return {bytes:result.buffer,config};
 }catch{
  status(id,'GitHub model unavailable; using original Hugging Face model…');
  const config=JSON.parse(new TextDecoder().decode(await asset(url+'.json')));
  const bytes=await asset(url,spec.sha);return {bytes,config};
 }
}
async function model(key,id){
 if(loaded?.key===key)return loaded;
 const spec=MODELS[key];if(!spec)throw Error('Unknown voice model.');
 if(!runtime){
  status(id,'Preparing German AI voice engine…');
  importScripts(ORT+'ort.min.js',PHON+'.js');
  if(typeof self.createPiperPhonemize!=='function'||!self.ort)throw Error('Neural speech runtime unavailable.');
  self.ort.env.wasm.numThreads=1;self.ort.env.wasm.wasmPaths=ORT;self.ort.env.wasm.proxy=false;runtime=true;
 }
 if(loaded){await loaded.session.release();loaded=null;}
 status(id,'Loading German voice model (first use downloads model files)…');
 const {config,bytes}=await mirrorModel(key,spec,id);
 if(config.espeak?.voice!=='de'||!Number.isFinite(config.audio?.sample_rate)||config.audio.sample_rate<8000||config.audio.sample_rate>48000)throw Error('Unexpected German voice configuration.');
 const session=await self.ort.InferenceSession.create(bytes,{executionProviders:['wasm']});
 loaded={key,config,session};return loaded;
}
function mapPhonemes(phonemes,config){
 const map=config.phoneme_id_map,limit=config.num_symbols;
 if(!map||!Number.isInteger(limit)||limit<3)throw Error('Invalid voice phoneme configuration.');
 function valid(ids){return Array.isArray(ids)&&ids.length>0&&ids.every(n=>Number.isInteger(n)&&n>=0&&n<limit);}
 for(const key of ['^','_','$'])if(!valid(map[key]))throw Error('Invalid voice control phonemes.');
 const ids=[...map['^'],...map['_']];let count=0;
 for(const p of phonemes){
  const mapped=config.phoneme_map?.[p]||[p];
  for(const symbol of mapped){
   if(!Object.prototype.hasOwnProperty.call(map,symbol))continue;
   const values=map[symbol];if(!valid(values))continue;
   ids.push(...values,...map['_']);count++;
  }
 }
 if(!count)throw Error('No supported German phonemes for this voice.');
 ids.push(...map['$']);return ids;
}
async function phonemes(text,config){
 const voice=config.espeak.voice;
 const rows=[];
 const module=await self.createPiperPhonemize({
  noInitialRun:true,
  print(data){try{const p=JSON.parse(data);if(Array.isArray(p.phonemes)&&p.phonemes.length)rows.push(p.phonemes);}catch{}},
  printErr(){},
  locateFile(path){if(path.endsWith('.wasm'))return PHON+'.wasm';if(path.endsWith('.data'))return PHON+'.data';return path;}
 });
 module.callMain(['-l',voice,'--input',JSON.stringify([{text}]),'--espeak_data','/espeak-ng-data']);
 if(!rows.length)throw Error('German phoneme conversion failed.');
 return rows.map(row=>mapPhonemes(row,config));
}
async function synthesize({id,model:voice,style,text,rate}){
 if(typeof text!=='string'||!text.trim()||text.length>12000)throw Error('Invalid narration text.');
 const {config,session}=await model(voice,id);
 const sampleRate=config.audio.sample_rate;
 const speaker=voice==='emotional'?config.speaker_id_map?.[style]:null;
 if(voice==='emotional'&&!Number.isInteger(speaker))throw Error('Unknown emotional style.');
 status(id,'Generating German narration locally…');
 const rows=await phonemes(text,config);
 const samples=[];let total=0;
 for(const ids of rows){
  if(ids.some(x=>!Number.isInteger(x)||x<0||x>=config.num_symbols))throw Error('Invalid phonemes.');
  const t=self.ort.Tensor, longs=BigInt64Array.from(ids,x=>BigInt(x));
  const feeds={input:new t('int64',longs,[1,ids.length]),input_lengths:new t('int64',BigInt64Array.of(BigInt(ids.length)),[1]),scales:new t('float32',Float32Array.of(config.inference.noise_scale,config.inference.length_scale/Math.max(.5,Math.min(2,Number(rate)||1)),config.inference.noise_w),[3])};
  if(speaker!==null)feeds.sid=new t('int64',BigInt64Array.of(BigInt(speaker)),[1]);
  const output=await session.run(feeds);
  const pcm=output.output?.data;
  if(!(pcm instanceof Float32Array)||!pcm.length)throw Error('No speech generated.');
  samples.push(pcm.slice());total+=pcm.length;
  for(const tensor of Object.values(output))tensor.dispose?.();
 }
 const pause=Math.round(sampleRate*.12), audio=new Float32Array(total+Math.max(0,samples.length-1)*pause);
 let offset=0;for(const pcm of samples){audio.set(pcm,offset);offset+=pcm.length+pause;}
 self.postMessage({id,kind:'audio',sampleRate,pcm:audio.buffer},[audio.buffer]);
}
self.onmessage=async e=>{
 const m=e.data;if(m?.kind!=='speak'||busy)return;busy=true;
 try{await synthesize(m);}catch(err){self.postMessage({id:m.id,kind:'error',message:String(err?.message||err).slice(0,200)});}finally{busy=false;}
};