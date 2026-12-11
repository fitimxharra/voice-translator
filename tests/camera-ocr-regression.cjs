/* Camera OCR deterministic regressions. Does not require a camera or external OCR data. */
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const start=html.indexOf('function cameraSize('),end=html.indexOf('async function scanPhoto()',start);
const {cameraSize,cameraCandidate}=new Function(html.slice(start,end)+'\nreturn {cameraSize,cameraCandidate}')();
const [w,h]=cameraSize(3024,4032);assert(w*h<=6500000&&Math.max(w,h)<=3200);
assert.deepEqual(cameraSize(500,1000),[1500,3000]);
const result=(text,confidence)=>cameraCandidate({data:{text,confidence}});
const fragment=result('KART NO: 9946',95);
const full=result('TARİH 11.12.2026\nLATTE STANDART 215,00\nESPRESSO 125,00\nKRUVASAN 250,00\nTOPLAM 590,00\nKDV 53,64\nDENİZBANK 590,00',84);
const garbage=result('AE cr .\nmmmm mmmm ——————— mmmmm',70);
assert(full.score>fragment.score,'Prefer credible complete receipt over a confident fragment');
assert(full.score>garbage.score,'Reject repeated garbage');assert.equal(result('',99).score,0);
assert.equal(full.text.split('\n').length,7);
assert(html.includes('await run(tall?4:6,1)')&&html.includes('await run(tall?6:3,0)'));
assert(html.includes("preserve_interword_spaces:'1'"));
console.log('PASS camera size limits, small image upscale, receipt completeness, garbage rejection, line order and multi-pass configuration');
