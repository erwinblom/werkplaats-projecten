'use strict';
// Shared standalone-tool update route. The release digest is verified before a file becomes visible in Downloads.
const fs=require('node:fs/promises'),{createReadStream,createWriteStream}=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{Readable}=require('node:stream'),{pipeline}=require('node:stream/promises');
function parse(v){const m=/^v?(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?$/.exec(v);return m?[+m[1],+m[2],+m[3],m[4]||'']:null}
function compare(a,b){for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]-b[i];return a[3]===b[3]?0:!a[3]?1:!b[3]?-1:a[3].localeCompare(b[3],'en',{numeric:true})}
async function hash(file){const h=crypto.createHash('sha256');for await(const chunk of createReadStream(file))h.update(chunk);return 'sha256:'+h.digest('hex')}
function createUpdates({id,repo,version,downloads,request,download}){
 if(!/^[a-z0-9-]+$/.test(id)||repo!=='erwinblom/werkplaats-'+id||!parse(version))throw Error('Ongeldige updateconfiguratie.');
 if(repo!=='erwinblom/werkplaats-projecten')throw Error('Onbekende openbare uitgave.');
 // Public releases never receive credentials or feedback data.
 async function get(url,timeout){
   const signal=AbortSignal.timeout(timeout);
   for(let n=0;n<4;n++){
     let response;
     try{response=await fetch(url,{signal,redirect:'manual',headers:{'User-Agent':'Werkplaats-Projecten'}})}
     catch{throw Error('GitHub is niet bereikbaar. Controleer je internetverbinding en probeer het opnieuw.')}
     if(response.status===200)return response;
     await response.body?.cancel();
     if([403,429].includes(response.status))throw Error('GitHub laat nu geen extra controles toe. Probeer het later opnieuw.');
     if(![301,302,303,307,308].includes(response.status)||!response.headers.has('location'))break;
     const next=new URL(response.headers.get('location'),url);
     if(!['https://release-assets.githubusercontent.com','https://objects.githubusercontent.com'].includes(next.origin)||next.username||next.password)break;
     url=next;
   }
   throw Error('GitHub kon de update niet leveren. Probeer het later opnieuw.');
 }
 const list=request||(async ([endpoint])=>(await get('https://api.github.com/'+endpoint,11000)).json());
 const transfer=download||(async (asset,file)=>{
   const response=await get('https://github.com/'+repo+'/releases/download/'+encodeURIComponent(asset.version)+'/'+asset.name,600000);
   await pipeline(Readable.fromWeb(response.body),createWriteStream(file,{flags:'wx',mode:0o600}));
 });
 async function fromApi(){let best;for(let page=1;page<=20;page++){const releases=await list([`repos/${repo}/releases?per_page=100&page=${page}`]);if(!Array.isArray(releases))throw Error('Ongeldige uitgavenlijst.');for(const r of releases){const v=parse(r.tag_name||'');if(r.draft||!v||!Array.isArray(r.assets))continue;const core=`${v[0]}.${v[1]}.${v[2]}`,name=`${id}-${core}-mac-arm64-proef.zip`;const a=r.assets.find(x=>x.name===name&&x.state==='uploaded'&&Number.isSafeInteger(x.id)&&x.id>0&&/^sha256:[a-f0-9]{64}$/.test(x.digest||''));if(a&&(!best||compare(v,best.parsed)>0)){const updateName=`${id}-${core}-mac-arm64-update.zip`;const x=r.assets.find(x=>x.name===updateName&&x.state==='uploaded'&&Number.isSafeInteger(x.id)&&x.id>0&&/^sha256:[a-f0-9]{64}$/.test(x.digest||''));best={version:r.tag_name,parsed:v,name,id:a.id,digest:a.digest,update:x?{name:x.name,digest:x.digest,version:r.tag_name}:null};}}if(releases.length<100)return best}throw Error('Te veel uitgaven om te controleren.')}
 // A shared network can exhaust the public API limit. GitHub also publishes
 // the release tags and our per-archive SHA-256 files on github.com itself.
 async function newest(){
   try{return await fromApi()}catch(problem){
     if(request)throw problem;
     try{
       const base='https://github.com/'+repo+'/releases';
       const html=await (await get(base,8000)).text();
       const tags=Array.from(html.matchAll(/href="\/erwinblom\/werkplaats-projecten\/releases\/tag\/(v\d+\.\d+\.\d+-proef)"/g),m=>m[1]);
       const tag=tags.sort((a,b)=>compare(parse(b),parse(a)))[0];
       if(!tag)throw problem;
       const parsed=parse(tag);
       const name='projecten-'+parsed.slice(0,3).join('.')+'-mac-arm64-proef.zip';
       const sum=await (await get(base+'/download/'+tag+'/'+name+'.sha256.txt',8000)).text();
       const [digest,filename]=sum.trim().split(/\s+/);
       if(filename!==name||!/^[a-f0-9]{64}$/.test(digest))throw problem;
       let update=null;
       try{const updateName='projecten-'+parsed.slice(0,3).join('.')+'-mac-arm64-update.zip';const updateSum=await (await get(base+'/download/'+tag+'/'+updateName+'.sha256.txt',8000)).text();const [hash,filename]=updateSum.trim().split(/\s+/);if(filename===updateName&&/^[a-f0-9]{64}$/.test(hash))update={name:updateName,digest:'sha256:'+hash,version:tag}}catch{}
       return {version:tag,parsed,name,digest:'sha256:'+digest,update};
     }catch{throw problem}
   }
 }
 async function run(method,input){const asset=await newest();if(!asset)throw Error('Er staat nog geen gecontroleerde installatie voor deze Mac klaar.');if(compare(asset.parsed,parse(version))<=0)return {state:'current'};if(method==='GET')return {state:'available',version:asset.version};if(input?.version!==asset.version)throw Error('De beschikbare versie is veranderd. Controleer opnieuw.');await fs.mkdir(downloads,{recursive:true});const dir=await fs.mkdtemp(path.join(downloads,'.tool-update-'));const file=path.join(dir,asset.name);try{await transfer(asset,file);if(await hash(file)!==asset.digest)throw Error('De controlesom van de download klopt niet.');const target=path.join(downloads,asset.name);try{await fs.link(file,target)}catch(e){if(e.code!=='EEXIST'||await hash(target)!==asset.digest)throw Error('Er staat al een ander bestand met deze naam in Downloads.');}return {state:'downloaded',name:asset.name}}finally{await fs.rm(dir,{recursive:true,force:true})}}
 async function prepare(targetVersion){const asset=await newest();if(!asset||asset.version!==targetVersion||compare(asset.parsed,parse(version))<=0)throw Error('De beschikbare versie is veranderd. Controleer opnieuw.');if(!asset.update)throw Error('Automatisch installeren is voor deze versie nog niet beschikbaar.');const dir=await fs.mkdtemp(path.join(require('node:os').tmpdir(),'fmt-update-'));const file=path.join(dir,'update.zip');const cleanup=()=>fs.rm(dir,{recursive:true,force:true});try{await transfer(asset.update,file);if(await hash(file)!==asset.update.digest)throw Error('De controlesom van de update klopt niet.');const {size}=await fs.stat(file);if(size<1)throw Error('Het updatebestand is leeg.');return {file,size,cleanup}}catch(error){await cleanup();throw error}}
 return {run,prepare};
}
module.exports={createUpdates,parse,compare};
