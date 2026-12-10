// Optional local ASR. Audio is processed in the worker; no audio upload is performed.
let pipelinePromise=null;
const languages={sq:'albanian',tr:'turkish',en:'english',sr:'serbian',mk:'macedonian',sl:'slovenian',bs:'bosnian',de:'german',fr:'french',es:'spanish',it:'italian',hr:'croatian',el:'greek'};
let currentId=null;
function progress(message){self.postMessage({id:currentId,type:'progress',message})}
async function load(){
if(!pipelinePromise)pipelinePromise=(async()=>{
const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
env.allowLocalModels=false;env.useBrowserCache=true;
if(env.backends?.onnx?.wasm){env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false}
return pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{device:'wasm',dtype:'q8',revision:'5332fcc35e32a33b86612b9a57a89be7906102b1',progress_callback:p=>{if(p.status==='progress'){const pct=Number.isFinite(p.progress)?Math.round(p.progress):0;progress('Duke shkarkuar modelin AI · '+pct+'%')}else if(p.status==='initiate')progress('Duke hapur modelin AI…')}});
})().catch(e=>{pipelinePromise=null;throw e});
return pipelinePromise;
}
self.onmessage=async e=>{
const {id,lang,pcm,auto}=e.data||{};if(!languages[lang]||!(pcm instanceof Float32Array)||!pcm.length||pcm.length>560000){self.postMessage({id,type:'error',message:'Audio ose gjuha nuk është e vlefshme'});return}
currentId=id;
try{const transcribe=await load();progress('AI po njeh fjalët…');const result=await transcribe(pcm,{...(auto?{}:{language:languages[lang]}),task:'transcribe',return_timestamps:false});self.postMessage({id,type:'done',text:typeof result.text==='string'?result.text:''})}catch(e){self.postMessage({id,type:'error',message:String(e.message||e)})}
};
