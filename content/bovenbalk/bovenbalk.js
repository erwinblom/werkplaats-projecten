(() => {
  if (customElements.get('werkplaats-balk')) return;
  const svg = paths => `<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  const settingsIcon = svg('<path d="m9.5 3-.6 2.2-1.6.9-2.2-.6-2.5 4.3 1.6 1.6v1.8l-1.6 1.6 2.5 4.3 2.2-.6 1.6.9.6 2.2h5l.6-2.2 1.6-.9 2.2.6 2.5-4.3-1.6-1.6v-1.8l1.6-1.6-2.5-4.3-2.2.6-1.6-.9-.6-2.2z"/><circle cx="12" cy="12" r="3"/>');
  const expandIcon = svg('<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>');
  const restoreIcon = svg('<path d="M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5"/>');
  const template = document.createElement('template');
  template.innerHTML = `
    <style>
      :host { display:block; flex:none; min-width:0; color:#111; background:white;
        --wp-bar-height:44px; --wp-control-size:32px; }
      .bar { box-sizing:border-box; display:flex; align-items:center; gap:8px; height:var(--wp-bar-height);
        padding:0 20px; border-bottom:1px solid #171717; background:#fff; color:#111;
        font:normal 16px/1.2 Arial,Helvetica,sans-serif; text-transform:none; letter-spacing:normal; }
      .identity { display:flex; flex:1; min-width:0; align-items:center; gap:8px; padding-left:10px;
        border-left:4px solid var(--wp-accent,var(--workspace-accent,#c51d17)); height:26px; }
      ::slotted([slot="icon"]) { flex:none; width:24px; height:24px; object-fit:contain; }
      ::slotted([slot="name"]) { overflow:hidden; min-width:0; white-space:nowrap; text-overflow:ellipsis;
        font:700 20px/1.2 Arial,Helvetica,sans-serif; color:#111; letter-spacing:normal; text-transform:none; }
      .controls { display:flex; flex:none; align-items:center; gap:4px; }
      ::slotted([slot="context"]) { flex:none; }
      slot[name="settings"] { display:none; }
      button { appearance:none; box-sizing:border-box; display:inline-flex; align-items:center; justify-content:center;
        width:var(--wp-control-size); height:var(--wp-control-size); padding:6px; margin:0; background:transparent;
        color:#555; border:0; border-radius:0; cursor:pointer; }
      button:hover { background:#eee; color:#111; }
      button:focus-visible { outline:2px solid var(--wp-accent,#c51d17); outline-offset:2px; }
      button[hidden] { display:none; }
      svg { display:block; width:20px; height:20px; }
      @media(max-width:600px) {
        .bar { padding:0 10px; gap:4px; }
        .identity { gap:5px; padding-left:6px; }
        ::slotted([slot="icon"]) { width:21px; height:21px; }
        ::slotted([slot="name"]) { font-size:18px; }
      }
    </style>
    <div class="bar" part="bar">
      <div class="identity"><slot name="icon"></slot><slot name="name"></slot></div>
      <div class="controls" role="group" aria-label="Werkruimte en instellingen">
        <slot name="context"></slot>
        <button type="button" data-window hidden title="Venster vergroten" aria-label="Venster vergroten">${expandIcon}</button>
        <button type="button" data-settings hidden title="Instellingen" aria-label="Instellingen">${settingsIcon}</button>
        <slot name="settings"></slot>
      </div>
    </div><slot></slot>`;
  customElements.define('werkplaats-balk', class extends HTMLElement {
    constructor() {
      super();
      const root=this.attachShadow({ mode:'open' }); root.append(template.content.cloneNode(true));
      const settings=root.querySelector('[data-settings]');
      root.querySelector('slot[name="settings"]').addEventListener('slotchange', () => {
        settings.hidden=!this.querySelector('[slot="settings"]');
      });
      settings.addEventListener('click',()=>this.querySelector('[slot="settings"]')?.click());
      const win=root.querySelector('[data-window]');
      this.refreshWindow=state => {const expanded=!!state.maximized;win.innerHTML=expanded?restoreIcon:expandIcon;
        win.title=expanded?'Vorige venstergrootte':'Venster vergroten';win.setAttribute('aria-label',win.title);};
      win.addEventListener('click',async()=>{try{this.refreshWindow(await window.WerkplaatsWindow.toggleMaximize());}catch{}});
    }
    connectedCallback() {
      if(!window.WerkplaatsWindow)return;
      this.shadowRoot.querySelector('[data-window]').hidden=false;
      void window.WerkplaatsWindow.state().then(this.refreshWindow).catch(()=>{});
      this.stopWindow=window.WerkplaatsWindow.onMaximizedChanged(this.refreshWindow);
    }
    disconnectedCallback() {this.stopWindow?.();}
  });
})();
