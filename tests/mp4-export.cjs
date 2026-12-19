// node tests/mp4-export.cjs (requires FFmpeg and Node 20+)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync:run}=require('node:child_process');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const finalize=new Function(html.slice(html.indexOf('async function mtFinalizeMP4'),html.indexOf('async function mtVerifyVideoTracks'))+';return mtFinalizeMP4')();
const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'mt-video-'));
const mp4=f=>new File([fs.readFileSync(f)],'video.mp4',{type:'video/mp4'});
function make(name,seconds,flags){
 const f=path.join(dir,name+'.mp4');
 run('ffmpeg',['-v','error','-f','lavfi','-i','testsrc2=size=144x256:rate=30','-f','lavfi','-i','sine=frequency=675:sample_rate=48000','-t',String(seconds),'-c:v','libx264','-preset','ultrafast','-g','90','-c:a','aac','-movflags',flags,'-frag_duration','500000',f]);
 return f;
}
const hashes=f=>run('ffmpeg',['-v','error','-i',f,'-map','0','-c','copy','-f','streamhash','-hash','sha256','-']).toString();
(async()=>{
 for(const [duration,flags] of [[14,'+frag_keyframe+empty_moov+default_base_moof'],[7,'+frag_keyframe+empty_moov+separate_moof'],[3,'+frag_keyframe+empty_moov']]){
  const src=make('input'+duration,duration,flags),dest=path.join(dir,'final.mp4');
  if(duration===3)await assert.rejects(finalize(mp4(src),14),/Incomplete/);
  const data=Buffer.from(await (await finalize(mp4(src),duration)).arrayBuffer());
  fs.writeFileSync(dest,data);
  assert.ok(data.indexOf('moov')<data.indexOf('mdat')&&!data.includes('moof'));
  assert.equal(hashes(src),hashes(dest));
  const info=JSON.parse(run('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_type,duration,nb_read_frames','-of','json',dest]));
  assert.equal(info.streams.length,2);
  for(const tr of info.streams){
   assert.ok(Math.abs(Number(tr.duration)-duration)<.1);
   if(tr.codec_type==='video')assert.equal(+tr.nb_read_frames,duration*30);
  }
  await finalize(mp4(dest),duration);
  console.log('PASS',duration,flags);
 }
})().finally(()=>fs.rmSync(dir,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1});
