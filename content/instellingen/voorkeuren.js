'use strict';
window.WerkplaatsVoorkeuren = function(dialog, options) {
  const panel = dialog.querySelector('[data-pane=place]');
  const fields = document.createElement('div');
  fields.innerHTML = '<label>Naam<input name="name" maxlength="70"></label><label>Omschrijving<textarea name="description" rows="2"></textarea></label><label>Logo<input type="file" accept="image/png,image/jpeg,image/webp"></label><button type="button" hidden>Verwijder logo</button><label>Kleur<input type="color" name="color"></label>';
  panel.prepend(fields);
  let saved = {name:'', description:'', logo:'', color:'#c51d17', ...options.defaults};
  const key = 'fmt-'+options.id+'-instellingen-v1';
  try { Object.assign(saved,JSON.parse(localStorage.getItem(key))); } catch {}
  let draft, reading = false;
  function reset() {
    draft = {...saved};
    for (const control of dialog.querySelectorAll('[data-pref], [name]')) {
      const field = control.dataset.pref || control.name;
      if (!(field in draft)) continue;
      if (control.type==='checkbox') control.checked = draft[field];
      else control.value = draft[field];
    }
    fields.querySelector('[type=file]').value='';
    fields.querySelector('button').hidden=!draft.logo;
  }
  function apply() {
    options.brandName.textContent = saved.name || options.name;
    options.brand.title = saved.description;
    if (options.brand.matches('werkplaats-balk')) options.brand.style.setProperty('--wp-accent', saved.color);
    else {
      options.brand.style.borderInlineStart='4px solid '+saved.color;
      options.brand.style.paddingInlineStart='8px';
    }
    options.logo.hidden = !saved.logo && !options.defaultLogo;
    if (saved.logo || options.defaultLogo) options.logo.src = saved.logo || options.defaultLogo;
    options.apply(saved);
  }
  const shell = WerkplaatsSettings.create(dialog,{
    name:options.name, version:document.body.dataset.feedbackVersion,
    prepare:reset, reset, dirty:()=>JSON.stringify(saved)!==JSON.stringify(draft), busy:()=>reading,
    save:()=>{localStorage.setItem(key,JSON.stringify(draft)); saved={...draft}; apply();}
  });
  dialog.addEventListener('input',event=>{
    const ctrl=event.target, field=ctrl.dataset.pref || ctrl.name;
    if (field && field in saved) {draft[field]=ctrl.type==='checkbox'?ctrl.checked:ctrl.value; shell.refresh();}
  });
  const file=fields.querySelector('[type=file]'), remove=fields.querySelector('button');
  file.onchange=async()=>{
    const image=file.files[0]; if(!image)return;
    const status=dialog.querySelector('.wi-save [role=status]');
    if(!['image/png','image/jpeg','image/webp'].includes(image.type)||image.size>512*1024){status.textContent='Kies een PNG, JPEG of WebP van maximaal 512 kB.';return;}
    reading=true; shell.refresh();
    try {
      draft.logo=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(image);});
      remove.hidden=false;
    } catch {status.textContent='Het logo kon niet worden gelezen.';}
    finally {reading=false;shell.refresh();}
  };
  remove.onclick=()=>{draft.logo='';file.value='';remove.hidden=true;shell.refresh();};
  apply();
  return shell;
};
