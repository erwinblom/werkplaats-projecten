"use strict";
const {ipcMain}=require('electron');
module.exports=function installWindowControls(window,origin){
 const state=()=>({maximized:window.isMaximized()});
 const trusted=event=>event.sender===window.webContents&&event.senderFrame===window.webContents.mainFrame&&new URL(event.senderFrame.url).origin===origin;
 ipcMain.handle('werkplaats-window-state',event=>{if(!trusted(event))throw Error('Onbekend venster.');return state();});
 ipcMain.handle('werkplaats-window-toggle',event=>{if(!trusted(event))throw Error('Onbekend venster.');if(window.isMaximized())window.unmaximize();else window.maximize();return state();});
 const changed=()=>{if(!window.webContents.isDestroyed())window.webContents.send('werkplaats-window-changed',state());};
 window.on('maximize',changed);window.on('unmaximize',changed);
 window.once('closed',()=>{ipcMain.removeHandler('werkplaats-window-state');ipcMain.removeHandler('werkplaats-window-toggle');});
};
