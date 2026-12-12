/* MIT · Erwin Blom / Fast Moving Targets */
(function(root){
'use strict';
function validate(value){
 if(!value||value.format!=='fmt-projecten'||value.version!==1||!Array.isArray(value.projects)||value.projects.length>10000)throw Error('Dit is geen geldige Projecten-reservekopie (versie 1).');
 const text=(x,max=100000)=>typeof x==='string'&&x.length<=max;
 const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(x);
 const date=x=>!x||(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x+'T12:00:00'))&&new Date(x+'T12:00:00').toISOString().slice(0,10)===x);
 const unique=xs=>new Set(xs).size===xs.length;
 const check=(ok,message)=>{if(!ok)throw Error('Reservekopie niet ingelezen: '+message);};
 check(unique(value.projects.map(p=>p.id)),'dubbele projectnummers.');
 for(const p of value.projects){
  check(id(p.id)&&text(p.name,100)&&p.name.trim()&&['Actief','Wacht','Geparkeerd','Afgerond'].includes(p.status),'ongeldig project.');
  for(const k of ['kind','description','goal','summary','waiting','date'])check(text(p[k]),'ontbrekend projectveld '+k+'.');
  if(p.result!==undefined)check(text(p.result),'ongeldig resultaat.');
  for(const k of ['tasks','materials','decisions','activity','events'])check(Array.isArray(p[k])&&p[k].length<50000,'ongeldige lijst '+k+'.');
  for(const k of ['tasks','materials','events'])check(unique(p[k].map(x=>x.id)),'dubbele nummers in '+k+'.');
  for(const t of p.tasks){check(id(t.id)&&text(t.text,200)&&typeof t.done==='boolean'&&text(t.section||'')&&text(t.detail||'')&&date(t.plannedDate)&&date(t.deadline),'ongeldige taak.');check(!t.material||p.materials.some(m=>m.id===t.material),'ontbrekend taakmateriaal.');check(!t.plannedDate||!t.deadline||t.plannedDate<=t.deadline,'taak gepland na deadline.');}
  check(!p.next||p.tasks.some(t=>t.id===p.next),'ontbrekende volgende taak.');
  for(const m of p.materials){check(id(m.id)&&text(m.title,200)&&['Notitie','Document','Link','Bestand'].includes(m.type)&&text(m.body),'ongeldig materiaal.');if(m.type==='Link')check(/^https?:\/\/[^\s]+$/i.test(m.body),'ongeldige link.');if(m.type==='Bestand')check(text(m.filename,255)&&typeof m.data==='string'&&m.data.length<=28000000&&/^data:application\/octet-stream;base64,[A-Za-z0-9+/]*={0,2}$/.test(m.data),'ongeldige bijlage.');}
  for(const d of p.decisions)check(text(d.title,200)&&text(d.why)&&text(d.date),'ongeldig besluit.');
  for(const e of p.events)check(id(e.id)&&text(e.title,200)&&date(e.date)&&e.date&&['Mijlpaal','Afspraak','Deadline'].includes(e.type)&&text(e.note||'')&&(!e.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time)),'ongeldig moment.');
  for(const a of p.activity)check(Array.isArray(a)&&a.length===2&&a.every(x=>text(x)),'ongeldig activiteitenlog.');
 }
 const prefs=value.preferences||{};check(text(prefs.name||'',100)&&text(prefs.description||'',500)&&(!prefs.color||/^#[0-9a-f]{6}$/i.test(prefs.color)),'ongeldige werkplek.');
 check(!prefs.logo||(text(prefs.logo,2000000)&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]*={0,2}$/.test(prefs.logo)),'ongeldig logo.');
 if(value.trash!==undefined){check(Array.isArray(value.trash)&&value.trash.length<=1000,'ongeldige prullenbak.');for(const entry of value.trash){check(entry&&text(entry.deletedAt),'ongeldige verwijderdatum.');validate({format:'fmt-projecten',version:1,projects:[entry.project],preferences:{}});}}
 return value;
}
const api={validate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProjectenSchema=api;
})(typeof window==='undefined'?globalThis:window);
