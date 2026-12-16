/* Camera OCR deterministic regressions. Does not require a camera or external OCR data. */
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const start=html.indexOf('function cameraSize('),end=html.indexOf('async function scanPhoto(',start);
const {cameraSize,cameraCandidate,cameraTileLayout,cameraJoinTiles}=new Function(html.slice(start,end)+'\nreturn {cameraSize,cameraCandidate,cameraTileLayout,cameraJoinTiles}')();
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

const tiles=cameraTileLayout(1500,6000);assert.equal(tiles[0].y,0);assert.equal(tiles.at(-1).y+tiles.at(-1).h,6000);assert(tiles.every((t,i)=>!i||t.y<=tiles[i-1].y+tiles[i-1].h));
const joined=cameraJoinTiles([result('MARKET\nMILK 22,00\nBREAD 10,00',86),result('BREAD 10,00\nCHEESE 55,00\nTOTAL 87,00',83)]);assert.equal(joined.text.split('\n').length,5);assert(joined.text.includes('TOTAL 87,00'));
assert(html.includes('scanPhoto(true)'));console.log('PASS strip coverage, overlap deduplication and one-click wiring');

const readerStart=html.indexOf('function cameraCleanText('),readerEnd=html.indexOf('function cameraReaderContent(',readerStart);
const {cameraCleanText,cameraLooksReceipt}=new Function(html.slice(readerStart,readerEnd)+';return {cameraCleanText,cameraLooksReceipt}')();
const rawReader='  1,000 KG\tAPPLE  67.93\n\n\n2.000 COPË  599,90\n0.598 KG 225.85\nTOTAL 655,89\nKDV 1';
const cleanReader=cameraCleanText(rawReader);
assert.equal(cleanReader.replace(/\s/g,''),rawReader.replace(/\s/g,''));
assert(cameraLooksReceipt(cleanReader));assert(!cameraLooksReceipt('Hello\nThis is a paragraph.'));
assert(html.includes('cameraRawText=best.text'));assert(html.includes('cameraDownloadWord'));
console.log('PASS adjustable reader: preserves digits, punctuation, source text and receipt line detection');

assert.equal(cameraJoinTiles([result('MARKET\nMILK 22,00',86),result('M1LK 22,00\nTOTAL 22,00',83)]).unmatched,1);
assert(html.includes('combined.unmatched===0'));

assert(html.includes('shouldTranslate=autoTranslate&&cameraCanTranslate'));
assert(html.includes('if(cameraResultLang)$(\'cameraResultBox\').scrollIntoView'));

const parseVision=new Function(html.slice(html.indexOf('function cameraVisionResult('),html.indexOf('async function cameraReadVision('))+';return cameraVisionResult')();
assert.equal(parseVision('{"original":"SÜT 22,00","translation":"QUMËSHT 22,00"}').translation,'QUMËSHT 22,00');
assert.equal(parseVision('{"original":"[unclear]","translation":"[unclear]"}'),null);
assert.equal(parseVision('bad JSON'),null);
assert(html.includes('return cameraCloudRead()'));console.log('PASS vision parsing and cloud-first routing');

const reflow=new Function(html.slice(html.indexOf('function cameraCleanText('),html.indexOf('function cameraReaderContent('))+';return cameraReflowParagraphs')();
const examples=[["Biletinizdeki uçuşlar sırayla kullanılmalıdır. Biletinizdeki\nuçuşlardan herhangi birine binmezseniz\nkalan uçuşlarınız, dönüş uçuşlarınız dahil olmak üzere\notomatik olarak iptal edilecektir.\n\nGeri ödemeler ve değişiklikler biletlerinizin ücret\nkurallarına, kullanım durumuna\nve değiştirilen belirli bölümlere göre değerlendirilir.","Biletinizdeki uçuşlar sırayla kullanılmalıdır. Biletinizdeki uçuşlardan herhangi birine binmezseniz kalan uçuşlarınız, dönüş uçuşlarınız dahil olmak üzere otomatik olarak iptal edilecektir.\n\nGeri ödemeler ve değişiklikler biletlerinizin ücret kurallarına, kullanım durumuna ve değiştirilen belirli bölümlere göre değerlendirilir."],["ITEMS\nMILK 22,00\nBREAD 10,00\nCHEESE 55,00\nTOTAL 87,00","ITEMS\nMILK 22,00\nBREAD 10,00\nCHEESE 55,00\nTOTAL 87,00"],["Options:\n- First item is here\n- Second item is here","Options:\n- First item is here\n- Second item is here"]];for(const [input,expected] of examples){assert.equal(reflow(input),expected);assert.equal(reflow(input).replace(/\s/g,''),input.replace(/\s/g,''))}
const longDocument=Array.from({length:100},(_,i)=>'Paragraph '+i+' contains an example sentence\nthat continues on the next line.').join('\n\n');assert.equal(reflow(longDocument).replace(/\s/g,''),longDocument.replace(/\s/g,''));assert.equal(reflow(longDocument).split('\n\n').length,100);console.log('PASS full text and paragraph preservation');
