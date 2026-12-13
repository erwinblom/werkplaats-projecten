'use strict';
const fs=require('node:fs'),path=require('node:path');
const {validate}=require('./content/schema.js');
function createStore(dir,create=true){if(create)fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,'projecten.json'),backup=path.join(dir,'projecten.vorige.json');
 function regularFiles(){
  for(const name of [file,backup,file+'.tmp']){
   const entry=fs.lstatSync(name,{throwIfNoEntry:false});
   if(entry && !entry.isFile())throw Error('Kies een werkmap met gewone projectbestanden.');
  }
 }
 function read(){regularFiles();fs.accessSync(dir,fs.constants.R_OK);if(!fs.existsSync(file))return {format:'fmt-projecten',version:1,projects:[],trash:[],preferences:{}};try{return validate(JSON.parse(fs.readFileSync(file,'utf8')))}catch{throw Error('Het gegevensbestand kan niet worden geopend. Het is niet overschreven. Gebruik de reservekopie in Instellingen of controleer projecten.vorige.json.');}}
 function write(state){regularFiles();validate(state);const bytes=JSON.stringify(state,null,2);if(Buffer.byteLength(bytes)>150*1024*1024)throw Error('De werkplek is groter dan 150 MB. Exporteer oude projecten of verwijder grote bijlagen.');const tmp=file+'.tmp';let fd;try{fd=fs.openSync(tmp,'w',0o600);fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;if(fs.existsSync(file)){validate(JSON.parse(fs.readFileSync(file,'utf8')));fs.copyFileSync(file,backup);}fs.renameSync(tmp,file);}finally{if(fd!==undefined)fs.closeSync(fd);if(fs.existsSync(tmp))fs.unlinkSync(tmp);}return true;}
 function restore(state){regularFiles();validate(state);const bytes=JSON.stringify(state);if(Buffer.byteLength(bytes)>150*1024*1024)throw Error('De werkplek is groter dan 150 MB.');let preserved;
 if(fs.existsSync(file)){try{validate(JSON.parse(fs.readFileSync(file,'utf8')))}catch{preserved=file+'.beschadigd-'+Date.now();fs.renameSync(file,preserved);}}
 try{return write(state);}catch(e){if(preserved&&!fs.existsSync(file))fs.renameSync(preserved,file);throw e;}}

 return {read,write,restore,file,backup};}
function openWorkspace(profile){
 const setting=path.join(profile,'werkmap.json');
 let folder='';
 if(fs.existsSync(setting)){
  folder=JSON.parse(fs.readFileSync(setting,'utf8'));
  if(typeof folder!=='string'||!path.isAbsolute(folder))throw Error('De opgeslagen werkmap is ongeldig.');
 }
 const current=()=>createStore(folder||profile,!folder);
 function select(directory){
  const next=fs.realpathSync(directory);
  fs.accessSync(next,fs.constants.R_OK|fs.constants.W_OK);
  const target=createStore(next,false);
  target.read();
  if(!folder && !fs.existsSync(target.file) && fs.existsSync(current().file)){
   current().read();
   fs.copyFileSync(current().file,target.file,fs.constants.COPYFILE_EXCL);
  }
  fs.writeFileSync(setting+'.tmp',JSON.stringify(next),{mode:0o600});
  fs.renameSync(setting+'.tmp',setting);
  folder=next;
 }
 return {current,select,selected:()=>folder};
}
module.exports={createStore,openWorkspace};
