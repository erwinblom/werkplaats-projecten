'use strict';
(() => {
  const tabs = {style:'Werkwijze', place:'Werkplek', connections:'Koppelingen', feedback:'Feedback', updates:'Updates'};
  const introductions = {
    style: 'Kies hoe je met deze tool wilt werken.',
    place: 'Geef je werkplek een herkenbare naam, een logo en een kleur.',
    connections: 'Kies welke diensten je met deze werkplek verbindt.',
  };
  const instances = new WeakMap();
  function create(dialog, options) {
    dialog.classList.add('wp-instellingen');
    dialog.setAttribute('aria-label','Instellingen');
    const panes = new Map(Array.from(dialog.children, panel => [panel.dataset.pane, panel]));
    dialog.innerHTML = '<header class="wi-head"><div><h2>Instellingen</h2><small class="wi-maker">Werkplaats · Fast Moving Targets</small></div><button type="button" data-close>Sluiten</button></header><div class="wi-tabs" role="tablist" aria-label="Instellingen"></div><div class="wi-content"></div><div class="wi-save"><span role="status"></span><button type="button">Opslaan</button></div>';
    const el = selector => dialog.querySelector(selector);
    const buttons = new Map();
    let active = 'style';
    const prompt = document.createElement('dialog');
    prompt.className = 'wp-instellingen wi-prompt';
    prompt.setAttribute('aria-label','Onopgeslagen wijzigingen');
    prompt.innerHTML = '<h2>Onopgeslagen wijzigingen</h2><p>Wil je je wijzigingen verwerpen?</p><form method="dialog"><button value="stay" autofocus>Verder bewerken</button><button value="discard">Wijzigingen verwerpen</button></form>';
    dialog.append(prompt);
    let next;
    prompt.addEventListener('close', () => {
      const action = next;
      next = undefined;
      if (prompt.returnValue === 'discard' && action) { options.reset(active); action(); }
    });
    function leave(action) {
      if (options.busy?.(active)) return;
      if (!options.dirty(active)) { action(); return; }
      next = action;
      prompt.returnValue = 'stay';
      prompt.showModal();
    }
    function refresh() {
      const save = el('.wi-save button');
      el('.wi-save').hidden = active !== 'style' && active !== 'place';
      save.disabled = !options.dirty(active) || !!options.busy?.(active);
    }
    function select(key, focus) {
      active = key;
      for (const [id, button] of buttons) {
        const current = id === key;
        button.setAttribute('aria-selected', String(current));
        button.tabIndex = current ? 0 : -1;
        panes.get(id).hidden = !current;
      }
      el('.wi-save [role=status]').textContent = '';
      if (focus) buttons.get(key).focus();
      refresh();
      panes.get(key).dispatchEvent(new Event('paneopen'));
    }
    function addPanel(key, panel) {
      const label = tabs[key];
      if (!label || buttons.has(key)) throw Error('Onbekend of dubbel tabblad: ' + key);
      panes.set(key, panel);
      panel.dataset.pane = key;
      panel.hidden = true;
      if (key === 'updates') {
        const version = document.createElement('p');
        version.className = 'wi-version';
        version.textContent = options.name + ' · ' + options.version;
        panel.prepend(version);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.id = dialog.id+'-tab-'+key;
      button.setAttribute('role','tab');
      button.textContent = label;
      button.hidden = panel.dataset.available === 'false';
      button.tabIndex = -1;
      button.setAttribute('aria-selected','false');
      panel.id ||= dialog.id+'-pane-'+key;
      if (introductions[key]) {
        const description = document.createElement('p');
        description.className = 'wi-intro';
        description.id = panel.id + '-intro';
        description.textContent = panel.dataset.intro || introductions[key];
        panel.prepend(description);
        panel.setAttribute('aria-describedby', description.id);
      }
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby',button.id);
      panel.tabIndex = 0;
      button.setAttribute('aria-controls',panel.id);
      buttons.set(key,button);
      button.onclick = () => { if (key !== active) leave(() => select(key,true)); };
      button.onkeydown = event => {
        const keys = availableKeys(), i = keys.indexOf(key);
        const index = {ArrowRight:(i+1)%keys.length, ArrowLeft:(i+keys.length-1)%keys.length, Home:0, End:keys.length-1}[event.key];
        if (index !== undefined) { event.preventDefault(); buttons.get(keys[index]).click(); }
      };
      const following = Object.keys(tabs).slice(Object.keys(tabs).indexOf(key) + 1).find(id => buttons.has(id));
      el('.wi-tabs').insertBefore(button, buttons.get(following) || null);
      el('.wi-content').append(panel);
    }
    for (const key of Object.keys(tabs)) if (panes.has(key)) addPanel(key, panes.get(key));
    function availableKeys() {
      return Object.keys(tabs).filter(key => buttons.has(key) && !buttons.get(key).hidden);
    }
    function setAvailable(key, available) {
      const button = buttons.get(key);
      if (!button) return;
      button.hidden = !available;
      if (!available && active === key) select(availableKeys()[0], dialog.open);
    }
    el('[data-close]').onclick = () => leave(() => dialog.close());
    dialog.addEventListener('cancel',e => { if(e.target === dialog) { e.preventDefault(); leave(() => dialog.close()); } });
    el('.wi-save button').onclick = async () => {
      const status = el('.wi-save [role=status]');
      try { const result = await options.save(active); status.textContent = result === false ? '' : 'Opgeslagen.'; }
      catch (error) { status.textContent = error.message || 'Opslaan is mislukt.'; }
      refresh();
    };
    const shell = {refresh, addPanel, setAvailable, open(key = 'style') {
      if (!availableKeys().includes(key)) key = availableKeys()[0];
      if (dialog.open) { if (key !== active) leave(() => select(key,true)); return; }
      options.prepare?.();
      select(key,false);
      dialog.showModal();
      buttons.get(key).focus();
    }};
    instances.set(dialog, shell);
    return shell;
  }
  window.WerkplaatsSettings = {create, forDialog: dialog => instances.get(dialog)};
})();
