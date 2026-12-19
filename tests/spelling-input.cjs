// Run with node tests/spelling-input.cjs. Emulate native input with a microtask checkpoint between listeners.
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
function block(start,end){
 const i=html.indexOf(start),j=html.indexOf(end,i);
 if(i<0||j<0)throw Error('Missing source block '+start);
 return html.slice(i,j);
}
const code=block('const common=','];')+'];'+block('const travelBook=','];')+'];'+
 block('function boundedAI','function cancel(){requestId')+
 block('function mtWriteLabels','async function translate(mode')+
 block('function clearResult()', "$('mtFixed').textContent=''")+'}'+
 block("$('clear').onclick=()=>{cancelOCR()", "$('copy').onclick=async");
const setup=String.raw`const norm=x=>x.toLowerCase().replace(/[.!?]+$/,'');
const assert=require('node:assert/strict');
const nodes={},$=id=>nodes[id]??={hidden:true,children:[],replaceChildren(){this.children=[]},append(v){this.children.push(v)},focus(){},addEventListener(key,f){this[key]=f},dispatchEvent(e){this.input?.(e);this.oninput(e)}};
let lang='en',src=()=>lang,uiLang='en',name=x=>x,rec=false,localSession=false,cancel=()=>{},stopSpeech=cancel,count=cancel,status=cancel;
const document={createElement:()=>({})},navigator={onLine:false},window={},lookupLocal=()=>null,mtTranslateCore=async text=>({text}),mtSessionTranslations=new Map();
$('translationEngine').value='device';
let timers=new Map(),n=0;const setTimeout=(f,t)=>{timers.set(++n,f);return n},clearTimeout=i=>timers.delete(i);
async function type(v,ime=false){let f=$('source');f.value=v;let e={isComposing:ime};f.input?.(e);await Promise.resolve();f.oninput(e);await Promise.resolve();for(let [i,fn] of timers){timers.delete(i);fn()}await Promise.resolve();return $('mtHints').hidden?null:$('mtHints').children[1].textContent}
async function run(){
console.log('algorithm:',mtSuggest('Heree ','en'),'native input:',await type('Heree '));
assert.equal(await type('Heree '),'Here ');
$('mtHints').children[1].onclick();assert.equal($('source').value,'Here ');
assert.equal(await type('Heree',true),'Here');
assert.equal(await type('Here'),null);
let late;
mtLoadLex=()=>new Promise(resolve=>{late=resolve});
assert.equal(await type('Heree'),'Here');
clearResult();
late();
await Promise.resolve();
assert.ok($('mtHints').hidden);
mtLoadLex=async()=>{};
for(const phrase of ['Here','Here is a good book','https://heree.com Heree@example.org','Fitim Xharra','I will see you tomorrow'])assert.equal(await type(phrase),null,phrase);
let total=0;for(let [code,words] of Object.entries(mtSeeds)){lang=code;let v=words.find(w=>{let test=w.toLocaleLowerCase(code)+w.toLocaleLowerCase(code).slice(-1);return mtSuggest(test,code).toLocaleLowerCase(code)===w.toLocaleLowerCase(code)});if(!v){console.log('no sample',code);continue}v=v.toLocaleLowerCase(code);assert.equal((await type(v+v.slice(-1))).toLocaleLowerCase(code),v);total++}
assert.equal(total,100);console.log('language input tests',total);
for(let [a,t,out] of [['en','Heree','Here'],['en','Heree!','Here!'],['en','How aree youu?','How are you?'],['sq','Pershendetje si jeeni','Përshëndetje, si jeni?'],['sq','Pershendetje unw quhwm fitim','Përshëndetje, unë quhem Fitim.'],['de','Guten Morrgen','Guten Morgen'],['tr','Merhabba','Merhaba'],['fr','Bonjouur','Bonjour'],['es','Holaa','Hola'],['it','Buongiorrno','Buongiorno']]){
lang=a;let actual=await type(t);console.log(t,actual);assert.equal(actual,out);
for(let mode of ['only','both']){let r=await mtWrite(t,a,'tr',mode,new AbortController().signal,()=>{});assert.equal($('mtFixed').textContent,out);if(mode==='both'&&a==='en'&&t==='Heree')assert.equal(r.text,'Here')}
}
}
`;
new Function('require',setup+code+'\nreturn run()')(require).catch(e=>{console.error(e);process.exitCode=1});
