'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {createUpdates}=require('../tool-updates.cjs');
test('controle, download en fouten beschermen Downloads',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'projecten-update-'));
 try {
  const bytes=Buffer.from('testpakket'),digest='sha256:'+crypto.createHash('sha256').update(bytes).digest('hex');
  let releases=[{tag_name:'v0.2.6-proef',assets:[{name:'projecten-0.2.6-mac-arm64-proef.zip',state:'uploaded',id:10,digest}]}], transfer=bytes;
  const api=createUpdates({id:'projecten',repo:'erwinblom/werkplaats-projecten',version:'0.2.5',downloads:dir,request:async()=>releases,download:async(_,file)=>fs.writeFile(file,transfer)});
  assert.deepEqual(await api.run('GET'),{state:'available',version:'v0.2.6-proef'});
  assert.deepEqual(await fs.readdir(dir),[]);
  transfer=Buffer.from('verkeerd'); await assert.rejects(api.run('POST',{version:'v0.2.6-proef'}),/controlesom/); assert.deepEqual(await fs.readdir(dir),[]);
  transfer=bytes; assert.equal((await api.run('POST',{version:'v0.2.6-proef'})).state,'downloaded');
  assert.deepEqual(await fs.readFile(path.join(dir,'projecten-0.2.6-mac-arm64-proef.zip')),bytes);
  releases=[{tag_name:'v0.2.5-proef',assets:[{name:'projecten-0.2.5-mac-arm64-proef.zip',state:'uploaded',id:11,digest}]}];
  assert.equal((await api.run('GET')).state,'current');
  const offline=createUpdates({id:'projecten',repo:'erwinblom/werkplaats-projecten',version:'0.2.5',downloads:dir,request:async()=>{throw Error('Netwerkfout')}});
  await assert.rejects(offline.run('GET'),/Netwerkfout/);
 } finally {await fs.rm(dir,{recursive:true,force:true})}
});
test('automatische update vereist een nieuwe versie en een geldig afzonderlijk updatepakket',async()=>{
 const bytes=Buffer.from('fictief updatepakket'),digest='sha256:'+crypto.createHash('sha256').update(bytes).digest('hex');
 const assets=[{name:'projecten-1.0.1-mac-arm64-proef.zip',state:'uploaded',id:10,digest},{name:'projecten-1.0.1-mac-arm64-update.zip',state:'uploaded',id:11,digest}];let transfer=bytes;
 const api=createUpdates({id:'projecten',repo:'erwinblom/werkplaats-projecten',version:'1.0.0',downloads:os.tmpdir(),request:async()=>[{tag_name:'v1.0.1-proef',assets}],download:async(asset,file)=>{assert.equal(asset.name,assets[1].name);await fs.writeFile(file,transfer)}});
 await assert.rejects(api.prepare('v1.0.2-proef'),/veranderd/);transfer=Buffer.from('ongeldig');await assert.rejects(api.prepare('v1.0.1-proef'),/controlesom/);transfer=bytes;const archive=await api.prepare('v1.0.1-proef');assert.deepEqual(await fs.readFile(archive.file),bytes);await archive.cleanup();await assert.rejects(fs.stat(archive.file),{code:'ENOENT'});
});
