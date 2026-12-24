/* Audio identity regression using production functions and mocked browser APIs. */
const fs=require('node:fs');const path=require('node:path');
(async function checkSharedAudio(html){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const prepare=html.slice(html.indexOf("function voiceExportSupported("),html.indexOf("function refreshShareOptions()"));
 const listen=html.slice(html.indexOf("async function speak(manual=false){"),html.indexOf("$('voiceChoice').onchange="));
 const share=html.slice(html.indexOf("$('voiceExportShare').onclick=async()=>{"),html.indexOf("var mtVideo=null"))+html.slice(html.indexOf("$('voiceExportSave').onclick"),html.indexOf("function refreshListenLabel()"));
 const nodes=new Map();let generated=0,encoded=0,shared=null,downloaded=null,played=null,urlBlob=null;
 const file={name:'test.mp3',size:10000};const listeners={};
 function $(id){if(!nodes.has(id))nodes.set(id,{hidden:true,disabled:true,paused:true,dataset:{},textContent:'',value:100,focus(){},pause(){this.paused=true},addEventListener(k,f){listeners[k]=f},async play(){this.paused=false;played=this.src;listeners.play?.()}});return nodes.get(id)}
 const navigator={canShare:()=>true,share:async p=>{shared=p.files?.[0]}};
 const document={createElement(){return {click(){downloaded=this.href},remove(){}}},body:{append(){}}};
 const URL={createObjectURL(f){urlBlob=f;return 'blob:shared-mp3'}};
 const init=`const mtPopupText=null,mtPopupOpen=()=>false, mtPopupShow=()=>{}, mtPopupAudioStart=()=>{},mtListenNode=null,mtListenContext=null,mtListenWav=null,mtPlayBuffer=async()=>false,preferNaturalDeviceVoice=()=>false,voicePrefs={},refreshShareOptions=()=>{},voiceExportFilename=()=>'test.wav';let voiceExportState=null,voiceExportPromise=null,voiceExportJob=null,voiceExportURL='',voiceExportSequence=0,voiceExportLang='de',result='One sentence. Another sentence.',voiceGeneration=0,nextSpeechRate=.95,liveActive=false,faceVisible=false,activeUtterance=null,piperPending=null,piperAudio=null;
 const voiceExportModels=new Set(['de']);
 function voiceExportReset(){voiceExportSequence++;voiceExportState=null;voiceExportPromise=null}
 function stopSpeech(){voiceGeneration++;$('voiceExportPlayer').pause()}
 function status(){}function voiceExportStatus(){}function voiceExportCopyNotice(){}function voiceExportCanShare(){return true}
 function finishSpeech(){}function playVoice(){throw Error('native path unexpectedly used')}
 function stopRec(){}function dst(){return 'de'}
 function voiceExportCopyText(){return Promise.resolve(true)}
 function splitSpeech(){return ['One sentence.','Another sentence.']}
 `;
 const args={$,navigator,document,URL,window:{isSecureContext:true},WebAssembly:{},Worker:class{constructor(){generated++}terminate(){}},voiceExportAsk:async()=>new ArrayBuffer(44),voiceExportWavJoin:()=>({}),voiceExportEncodeMp3:async()=>{encoded++;return {file,duration:5,original:5}}};
 const api=new Function(...Object.keys(args),init+prepare+"\n"+listen+"\n"+share+"\nreturn {speak,voiceExportPrepare,state:()=>voiceExportState}")(...Object.values(args));
 await Promise.all([api.speak(),api.voiceExportPrepare(true)]);
 assert(generated===1&&encoded===1,'one generation only');
 await $('voiceExportShare').onclick();$('voiceExportSave').onclick();
 assert(api.state().file===file&&shared===file&&urlBlob===file&&played==='blob:shared-mp3'&&downloaded===played,'listen/share/download exact same encoded file');
 await api.speak();assert(generated===1&&encoded===1,'repeat listen reused existing file');
 return ['PASS one generation for concurrent Listen and Audio','PASS playback/download object URL and shared File refer to the same MP3','PASS repeat Listen reuses exact cached file']
})(fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')).then(x=>console.log(x.join('\n'))).catch(e=>{console.error(e);process.exitCode=1});
