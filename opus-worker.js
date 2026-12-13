const MODELS=Object.freeze({"tr-en":"Xenova/opus-mt-tr-en","en-de":"Xenova/opus-mt-en-de","de-en":"Xenova/opus-mt-de-en","en-fr":"Xenova/opus-mt-en-fr","fr-en":"Xenova/opus-mt-fr-en"});

let pipe=null,active='',busy=false;
self.onmessage=async({data:m})=>{
 if(!m||!Number.isSafeInteger(m.id))return;
 const send=(type,extra={})=>self.postMessage({id:m.id,type,...extra});
 if(busy){send('error',{message:'Model busy'});return}
 busy=true;
 try{
  if(!Object.hasOwn(MODELS,m.pair))throw Error('Unsupported model');
  if(m.action==='load'){
   if(active!==m.pair||!pipe){
    if(pipe){await pipe.dispose();pipe=null;active=''}
    const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
    env.allowLocalModels=false;env.useBrowserCache=true;
    pipe=await pipeline('translation',MODELS[m.pair],{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.status==='progress')send('progress',{percent:Math.round(p.progress||0)})}});
    active=m.pair;
   }
   send('ready');return
  }
  if(m.action!=='translate'||!pipe||active!==m.pair||typeof m.text!=='string'||!m.text.trim()||new TextEncoder().encode(m.text).length>500)throw Error('Model not ready or text too long');
  const r=await pipe(m.text,{max_new_tokens:512});
  const t=r?.[0]?.translation_text;if(typeof t!=='string'||!t.trim())throw Error('Empty translation');
  send('result',{text:t});
 }catch(e){send('error',{message:String(e.message||e).slice(0,180)})}finally{busy=false}
};
