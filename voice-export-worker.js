// Local file export: one Piper voice model per selected language.
import {createPiperPhonemize} from './vendor/piper-phonemize.js';
const models={"sq":"sq_AL/edon/medium","tr":"tr_TR/dfki/medium","en":"en_US/lessac/medium","de":"de_DE/thorsten/medium","fr":"fr_FR/siwis/medium","it":"it_IT/paola/medium","es":"es_ES/davefx/medium","el":"el_GR/rapunzelina/low","sr":"sr_RS/serbski_institut/medium","sl":"sl_SI/artur/medium","ru":"ru_RU/irina/medium","pt":"pt_BR/faber/medium","nl":"nl_NL/mls/medium","sv":"sv_SE/lisa/medium","ro":"ro_RO/mihai/medium","hi":"hi_IN/pratham/medium","fa":"fa_IR/amir/medium","uk":"uk_UA/ukrainian_tts/medium","zh":"zh_CN/huayan/medium","pl":"pl_PL/gosia/medium","fi":"fi_FI/harri/medium","da":"da_DK/talesyntese/medium","hu":"hu_HU/anna/medium","sk":"sk_SK/lili/medium","no":"no_NO/talesyntese/medium","vi":"vi_VN/vais1000/medium"};let base='',activeCode='';function modelURL(code){if(!Object.prototype.hasOwnProperty.call(models,code))throw Error('Unsupported audio language');const p=models[code].split('/');return 'https://huggingface.co/rhasspy/piper-voices/resolve/ea046e8458f6acd997706d6e6066a022b42f6fb1/'+p[0].split('_')[0]+'/'+p.join('/')+'/'+p.join('-')+'.onnx'}
const wasm='https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
const ortBase='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
let loaded=null,busy=false;
function progress(id,message){self.postMessage({id,type:'progress',message})}
async function asset(url,id,label){let cache;try{cache=await caches.open('vt-tts-export-models-v1');const hit=await cache.match(url);if(hit)return hit.arrayBuffer()}catch(e){}progress(id,label);const r=await fetch(url);if(!r.ok)throw Error('Shkarkimi i modelit dështoi ('+r.status+').');if(cache)try{await cache.put(url,r.clone())}catch(e){}return r.arrayBuffer()}
async function load(id){if(!loaded)loaded=(async()=>{const ort=await import(ortBase+'ort.min.mjs');ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=ortBase;ort.env.wasm.proxy=false;const config=JSON.parse(new TextDecoder().decode(await asset(base+'.json',id,'Preparing voice model…')));const data=await asset(base,id,'Downloading voice model…');progress(id,'Loading voice model…');const session=await ort.InferenceSession.create(data,{executionProviders:['wasm']});return {ort,config,session}})().catch(e=>{loaded=null;throw e});return loaded}
async function phonemes(text,config){const sequences=[];const module=await createPiperPhonemize({print:line=>{try{const v=JSON.parse(line);if(Array.isArray(v.phoneme_ids)&&v.phoneme_ids.length){if(Array.isArray(v.phoneme_ids[0])){for(const ids of v.phoneme_ids)if(Array.isArray(ids)&&ids.length)sequences.push(ids)}else sequences.push(v.phoneme_ids)}}catch(e){}},printErr:()=>{},locateFile:url=>url.endsWith('.wasm')?wasm+'.wasm':url.endsWith('.data')?wasm+'.data':url});module.callMain(['-l',config.espeak.voice,'--input',JSON.stringify([{text}]),'--espeak_data','/espeak-ng-data']);if(!sequences.length||sequences.some(ids=>ids.some(id=>!Number.isSafeInteger(id)||id<0)))throw Error('Could not generate phonemes.');return sequences}
function wav(pcm,rate){const buffer=new ArrayBuffer(44+pcm.length*2),v=new DataView(buffer);const ascii=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};ascii(0,'RIFF');v.setUint32(4,buffer.byteLength-8,true);ascii(8,'WAVE');ascii(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ascii(36,'data');v.setUint32(40,pcm.length*2,true);let peak=0;for(const x of pcm)peak=Math.max(peak,Math.abs(x));const gain=peak>0?Math.min(3,.92/peak):1;for(let i=0;i<pcm.length;i++){const n=Math.max(-1,Math.min(1,pcm[i]*gain));v.setInt16(44+i*2,n<0?n*32768:n*32767,true)}return buffer}
// Each phonemizer sentence is synthesized separately, preserving all sentences and pauses.
async function synthesizeSequences(sequences,ort,config,session,rate,text){
 const parts=[];let total=0;const sampleRate=config.audio.sample_rate;
 const speed=Number.isFinite(rate)?Math.max(.8,Math.min(1.1,rate)):1;
 const length=(Number(config.inference.length_scale)||1)/speed;
 for(const ids of sequences){
  const feeds={input:new ort.Tensor('int64',BigInt64Array.from(ids,x=>BigInt(x)),[1,ids.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),scales:new ort.Tensor('float32',Float32Array.of(config.inference.noise_scale,length,config.inference.noise_w),[3])};
  if(session.inputNames.includes('sid'))feeds.sid=new ort.Tensor('int64',BigInt64Array.of(0n),[1]);
  const output=await session.run(feeds),pcm=output.output?.data||output[session.outputNames[0]]?.data;
  if(!(pcm instanceof Float32Array)||!pcm.length)throw Error('Nuk u gjenerua audio për të gjithë tekstin.');
  // Copy output now; ONNX runtimes may reuse output storage.
  parts.push(Float32Array.from(pcm));total+=pcm.length;
 }
 if(!parts.length)throw Error('No audio');
 const ends=String(text||'').match(/[.!?…。！？؟]+(?=\s|$)/gu)||[];
 const gaps=parts.slice(1).map((_,i)=>{
  const mark=ends.length===parts.length?ends[i]:'';
  return Math.round(sampleRate*(/[?？؟]/.test(mark)?.29:/[!！]/.test(mark)?.22:/…|\.\./.test(mark)?.36:.18)/speed);
 });
 const result=new Float32Array(total+gaps.reduce((a,b)=>a+b,0));let at=0,i=0;
 for(const part of parts){result.set(part,at);at+=part.length+(gaps[i++]||0)}return result
}
self.onmessage=async e=>{
 const {id,text,code,rate}=e.data||{};
 if(busy||typeof text!=='string'||!text.trim()||text.length>400){self.postMessage({id,type:'error',message:'Teksti i zërit nuk është i vlefshëm.'});return}
 busy=true;
 try{
  if(activeCode!==code){base=modelURL(code);activeCode=code;loaded=null}
  const {ort,config,session}=await load(id);progress(id,'Generating complete audio locally…');
  const sequences=await phonemes(text,config),pcm=await synthesizeSequences(sequences,ort,config,session,rate,text);
  const audio=wav(pcm,config.audio.sample_rate);self.postMessage({id,type:'done',wav:audio},[audio])
 }catch(err){self.postMessage({id,type:'error',message:String(err.message||err)})}finally{busy=false}
};
