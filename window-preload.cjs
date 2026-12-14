"use strict";
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('WerkplaatsWindow',{
 state:()=>ipcRenderer.invoke('werkplaats-window-state'),
 toggleMaximize:()=>ipcRenderer.invoke('werkplaats-window-toggle'),
 onMaximizedChanged(callback){const listener=(_event,state)=>callback(state);ipcRenderer.on('werkplaats-window-changed',listener);return()=>ipcRenderer.removeListener('werkplaats-window-changed',listener);}
});
contextBridge.exposeInMainWorld('ProjectenDisk',{
 read:()=>ipcRenderer.sendSync('projecten-read'),
 restore:state=>ipcRenderer.sendSync('projecten-restore',state),
 write:state=>ipcRenderer.sendSync('projecten-write',state),
 choose:()=>ipcRenderer.invoke('projecten-choose'),
 location:()=>ipcRenderer.sendSync('projecten-location')
});

const versionArg=process.argv.find(arg=>/^--projecten-version=\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(arg));
contextBridge.exposeInMainWorld('ProjectenVersie',versionArg ? versionArg.slice('--projecten-version='.length) : 'onbekend');
