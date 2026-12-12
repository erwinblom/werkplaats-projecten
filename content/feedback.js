'use strict';
(() => {
const shell = WerkplaatsSettings.forDialog(document.querySelector('dialog.wp-instellingen'));
const panel = document.createElement('section');
const tool = document.body.dataset.feedbackTool;
const version = document.body.dataset.feedbackVersion;
async function request(method, data) {
  const body = method === 'POST' ? {...data,tool,version} : data;
  const response = await fetch('/api/privefeedback',{
    method, cache:'no-store', signal:AbortSignal.timeout(25000),
    ...(body ? {headers:{'content-type':'application/json'},body:JSON.stringify(body)} : {})
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(Error(result.error || 'Probeer het opnieuw.'),{access:[401,403].includes(response.status) || result.state==='access'});
  return result;
}
const slot = WerkplaatsPanels.feedback(panel,{name:tool,request,onAuthOpen:checkAuth});
const draw = WerkplaatsPanels.github(slot, command=>checkAuth(command));
let timer;
async function checkAuth(command) {
  clearTimeout(timer);
  try {
    const response=await fetch('/api/privefeedback/login',command ? {
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:command})
    } : {cache:'no-store'});
    const state=await response.json();
    if(!response.ok) throw Error(state.error||'Aanmelden is niet beschikbaar.');
    draw(state);
    if(['starting','signing-in'].includes(state.state)) timer=setTimeout(()=>checkAuth(),2000);
  } catch(error) {draw({state:'error',message:error.message});}
}
shell.addPanel('feedback',panel);
})();
