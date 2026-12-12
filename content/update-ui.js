'use strict';
(() => {
  const shell=window.WerkplaatsSettings.forDialog(document.querySelector('dialog.wp-instellingen'));
  const panel=document.createElement('section');
  WerkplaatsPanels.updates(panel,{
    name:document.body.dataset.feedbackTool,
    downloaded:'Sluit de tool en open de uitgepakte map. Sleep de tool naar Programma’s, kies Vervang en open de nieuwe versie.',
    async request(version) {
      const response=await fetch('/api/tool-update', version ? {
        method:'POST', headers:{'content-type':'application/json'},body:JSON.stringify({version}), signal:AbortSignal.timeout(610000)
      } : {cache:'no-store',signal:AbortSignal.timeout(30000)});
      const result=await response.json();
      if(!response.ok) throw Error(result.error||'Probeer het opnieuw.');
      return result;
    }
  });
  const link=document.createElement('a');
  link.href='https://github.com/erwinblom/werkplaats-projecten/releases';
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.textContent='Bekijk alle versies op GitHub';
  link.style.color='inherit';
  panel.append(link);
  shell.addPanel('updates',panel);
})();
