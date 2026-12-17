'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),{EventEmitter}=require('node:events'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createAutoUpdate}=require('../automatisch-bijwerken.cjs');
test('serveert alleen het gecontroleerde bestand en start na gereedmelding',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'fmt-update-proef-')),file=path.join(dir,'update.zip');await fs.writeFile(file,'fictief pakket');let closed=0,cleaned=0;
 class Updater extends EventEmitter {setFeedURL({url}){this.url=url}checkForUpdates(){void (async()=>{const feed=await (await fetch(this.url)).json();assert.equal((await fetch(new URL('/verkeerd',this.url))).status,404);assert.equal(await (await fetch(feed.url)).text(),'fictief pakket');this.emit('update-downloaded')})().catch(error=>this.emit('error',error))}}
 const updater=new Updater(),flow=createAutoUpdate({updater,prepare:async version=>{assert.equal(version,'v1.2.3');return{file,size:14,cleanup:async()=>{cleaned++}}},closeForUpdate:()=>closed++});
 assert.deepEqual(await flow.install('v1.2.3'),{state:'installing'});assert.equal(cleaned,1);assert.equal(closed,1);assert.equal(flow.isReady(),true);await assert.rejects(flow.install('v1.2.4'),/andere update/);await flow.install('v1.2.3');assert.equal(closed,2);await fs.rm(dir,{recursive:true});
});
test('bij een fout blijft de app open en wordt het proefbestand opgeruimd',async()=>{
 class Updater extends EventEmitter{setFeedURL(){}checkForUpdates(){queueMicrotask(()=>this.emit('error',Error('fictieve fout')))}}let closed=0,cleaned=0;
 const flow=createAutoUpdate({updater:new Updater(),prepare:async()=>({file:'/geen',size:1,cleanup:async()=>cleaned++}),closeForUpdate:()=>closed++});
 await assert.rejects(flow.install('v1.2.3'),/fictieve fout/);assert.equal(closed,0);assert.equal(cleaned,1);assert.equal(flow.isReady(),false);
});
