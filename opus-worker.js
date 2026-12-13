const MODELS=Object.freeze({"tr-en":"Xenova/opus-mt-tr-en","en-de":"Xenova/opus-mt-en-de","de-en":"Xenova/opus-mt-de-en","en-fr":"Xenova/opus-mt-en-fr","fr-en":"Xenova/opus-mt-fr-en"});

const MULTI_LANGS=new Set(["af","am","ar","ast","az","ba","be","bg","bn","br","bs","ca","ceb","cs","cy","da","de","el","en","es","et","fa","ff","fi","fr","fy","ga","gd","gl","gu","ha","he","hi","hr","ht","hu","hy","id","ig","ilo","is","it","ja","jv","ka","kk","km","kn","ko","lb","lg","ln","lo","lt","lv","mg","mk","ml","mn","mr","ms","my","ne","nl","no","ns","oc","or","pa","pl","ps","pt","ro","ru","sd","si","sk","sl","so","sq","sr","ss","su","sv","sw","ta","th","tl","tn","tr","uk","ur","uz","vi","wo","xh","yi","yo","zh","zu"]);
let pipe=null,active='',busy=false;
self.onmessage=async({data:m})=>{
 if(!m||!Number.isSafeInteger(m.id))return;
 const send=(type,extra={})=>self.postMessage({id:m.id,type,...extra});
 if(busy){send('error',{message:'Model busy'});return}
 busy=true;
 try{
  const [source,target]=String(m.pair||'').split('-');
  const multi=m.pair==='multilingual'||(active==='multilingual'&&MULTI_LANGS.has(source)&&MULTI_LANGS.has(target)&&source!==target);
  if(!multi&&!Object.hasOwn(MODELS,m.pair))throw Error('Unsupported model');
  if(m.action==='load'){
   if(active!==m.pair||!pipe){
    if(pipe){await pipe.dispose();pipe=null;active=''}
    const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
    env.allowLocalModels=false;env.useBrowserCache=true;
    pipe=await pipeline('translation',(m.pair==='multilingual'?'Xenova/m2m100_418M':MODELS[m.pair]),{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.status==='progress')send('progress',{percent:Math.round(p.progress||0)})}});
    active=m.pair;
   }
   send('ready');return
  }
  if(m.action!=='translate'||!pipe||(!multi&&active!==m.pair)||m.pair==='multilingual'||typeof m.text!=='string'||!m.text.trim()||new TextEncoder().encode(m.text).length>500)throw Error('Model not ready or text too long');
  const r=await pipe(m.text,{max_new_tokens:512,...(active==='multilingual'?{src_lang:source,tgt_lang:target}:{})});
  const t=r?.[0]?.translation_text;if(typeof t!=='string'||!t.trim())throw Error('Empty translation');
  send('result',{text:t});
 }catch(e){send('error',{message:String(e.message||e).slice(0,180)})}finally{busy=false}
};
