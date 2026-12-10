/* Real browser acceptance checks. Install playwright and Chromium, then:
   MOBTRANSLATE_URL=https://YOUR-STAGING-SITE/ node tests/browser-acceptance.cjs
   Uses independent browser contexts; no mock signaling or translations.
*/
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const url=process.env.MOBTRANSLATE_URL||'https://mobtranslate.app/';
 const browser=await chromium.launch({headless:true});
 try{
  const hostContext=await browser.newContext(),guestContext=await browser.newContext();
  const host=await hostContext.newPage(),guest=await guestContext.newPage();
  await host.goto(url,{waitUntil:'load'});await host.locator('#uiSubtitle').waitFor();
  assert.match(await host.locator('#uiSubtitle').innerText(),/v10\.11/,'wrong deployed version');
  // PWA must install from a clean browser profile.
  await host.evaluate(()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('SW not ready')),30000))]));
  await host.reload({waitUntil:'load'});await host.waitForFunction(()=>!!navigator.serviceWorker.controller,{timeout:30000});
  await hostContext.setOffline(true);await host.reload({waitUntil:'load'});assert.match(await host.locator('#uiSubtitle').innerText(),/v10\.11/);await hostContext.setOffline(false);
  console.log('PASS: clean install and offline reload');
  await host.locator('[data-jump="roomPanel"]:visible').first().click();
  await host.locator('#roomLanguage').selectOption('en');await host.locator('#hostRoom').click();
  await host.waitForFunction(()=>!document.getElementById('copyRoom').disabled,null,{timeout:30000});
  const invite=await host.locator('#roomInvite').inputValue();assert.match(invite,/#room=vt-/);
  assert.equal(await host.locator('#shareRoom').isEnabled(),true);
  await guest.goto(invite,{waitUntil:'load'});await guest.locator('#roomLanguage').selectOption('sq');
  // Fail initial guest join by taking only that guest offline.
  await guestContext.setOffline(true);await guest.locator('#joinRoom').click();await guest.locator('#roomRetry').waitFor({state:'visible',timeout:30000});
  assert.equal(await guest.locator('#roomInvite').inputValue(),invite);
  await guestContext.setOffline(false);await guest.locator('#roomRetry').click();
  await Promise.all([host,guest].map(p=>p.locator('#roomComposer').waitFor({state:'visible',timeout:30000})));
  for(const p of [host,guest])assert.match(await p.locator('#roomMembers').innerText(),/2\s*\/\s*6/);
  await host.locator('#roomText').fill('Hello!');await host.locator('#roomSend').click();
  await guest.locator('#roomMessages strong').getByText('Përshëndetje!',{exact:true}).waitFor({timeout:30000});
  await guest.locator('#roomText').fill('Përshëndetje!');await guest.locator('#roomSend').click();
  await host.locator('#roomMessages strong').getByText('Hello!',{exact:true}).waitFor({timeout:30000});
  console.log('PASS: real QR join after failed attempt, both directions, two participants');
  await guest.locator('#leaveRoom').click();await host.locator('#leaveRoom').click();
  await host.locator('[data-jump="livePanel"]:visible').first().click();
  await host.evaluate(()=>{document.getElementById('recognitionMode').value='keyboard';document.getElementById('autoSpeak').checked=false;changePair('left','en');changePair('right','sq')});
  await host.locator('#startLive').click();await host.locator('#liveManualText').fill('Hello!');await host.locator('#liveManualSend').click();
  await host.locator('#liveLog strong').getByText('Përshëndetje!',{exact:true}).waitFor({timeout:30000});
  await host.locator('#stopLive').click();
  console.log('PASS: Live keyboard fallback');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
