/* Mobile guide acceptance test. Run with Playwright against the deployed build. */
const { chromium, devices }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const name of ['Pixel 7','iPhone 13']){
   const page=await browser.newPage({...devices[name]});
   await page.goto(process.env.MOBTRANSLATE_URL||'https://mobtranslate.app/',{waitUntil:'load'});
   await page.locator('#desktopFeatureIntro').waitFor({state:'visible'});
   assert.match(await page.locator('#uiSubtitle').innerText(),/v10\.14/);
   for(const route of ['workspace','livePanel','cameraPanel','roomPanel','smartPanel','phrasePanel','historyPanel','verifyPanel','dictionaryPanel','settingsPanel']){
    let btn=page.locator('main>.next-nav [data-jump="'+route+'"]');
    if(!await btn.isVisible()){await page.locator('#moreFeatures').click();btn=page.locator('#moreMenu [data-jump="'+route+'"]')}
    await btn.click();
    await page.locator('#desktopFeatureIntro').waitFor({state:'visible'});
    assert.ok((await page.locator('#desktopFeatureDescription').innerText()).trim());
    assert.ok((await page.locator('#featureHowText').innerText()).trim());
    assert.equal(await page.locator('html').getAttribute('data-screen'),route);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
   }
   await page.locator('#moreFeatures').click();await page.locator('#myVoiceShortcut').click();
   assert.equal(await page.locator('#desktopFeatureTitle').innerText(),'My Voice AI');
   await page.locator('#moreFeatures').click();await page.locator('#openFace').click();
   await page.locator('#faceDialog .face-feature-guide').waitFor({state:'visible'});
   await page.locator('#closeFace').click();
   console.log('PASS '+name+' contextual descriptions, premium and Face-to-Face');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
