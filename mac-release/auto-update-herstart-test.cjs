'use strict';
// Only invoked on an isolated CI runner against two specially signed test copies.
const {_electron}=require(process.env.PLAYWRIGHT_MODULE),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{execFileSync}=require('node:child_process'),{randomUUID}=require('node:crypto');
(async()=>{
 const bundle=path.resolve(process.argv[2]),archive=path.resolve(process.argv[3]),exe=path.join(bundle,'Contents/MacOS/Electron'),profile='/private/tmp/fmt-tool-test-auto-'+randomUUID();
 const oldVersion=JSON.parse(await fs.readFile(path.join(bundle,'Contents/Resources/app/tool-config.json'),'utf8')).version.split('.');oldVersion[2]=String(Number(oldVersion[2])+1);const nextVersion=oldVersion.join('.');
 const app=await _electron.launch({executablePath:exe,args:['--test-profile='+profile,'--use-mock-keychain'],env:{...process.env,FMT_PROEF_UPDATE_ZIP:archive}});const proc=app.process();let reopened;
 try{
  proc.stderr?.on('data',chunk=>process.stderr.write(chunk));
  const p=await app.firstWindow();p.setDefaultTimeout(20000);p.on('dialog',d=>void d.dismiss().catch(()=>{}));
  p.on('pageerror',error=>console.error('Paginafout:',error.message));
  await p.locator('#projecten-start').waitFor({state:'visible'});
  await p.getByRole('button',{name:'Nieuw project of sjabloon'}).click();await p.locator('#modal [name=name]').fill('Fictief onbewaard project');
  await app.evaluate(({dialog})=>{globalThis.updateAntwoord=0;globalThis.updateVragen=0;dialog.showMessageBoxSync=()=>{globalThis.updateVragen++;return globalThis.updateAntwoord}});
  console.log('Start ondertekende updateproef met onbewaard formulier');
  const invoke=version=>fetch('/api/tool-update',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({version,install:true})}).then(r=>r.json());
  const result=await p.evaluate(invoke,'v'+nextVersion+'-proef');assert.equal(result.state,'installing');assert.equal(await app.evaluate(()=>globalThis.updateVragen),1);assert.equal(proc.exitCode,null);assert.match(await p.locator('#modal [name=name]').inputValue(),/Fictief/);
  await app.evaluate(()=>{globalThis.updateAntwoord=1});p.evaluate(invoke,'v'+nextVersion+'-proef').catch(()=>{});
  await Promise.race([new Promise(resolve=>proc.once('exit',resolve)),new Promise((_,reject)=>setTimeout(()=>reject(Error('Oude app sloot niet')),30000))]);
  const deadline=Date.now()+120000;
  while(Date.now()<deadline){
   let v='';try{v=execFileSync('/usr/libexec/PlistBuddy',['-c','Print :CFBundleVersion',path.join(bundle,'Contents/Info.plist')],{encoding:'utf8'}).trim()}catch{}
   const rows=execFileSync('/bin/ps',['-ax','-o','pid=,command='],{encoding:'utf8'}).split('\n');
   const match=rows.map(x=>/^\s*(\d+)\s+(.*)$/.exec(x)).find(x=>x&&Number(x[1])!==proc.pid&&(x[2]===exe||x[2].startsWith(exe+' ')));
   if(v===nextVersion&&match){reopened=Number(match[1]);break}await new Promise(r=>setTimeout(r,500));
  }
  assert.ok(reopened,'Nieuwe versie is geïnstalleerd en opnieuw geopend');console.log('PASS ondertekende app beschermt invoer, installeert update en opent opnieuw');
 }finally{if(reopened)try{process.kill(reopened,'SIGTERM')}catch{};if(proc.exitCode===null){proc.kill('SIGKILL');await Promise.race([new Promise(r=>proc.once('exit',r)),new Promise(r=>setTimeout(r,3000))])}await fs.rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(error=>console.error('Proefprofiel opruimen:',error.message))}
})().catch(error=>{console.error(error);process.exitCode=1});
