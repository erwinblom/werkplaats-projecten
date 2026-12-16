'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('Projecten gebruikt gedeeld paneel zonder extra GitHub-link',()=>{
 let pane,opts;const doc={body:{dataset:{feedbackTool:'Projecten'},append(){}},querySelector:()=>({}),createElement:tag=>({tag,children:[],append(...x){this.children.push(...x)},setAttribute(){},addEventListener(){}})};
 const context={document:doc,window:{setTimeout(){},addEventListener(){},WerkplaatsSettings:{forDialog:()=>({addPanel:(key,el)=>{assert.equal(key,'updates');pane=el}})}},WerkplaatsPanels:{updates:(_,o)=>{opts=o}},AbortSignal,fetch(){}};
 vm.runInNewContext(fs.readFileSync('content/update-ui.js','utf8'),context);
 assert.equal(opts.name,'Projecten');assert.equal(pane.children.length,0);
});
test('gedeeld paneel toont nieuwe versie en laat directe download volgen',async()=>{
 const doc={createElement:tag=>({tag,children:[],append(...x){this.children.push(...x)},setAttribute(){},addEventListener(_,fn){this.click=fn}})};const root=doc.createElement('section'),window={};
 vm.runInNewContext(fs.readFileSync('content/instellingen/panelen.js','utf8'),{document:doc,window});
 let calls=[];window.WerkplaatsPanels.updates(root,{name:'Projecten',downloaded:'Klaar',request:async v=>{calls.push(v);return v?{state:'downloaded',name:'test.zip'}:{state:'available',version:'v0.2.6-proef'}}});
 const [check,status,download]=root.children;assert.equal(download.hidden,true);await check.click();await new Promise(setImmediate);assert.equal(status.textContent,'Projecten v0.2.6-proef is beschikbaar.');assert.equal(download.hidden,false);await download.click();await new Promise(setImmediate);assert.match(status.textContent,/test.zip staat in Downloads/);assert.deepEqual(calls,[undefined,'v0.2.6-proef']);
});
test('runtimeversie bereikt instellingen en feedback via preload',()=>{
 const s=fs.readFileSync('window-preload.cjs','utf8');function read(argv){let out={};vm.runInNewContext(s,{process:{argv},require:()=>({contextBridge:{exposeInMainWorld:(k,v)=>out[k]=v},ipcRenderer:{}})});return out.ProjectenVersie;}
 assert.equal(read(['--projecten-version=0.2.6']),'0.2.6');assert.equal(read(['--projecten-version=0.2.6<script>']),'onbekend');assert.equal(read([]),'onbekend');
 assert.match(fs.readFileSync('main.cjs','utf8'),/additionalArguments:\['--projecten-version='\+app\.getVersion\(\)\]/);assert.match(fs.readFileSync('content/index.html','utf8'),/dataset\.feedbackVersion=window\.ProjectenVersie/);
});
