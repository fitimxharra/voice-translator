/* Deterministic audit regressions; not real browser tests. */
const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'..');
(async function regression(html,sw){
 const assert=(ok,m)=>{if(!ok)throw Error(m)};
 const results=[];
 // Service worker install must succeed despite one unavailable optional asset.
 const events={},cache={core:null,optional:[],async addAll(x){this.core=x},async add(x){this.optional.push(x);if(x.includes('flags/al.svg'))throw Error('optional missing')}};
 let skipped=false;
 const URLImpl=typeof URL==='function'?URL:class{constructor(path,base){this.href=String(base).replace(/\/$/,'')+'/'+String(path).replace(/^\.\//,'')}};
 const self={registration:{scope:'https://example.test/'},addEventListener:(name,fn)=>events[name]=fn,skipWaiting:async()=>{skipped=true}};
 const caches={open:async()=>cache};
 new Function('self','caches','URL',sw)(self,caches,URLImpl);
 let promise;events.install({waitUntil:p=>promise=p});await promise;assert(skipped&&cache.core.includes('./index.html')&&cache.core.includes('./ui-locales.js?v=10.11')&&cache.optional.some(x=>x.includes('flags/al.svg')),'optional error blocks install');results.push('PASS optional missing flag does not prevent SW install');
 // Critical resource failure must still reject install.
 skipped=false;cache.addAll=async()=>{throw Error('critical missing')};events.install({waitUntil:p=>promise=p});let failed=false;try{await promise}catch{failed=true}assert(failed&&!skipped,'core shell must be atomic');results.push('PASS missing critical resource prevents incomplete SW activation');
 // Exact production live mode routing with missing SpeechRecognition and supported/unsupported local languages.
 const liveCode=html.slice(html.indexOf('function liveModeFor('),html.indexOf('function prepareLiveKeyboard('));
 let mode='system',available=true,mic=true;const window={};const $=()=>({value:mode});
 const getMode=new Function('$','left','right','coreLanguageKeys','localCapable','micContext','window',liveCode+'\nreturn liveModeFor')($,'en','ja',['en','sq'],()=>available,()=>mic,window);
 assert(getMode('left')==='local'&&getMode('right')==='keyboard','automatic fallback');mode='keyboard';assert(getMode('left')==='keyboard','keyboard selection');mode='local';window.SpeechRecognition=function(){};assert(getMode('left')==='local'&&getMode('right')==='system','local mode with unsupported language');available=false;mic=false;assert(getMode('left')==='keyboard','unavailable microphone keyboard fallback');results.push('PASS Live system/local/keyboard routing');
 // Real production handler with mocked clipboard and share, including expired activation and denied clipboard.
 const code=html.slice(html.indexOf("$('voiceExportBoth').onclick=async()=>{"),html.indexOf("$('voiceExportSave').onclick=()=>{"));
 const node={focus(){},open:false},state={file:{name:'sample.mp3'},text:'Hello!'};let payload,notice,copiedText,allowCopy=true,allowShare=true,copies=0;
 const navigator={userActivation:{isActive:true},share:async x=>{payload=x}};
 const copy=async s=>{copies++;if(!allowCopy)return false;copiedText=s.text;return true};
 new Function('$','navigator','voiceExportState','voiceExportCopyNotice','voiceExportCopyText','voiceExportCanShare',code)(()=>node,navigator,state,v=>notice=v,copy,()=>allowShare);
 await node.onclick();assert(payload.files[0]===state.file&&!('text'in payload)&&copiedText===state.text,'copy text and share identical audio');
 payload=null;navigator.userActivation.isActive=false;await node.onclick();assert(!payload&&state.textCopied&&notice.includes('përsëri'),'expired activation prompts second tap');
 const prevCopies=copies;navigator.userActivation.isActive=true;await node.onclick();assert(payload.files[0]===state.file&&copies===prevCopies&&!state.textCopied,'second tap shares without duplicate clipboard request');
 payload=null;allowCopy=false;await node.onclick();assert(!payload&&node.open&&notice.includes('nuk u kopjua'),'clipboard failure visible, no silent audio-only share');
 allowCopy=true;allowShare=false;await node.onclick();assert(!payload&&notice.includes('Shkarko MP3'),'unsupported share uses download fallback');
 results.push('PASS audio + text clipboard, exact MP3 share, activation retry and failure fallback');
 assert(html.includes('navigator.serviceWorker.register')&&html.split('navigator.serviceWorker.register').length===2,'duplicate or missing registration');
 assert(!html.includes("document.addEventListener('contextmenu'"),'context menu suppression');
 assert(!/km-KM|ti-TI|yi-YD/.test(html),'language metadata');results.push('PASS single PWA registration, native context menu, corrected metadata');
 // Browser operation timeout: exercise actual helper with a controlled clock/abort signal.
 const helper=html.slice(html.indexOf('function boundedAI('),html.indexOf('function cancel(){'));
 let timer,cleared=false,disposed=false;
 class AC{constructor(){this.signal={aborted:false,addEventListener(){},removeEventListener(){}}}abort(){this.signal.aborted=true}}
 const bounded=new Function('AbortController','setTimeout','clearTimeout',helper+'\nreturn boundedAI')(AC,f=>{timer=f;return 1},()=>{cleared=true});
 let finish,opSignal;const pending=bounded(signal=>{opSignal=signal;return new Promise(r=>finish=r)},100,null,()=>{disposed=true});
 timer();let timedOut=false;try{await pending}catch{timedOut=true}finish({});await Promise.resolve();assert(timedOut&&opSignal.aborted&&cleared&&disposed,'deadline or late cleanup');results.push('PASS bounded AI times out, aborts and disposes late model');
 return results;
})(fs.readFileSync(path.join(root,'index.html'),'utf8'),fs.readFileSync(path.join(root,'sw.js'),'utf8')).then(x=>console.log(x.join('\n'))).catch(e=>{console.error(e);process.exitCode=1});
