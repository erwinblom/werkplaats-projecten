'use strict';
(() => {
  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }
  function button(label, action) {
    const node = element('button', label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  async function screenshot(file) {
    if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 20000000) throw Error('Kies een PNG, JPEG of WebP tot 20 MB.');
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = element('canvas');
      const ctx = canvas.getContext('2d');
      for (const width of [1600,1200,960,720,480]) {
        const ratio = Math.min(1, width / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.max(1,Math.round(bitmap.width * ratio));
        canvas.height = Math.max(1,Math.round(bitmap.height * ratio));
        ctx.fillStyle = 'white';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
        const image = canvas.toDataURL('image/jpeg',0.8);
        if (image.length <= 54000) return image;
      }
      throw Error('Kies een kleinere uitsnede van je scherm.');
    } finally { bitmap.close(); }
  }
  function feedback(root, {name, request, onAuthOpen}) {
    root.classList.add('wi-feedback');
    root.innerHTML = `<div class="wi-actions"><button type="button" data-write>Nieuwe melding</button><button type="button" data-list>Mijn meldingen</button></div>
      <details data-login><summary>GitHub-aanmelding</summary><div data-auth></div></details>
      <form data-form><fieldset><legend class="wi-sr">Soort feedback</legend><div class="wi-kinds">
      <label><input type="radio" name="feedback-kind" value="Bug" checked> Meld een probleem</label>
      <label><input type="radio" name="feedback-kind" value="Request"> Stel een verbetering voor</label></div>
      <label data-question>Wat probeerde je te doen en wat gebeurde er?</label><textarea rows="5" required maxlength="4000" data-text></textarea>
      <label>Schermafbeelding toevoegen (optioneel)<input type="file" accept="image/png,image/jpeg,image/webp" data-image></label>
      <div data-preview></div><p>Je melding en de schermafbeelding die je kiest, gaan naar de privé-repository van deze tool.</p>
      <button type="submit" data-send>Verstuur melding</button></fieldset></form>
      <p data-status role="status"></p><p data-error role="alert"></p><div data-results hidden></div>`;
    const get = key => root.querySelector('[data-'+key+']');
    const form = get('form'), field = get('text'), results = get('results'), send = get('send');
    field.id = 'feedback-text-'+crypto.randomUUID();
    get('question').htmlFor = field.id;
    let id = crypto.randomUUID(), image = '', locked = false;
    function valid() { send.disabled = locked || !field.value.trim(); }
    function select(list) {
      get('write').setAttribute('aria-pressed',String(!list));
      get('list').setAttribute('aria-pressed',String(list));
      form.hidden = list;
      results.hidden = !list;
    }
    function clearStatus() { get('status').textContent = ''; get('error').textContent = ''; }
    async function run(action) {
      if (locked) return;
      clearStatus();
      locked = true;
      get('status').textContent = 'Even geduld…';
      get('write').disabled = get('list').disabled = form.elements[0].disabled = true;
      results.inert = true;
      try { await action(); }
      catch (error) {
        get('error').textContent = error.message || 'Probeer het opnieuw.';
        if (error.access) get('login').open = true;
      } finally {
        if (get('status').textContent === 'Even geduld…') get('status').textContent = '';
        locked = get('write').disabled = get('list').disabled = form.elements[0].disabled = results.inert = false;
        valid();
      }
    }
    let tickets = [];
    function render() {
      results.replaceChildren();
      if (!tickets.length) results.textContent = 'Je hebt nog geen meldingen.';
      for (const ticket of tickets) {
        const article = element('article'), actions = element('div');
        article.append(element('strong','#'+ticket.number+' · '+ticket.title),element('p',ticket.status+(ticket.version?' · '+name+' '+ticket.version:'')));
        if (ticket.image) {
          const details = element('details'), img = element('img');
          img.src = ticket.image; img.alt = 'Meegestuurde schermafbeelding';
          details.append(element('summary','Schermafbeelding'),img); article.append(details);
        }
        const cancel = () => button('Annuleren',render);
        if (ticket.text) actions.append(button('Aanpassen',() => {
          const editor = element('form'), label = element('label','Melding aanpassen'), text = element('textarea');
          text.value = ticket.text; text.required = true; text.maxLength = 4000; text.rows = 5;
          label.append(text); editor.append(label,element('button','Bewaren'),cancel()); actions.replaceChildren(editor); text.focus();
          editor.onsubmit = ev => {ev.preventDefault(); if(text.value.trim()) run(async () => {
            Object.assign(ticket,await request('PATCH',{number:ticket.number,text:text.value.trim()})); render(); get('status').textContent='Melding aangepast.';
          });};
        }));
        actions.append(button('Verwijderen',() => actions.replaceChildren(
          element('p','Deze melding wordt definitief uit GitHub verwijderd.'),
          button('Verwijderen bevestigen',() => run(async () => {
            await request('DELETE',{number:ticket.number}); tickets=tickets.filter(t=>t.number!==ticket.number); render(); get('status').textContent='Melding verwijderd.';
          })),cancel()
        )));
        article.append(actions); results.append(article);
      }
    }
    get('login').ontoggle = () => {if(get('login').open) onAuthOpen?.();};
    get('write').onclick = () => {clearStatus();select(false);};
    get('list').onclick = () => run(async () => {select(true);results.replaceChildren();tickets=(await request('GET')).tickets;render();});
    form.oninput = () => {id=crypto.randomUUID();valid();};
    form.onchange = () => {get('question').textContent = form.elements['feedback-kind'].value==='Bug'?'Wat probeerde je te doen en wat gebeurde er?':'Wat zou je hier willen kunnen doen?';};
    get('image').onchange = ev => {
      const file = ev.target.files[0]; ev.target.value='';
      if(file) run(async () => {
        image=await screenshot(file);id=crypto.randomUUID();const img=element('img');img.src=image;img.alt='Schermafbeelding die je meestuurt';
        get('preview').replaceChildren(img,button('Verwijderen',() => {image='';id=crypto.randomUUID();get('preview').replaceChildren();}));
      });
    };
    form.onsubmit = ev => {ev.preventDefault(); if(field.value.trim()) run(async () => {
      const sent=await request('POST',{id,kind:form.elements['feedback-kind'].value,text:field.value.trim(),...(image?{image}:{})});
      image='';get('preview').replaceChildren();field.value='';id=crypto.randomUUID();tickets=[sent];select(true);render();
      try { const all=(await request('GET')).tickets; tickets=all.some(t=>t.number===sent.number)?all:[sent,...all];render(); } catch {}
      get('status').textContent='Melding #'+sent.number+' is ontvangen.';
    });};
    select(false); valid();
    return get('auth');
  }
  function updates(root, {name, request, downloaded, onAccess}) {
    const check = button('Controleer op updates',()=>run()), status=element('p'), access=element('div');
    let version='';
    const download=button('Download',()=>run(version));
    status.setAttribute('role','status');download.hidden=true;
    root.append(check,status,download,access);
    async function run(target) {
      if(check.disabled) return;
      check.disabled=download.disabled=true;
      status.textContent=target?'Update voorbereiden…':'Controleren…';
      if(target){version=target;download.textContent='Probeer update opnieuw';}
      download.hidden=!target; access.hidden=true;
      try {
        const result=await request(target);
        if(result.state==='available') {
          version=result.version;status.textContent=name+' '+version+' is beschikbaar.';download.textContent='Installeer '+name+' '+version;download.hidden=false;
        } else if(result.state==='current') status.textContent='Je gebruikt de nieuwste versie van '+name+'.';
        else if(result.state==='installing') {download.hidden=false;download.textContent='Update installeren';status.textContent='De update is klaar. Bewaar je werk; de app sluit en opent opnieuw.';}
        else if(result.state==='downloaded') {download.hidden=true;status.textContent=result.name+' staat in Downloads. '+downloaded;}
        else if(result.state==='access') {status.textContent='Gebruik een GitHub-account met toegang tot de privé-uitgaven van '+name+' en controleer opnieuw.';access.hidden=false;onAccess?.(access);}
        else throw Error(result.error||'Onbekend antwoord.');
      } catch(error) {status.textContent=error.message||'Controleer je verbinding en probeer het opnieuw.';}
      finally {check.disabled=download.disabled=false;}
    }
    access.installUpdate=target=>{version=target;return run(target)};
    return access;
  }
  function github(root, action) {
    const status=element('p');status.setAttribute('role','status');
    let current, busy=false;
    const connect=button('Verbind GitHub',()=> {
      const connected=current?.state==='signed-in';
      if (!connected || confirm('GitHub voor deze tool ontkoppelen?')) void invoke(connected?'disconnect':'start');
    });
    const cancel=button('Annuleer aanmelden',()=>void invoke('cancel'));
    async function invoke(command) {
      if(busy) return;
      busy=true;draw(current);
      try { await action(command); }
      catch(error) { status.textContent=error.message||'Aanmelden is niet beschikbaar.'; }
      finally { busy=false;connect.disabled=busy||['loading','starting','signing-in'].includes(current?.state);cancel.disabled=busy; }
    }
    function draw(view={state:'loading'}) {
      current=view;
      const waiting=['starting','signing-in'].includes(view.state);
      const connected=view.state==='signed-in';
      connect.hidden=view.state==='hidden'||(connected&&view.managed===false);
      connect.disabled=busy||waiting||view.state==='loading';
      connect.textContent=connected?'GitHub ontkoppelen':'Verbind GitHub';
      cancel.hidden=!waiting; cancel.disabled=busy;
      status.textContent=view.message||(connected?'GitHub is verbonden voor deze tool.':
        waiting?'Aanmelden voorbereiden…':view.state==='loading'?'Aanmelding controleren…':
        view.state==='hidden'?'Alleen de beheerder kan deze aanmelding wijzigen.':'Verbind je GitHub-account om privéfeedback te gebruiken.');
      if(view.state==='signing-in') {
        const link=element('a','Open GitHub');link.href='https://github.com/login/device';link.target='_blank';link.rel='noopener noreferrer';
        status.replaceChildren('Vul deze code in op GitHub: '+view.code+' ',link);
      }
    }
    root.append(connect,cancel,status);draw();return draw;
  }
  window.WerkplaatsPanels = {feedback,updates,github};
})();
