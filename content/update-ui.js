'use strict';
(() => {
  const shell=window.WerkplaatsSettings.forDialog(document.querySelector('dialog.wp-instellingen'));
  const panel=document.createElement('section');
  const updates=WerkplaatsPanels.updates(panel,{
    name:document.body.dataset.feedbackTool,
    downloaded:'Sluit de tool en open de uitgepakte map. Sleep de tool naar Programma’s, kies Vervang en open de nieuwe versie.',
    async request(version) {
      const response=await fetch('/api/tool-update', version ? {
        method:'POST', headers:{'content-type':'application/json'},body:JSON.stringify({version,install:true}), signal:AbortSignal.timeout(610000)
      } : {cache:'no-store',signal:AbortSignal.timeout(30000)});
      const result=await response.json();
      if(!response.ok) throw Error(result.error||'Probeer het opnieuw.');
      return result;
    }
  });
  shell.addPanel('updates',panel);

  // A quiet check: no login prompts, downloads or error messages on startup.
  const notice=document.createElement('div');
  notice.className='wi-update-notice';
  notice.setAttribute('role','status');
  notice.hidden=true;
  const message=document.createElement('span');
  const open=document.createElement('button');
  open.type='button';open.textContent='Installeer update';
  const close=document.createElement('button');
  close.type='button';close.textContent='Sluiten';close.setAttribute('aria-label','Updatemelding sluiten');
  let available='',dismissed='';
  open.addEventListener('click',()=>{
    notice.hidden=true;shell.open('updates');
    void updates.installUpdate(available);
  });
  close.addEventListener('click',()=>{dismissed=available;notice.hidden=true;});
  notice.append(message,open,close);document.body.append(notice);
  let checking=false,nextCheck=0;
  async function checkForUpdate() {
    if(checking || Date.now()<nextCheck)return;
    checking=true;nextCheck=Date.now()+6*60*60*1000;
    try {
      const response=await fetch('/api/tool-update',{cache:'no-store',signal:AbortSignal.timeout(30000)});
      if(!response.ok){nextCheck=Date.now()+60*1000;return;}
      const result=await response.json();
      if(result.state==='available' && typeof result.version==='string' && /^v?\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(result.version)) {
        available=result.version;message.textContent='Update '+available+' beschikbaar';
        notice.hidden=available===dismissed;
      } else if(result.state==='current') {available='';notice.hidden=true;}
    } catch { nextCheck=Date.now()+60*1000; /* Keep working without interruption. */ }
    finally {checking=false;}
  }
  window.setTimeout(checkForUpdate,5000);
  window.addEventListener('focus',checkForUpdate);
  window.addEventListener('online',()=>{nextCheck=0;void checkForUpdate();});
})();
