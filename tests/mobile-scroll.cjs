/* Real touch-scroll regression (Chromium mobile emulation). Run with Playwright installed.
   MOBTRANSLATE_URL=https://mobtranslate.app/ node tests/mobile-scroll.cjs
*/
const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  const context=await browser.newContext({...devices['Pixel 7']});
  const page=await context.newPage();
  await page.goto(process.env.MOBTRANSLATE_URL||'https://mobtranslate.app/',{waitUntil:'load'});
  await page.locator('#source').waitFor();
  await page.locator('#source').fill('A long source text. '.repeat(100));
  await page.evaluate(()=>{const out=document.getElementById('output');out.textContent='A long translated text. '.repeat(100);out.classList.remove('placeholder');window.scrollTo(0,0)});
  const metrics=await page.evaluate(()=>{const src=document.getElementById('source'),out=document.getElementById('output');return {source:src.clientHeight,sourceContent:src.scrollHeight,out:out.clientHeight,outContent:out.scrollHeight,overscroll:getComputedStyle(out).overscrollBehaviorY,root:document.scrollingElement.scrollHeight,viewport:innerHeight}});
  assert.ok(metrics.source>=metrics.sourceContent-2,'source must grow to fit text');
  assert.ok(metrics.out>=metrics.outContent-2,'output must not be clipped');
  assert.equal(metrics.overscroll,'auto');
  assert.ok(metrics.root>metrics.viewport,'page must scroll');
  const cdp=await context.newCDPSession(page);
  for(const selector of ['#source','#output']){
   const target=page.locator(selector);
   await target.evaluate(el=>el.scrollIntoView({block:'start'}));
   const p=await target.boundingBox(),viewport=page.viewportSize();
   const x=Math.round(p.x+p.width/2),y=Math.round(Math.max(100,Math.min(viewport.height-140,p.y+Math.min(180,p.height/2))));
   const before=await page.evaluate(()=>scrollY);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*10}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.waitForFunction(v=>scrollY>v+5,before,{timeout:3000});
  }
  await page.evaluate(()=>window.scrollTo(0,document.scrollingElement.scrollHeight));
  assert.ok(await page.evaluate(()=>Math.abs(document.scrollingElement.scrollHeight-innerHeight-scrollY)<4),'reach bottom');
  console.log('PASS: touch gestures starting on source and translation move the document; all text fits and bottom is reachable.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
