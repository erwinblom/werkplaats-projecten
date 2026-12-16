'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {_electron}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
(async()=>{
 const home='/private/tmp/projecten-updateproef-'+randomUUID();await fs.mkdir(home,{mode:0o700});let app;
 try {
  app=await _electron.launch({executablePath:path.resolve(process.argv[2]),args:['--test-profile='+home,'--use-mock-keychain'],env:{HOME:home,CFFIXED_USER_HOME:home,PATH:'/usr/bin:/bin'}});
  await app.context().route('**/api/tool-update',route=>route.fulfill({json:{state:'available',version:'v9.9.9-proef'}}));
  const page=await app.firstWindow();page.setDefaultTimeout(15000);
  const start=page.locator('#projecten-start');await start.waitFor({state:'attached'});if(await start.isVisible())await page.locator('[data-start-action=close]').click();
  await page.reload();
  const reopened=page.locator('#projecten-start');await reopened.waitFor({state:'attached'});if(await reopened.isVisible())await page.locator('[data-start-action=close]').click();
  const notice=page.locator('.wi-update-notice');await notice.waitFor({state:'visible'});
  assert.match(await notice.innerText(),/v9\.9\.9-proef/);
  await notice.getByRole('button',{name:'Bekijk update'}).click();
  await page.getByRole('tab',{name:'Updates',exact:true}).waitFor();
  assert.equal(await notice.isVisible(),false);
  console.log('PASS updatemelding in verpakte app, doorklik naar Updates');
 } finally {
  if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close().catch(()=>{});}
  await fs.rm(home,{recursive:true,force:true});
 }
})().catch(error=>{console.error(error);process.exitCode=1});
