'use strict';
// Prove the public route works without GitHub login using a disposable download folder.
const {createUpdates}=require('../tool-updates.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
(async()=>{
 const downloads=await fs.mkdtemp(path.join(os.tmpdir(),'projecten-download-'));
 try{
   const client=createUpdates({...require('../tool-config.json'),version:'0.0.0',downloads});
   const release=await client.run('GET');
   assert.equal(release.state,'available');
   const result=await client.run('POST',{version:release.version});
   assert.equal(result.state,'downloaded');
   assert.ok((await fs.stat(path.join(downloads,result.name))).size>1000000);
   console.log('Mac-zip openbaar gedownload en gecontroleerd',result.name);
 }finally{await fs.rm(downloads,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
