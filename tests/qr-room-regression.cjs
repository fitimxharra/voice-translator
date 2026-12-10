/* QR Room deterministic transport regression (not a real WebRTC or live browser test). Run: node tests/qr-room-regression.cjs */
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
(function testRoom(html,oldHtml){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 // URL/AbortController substitutes only for the restricted JS test runner, Node uses native versions.
 const URLImpl=typeof URL==='function'?URL:class{
  constructor(value,base){let s=String(value);if(s.startsWith('#'))s=String(base).split('#')[0]+s;const m=s.match(/^(https?:\/\/[^/?#]+)([^?#]*)(\?[^#]*)?(#.*)?$/);if(!m)throw Error('URL');this.origin=m[1];this.pathname=m[2]||'/';this.search=m[3]||'';this.hash=m[4]||'';this.username=this.password=''}
  get href(){return this.origin+this.pathname+this.search+(this.hash?(this.hash.startsWith('#')?'':'#')+this.hash:'')}
 };
 const AbortImpl=typeof AbortController==='function'?AbortController:class{constructor(){this.signal={aborted:false}}abort(){this.signal.aborted=true}};
 const queue=[],timers=new Map(),brokers=new Map();let now=0,seq=0,random=0,dropFirstRoster=false,blockConnect=false,holdHostOpen=false,delayedHostOpen=null,skipClose=false;
 const later=f=>queue.push(f);
 function schedule(f,ms,interval=false){const id=++seq;timers.set(id,{f,at:now+ms,ms,interval});return id}
 function clear(id){timers.delete(id)}
 async function flush(){for(let n=0;n<30;n++){while(queue.length)queue.shift()();await Promise.resolve()}}
 async function tick(ms){let end=now+ms;while(true){const pair=[...timers].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!pair)break;const [id,t]=pair;now=t.at;if(t.interval)t.at+=t.ms;else timers.delete(id);t.f();await flush()}now=end;await flush()}
 class E{constructor(){this.events={}}on(k,f){(this.events[k]??=[]).push(f)}emit(k,...a){for(const f of this.events[k]||[])f(...a)}}
 class Conn extends E{constructor(id,meta){super();this.peer=id;this.metadata=meta;this.open=false;this.closed=false}send(d){if(!this.open)throw Error('not open');if(dropFirstRoster&&d.type==='roster'){dropFirstRoster=false;return}later(()=>{if(!this.other.closed)this.other.emit('data',JSON.parse(JSON.stringify(d)))})}close(){if(this.closed)return;const was=this.open;this.closed=true;this.open=false;if(was)later(()=>this.emit('close'));if(this.other&&!this.other.closed&&!skipClose){const r=this.other,wasOpen=r.open;r.closed=true;r.open=false;if(wasOpen)later(()=>r.emit('close'))}}}
 class Peer extends E{constructor(id){super();this.id=typeof id==='string'?id:'auto-'+(++seq);this.open=false;this.cs=[];later(()=>{if(!this.destroyed){this.open=true;brokers.set(this.id,this);this.emit('open',this.id)}})}connect(id,o){const c=new Conn(id,o.metadata),host=brokers.get(id);this.cs.push(c);if(!host||blockConnect)return c;const h=new Conn(this.id,o.metadata);c.other=h;h.other=c;host.cs.push(h);later(()=>{host.emit('connection',h);c.open=true;c.emit('open');const open=()=>{if(!h.closed){h.open=true;h.emit('open')}};if(holdHostOpen)delayedHostOpen=open;else later(open)});return c}destroy(){this.destroyed=true;this.open=false;brokers.delete(this.id);for(const c of this.cs)c.close()}}
 const fakeCrypto={getRandomValues(a){random++;for(let j=0;j<a.length;j++)a[j]=(random+j)&255;return a}};
 function env(lang,source=html){
  const code=source.slice(source.indexOf("let peer=null,roomConn=null"),source.indexOf("function startRoomMic()"));
  const translate=source.match(/async function independentTranslate[^\n]*/)[0],lookup=source.match(/function lookupLocal[^\n]*/)[0],common=JSON.parse(source.match(/const common=(\[[\s\S]*?\]);/)[1]);
  const nodes=new Map(),lines=[];
  function $(id){if(!nodes.has(id))nodes.set(id,{value:id==='roomLanguage'?lang:'',hidden:false,disabled:['shareRoom','copyRoom'].includes(id),children:[],dataset:{},classList:{toggle(){},add(){}},replaceChildren(){this.children=[]},pause(){},focus(){},append(x){this.children.push(x)},insertBefore(){},querySelector(){return {classList:{add(){}}}}});return nodes.get(id)}
  function appendPair(root,input,text,label){lines.push({input,text,label});root.lastElementChild={classList:{add(){}},querySelector(){return {classList:{add(){}}}},insertBefore(){},append(){}};root.children.push(root.lastElementChild)}
  const QR=class{constructor(){}};QR.CorrectLevel={M:0};
  const args={$,window:{Peer,QRCode:QR},crypto:fakeCrypto,location:new URLImpl('https://example.test/'),URL:URLImpl,document:{createElement(){return {}}},console:{debug(){}},langs:{en:['English'],sq:['Albanian']},name:x=>x,uiText:x=>x,appendPair,stopSpeech(){},playVoice(){},activeUtterance:null,piperPending:null,piperAudio:null,AbortController:AbortImpl,setTimeout:(f,ms)=>schedule(f,ms),clearTimeout:clear,setInterval:(f,ms)=>schedule(f,ms,true),clearInterval:clear,common,travelBook:[],polite:[],dictionary:[],original:[],norm:x=>String(x).trim().toLowerCase(),navigator:{onLine:false},confirm:()=>true};
  const api=new Function(...Object.keys(args),code+'\n'+lookup+'\n'+translate+'\nreturn {openRoom,roomRetry:typeof roomRetry==="function"?roomRetry:null,leaveRoom,sendRoom,roomReady,roomControls,roster:()=>roomRoster.slice(),peers:()=>roomPeers.size,key:()=>typeof roomJoinKey==="string"?roomJoinKey:"",peer:()=>peer,parseInvite};')(...Object.values(args));
  return {...api,$,lines}
 }
 return (async()=>{
  const results=[];
  if(oldHtml){const host=env('en',oldHtml),guest=env('sq',oldHtml);await host.openRoom(true);await flush();holdHostOpen=true;guest.$('roomInvite').value=host.$('roomInvite').value;await guest.openRoom(false);await flush();delayedHostOpen();await flush();assert(!guest.roomReady()&&host.roster().length===1,'old race reproduction');results.push('OLD: early hello leaves guest without roster');guest.leaveRoom();host.leaveRoom();await flush();holdHostOpen=false}
  const host=env('en'),guest=env('sq');await host.openRoom(true);await flush();const invite=host.$('roomInvite').value;assert(host.parseInvite(invite),'invitation');assert(!host.$('copyRoom').disabled&&!host.$('shareRoom').disabled&&!host.$('roomQR').hidden,'invitation controls');
  holdHostOpen=true;dropFirstRoster=true;guest.$('roomInvite').value=invite;await guest.openRoom(false);await flush();assert(!guest.roomReady(),'wait channel');delayedHostOpen();await flush();assert(host.roomReady()&&!guest.roomReady(),'first roster dropped');await tick(1000);assert(host.roomReady()&&guest.roomReady(),'repeated hello recovers roster');assert(host.roster().length===2&&guest.roster().length===2,'both rosters');results.push('PASS: early hello and dropped roster recover; host/guest connected');
  host.$('roomText').value='Hello!';host.sendRoom();await flush();assert(guest.lines.some(x=>x.input==='Hello!'&&x.text==='Përshëndetje!'),'EN to SQ');
  guest.$('roomText').value='Përshëndetje!';guest.sendRoom();await flush();assert(host.lines.some(x=>x.input==='Përshëndetje!'&&x.text==='Hello!'),'SQ to EN');results.push('PASS: real built-in phrase translation EN→SQ and SQ→EN over mock connections');
  holdHostOpen=false;skipClose=true;const key=guest.key();guest.peer().emit('error',{type:'network'});await flush();assert(!guest.$('roomRetry').hidden&&guest.$('roomInvite').value===invite,'retains invite and retry');assert(host.roster().length===2,'stale participant fixture');guest.roomRetry();await flush();assert(guest.roomReady()&&host.roomReady(),'retry connects');assert(guest.key()===key&&host.roster().length===2&&host.peers()===1,'retry replaces stale participant');results.push('PASS: network error exposes Retry; same invite and stable key replace stale participant');skipClose=false;guest.leaveRoom();await flush();
  const stalled=env('sq');blockConnect=true;stalled.$('roomInvite').value=invite;await stalled.openRoom(false);await flush();await tick(25000);assert(!stalled.$('roomRetry').hidden&&stalled.$('roomInvite').value===invite&&!stalled.roomReady(),'timeout retry');blockConnect=false;stalled.roomRetry();await flush();assert(stalled.roomReady(),'timeout retry succeeds');results.push('PASS: 25s timeout and successful Retry');stalled.leaveRoom();await flush();
  const pending=env('sq');holdHostOpen=true;pending.$('roomInvite').value=invite;await pending.openRoom(false);await flush();assert(host.peers()===1,'pending host entry');await tick(25000);assert(host.peers()===0,'pre-open cleanup');results.push('PASS: host cleans pending channel even with no close event');host.leaveRoom();await flush();
  return results;
 })()
})(html,process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):null).then(x=>console.log(x.join('\n'))).catch(e=>{console.error(e);process.exitCode=1});
