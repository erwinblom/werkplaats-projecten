'use strict';
const {app,BrowserWindow,shell,session,dialog,ipcMain,autoUpdater}=require('electron');
const {createAutoUpdate}=require('./automatisch-bijwerken.cjs');
const path=require('node:path'),os=require('node:os'),fs=require('node:fs/promises');
const {constants}=require('node:fs');
const installWindowControls=require('./window-controls.cjs');
const {makeServer}=require('./privefeedback-server.cjs'),{createAuth}=require('./gh-auth.cjs'),permissions=require('./permission.cjs');
const config=require('./tool-config.json'),{createUpdates}=require('./tool-updates.cjs');
if(!/^[a-z0-9-]+$/.test(config.id)||!/^erwinblom\/werkplaats-[a-z]+$/.test(config.repo))throw Error('Ongeldige appconfiguratie.');
app.setName(config.name);
const test=process.argv.find(x=>x.startsWith('--test-profile='));
if(test){const target=path.resolve(test.slice('--test-profile='.length)),relative=path.relative('/private/tmp',target);if(!/^fmt-tool-test-[a-z0-9-]+$/.test(relative))throw Error('Ongeldige proefmap.');app.setPath('userData',target);}else app.setPath('userData',path.join(app.getPath('appData'),'FMT '+config.name));
let window,server,auth,installing=false;
autoUpdater.on('error',()=>{});
const autoUpdate=createAutoUpdate({updater:autoUpdater,prepare:version=>{throw Error('Updatebron ontbreekt: '+version)},closeForUpdate:()=>{installing=true;window.close();setTimeout(()=>{if(window&&!window.isDestroyed())installing=false},1000)}});
const safeExternal=value=>{try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}};
async function start(){
 const workspace=require('./store.cjs').openWorkspace(app.getPath('userData'));
 const allowed=event=>event.sender===window?.webContents&&event.senderFrame?.url.startsWith('http://127.0.0.1:'+server?.address()?.port+'/');
 ipcMain.on('projecten-read',event=>{try{if(!allowed(event))throw Error('Geen toegang.');event.returnValue={ok:true,state:workspace.current().read()}}catch(e){event.returnValue={ok:false,error:e.message}}});
 ipcMain.on('projecten-write',(event,state)=>{try{if(!allowed(event))throw Error('Geen toegang.');workspace.current().write(state);event.returnValue={ok:true}}catch(e){event.returnValue={ok:false,error:e.message}}});
 ipcMain.on('projecten-restore',(event,state)=>{try{if(!allowed(event))throw Error('Geen toegang.');workspace.current().restore(state);event.returnValue={ok:true}}catch(e){event.returnValue={ok:false,error:e.message}}});
 ipcMain.handle('projecten-choose',async event=>{
  if(!allowed(event)||event.senderFrame!==window.webContents.mainFrame)throw Error('Geen toegang.');
  const result=await dialog.showOpenDialog(window,{title:'Kies werkmap',properties:['openDirectory','createDirectory']});
  if(result.canceled||!result.filePaths.length)return false;
  workspace.select(result.filePaths[0]);
  return true;
 });
 ipcMain.on('projecten-location',event=>{event.returnValue=allowed(event)?workspace.selected():''});
 const content=path.join(__dirname,'content'),binary=path.join(__dirname,'bin','gh');auth=createAuth({binary,dataDir:app.getPath('userData')});server=makeServer(content,undefined,{auth,repo:config.repo,version:config.version,updates:()=>createUpdates({id:config.id,repo:config.repo,version:config.version,downloads:app.getPath('downloads')}),install:async(version,updates)=>{const bundle=path.resolve(app.getPath('exe'),'../../..');try{await fs.access(path.dirname(bundle),constants.W_OK)}catch{throw Error('De app staat op een locatie waar niet bijgewerkt kan worden. Verplaats de app naar Programma’s en probeer opnieuw.')}return autoUpdate.install(version,updates.prepare)}});
 const port=test?0:config.port;await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve)});const origin='http://127.0.0.1:'+server.address().port;
 window=new BrowserWindow({width:1280,height:850,minWidth:370,minHeight:500,show:false,webPreferences:{preload:path.join(__dirname,'window-preload.cjs'),additionalArguments:['--projecten-version='+app.getVersion()],nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
 installWindowControls(window,origin);
 window.webContents.on('will-prevent-unload',event=>{const answer=dialog.showMessageBoxSync(window,{type:'warning',title:'Onbewaard werk',message:'Er staan wijzigingen in een formulier die nog niet zijn bewaard.',detail:'Kies Annuleren om verder te werken of Sluiten om de wijzigingen te verlaten.',buttons:['Annuleren','Sluiten'],defaultId:0,cancelId:0});if(answer===1)event.preventDefault();else installing=false;});
 const ownOrigin=value=>permissions.sameOrigin(value,origin);
 session.defaultSession.setPermissionRequestHandler((webContents,permission,callback,details)=>callback(permissions.request({webContents,windowContents:window.webContents,permission,requestingUrl:details.requestingUrl,origin})));
 // Chromium can omit webContents for a filesystem check and may append a slash to the origin.
 session.defaultSession.setPermissionCheckHandler((webContents,permission,requestingOrigin)=>permissions.check({webContents,windowContents:window.webContents,permission,requestingOrigin,origin}));
 session.defaultSession.on('file-system-access-restricted',async(_event,details,callback)=>{if(!ownOrigin(details.origin))return callback('deny');try{const result=await dialog.showMessageBox(window,{type:'warning',message:'Deze locatie kan niet als werkmap worden geopend.',detail:'Kies een submap of een andere locatie.',buttons:['Kies een andere map','Annuleer'],defaultId:0,cancelId:1});callback(result.response===0?'tryAgain':'deny');}catch{callback('deny')}});
 window.webContents.setWindowOpenHandler(({url})=>{if(safeExternal(url))void shell.openExternal(url);return {action:'deny'}});
 window.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith(origin+'/')){event.preventDefault();if(safeExternal(url))void shell.openExternal(url)}});
 window.webContents.on('will-attach-webview',event=>event.preventDefault());window.once('ready-to-show',()=>window.show());await window.loadURL(origin+'/'+config.page);
}
if(!app.requestSingleInstanceLock())app.quit();else{app.on('second-instance',()=>{if(window){if(window.isMinimized())window.restore();window.show();window.focus();}});app.whenReady().then(start).catch(async e=>{await dialog.showMessageBox({type:'error',title:config.name+' kon niet starten',message:'De lokale tool kon niet veilig worden geopend.',detail:String(e.message)});app.exit(1)});app.on('window-all-closed',()=>{auth?.cancel();server?.close();if(installing)autoUpdater.quitAndInstall();else app.quit();});}
