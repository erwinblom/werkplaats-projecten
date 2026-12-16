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
