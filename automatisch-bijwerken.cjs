'use strict';
// Serves only an already verified archive to Electron's signed macOS updater.
const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto');
function createAutoUpdate({updater,prepare,closeForUpdate}){
 let busy=false,ready=false,readyVersion='';
 async function install(version,prepareOverride){
  if(ready){if(version!==readyVersion)throw Error('Er staat al een andere update klaar. Herstart de app en controleer opnieuw.');closeForUpdate();return {state:'installing'}}
  if(busy)throw Error('Er wordt al een update voorbereid.');
  busy=true;let archive,server;
  try{
   archive=await (prepareOverride||prepare)(version);
   const token=crypto.randomBytes(24).toString('hex');
   server=http.createServer((req,res)=>{
    const base='http://127.0.0.1:'+server.address().port;
    if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+server.address().port){res.writeHead(403).end();return}
    if(req.url==='/'+token+'/feed'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({url:base+'/'+token+'/update.zip'}));return}
    if(req.url==='/'+token+'/update.zip'){res.writeHead(200,{'Content-Type':'application/zip','Content-Length':archive.size,'Cache-Control':'no-store'});fs.createReadStream(archive.file).pipe(res);return}
    res.writeHead(404).end();
   });
   await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
   await new Promise((resolve,reject)=>{
    let done=false;const finish=error=>{if(done)return;done=true;clearTimeout(timer);updater.removeListener('error',onError);updater.removeListener('update-downloaded',onReady);updater.removeListener('update-not-available',onMissing);error?reject(error):resolve()};
    const onError=error=>finish(error),onReady=()=>finish(),onMissing=()=>finish(Error('De update is niet beschikbaar.'));
    const timer=setTimeout(()=>finish(Error('Update voorbereiden duurde te lang.')),600000);
    updater.once('error',onError);updater.once('update-downloaded',onReady);updater.once('update-not-available',onMissing);
    try{updater.setFeedURL({url:'http://127.0.0.1:'+server.address().port+'/'+token+'/feed'});updater.checkForUpdates()}catch(error){finish(error)}
   });
   ready=true;readyVersion=version;closeForUpdate();return {state:'installing'};
  }finally{busy=false;if(server)server.close();if(archive)await archive.cleanup()}
 }
 return {install,isReady:()=>ready};
}
module.exports={createAutoUpdate};
