/* Startscherm voor Projecten. Leest alleen een samenvatting uit de bestaande app. */
'use strict';
window.ProjectenStartUI = (() => {
  function create(options) {
    const dialog = document.createElement('dialog');
    dialog.id = 'projecten-start';
    dialog.className = 'projecten-start';
    dialog.setAttribute('aria-labelledby', 'projecten-start-heading');
    dialog.setAttribute('aria-describedby', 'projecten-start-intro');
    document.body.append(dialog);
    function el(tag, className, value) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (value !== undefined) node.textContent = value;
      return node;
    }
    function close() { if (dialog.open) dialog.close(); }
    function button(label, style, key, callback, first = false) {
      const node = el('button', style, label);
      node.type = 'button'; node.dataset.startAction = key;
      if (first) node.autofocus = true;
      node.addEventListener('click', () => { close(); callback?.(); });
      return node;
    }
    function draw() {
      dialog.replaceChildren();
      const summary = options.getSummary() || {};
      const project = summary.lastProject;
      const hasLast = project && typeof project.id === 'string' && typeof project.name === 'string' && project.name.trim();
      const head = el('div', 'projecten-start-head');
      const title = el('h2', '', hasLast ? 'Start met Projecten' : 'Waar wil je aan werken?');
      title.id = 'projecten-start-heading';
      head.append(title, button('Sluiten', 'projecten-start-close', 'close', null));
      dialog.append(head);
      const intro = el('p', 'projecten-start-intro', hasLast ? 'Ga verder met je project of begin iets nieuws.' : 'Breng je doel, taken en materiaal bij elkaar.');
      intro.id = 'projecten-start-intro'; dialog.append(intro);
      if (hasLast) {
        const section = el('section', 'projecten-start-section');
        section.setAttribute('aria-labelledby', 'projecten-start-verder');
        const heading = el('h3', '', 'Verder werken'); heading.id = 'projecten-start-verder';
        const box = el('div', 'projecten-start-summary');
        box.append(el('p', 'projecten-start-current', project.name));
        if (typeof summary.workspaceLabel === 'string' && summary.workspaceLabel.trim()) box.append(el('p', 'projecten-start-workspace', summary.workspaceLabel));
        section.append(heading, box, button('Open project', 'projecten-start-primary', 'continue', () => options.onContinue?.(project.id), true));
        dialog.append(section);
      }
      const section = el('section', 'projecten-start-section');
      section.setAttribute('aria-labelledby', 'projecten-start-nieuw');
      const heading = el('h3', '', hasLast ? 'Iets nieuws beginnen' : 'Begin hier'); heading.id = 'projecten-start-nieuw';
      const actions = el('div', 'projecten-start-actions');
      actions.append(button('Nieuw project of sjabloon', hasLast ? 'projecten-start-action' : 'projecten-start-primary', 'new', options.onNew, !hasLast));
      if (options.onPlanning) actions.append(button('Planning bekijken', 'projecten-start-action', 'planning', options.onPlanning));
      section.append(heading, actions);
      if (Array.isArray(summary.templates) && summary.templates.length) {
        const heading = el('h3', 'projecten-start-template-heading', 'Begin met een sjabloon');
        const templates = el('div', 'projecten-start-templates');
        for (const item of summary.templates) {
          const choice = button(item.label, 'projecten-start-template', 'template', () => options.onTemplate?.(item.id));
          choice.dataset.template = item.id;
          templates.append(choice);
        }
        section.append(heading, templates);
      }
      if (!hasLast && typeof summary.workspaceLabel === 'string' && summary.workspaceLabel.trim()) section.append(el('p', 'projecten-start-workspace projecten-start-location', summary.workspaceLabel));
      if (options.onWorkspace) section.append(button('Werkmap bekijken', 'projecten-start-workspace-button', 'workspace', options.onWorkspace));
      dialog.append(section);
    }
    function open() { if (!dialog.open) { draw(); dialog.showModal(); } }
    return {open, close};
  }
  return {create};
})();
