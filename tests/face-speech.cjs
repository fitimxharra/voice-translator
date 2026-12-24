const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
function part(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i,a);return html.slice(i,j)}
const elements={},$=id=>elements[id]??={dataset:{},value:'',textContent:'',setAttribute(k,v){this[k]=v},classList:{toggle(){}},focus(){}};
const blank=()=>{},calls=[],sessions=[];
class Voice{constructor(){sessions.push(this)}start(){this.onstart()}stop(){}abort(){this.onend?.()}}
const ctx=vm.createContext({$,window:{SpeechRecognition:Voice},document:{hidden:false},left:'en',right:'sq',reverse:false,faceVisible:true,faceTexts:{left:'',right:''},faceSide:'left',uiLang:'en',rec:null,localSession:null,liveActive:false,permissionBusy:false,permissionWatch:null,mtIsAndroid:false,isIOS:false,langs:{en:['','','en-US'],sq:['','','sq-AL'],tr:['','','tr-TR']},coreLanguageKeys:[],mtIOSLocalVoice:()=>false,micContext:()=>true,name:x=>x,uiText:x=>x,src:()=>ctx.reverse?ctx.right:ctx.left,dst:()=>ctx.reverse?ctx.left:ctx.right,mtUnlockListen:blank,resetFaceKeys:blank,cancelOCR:blank,cancel:blank,stopSpeech:blank,clearResult:blank,render:blank,count:blank,dictationHint:blank,cancelLocal:blank,clearTimeout:blank,setTimeout:fn=>{ctx.timer=fn;return 1},status:t=>ctx.faceStatus(t),norm:t=>t.toLowerCase(),releaseLocalAudio:blank,translate:()=>calls.push([ctx.src(),ctx.dst(),$('source').value]),mtAndroidVoiceFallback:()=>false});
const parts=[['async function mtWrite(input','async function translate(mode'],['function mtFoldWord','const mtLexBasics'],['function mtNear','function mtDictGuess'],['function mtSqIntro','// Resolve common Albanian'],['function mtPhrase','function mtCheckOutput'],['function faceStatus','function openFace'],['function faceMic','function faceTranslate'],['function setMicVisual','function dictationHint'],['function recognitionTimeout','function requestFinish'],['function listen(side','/* Optional local Whisper'],['function finishLocal','// Finish after a spoken'],['function mtPairText','\n'],['function faceTranslate','\n']];
vm.runInContext(parts.map(a=>part(...a)).join('\n'),ctx);
$('recognitionMode').value='system';
const start=(side='left')=>{ctx.faceMic(side);return sessions.at(-1)};
const hear=(r,t,final=true)=>r.onresult({results:[Object.assign([{transcript:t}],{isFinal:final})]});
Object.assign(ctx,{AbortController,DEVICE_LIMIT:12000,mtWriteLabels:()=>['','','','','','','Translating'],lookupLocal:()=>null,mtSessionTranslations:new Map(),mtCameraDeviceTranslation:()=>null,mtWritingAI:()=>null,mtTranslateCore:async t=>({text:'test '+t,engine:'stub'}),show:t=>{ctx.shown=t},mtAccess:{run:(t,a,b,signal,work)=>{calls.push([a,b,t]);return work()}}});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
let r=start();hear(r,'hi how you doing my name is petinjarra');r.onend();await tick();assert.match($('faceRightOutput').textContent,/Petinjarra/i);assert.equal(calls.length,1);calls.length=0;
$('faceLeftInput').value='Hi, how are you doing? My name is Ada Smith';await ctx.faceTranslate('left');
assert.equal($('faceRightOutput').textContent,'Përshëndetje, si jeni? Më quajnë Ada Smith.');
assert.equal(ctx.mtPhrase('Përshëndetje, si jeni? Unë quhem Ana Beka','sq','tr'),'Merhaba, nasılsınız? Benim adım Ana Beka.');
assert.equal(ctx.mtPhrase('Merhaba, nasılsınız? Benim adım İpek','tr','en'),'Hello, how are you? My name is İpek.');
assert.equal(ctx.mtPhrase('Tung, qysh je?','sq','tr'),'Selam, nasılsın?');
assert.equal(ctx.mtPhrase('Jom rrugës','sq','en'),'I’m on my way.');
assert.equal(ctx.mtPhrase('İyiyim, teşekkürler. Ya sen?','tr','sq'),'Mirë, faleminderit. Po ti?');
assert.equal(ctx.mtPhrase('I am not on my way','en','sq'),undefined);
const access=ctx.mtAccess.run;let pending=[];
ctx.mtAccess.run=(...args)=>new Promise(resolve=>pending.push(()=>resolve(access(...args))));
r=start('right');assert.equal(r.lang,'sq-AL');hear(r,'përshëndetje si jeni',false);r.onresult({results:[]});r.onend();assert.equal(pending.length,1);
r=start();hear(r,'hello how you doing',false);r.onerror({error:'no-speech'});r.onend();assert.equal(pending.length,2);
pending[1]();await tick();pending[0]();await tick();
const check=()=>assert.deepEqual(['faceLeftInput','faceRightInput','faceLeftOutput','faceRightOutput'].map(k=>$(k).value||$(k).textContent),['hello how you doing','përshëndetje si jeni','Hello, how are you?','Përshëndetje, si jeni?']);
check();assert.equal($('faceLeftOriginal').textContent,'përshëndetje si jeni');assert.equal($('faceRightOriginal').textContent,'hello how you doing');assert.equal(ctx.shown,'Përshëndetje, si jeni?');
r=start();r.onend();check();assert.equal(pending.length,2);assert.match($('faceInfo').textContent,/retry/);
ctx.mtAccess.run=access;
r=start();hear(r,'Hello');r.onresult({results:[]});r.onerror({error:'no-speech'});r.onend();await tick();assert.deepEqual(calls.at(-1),['en','sq','Hello']);assert.equal(calls.length,4);
r=start();hear(r,'Good morning');ctx.timer();r.onend();await tick();assert.equal(calls.length,5);
r=start();hear(r,'hello how you doing',false);let next=start('right');hear(r,'late');r.onend();hear(next,'përshëndetje si jeni');next.onend();await tick();check();assert.equal(calls.length,7);
r=start();hear(r,'please',false);r.onnomatch();r.onend();await tick();assert.equal($('faceLeftInput').value,'please');assert.equal(calls.length,8);
ctx.localSession={side:'right',automatic:true};ctx.reverse=true;ctx.finishLocal(ctx.localSession,'unë quhem Ana');await tick();assert.match($('faceLeftOutput').textContent,/Ana/);assert.equal(calls.length,9);
ctx.localSession={side:'right',automatic:true};ctx.finishLocal(ctx.localSession,'');assert.equal($('faceRightInput').value,'unë quhem Ana');
ctx.localSession={side:'right',automatic:false};ctx.finishLocal(ctx.localSession,'përshëndetje si jeni');await tick();assert.equal($('faceLeftOutput').textContent,'Hello, how are you?');
r=start();r.onnomatch();hear(r,'still here');r.onend();await tick();assert.equal(calls.at(-1)[2],'still here');assert.equal(calls.length,11);
ctx.mtAccess.run=(...args)=>new Promise(resolve=>pending.push(()=>resolve(access(...args))));
r=start();hear(r,'stale');r.onend();ctx.faceInvalidate('left');pending.at(-1)();await tick();assert.equal($('faceRightOutput').textContent,'');
ctx.mtAccess.run=()=>{throw Error('Register to continue.')};await ctx.faceTranslate('left');assert.match($('faceInfo').textContent,/Register/);
ctx.faceVisible=false;r=start();hear(r,'hello');r.onend();assert.equal(calls.at(-1)[2],'hello');assert.equal($('faceLeftInput').value,'stale');
console.log('PASS: both screenshot phrases, final/interim speech, simultaneous translations, reverse response order, silent retry, late inputs, names, correction, registration gate, normal dispatch');
})().catch(e=>{console.error(e);process.exitCode=1});

