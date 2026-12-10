/* MP3 export worker. LAME / lamejs 1.2.1, LGPL-3.0; see vendor/lamejs-NOTICE.txt. */
importScripts('./vendor/lame.min.js');
function encodeMp3(buffer){
  const v=new DataView(buffer);
  if(buffer.byteLength<44||v.getUint32(0)!==0x52494646||v.getUint32(8)!==0x57415645||v.getUint16(20,true)!==1||v.getUint16(22,true)!==1||v.getUint16(34,true)!==16||v.getUint32(36)!==0x64617461)throw Error('Invalid PCM WAV');
  const rate=v.getUint32(24,true),size=v.getUint32(40,true);
  if(!rate||!size||size%2||size>buffer.byteLength-44)throw Error('Invalid PCM length');
  const count=size/2,target=44100,total=Math.round(count*target/rate),samples=new Int16Array(total);
  for(let j=0;j<total;j++){const pos=j*rate/target,k=Math.min(count-1,Math.floor(pos)),next=Math.min(count-1,k+1),f=pos-k;samples[j]=Math.round(v.getInt16(44+k*2,true)*(1-f)+v.getInt16(44+next*2,true)*f)}
  const enc=new lamejs.Mp3Encoder(1,target,128),parts=[];let length=0;
  for(let j=0;j<samples.length;j+=1152){const bytes=enc.encodeBuffer(samples.subarray(j,j+1152));if(bytes.length){parts.push(new Uint8Array(bytes));length+=bytes.length}}
  const last=enc.flush();if(last.length){parts.push(new Uint8Array(last));length+=last.length}
  const mp3=new Uint8Array(length);let offset=0;for(const part of parts){mp3.set(part,offset);offset+=part.length}
  // Verify all MPEG-1 Layer III frames and compare encoded duration to input duration.
  const bitrates=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320,0],rates=[44100,48000,32000];let p=0,seconds=0,frames=0;
  while(p+4<=mp3.length){const a=mp3[p],b=mp3[p+1],c=mp3[p+2];if(a!==255||(b&0xfe)!==0xfa)throw Error('Invalid MP3 frame');const br=bitrates[c>>4],sr=rates[(c>>2)&3];if(!br||!sr)throw Error('Invalid MP3 rate');const n=Math.floor(144000*br/sr)+((c>>1)&1);if(p+n>mp3.length)throw Error('Incomplete MP3 frame');p+=n;seconds+=1152/sr;frames++}
  const original=count/rate;if(p!==mp3.length||!frames||seconds+0.025<original||seconds-original>0.15)throw Error('Audio duration mismatch: '+original.toFixed(2)+' / '+seconds.toFixed(2));
  return {mp3:mp3.buffer,original,seconds,frames};
}
self.onmessage=e=>{try{const out=encodeMp3(e.data.wav);self.postMessage({ok:true,...out},[out.mp3])}catch(err){self.postMessage({ok:false,error:String(err.message||err)})}};
