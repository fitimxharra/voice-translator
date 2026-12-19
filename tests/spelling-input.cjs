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
for(const phrase of ['Here','Here is a good book','https://heree.com Heree@example.org','Fitim Xharra','I will see you tomorrow','She lets go of my hand','She now lets go','The sticky goo','https://lets.example.com/goo','The meeting is tomorrow',"Let's go"])assert.equal(await type(phrase),null,phrase);
await type('Here comminng lets goo ');
assert.equal($('mtHints').children[2].textContent,"Here we come! Let's go! ");
$('mtHints').children[2].onclick();
assert.equal($('source').value,"Here we come! Let's go! ");
for(const s of ['Ne punojmë së bashku.','Ne jemi këtu.','Shkojmë në Shqipëri.','https://example.com/shqiperi shkojimm@example.org @shqiperi','Ne dhe ju'])assert.equal(mtSuggest(s,'sq'),s);
lang='sq';
mtFullLex={a:'sq',set:new Set(['shqipëri','shkojmë','ne','në','shkoj']),alphabet:[],accents:new Map([['shqiperi','shqipëri']])};
assert.equal(await type('Shkojimm ne shqiperi'),'Shkojmë në Shqipëri.');
$('mtHints').children[1].onclick();
assert.equal($('source').value,'Shkojmë në Shqipëri.');
const translated=await mtWrite('Shkojimm ne shqiperi','sq','en','both',new AbortController().signal,()=>{});
assert.equal(translated.text,'Shkojmë në Shqipëri.'); // mock echoes the input passed to translation
mtFullLex=null;
let total=0;for(let [code,words] of Object.entries(mtSeeds)){lang=code;let v=words.find(w=>{let test=w.toLocaleLowerCase(code)+w.toLocaleLowerCase(code).slice(-1);return mtSuggest(test,code).toLocaleLowerCase(code)===w.toLocaleLowerCase(code)});if(!v){console.log('no sample',code);continue}v=v.toLocaleLowerCase(code);assert.equal((await type(v+v.slice(-1))).toLocaleLowerCase(code),v);total++}
assert.equal(total,100);console.log('language input tests',total);
for(let [a,t,out] of [
['sq','Shkojimm ne shqiperi','Shkojmë në Shqipëri.'],
['sq','Shkojimm ne shqiperi ','Shkojmë në Shqipëri. '],
['sq','Shkojimm ne shqipëri','Shkojmë në Shqipëri.'],
['sq','Shkojmm ne kosove','Shkojmë në Kosovë.'],
['sq','ne shkojme ne tirane','Ne shkojmë në Tiranë.'],
['sq','A do te shkojme ne prishtine?','A do të shkojmë në Prishtinë?'],
['sq','Udhetojme ne turqi!','Udhëtojmë në Turqi!'],
['sq','Jetojme ne gjermani','Jetojmë në Gjermani.'],
['sq','Shkojm ne shtepi','Shkojmë në shtëpi.'],
['sq','Ne jemi ne shkollë','Ne jemi në shkollë.'],
['sq','Shkojimm','Shkojmë'],
['en','Here comminng lets goo',"Here I come! Let's go!"],['en','Here comminng lets goo ',"Here I come! Let's go! "],['en','I am comminng lets goo',"I am coming! Let's go!"],['en','Comminng','Coming'],['en','lets goo',"Let's go!"],['en','We are comminng soon','We are coming soon'],['en','I am waaitinng','I am waiting'],['en','meeetinng','meeting'],['tr','Meerrhaba','Merhaba'],['sq','Fallemiinderit','Faleminderit'],['en','Heree','Here'],['en','Heree!','Here!'],['en','How aree youu?','How are you?'],['sq','Pershendetje si jeeni','Përshëndetje, si jeni?'],['sq','Pershendetje unw quhwm fitim','Përshëndetje, unë quhem Fitim.'],['de','Guten Morrgen','Guten Morgen'],['tr','Merhabba','Merhaba'],['fr','Bonjouur','Bonjour'],['es','Holaa','Hola'],['it','Buongiorrno','Buongiorno']]){
lang=a;let actual=await type(t);console.log(t,actual);assert.equal(actual,out);
for(let mode of ['only','both']){let r=await mtWrite(t,a,'tr',mode,new AbortController().signal,()=>{});assert.equal($('mtFixed').textContent,out);if(mode==='both'&&a==='en'&&t==='Heree')assert.equal(r.text,'Here')}
}
}
`;
new Function('require',setup+code+'\nreturn run()')(require).catch(e=>{console.error(e);process.exitCode=1});
