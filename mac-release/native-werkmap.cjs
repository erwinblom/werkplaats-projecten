const {_electron}=require(process.env.PLAYWRIGHT_MODULE);
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const home='/private/tmp/fmt-tool-test-map-'+require('node:crypto').randomUUID(),dir=home+'/Mijn werkmap';
 await fs.mkdir(dir,{recursive:true});
 let app;
 try{
  for(const restart of [false,true]){
   app=await _electron.launch({executablePath:path.resolve(process.argv[2]),args:['--test-profile='+home,'--use-mock-keychain'],env:{HOME:home,CFFIXED_USER_HOME:home,PATH:'/usr/bin:/bin'}});
   assert.equal(await fs.realpath(await app.evaluate(({app})=>app.getPath('userData'))),home);
   const page=await app.firstWindow();page.setDefaultTimeout(10000);
   await page.locator('#projecten-start[open]').waitFor({state:'visible'});
   await page.locator('#projecten-start [data-start-action=close]').click();
   await page.locator('#werkmap-home').click();
   await page.getByRole('tabpanel',{name:'Werkplek'}).waitFor();
   const info=page.locator('#werkmap-info'),button=info.locator('button').first();
   if(!restart){
    await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});dialog.showMessageBox=async()=>({response:0});},dir);
    await button.click();
    await page.locator('#werkmap-home bdi').getByText('Mijn werkmap',{exact:true}).waitFor();
    await page.waitForTimeout(600);
    if(await page.locator('#projecten-start').isVisible()) await page.locator('#projecten-start [data-start-action=close]').click();
    if(!await info.isVisible())await page.locator('#werkmap-home').click();
   }
   await info.locator('bdi').getByText('Mijn werkmap',{exact:true}).waitFor();
   assert.equal(await button.textContent(),'Wissel werkmap');
   await app.evaluate(({dialog})=>{dialog.showOpenDialog=async()=>({canceled:true,filePaths:[]})});
   await button.click();assert.equal(await info.locator('bdi').textContent(),'Mijn werkmap');
   await app.close();app=null;
  }
 }finally{await app?.close();await fs.rm(home,{recursive:true,force:true});}
})().catch(err=>{console.error(err);process.exitCode=1;});
