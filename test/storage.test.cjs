const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createStore}=require('../store.cjs'),{validate}=require('../content/schema.js');
const project=()=>({id:'p-test',name:'Eigen project',kind:'Project',description:'Een proef',goal:'Werkend resultaat',summary:'Eerste stap',status:'Actief',waiting:'',date:'12 december',next:'t-1',tasks:[{id:'t-1',text:'Maak eerste versie',done:false,section:'Te doen'}],materials:[{id:'m-1',type:'Bestand',title:'proef.txt',filename:'proef.txt',body:'Bijlage',data:'data:application/octet-stream;base64,aGFsbG8='}],decisions:[{title:'Klein beginnen',why:'Snel testen',date:'12 december'}],activity:[['Project gemaakt','12 december']],events:[{id:'e-1',title:'Eerste proef',date:'2027-01-03',time:'10:00',type:'Mijlpaal',note:''}]});
const state=()=>({format:'fmt-projecten',version:1,projects:[project()],trash:[],preferences:{name:'Werkplek',color:'#c51d17'}});
test('Opslag overleeft opnieuw openen, inclusief bijlagen en planning',()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'projecten-test-'));try{const store=createStore(dir),first=state();store.write(first);assert.deepEqual(createStore(dir).read(),first);const second=state();second.projects[0].tasks[0].done=true;second.projects[0].name='Gewijzigd';store.write(second);assert.deepEqual(createStore(dir).read(),second);assert.deepEqual(JSON.parse(fs.readFileSync(store.backup,'utf8')),first);assert.equal(fs.statSync(store.file).mode&0o777,0o600);}finally{fs.rmSync(dir,{recursive:true,force:true})}});
test('Ongeldige import verandert de bewaarde werkplek niet',()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'projecten-test-'));try{const s=createStore(dir);s.write(state());const before=fs.readFileSync(s.file);const bad=state();bad.projects[0].id="x');alert(1)//";assert.throws(()=>s.write(bad));assert.deepEqual(fs.readFileSync(s.file),before);for(const mutate of [s=>s.projects.push(s.projects[0]),s=>s.projects[0].tasks[0].deadline='2026-02-31',s=>s.projects[0].materials[0].data='data:text/html;base64,abc',s=>s.preferences.logo='javascript:alert(1)',s=>s.projects[0].events[0].date='2026-02-31']){const bad=state();mutate(bad);assert.throws(()=>validate(bad));}}finally{fs.rmSync(dir,{recursive:true,force:true})}});
test('Beschadigde bron wordt niet stil vervangen',()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'projecten-test-'));try{const s=createStore(dir);fs.writeFileSync(s.file,'broken');assert.throws(()=>s.read());assert.throws(()=>s.write(state()));assert.equal(fs.readFileSync(s.file,'utf8'),'broken');}finally{fs.rmSync(dir,{recursive:true,force:true})}});
test('Prullenbak en leeg begin kunnen rondreizen',()=>{const s=state();s.trash=[{project:s.projects.pop(),deletedAt:new Date().toISOString()}];assert.equal(validate(JSON.parse(JSON.stringify(s))).trash.length,1);assert.equal(validate({format:'fmt-projecten',version:1,projects:[]}).projects.length,0);});
test('Bewuste herstelactie behoudt het beschadigde bestand',()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'projecten-test-'));try{const s=createStore(dir);fs.writeFileSync(s.file,'broken');s.restore(state());assert.deepEqual(s.read(),state());const preserved=fs.readdirSync(dir).find(n=>n.includes('beschadigd'));assert.equal(fs.readFileSync(path.join(dir,preserved),'utf8'),'broken');}finally{fs.rmSync(dir,{recursive:true,force:true})}});
test('Mislukte herstelwrite laat de beschadigde hoofdnaam staan',()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'projecten-test-'));try{const s=createStore(dir);fs.writeFileSync(s.file,'broken');fs.mkdirSync(s.file+'.tmp');assert.throws(()=>s.restore(state()));assert.equal(fs.readFileSync(s.file,'utf8'),'broken');}finally{fs.rmSync(dir,{recursive:true,force:true})}});

test('Werkmapkeuze onthoudt de map, behoudt het origineel en opent bestaande projecten',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'projecten-map-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const local=path.join(root,'profiel'),a=path.join(root,'A'),b=path.join(root,'B');
 fs.mkdirSync(a);fs.mkdirSync(b);
 const {openWorkspace}=require('../store.cjs'),w=openWorkspace(local);
 w.current().write(state());
 w.select(a);
 assert.deepEqual(w.current().read(),state());
 const changed=state();changed.projects[0].name='Ander project';createStore(b).write(changed);
 w.select(b);
 assert.deepEqual(openWorkspace(local).current().read(),changed);
 assert.deepEqual(createStore(local).read(),state());
 fs.writeFileSync(path.join(a,'projecten.json'),'beschadigd');
 assert.throws(()=>w.select(a));assert.deepEqual(w.current().read(),changed);
 fs.renameSync(b,b+'-offline');
 assert.throws(()=>w.current().read());assert.equal(fs.existsSync(b),false);
});
