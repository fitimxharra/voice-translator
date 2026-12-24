const VERSION='v10.15.101';
const CACHE='shqip-turkce-v10.15.101';
const CORE=["./index.html","./ui-locales.js?v=10.14","./room-network.js?v=10.14","./manifest.webmanifest"];
const OPTIONAL=["./vendor/english-words.txt?v=1","./mobtranslate-192.png","./mobtranslate-512.png","./mobtranslate-192.png?v=10.14","./mobtranslate-512.png?v=10.14","./mobtranslate-brand.svg?v=10.14","./mobtranslate-maskable-512.png?v=10.14","./asr-worker.js","./asr-worker.js?v=10.14","./tts-worker.js","./voice-export-worker.js?v=10.15.101","./mp3-export-worker.js?v=10.14","./vendor/lame.min.js","./vendor/piper-phonemize.js","./flags/al.svg","./flags/tr.svg","./flags/gb.svg","./flags/rs.svg","./flags/mk.svg","./flags/si.svg","./flags/ba.svg","./flags/de.svg","./flags/fr.svg","./flags/es.svg","./flags/it.svg","./flags/hr.svg","./flags/gr.svg","./tts-worker.js?v=10.15.101"];
const SHELL=new Set([...CORE,...OPTIONAL].map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 const entries=await Promise.all(CORE.map(async path=>{const req=new Request(new URL(path,self.registration.scope),{cache:'reload'});const response=await fetch(req);if(!response.ok)throw Error('Core asset unavailable: '+path);if(path==='./index.html'&&!(await response.clone().text()).includes(VERSION))throw Error('Deployment version not ready');return [req,response]}));
 await Promise.all(entries.map(([req,res])=>cache.put(req,res)));
 await Promise.allSettled(OPTIONAL.map(url=>cache.add(new Request(new URL(url,self.registration.scope),{cache:'reload'}))));await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('shqip-turkce-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()
})()));
self.addEventListener('message',event=>{if(event.data?.type==='MT_VERSION'&&event.ports[0])event.ports[0].postMessage({version:VERSION})});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 const root=new URL('./',self.registration.scope),index=new URL('./index.html',root);
 if(request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===index.pathname)){
  event.respondWith((async()=>{try{const response=await fetch(request,{cache:'no-store'});if(response.ok)return response;throw Error('Navigation failed')}catch(e){return (await (await caches.open(CACHE)).match('./index.html'))||Response.error()}})());return
 }
 if(!SHELL.has(url.href))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),hit=await cache.match(request);if(hit)return hit;const response=await fetch(request);if(response.ok)try{await cache.put(request,response.clone())}catch(e){}return response})())
});
