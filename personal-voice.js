/* Private owner voice: no API secret or sample in the browser; session-only activation. */
(function(){
 const endpoint='./api/personal-voice.php';
 let access='',languages=new Set(),enabled=false,controller=null;
 const $=id=>document.getElementById(id);
 const message=key=>{const e=$('myVoiceStatus');if(e)e.textContent=typeof uiText==='function'?uiText(key):key};
 const api={
  enabled:()=>enabled,
  supports:code=>enabled&&languages.has(code==='tl'?'fil':code),
  cancel(){controller?.abort();controller=null},
  async activate(token,consent){
   if(!consent||!/^[A-Za-z0-9_-]{32,128}$/.test(token))throw Error('Kërkohet kodi privat dhe pëlqimi.');
   const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'status'}),cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error(r.status===401?'Kodi privat nuk është i saktë.':'ElevenLabs nuk është konfiguruar në server.');
   const data=await r.json();if(!Array.isArray(data.languages)||!data.languages.length)throw Error('ElevenLabs nuk është konfiguruar në server.');
   access=token;languages=new Set(data.languages.filter(x=>typeof x==='string'));enabled=true;
  },
  deactivate(){api.cancel();access='';languages.clear();enabled=false},
  async generate(text,code,filename){
   if(!api.supports(code))throw Error('Kjo gjuhë nuk mbështetet nga zëri personal.');
   api.cancel();const abort=new AbortController();controller=abort;const timer=setTimeout(()=>abort.abort(),95000);
   try{
    const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+access},body:JSON.stringify({action:'speak',text,language:code==='tl'?'fil':code,consent:true}),cache:'no-store',credentials:'same-origin',signal:abort.signal});
    if(!r.ok)throw Error(r.status===429?'Kufiri i përdorimit të zërit u arrit.':'ElevenLabs nuk gjeneroi audion. Kontrollo konfigurimin dhe kreditë.');
    if(!/^audio\/mpeg(?:;|$)/i.test(r.headers.get('Content-Type')||''))throw Error('Përgjigjja nuk është audio MP3.');
    const blob=await r.blob();if(blob.size<128||blob.size>12*1024*1024)throw Error('Audio MP3 nuk është e vlefshme.');
    return {file:new File([blob],filename,{type:'audio/mpeg'}),duration:null,original:null};
   }finally{clearTimeout(timer);if(controller===abort)controller=null}
  }
 };
 window.MobPersonalVoice=api;
 document.addEventListener('DOMContentLoaded',()=>{
  const toggle=$('myVoiceToggle'),input=$('myVoiceCode'),consent=$('myVoiceConsent');
  if(!toggle)return;
  function resetAudio(){if(typeof stopSpeech==='function')stopSpeech();if(typeof voiceExportReset==='function')voiceExportReset()}
  toggle.onclick=async()=>{
   if(enabled){api.deactivate();resetAudio();toggle.textContent=uiText('Aktivizo zërin tim');input.disabled=consent.disabled=false;consent.checked=false;message('Zëri standard është aktiv.');return}
   toggle.disabled=true;
   try{await api.activate(input.value.trim(),consent.checked);input.value='';resetAudio();toggle.textContent=uiText('Çaktivizo zërin tim');input.disabled=consent.disabled=true;message('Zëri im AI aktiv për këtë sesion. Shqipja përdor zërin standard.')}
   catch(e){api.deactivate();message(e.message||'ElevenLabs nuk është konfiguruar në server.')}
   finally{toggle.disabled=false}
  };
  window.addEventListener('pagehide',()=>{api.deactivate();input.value='';consent.checked=false;input.disabled=consent.disabled=false;toggle.textContent=uiText('Aktivizo zërin tim');message('Zëri standard është aktiv.');resetAudio()});
 });
})();