async function testConversationAudio(){
 const events=[],items={},element=id=>items[id]??={value:'100',setAttribute(){}};
 const c=vm.createContext({$:element,faceVisible:true,left:'sq',right:'en',faceTexts:{left:'Përshëndetje',right:'Hello'},voiceGeneration:0,rec:null,localSession:null,document:{hidden:false},window:{},clearTimeout:()=>{c.timer=null},setTimeout:f=>{c.timer=f},faceMic:s=>events.push(['mic',s]),name:x=>x,mtPairText:x=>x,faceStatus:blank,voiceQuality:()=>3,voicePrefs:{},availableVoices:k=>[{lang:k}],chosenVoice:(k,v)=>v[0],activeVoice:(k,v)=>v[0],matchesVoice:(k,v)=>k===v.lang,naturalSpeechRate:()=>1,playNativeVoice:(t,v,r,g,k)=>events.push([k,t,v.lang]),stopSpeech:()=>{c.faceCancelAudio();c.voiceGeneration++},mtUnlockListen:()=>({}),voiceExportModels:new Set(['sq','en']),Worker:class{terminate(){}},splitSpeech:t=>[t],voiceExportAsk:async(j,t)=>{events.push(['local',j.code,t]);return t},voiceExportWavJoin:x=>x,mtPlayBuffer:async()=>true,playbackTimer:null,activeUtterance:null,mtPopupHalt:blank,mtPopupPaint:blank,mtPopupOpen:()=>false,status:blank,advanceLive:blank});
 vm.runInContext(part('var faceAudio','function markFaceDraft')+part('function finishSpeech','function playNativeVoice'),c);
 c.faceAutomatic=true;
 c.faceRead('right');assert.deepEqual(events.pop(),['en','Hello','en']);assert(!c.timer);
 c.finishSpeech(c.voiceGeneration);c.timer();assert.deepEqual(events.pop(),['mic','right']);
 c.faceRead('left');assert.deepEqual(events.pop(),['sq','Përshëndetje','sq']);
 c.finishSpeech(c.voiceGeneration);c.timer();assert.deepEqual(events.pop(),['mic','left']);
 c.faceRead('left');c.speechFailed(c.voiceGeneration,'unavailable');await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(events.pop(),['local','sq','Përshëndetje']);
 c.availableVoices=()=>[];c.faceRead('right');await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(events.pop(),['local','en','Hello']);
 c.finishSpeech(c.voiceGeneration);c.faceManual();assert(!c.timer);
 c.faceRead('left');c.stopSpeech();c.finishSpeech(c.voiceGeneration-1);assert(!c.timer);
 assert(!html.includes('data-jump="livePanel"'));
 console.log('PASS: both voice routes, alternate speakers after playback, missing voice, speech failure, cancellation');
}
testConversationAudio().catch(e=>{console.error(e);process.exitCode=1});
