/* Actual layout checks: npm install --no-save playwright; npx playwright install chromium.
   MOBTRANSLATE_URL=https://mobtranslate.app/ node tests/desktop-layout.cjs */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const [width,height] of [[1024,600],[1280,640],[1366,768],[1440,900],[1920,1080]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:false});
   await page.goto(process.env.MOBTRANSLATE_URL||'https://mobtranslate.app/',{waitUntil:'load'});
   await page.locator('#source').waitFor();
   assert.match(await page.locator('#uiSubtitle').innerText(),/v10\.5/);
   const metrics=await page.evaluate(()=>{
    const el=id=>document.getElementById(id),box=id=>el(id).getBoundingClientRect(),source=box('source'),output=box('output'),translate=box('translate'),share=box('translationShareActions');
    return {sourceHeight:source.height,outputHeight:output.height,sourceTop:source.top,outputTop:output.top,translateBottom:translate.bottom,shareBottom:share.bottom,width:document.documentElement.scrollWidth,viewport:innerWidth,screen:innerHeight,actions:[...el('translationShareActions').querySelectorAll('button')].filter(b=>b.getClientRects().length).length};
   });
   assert.ok(Math.abs(metrics.sourceHeight-metrics.outputHeight)<3,JSON.stringify(metrics));
   assert.ok(Math.abs(metrics.sourceTop-metrics.outputTop)<5,JSON.stringify(metrics));
   assert.ok(metrics.translateBottom<=height+1&&metrics.shareBottom<=height+1,'Primary actions below fold '+JSON.stringify(metrics));
   assert.ok(metrics.width<=metrics.viewport+1,'Horizontal overflow '+JSON.stringify(metrics));
   assert.equal(metrics.actions,3);
   await page.locator('#source').fill('Long input. '.repeat(300));
   await page.evaluate(()=>{const o=document.getElementById('output');o.textContent='Long translated result. '.repeat(300);o.classList.remove('placeholder')});
   assert.ok(await page.locator('#output').evaluate(o=>o.scrollHeight>o.clientHeight),'Long output remains scrollable');
   await page.locator('#resultMore summary').click();
   await page.locator('#largeText').waitFor({state:'visible'});
   console.log('PASS desktop '+width+'×'+height,metrics);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
