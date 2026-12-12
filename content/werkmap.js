'use strict';
// The UI reflects the active directory handle. Never persist a display name as a connection.
window.toonWerkmap = function ({dialog, choose, file, fixed, status}) {
  const panel = dialog.querySelector('[data-pane="place"]');
  const bar = document.querySelector('werkplaats-balk');
  const folder = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M2 5a1 1 0 0 1 1-1h6l2.5 3H21a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/></svg>';
  const home = document.createElement('button');
  home.id = 'werkmap-home';
  home.type = 'button';
  home.setAttribute('aria-haspopup','dialog');
  home.innerHTML = folder+'<span>Werkmap</span><bdi></bdi>';
  const narrow = matchMedia('(max-width:660px)');
  function position() { home.slot = narrow.matches ? '' : 'context'; }
  position();
  narrow.addEventListener('change',position);
  bar.querySelector('[slot=context]').before(home);
  home.onclick = () => {
    WerkplaatsSettings.forDialog(dialog).open('place');
    dialog.scrollTop = 0;
  };
  const block = document.createElement('div');
  block.id = 'werkmap-info';
  block.innerHTML = '<div class="wm-title">'+folder+'Werkmap</div><bdi role="status"></bdi><div class="wm-note"></div>';
  if (choose) block.append(choose);
  if (status) block.append(status);
  panel.prepend(block);
  const title = block.querySelector('bdi'), note = block.querySelector('.wm-note');
  function show(name, detail) {
    const label = name || 'Geen map gekozen';
    if (title.textContent !== label) {
      title.textContent = label;
      home.querySelector('bdi').textContent = label;
      home.dataset.active = String(!!name);
      home.title = 'Werkmap · '+label+' — Open Werkplek';
      home.setAttribute('aria-label',home.title);
    }
    note.textContent = detail ?? (name ? file : 'Je werkt nu alleen in deze app.');
    if (choose && !fixed) choose.textContent = name ? 'Wissel werkmap' : 'Kies werkmap';
  }
  show(null);
  return show;
};
