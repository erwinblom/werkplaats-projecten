/* MIT · Erwin Blom / Fast Moving Targets */
'use strict';
const signs = {
  Map:'<path d="M3 9h12l4 4h18v20H3z"/><path fill="var(--red)" d="M20 6h16v4H20z"/><path stroke="white" stroke-width="3" d="M9 22h21M9 27h13"/>',
  Boek:'<path d="M6 3h26v29H11q-3 0-3 2t3 2h21v2H10q-5 0-5-5V5z"/><path fill="var(--red)" d="M23 3h6v15l-3-3-3 3z"/><path stroke="white" stroke-width="3" d="M10 12h10M10 18h8"/>',
  Muziek:'<circle cx="18" cy="21" r="16"/><circle fill="white" cx="18" cy="21" r="7"/><circle cx="18" cy="21" r="2"/><path fill="var(--red)" d="M28 2h10v5h-5v12h-5z"/>',
  Podium:'<rect x="13" y="2" width="14" height="23" rx="7"/><path fill="none" stroke="currentColor" stroke-width="4" d="M7 16v2a13 13 0 0 0 26 0v-2M20 31v6M12 37h16"/><circle cx="20" cy="10" r="3" fill="var(--red)"/>',
  Website:'<path d="M2 5h36v29H2z"/><path d="M5 13h30v18H5z" fill="#fff"/><path fill="var(--red)" d="M17 16l12 8-6 1-3 6z"/><path stroke="white" stroke-width="2" d="M5 9h3m2 0h3"/>',
  Film:'<path d="M3 8h26v25H3zM31 17l7-5v17l-7-5z"/><path fill="white" d="M12 14l10 6-10 6z"/><circle cx="32" cy="6" r="4" fill="var(--red)"/>',
  Idee:'<path d="M6 16a14 14 0 1 1 25 8l-5 6H14l-5-6zM14 33h12v4H14z"/><path fill="var(--red)" d="M23 5L12 19h7l-2 9 11-14h-7z"/>',
  Vlag:'<path d="M6 3h4v34H6zM12 4h14v16H12z"/><path fill="var(--red)" d="M28 9h11l-5 8 5 8H23v-3h5z"/>'
};
function mark(key) {
  return '<svg class="stamp" aria-hidden="true" viewBox="0 0 40 40" fill="currentColor">'+(Object.hasOwn(signs,key)?signs[key]:signs.Map)+'</svg>';
}
function chooseMark(p) {
  const selected=Object.hasOwn(signs,p?.symbol)?p.symbol:'Map';
  return '<fieldset class="marks"><legend>Symbool</legend>'+Object.keys(signs).map(key=>
    `<label title="${key}"><input type="radio" name="symbol" value="${key}" aria-label="${key}" ${key===selected?'checked':''}>${mark(key)}</label>`).join('')+'</fieldset>';
}
const calendarIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 5h18v16H3zM7 2v6m10-6v6M3 11h18M7 15h3m2 0h3"/></svg>';
const listIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 5h3m3 0h12M3 12h3m3 0h12M3 19h3m3 0h12"/></svg>';
let cardMode=false;
const foldedPanels=new Set();
function panelControl(id,selector,control,label){
  const button=document.getElementById(id);
  const target=document.querySelector(selector);
  button.hidden=!target;
  button.onclick=null;
  if(!target){button.removeAttribute('aria-controls');return;}
  target.id=control;
  button.setAttribute('aria-controls',control);
  function reflect(){
    target.hidden=foldedPanels.has(selector);
    button.title=label+(target.hidden?' tonen':' verbergen');
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-expanded',String(!target.hidden));
  }
  button.onclick=()=>{
    if(target.hidden)foldedPanels.delete(selector);else foldedPanels.add(selector);
    reflect();
  };
  reflect();
}
function render(){
  const p=current, landing=!p&&!globalPlanning;
  const jump=p&&projects.length>1?`<select aria-label="Wissel van project" onchange="openProject(this.value)">${projects.map(x=>`<option value="${x.id}" ${p.id===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`:'';
  $('#app').innerHTML=`<main class="desk">
    <nav class="route" aria-label="Hoofdnavigatie">
      <button onclick="home()" ${landing?'aria-current="page"':''}>${landing?icons.grid:'<span aria-hidden="true">←</span>'} Mijn projecten</button>
      <button onclick="showPlanning()" ${globalPlanning?'aria-current="page"':''}>${calendarIcon} Planning</button>
      ${jump}
      <button class="about" aria-label="Over Projecten" title="Over Projecten" onclick="info()">i</button>
    </nav>
    ${p?projectView(p):globalPlanning?planningView(null):homeView()}
  </main>`;
  if(landing&&projects.length)renderRows();
  panelControl('panel-top',p?'.projecttools':landing?'.shelf':'.planning-toolbar','project-actions',
    p?'Projectacties':landing?'Zoeken en filters':'Planningsbalk');
  panelControl('panel-side',p?'.twocol > aside':'.diary','project-sidebar',p?'Projectinformatie':'Planning');
  if(!loadBlocked){const desk=$('#app .desk');ProjectenHelp.note(globalPlanning?'Planning':p?(tabName==='Overzicht'?'overview':tabName):'home',desk,desk.querySelector('.route'));}
}
function homeView(){
  if(!projects.length)return `<section class="start">
    <img src="icon.svg" width="92" height="92" alt="">
    <h1>Je eerste project</h1><p>Geef het een naam. Wat wil je als eerste doen?</p>
    <button class="btn primary" onclick="newProject()">＋ Nieuw project</button>
    <button class="restore" onclick="pickBackup()">Reservekopie openen</button>
    ${trash.length?'<button class="restore" onclick="showTrash()">Prullenbak ('+trash.length+')</button>':''}
  </section>`;
  const statuses=['Alle','Actief','Wacht','Geparkeerd','Afgerond'];
  const tabs=statuses.map(f=>[f,f==='Alle'?projects.length:projects.filter(p=>p.status===f).length]).filter(([f,n])=>n||f===filter);
  return `<div class="workspace">
    <section class="collection">
      <div class="section-top"><h1>Overzicht</h1><button class="btn primary" onclick="newProject()"><span aria-hidden="true">＋</span> Nieuw project</button></div>
      <div class="shelf">
        <div class="choices" role="group" aria-label="Projectstatus">${tabs.filter(([f,n])=>f==='Alle'||n!==projects.length||filter!=='Alle').map(([f,n])=>`<button onclick="changeFilter('${f}')" aria-pressed="${filter===f}">${f} <span>${n}</span></button>`).join('')}</div>
        <label class="find">${icons.search}<input aria-label="Zoek een project" type="search" placeholder="Zoek…" value="${esc(query)}" oninput="query=this.value;renderRows()"></label>
        <button class="mode" title="${cardMode?'Lijst':'Kaarten'}" aria-label="${cardMode?'Toon lijst':'Toon kaarten'}" onclick="cardMode=!cardMode;render()">${cardMode?listIcon:icons.grid}</button>
      </div>
      <div id="projectlist" class="${cardMode?'tiles':'rows'}"></div>
    </section>
    ${agenda()}
  </div>`;
}
function agenda(){
  const now=isoDay(new Date());
  const live=new Set(projects.filter(p=>p.status!=='Afgerond').map(p=>p.id));
  const dates=allPlanning(null).filter(e=>!e.done&&live.has(e.projectId)&&(e.date>=now||e.taskId&&e.type==='Deadline')).slice(0,6);
  return `<aside class="diary"><div class="section-top"><h2>Op de planning</h2><button class="planplus" aria-label="Moment plannen" title="Moment plannen" onclick="eventForm()">＋</button></div>
    ${dates.length?dates.map(e=>`<button class="entry ${e.date<=now?'due':''}" onclick="openEvent('${e.projectId}','${e.id}')">
      <time datetime="${e.date}" aria-label="${fullDate(e.date)}"><b>${parseDay(e.date).getDate()}</b>${parseDay(e.date).toLocaleDateString('nl-NL',{month:'short'}).replace('.','')}</time>
      <span><small>${e.date<now?'Te laat · ':e.date===now?'Vandaag · ':''}${esc(e.type)}${e.time?' · '+esc(e.time):''}</small><strong>${esc(e.title)}</strong><small>${esc(e.projectName)}</small></span></button>`).join(''):
      `<button class="no-dates" onclick="eventForm()">${calendarIcon}<strong>Plan een eerste moment</strong><span>Afspraak, mijlpaal of deadline</span></button>`}
    <button class="all-dates" onclick="showPlanning()">Open kalender <span>→</span></button>
  </aside>`;
}
function progress(p){
  const done=p.tasks.filter(t=>t.done).length,total=p.tasks.length;
  if(!total)return '';
  return `<div class="meter"><progress value="${done}" max="${total}" aria-label="Taken afgerond"></progress><span>${done} van ${total} klaar</span></div>`;
}
function renderRows(){
  const list=projects.filter(p=>(filter==='Alle'||p.status===filter)&&[p.name,p.description,p.kind,p.goal,nextTask(p)?.text].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  $('#projectlist').innerHTML=list.length?list.map(p=>{
    const t=nextTask(p), closed=p.status==='Afgerond', waiting=p.status==='Wacht', active=p.status==='Actief';
    const action=closed?p.result||'Afgerond':waiting?p.waiting:t?.text||'';
    const caption=closed?'Resultaat':waiting?'Wacht op':active?'Volgende stap':'Hervatten bij';
    return `<article class="piece">
      <button class="open-piece" onclick="openProject('${p.id}')" aria-label="Open ${esc(p.name)}">
        ${mark(p.symbol)}<span class="piece-name"><strong>${esc(p.name)}</strong><span>${esc(p.description||p.goal)}</span></span>
        ${status(p.status)}<span class="go" aria-hidden="true">→</span>
      </button>
      <div class="step">
        ${action?`<div class="step-info"><span class="caption">${caption}</span><div class="task-action">${active?`<button class="tick" aria-label="Afronden: ${esc(action)}" title="Taak afronden" onclick="quickDone('${p.id}','${t.id}')"></button>`:''}<button onclick="${active?'focusStart':'openProject'}('${p.id}')">${esc(action)}</button></div></div>`:
        `<button class="add-first" onclick="quickAdd('${p.id}')">＋ ${p.tasks.length?'Volgende stap toevoegen':'Eerste stap toevoegen'}</button>`}
        ${closed?'':progress(p)}
      </div>
    </article>`;
  }).join(''):'<div class="nothing">Geen projecten gevonden. <button class="textaction" onclick="home()">Toon alles</button></div>';
}
function quickAdd(id){
  const p=projects.find(x=>x.id===id);
  modal('Volgende stap',`<form id="quick"><label class="formfield">${esc(p.name)}<input name="next" class="field" placeholder="Wat wil je doen?" maxlength="200" required></label>
    <label class="formfield">Inplannen (optioneel)<input class="field" name="day" type="date"></label><div class="dialogfoot"><button class="btn primary">Toevoegen</button></div></form>`);
  $('#quick input').focus();
  $('#quick').onsubmit=e=>{
    e.preventDefault();
    const f=new FormData(e.target),text=f.get('next').trim();
    if(!text)return;
    const id='task-'+crypto.randomUUID();
    p.tasks.push({text,id,done:false,section:'Te doen',plannedDate:f.get('day')});
    p.next=id;recordFor(p,'Taak toegevoegd: '+text);closeModal();render();
  };
}
let undoneTimer;
function quickDone(pid,tid){
  const p=projects.find(x=>x.id===pid),t=p.tasks.find(t=>t.id===tid);
  t.done=true;p.next=nextTask(p)?.id||'';const successor=p.next;
  recordFor(p,'Afgerond: '+t.text);render();
  clearTimeout(undoneTimer);
  $('#announcement').innerHTML='<div class="toast">Taak afgerond &nbsp; <button class="undo">Ongedaan maken</button></div>';
  $('.undo').onclick=()=>{
    if(!projects.includes(p)||!p.tasks.includes(t)||!t.done)return;
    t.done=false;if(p.next===successor)p.next=tid;recordFor(p,'Heropend: '+t.text);render();$('#announcement').replaceChildren();
  };
  const msg=$('.undo').parentElement;
  undoneTimer=setTimeout(()=>msg.remove(),8000);
}
