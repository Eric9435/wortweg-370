/* B1 Grammar Lab: shared WortWeg Piper neural engine, local synthesis. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const voice=$('b1-ai-voice'),rate=$('b1-ai-rate'),stopButton=$('b1-ai-stop'),status=$('b1-ai-status'),test=$('b1-ai-test');
const readyText='Tap any German audio button. First use needs internet; saved models can be reused.';
for(const control of [voice,rate]){
 try{const saved=localStorage.getItem('wortweg-b1-neural-'+control.id);if([...control.options].some(o=>o.value===saved))control.value=saved;}catch{}
 control.addEventListener('change',()=>{stop();try{localStorage.setItem('wortweg-b1-neural-'+control.id,control.value);}catch{}});
}
let worker=null,context=null,source=null,job=null,generation=0,seq=0;
function resetWorker(){if(worker){worker.terminate();worker=null;}}
function finish(j,error,value){if(job!==j)return;job=null;clearTimeout(j.timeout);error?j.reject(error):j.resolve(value);}
function stop(){generation++;if(job){const j=job;resetWorker();finish(j,Error('Cancelled'));}if(source){const node=source;source=null;try{node.stop();}catch{}}stopButton.disabled=true;status.textContent=readyText;}
function getWorker(){
 if(worker)return worker;
 const w=new Worker(new URL('./audiobook-neural-worker.js?v=2',document.baseURI));worker=w;
 w.onerror=()=>{if(worker!==w)return;const j=job;resetWorker();if(j)finish(j,Error('German AI engine could not start.'));};
 w.onmessage=e=>{const m=e.data,j=job;if(worker!==w||!j||m?.id!==j.id)return;
 if(m.kind==='status'){if(j.token===generation)status.textContent=String(m.message);return;}
 if(m.kind==='error'){finish(j,Error(m.message));return;}
 if(m.kind==='audio'){if(!(m.pcm instanceof ArrayBuffer)||m.pcm.byteLength<4||m.pcm.byteLength%4||!Number.isFinite(m.sampleRate)||m.sampleRate<8000||m.sampleRate>48000){finish(j,Error('Invalid generated audio'));return;}finish(j,null,m);}};
 return w;
}
function generate(text,token,model,speed){return new Promise((resolve,reject)=>{
 const j={id:++seq,token,resolve,reject,timeout:null};job=j;
 j.timeout=setTimeout(()=>{if(job!==j)return;resetWorker();finish(j,Error('Model download or generation timed out.'));},240000);
 try{getWorker().postMessage({kind:'speak',id:j.id,model,style:'',text,rate:speed});}catch(err){resetWorker();finish(j,err);}
});}
async function speak(text){
 text=String(text??'').trim();if(!text||text==='—')return false;
 stop();const token=++generation;stopButton.disabled=false;status.textContent='Preparing Hugging Face German AI voice…';
 try{
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Web Audio is not supported on this device.');
 if(!context||context.state==='closed')context=new AC();
 const ready=context.state==='suspended'?context.resume():Promise.resolve();ready.catch(()=>{});
 const model=voice.value,speed=Number(rate.value);
 const m=await generate(text,token,model,speed);if(token!==generation)return false;
 await ready;if(token!==generation)return false;if(context.state!=='running')await context.resume();
 if(token!==generation)return false;if(context.state!=='running')throw Error('Tap Play to enable sound.');
 const pcm=new Float32Array(m.pcm),buffer=context.createBuffer(1,pcm.length,m.sampleRate);buffer.copyToChannel(pcm,0);
 const node=context.createBufferSource();node.buffer=buffer;node.connect(context.destination);source=node;
 status.textContent='Playing '+(model==='narrator'?'Thorsten High':'Kerstin')+' · '+speed+'× · German neural voice';
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{node.onended=null;try{node.stop();}catch{}reject(Error('Audio playback timed out.'));},Math.max(15000,buffer.duration*1000+12000));node.onended=()=>{clearTimeout(timeout);resolve();};try{node.start();}catch(err){clearTimeout(timeout);reject(err);}});
 if(source===node)source=null;if(token!==generation)return false;status.textContent='Ready · German neural voice';return true;
 }catch(err){if(token===generation){status.textContent='German AI voice unavailable: '+String(err.message||err)+'. Connect to the internet or try another voice.';}return false;}
 finally{if(token===generation)stopButton.disabled=true;}
}
stopButton.addEventListener('click',stop);
test.addEventListener('click',()=>void speak('Guten Tag! Willkommen bei WortWeg. Viel Erfolg beim Deutschlernen.'));
window.addEventListener('pagehide',stop);
window.WortWegB1Neural={speak,stop};
})();
