const fs=require('node:fs'),path=require('node:path');
console.log((function testApp(html){
 const assert=(v,m)=>{if(!v)throw Error(m)},empty=()=>{};
 const js=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).filter(x=>x.trim()).at(-1);
 const tags=[...html.matchAll(/<([a-z][a-z0-9-]*)\b([^<>]*?\bid="([^"]+)"[^<>]*?)>/gi)],nodes=new Map(),routes=[],warnings=[];
 function node(tag='div',attrs='',id=''){
 const classes=new Set((attrs.match(/\bclass="([^"]*)"/)?.[1]||'').split(/\s+/).filter(Boolean));
 const n={id,tagName:tag.toUpperCase(),value:attrs.match(/\bvalue="([^"]*)"/)?.[1]||'',hidden:/\bhidden\b/.test(attrs),disabled:/\bdisabled\b/.test(attrs),checked:/\bchecked\b/.test(attrs),dataset:{},style:{setProperty:empty,removeProperty:empty},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),toggle(k,v){const on=v===undefined?!classes.has(k):v;if(on)classes.add(k);else classes.delete(k);return on},contains:k=>classes.has(k)},children:[],options:[],selectedIndex:0,paused:true,open:false,textContent:'',innerHTML:'',className:'',addEventListener:empty,removeEventListener:empty,append(...xs){this.children.push(...xs);if(this.tagName==='SELECT')this.options.push(...xs)},prepend(...xs){this.children.unshift(...xs)},appendChild(x){this.append(x);return x},replaceChildren(...xs){this.children=xs;this.options=xs},setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]||null},hasAttribute(k){return !!this[k]},removeAttribute(k){delete this[k]},querySelector:()=>node(),querySelectorAll:()=>[],getClientRects:()=>[],focus:empty,blur:empty,pause:empty,load:empty,scrollIntoView:empty,showModal(){this.open=true},close(){this.open=false},remove:empty,closest:()=>null,contains:()=>false};return n;
 }
 for(const m of tags)nodes.set(m[3],node(m[1],m[2],m[3]));
 const nav=html.match(/<nav class="feature-nav simple-nav next-nav"[\s\S]*?<\/nav>/)[0];
 for(const m of nav.matchAll(/<button\b([^>]*)>/g)){const target=m[1].match(/data-jump="([^"]+)"/)?.[1];if(target){const n=node('button',m[1]);n.dataset.jump=target;routes.push(n)}}
 const panels=[...nodes.values()].filter(n=>n.classList.contains('extra-panel'));
 nodes.get('extraFeatures').querySelectorAll=()=>panels;
 const doc={getElementById:id=>nodes.get(id)||null,documentElement:node('html'),body:node('body'),createElement:t=>node(t),createTextNode:t=>({nodeValue:t}),createDocumentFragment:()=>node(),querySelectorAll:sel=>sel==='[data-jump]'?routes:sel.includes('settingsPanel')?routes.filter(n=>n.dataset.jump==='settingsPanel'):[],querySelector:()=>node(),createTreeWalker:()=>({nextNode:()=>null}),addEventListener:empty};
 const mq=()=>({matches:false,addEventListener:empty}),win={matchMedia:mq,isSecureContext:true,addEventListener:empty,VT_UI_PACKS:{en:{}},scrollTo:empty};
 const args={document:doc,window:win,navigator:{userAgent:'Chrome',platform:'Win32',language:'en-US',onLine:true},location:{href:'https://mobtranslate.app/',protocol:'https:',hostname:'mobtranslate.app'},localStorage:{getItem:()=>null,setItem:empty},matchMedia:mq,NodeFilter:{SHOW_TEXT:4},requestAnimationFrame:empty,setTimeout:()=>1,clearTimeout:empty,getComputedStyle:()=>({}),URL:class{constructor(){this.hash='';this.searchParams={get:()=>null}}},MutationObserver:class{observe(){}},history:{replaceState:empty},console:{warn:(...x)=>warnings.push(x.map(String).join(' ')),debug:empty,log:empty}};
 const app=new Function(...Object.keys(args),js+'\nreturn {openFeature};')(...Object.values(args));
 for(const link of routes){
  assert(typeof link.onclick==='function','missing click handler '+link.dataset.jump);
  link.onclick();const id=link.dataset.jump;
  assert(doc.documentElement.dataset.screen===id,'route '+id);
  assert(nodes.get('workspace').hidden===(id!=='workspace'),'workspace '+id);
  assert(nodes.get('extraFeatures').hidden===(id==='workspace'),'extra container '+id);
  for(const panel of panels)assert(panel.hidden===(panel.id!==id),'panel '+panel.id+' from '+id);
  assert(link['aria-current']==='page','active link '+id);
  assert(nodes.get('desktopFeatureDescription').textContent,'page description '+id);assert(nodes.get('featureHowText').textContent,'page instructions '+id);assert(doc.documentElement.dataset.feature===id,'section theme '+id);
 }
 nodes.get('desktopMyVoice').onclick();assert(nodes.get('myVoiceSettings').open&&nodes.get('desktopMyVoice')['aria-current']==='page','premium link');
 nodes.get('desktopFace').onclick();assert(nodes.get('faceDialog').open,'face link');nodes.get('closeFace').onclick();
 // Deliberate subsystem failure: opening another section must still work.
 nodes.get('voiceExportPlayer').paused=false;nodes.get('voiceExportPlayer').pause=()=>{throw Error('injected audio failure')};
 doc.body.classList.add('language-open');nodes.get('fromPicker').open=true;
 routes.find(x=>x.dataset.jump==='cameraPanel').onclick();
 assert(!nodes.get('cameraPanel').hidden&&nodes.get('workspace').hidden,'navigation survived audio failure');
 assert(!doc.body.classList.contains('language-open')&&!nodes.get('fromPicker').open,'picker closes');
 assert(warnings.some(x=>x.includes('injected audio failure')),'failure logged');
 return {routes:routes.length,fullStartup:true,premium:true,face:true,faultIsolation:true,picker:true,warnings};
})(fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')));
