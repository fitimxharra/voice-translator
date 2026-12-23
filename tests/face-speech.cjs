const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
function part(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i,a);return html.slice(i,j)}
const elements={},$=id=>elements[id]??={dataset:{},value:'',textContent:'',setAttribute(k,v){this[k]=v},classList:{toggle(){}},focus(){}};
const blank=()=>{},calls=[],sessions=[];
class Voice{constructor(){sessions.push(this)}start(){this.onstart()}stop(){}abort(){this.onend?.()}}
const ctx=vm.createContext({$,window:{SpeechRecognition:Voice},document:{hidden:false},left:'en',right:'sq',reverse:false,faceVisible:true,faceTexts:{left:'',right:''},faceSide:'left',uiLang:'en',rec:null,localSession:null,liveActive:false,permissionBusy:false,permissionWatch:null,mtIsAndroid:false,isIOS:false,langs:{en:['','','en-US'],sq:['','','sq-AL'],tr:['','','tr-TR']},coreLanguageKeys:[],mtIOSLocalVoice:()=>false,micContext:()=>true,name:x=>x,uiText:x=>x,src:()=>ctx.reverse?ctx.right:ctx.left,dst:()=>ctx.reverse?ctx.left:ctx.right,resetFaceKeys:blank,cancelOCR:blank,cancel:blank,stopSpeech:blank,clearResult:blank,render:blank,count:blank,dictationHint:blank,cancelLocal:blank,clearTimeout:blank,setTimeout:fn=>{ctx.timer=fn;return 1},status:t=>ctx.faceStatus(t),norm:t=>t.toLowerCase(),releaseLocalAudio:blank,translate:()=>calls.push([ctx.src(),ctx.dst(),$('source').value]),mtAndroidVoiceFallback:()=>false});
const parts=[['function mtFoldWord','const mtLexBasics'],['function mtNear','function mtDictGuess'],['function mtSqIntro','// Resolve common Albanian'],['function mtPhrase','function mtCheckOutput'],['function faceStatus','function openFace'],['function faceMic','function faceTranslate'],['function setMicVisual','function dictationHint'],['function recognitionTimeout','function requestFinish'],['function listen(side','/* Optional local Whisper'],['function finishLocal','// Finish after a spoken'],['function mtPairText','\n'],['function faceTranslate','\n']];
vm.runInContext(parts.map(a=>part(...a)).join('\n'),ctx);
$('recognitionMode').value='system';
const start=(side='left')=>{ctx.faceMic(side);return sessions.at(-1)};
const hear=(r,t,final=true)=>r.onresult({results:[Object.assign([{transcript:t}],{isFinal:final})]});
let r=start();hear(r,'hi how you doing my name is petinjarra');r.onend();assert.match($('faceInfo').textContent,/Check the name/);assert.equal(calls.length,0);assert.equal($('faceLeftInput').value,'hi how you doing my name is petinjarra');
$('faceLeftInput').value='Hi, how are you doing? My name is Ada Smith';ctx.faceTranslate('left');assert.equal(ctx.mtPhrase(calls[0][2],'en','sq'),'Përshëndetje, si jeni? Më quajnë Ada Smith.');
assert.equal(ctx.mtPhrase('Përshëndetje, si jeni? Unë quhem Ana Beka','sq','tr'),'Merhaba, nasılsınız? Benim adım Ana Beka.');
assert.equal(ctx.mtPhrase('Merhaba, nasılsınız? Benim adım İpek','tr','en'),'Hello, how are you? My name is İpek.');
ctx.faceTexts.right='Previous reply';ctx.updateFaceOutputs();r=start();r.onend();assert.match($('faceInfo').textContent,/Previous text kept/);assert.equal($('faceRightOutput').textContent,'Previous reply');assert.match($('faceLeftInput').value,/Ada Smith/);
r=start('right');assert.equal(r.lang,'sq-AL');hear(r,'Mirëdita',false);r.onresult({results:[]});r.onend();assert.equal($('faceRightInput').value,'Mirëdita');assert.equal($('faceRightOutput').textContent,'');assert.equal(calls.length,1);
r=start();hear(r,'Hello');r.onresult({results:[]});r.onerror({error:'no-speech'});r.onend();assert.deepEqual(calls.at(-1),['en','sq','Hello']);assert.equal(calls.length,2);
r=start();hear(r,'Good morning');ctx.timer();r.onend();assert.equal(calls.length,3);
r=start();let next=start('right');hear(r,'late');r.onend();hear(next,'Faleminderit');next.onend();assert.deepEqual(calls.at(-1),['sq','en','Faleminderit']);assert.equal(calls.length,4);
r=start();hear(r,'please',false);r.onnomatch();r.onend();assert.equal($('faceLeftInput').value,'please');assert.equal(calls.length,4);
ctx.localSession={side:'right',automatic:true};ctx.reverse=true;ctx.finishLocal(ctx.localSession,'unë quhem Ana');assert.match($('faceInfo').textContent,/Check the name/);assert.equal(calls.length,4);
ctx.localSession={side:'right',automatic:true};ctx.finishLocal(ctx.localSession,'');assert.equal($('faceRightInput').value,'unë quhem Ana');
r=start();r.onnomatch();hear(r,'still here');r.onend();assert.equal(calls.at(-1)[2],'still here');assert.equal(calls.length,5);
ctx.faceVisible=false;r=start();hear(r,'hello');r.onend();assert.equal(calls.length,6);assert.equal($('faceLeftInput').value,'still here');
console.log('PASS: native and local speech, silent retries, stale events, both directions, names, timeouts, manual edits, normal translation dispatch');
