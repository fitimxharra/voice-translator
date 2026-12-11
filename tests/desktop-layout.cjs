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
   assert.match(await page.locator('#uiSubtitle').innerText(),/v10\.14/);
   const metrics=await page.evaluate(()=>{
    const el=id=>document.getElementById(id),box=id=>el(id).getBoundingClientRect(),source=box('source'),output=box('output'),translate=box('translate'),share=box('translationShareActions');
    return {sourceHeight:source.height,outputHeight:output.height,sourceTop:source.top,outputTop:output.top,translateBottom:translate.bottom,shareBottom:share.bottom,width:document.documentElement.scrollWidth,viewport:innerWidth,screen:innerHeight,actions:[...el('translationShareActions').querySelectorAll('button')].filter(b=>b.getClientRects().length).length};
   });
   assert.ok(Math.abs(metrics.sourceHeight-metrics.outputHeight)<3,JSON.stringify(metrics));
   assert.ok(Math.abs(metrics.sourceTop-metrics.outputTop)<5,JSON.stringify(metrics));
   assert.ok(metrics.translateBottom<=height+1&&metrics.shareBottom<=height+1,'Primary actions below fold '+JSON.stringify(metrics));
   assert.ok(metrics.width<=metrics.viewport+1,'Horizontal overflow '+JSON.stringify(metrics));
   assert.equal(metrics.actions,3);
   const sidebar=await page.evaluate(()=>{const n=document.querySelector('main>.next-nav'),h=document.querySelector('main>header'),b=n.getBoundingClientRect();return {gap:b.top-h.getBoundingClientRect().bottom,visible:[...n.querySelectorAll('button')].filter(x=>x.getClientRects().length).length,descriptions:[...n.querySelectorAll('.nav-description')].filter(x=>x.getClientRects().length).length,premium:!!document.getElementById('desktopMyVoice').getClientRects().length}});
   assert.ok(sidebar.gap>=0&&sidebar.gap<30,'sidebar under header '+JSON.stringify(sidebar));
   assert.equal(sidebar.visible,12);assert.equal(sidebar.descriptions,0);assert.ok(sidebar.premium); const layout=await page.evaluate(()=>{const nav=document.querySelector('main>.next-nav'),content=document.querySelector('.desktop-content'),b=nav.getBoundingClientRect(),c=content.getBoundingClientRect();return {navBottom:b.bottom,contentTop:c.top,navLeft:b.left,contentLeft:c.left,navWidth:b.width,contentWidth:c.width,direction:getComputedStyle(nav).flexDirection,intro:document.getElementById('desktopFeatureDescription').textContent}});assert.equal(layout.direction,'row');assert.ok(layout.contentTop>=layout.navBottom-1);assert.ok(Math.abs(layout.navLeft-layout.contentLeft)<2);assert.ok(Math.abs(layout.navWidth-layout.contentWidth)<2);assert.ok(layout.intro);
   await page.locator('#source').fill('Long input. '.repeat(300));
   await page.evaluate(()=>{const o=document.getElementById('output');o.textContent='Long translated result. '.repeat(300);o.classList.remove('placeholder')});
   assert.ok(await page.locator('#output').evaluate(o=>o.scrollHeight>o.clientHeight),'Long output remains scrollable');
   await page.locator('#resultMore summary').click();
   await page.locator('#largeText').waitFor({state:'visible'});
   await page.locator('main>.next-nav [data-jump="cameraPanel"]').click();
   await page.locator('#cameraPanel').waitFor({state:'visible'});
   const camera=await page.evaluate(()=>{const n=document.querySelector('main>.next-nav'),p=document.getElementById('cameraPanel'),c=document.querySelector('.desktop-content'),b=p.getBoundingClientRect(),r=c.getBoundingClientRect(),links=[...n.querySelectorAll('button')].filter(x=>x.getClientRects().length);return {panelWidth:b.width,contentWidth:r.width,rows:new Set(links.map(x=>Math.round(x.getBoundingClientRect().top))).size,linkCount:links.length,pageOverflow:document.documentElement.scrollWidth-innerWidth}});
   assert.ok(Math.abs(camera.panelWidth-camera.contentWidth)<3,'Camera must use full content width '+JSON.stringify(camera));
   assert.equal(camera.linkCount,12);
   assert.ok(camera.rows<=(width>=1150?1:2),'Navigation wraps incorrectly '+JSON.stringify(camera));
   assert.ok(camera.pageOverflow<=1,'Page overflow '+JSON.stringify(camera));
   console.log('PASS desktop '+width+'×'+height,metrics,camera);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
