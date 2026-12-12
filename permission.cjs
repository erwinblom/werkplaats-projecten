'use strict';
function sameOrigin(value,origin){try{return new URL(value).origin===origin}catch{return false}}
function check({webContents,windowContents,permission,requestingOrigin,origin}){return permission==='fileSystem'&&(webContents===null||webContents===windowContents)&&sameOrigin(requestingOrigin,origin)}
function request({webContents,windowContents,permission,requestingUrl,origin}){return webContents===windowContents&&permission==='fileSystem'&&sameOrigin(requestingUrl,origin)}
module.exports={sameOrigin,check,request};
