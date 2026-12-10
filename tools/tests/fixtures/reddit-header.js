// A stand-in for Reddit's top bar, loaded with shot.js --init by tools/tests/handofftest.py (Etch's button case, alone
// and next to Molten for Reddit's button with #molten in the address). Like
// Reddit's, the bar is a custom element whose items are placed through named slots: the right-hand actions sit in
// slot="actions", and anything without a slot lands in the middle, under the search area (a layer that covers it, the
// way Reddit's search covers what's beneath it). A button placed without its slot shows but can't be clicked.
(() => {
  if (!/reddit\.com$/.test(location.hostname)) return;
  customElements.define('reddit-header-large', class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).innerHTML = `<style>:host{position:fixed;top:0;left:0;right:0;height:56px;display:block;background:#1a1a1b;z-index:10}
        .bar{display:flex;align-items:center;height:100%;padding:0 12px;gap:8px}.mid{position:relative;flex:1;height:100%;display:flex;align-items:center}
        .search{position:absolute;inset:0;background:transparent;z-index:2}.right{display:flex;align-items:center;gap:4px}</style>
        <div class="bar"><span style="color:#fff">reddit</span><div class="mid"><slot></slot><div class="search" id="search"></div></div><div class="right"><slot name="actions"></slot></div></div>`;
    }
  });
  const build = () => {
    const hd = document.createElement('reddit-header-large');
    const wrap = document.createElement('header'); wrap.append(hd);
    for (const [id, label] of [['header-action-item-chat-button', 'Open chat'], ['notifications-inbox-button', 'Open inbox']]) {
      const s = document.createElement('span'); s.setAttribute('slot', 'actions'); s.style.display = 'inline-flex';
      const a = document.createElement('a'); a.id = id; a.href = '#'; a.setAttribute('aria-label', label); a.textContent = label === 'Open chat' ? '💬' : '🔔';
      a.style.cssText = 'display:inline-flex;width:40px;height:40px;align-items:center;justify-content:center;color:#fff;text-decoration:none';
      s.append(a); hd.append(s);
    }
    document.body.prepend(wrap);
    // with #molten in the address: a stand-in for Molten for Reddit's button, which (like the real one) keeps itself just
    // before the chat button whenever the bar changes. Two buttons that both want that spot leapfrog for ever, and a
    // button that moves under the mouse never gets its click
    if (/molten/.test(location.hash)) {
      const m = document.createElement('button'); m.id = 'ytt-toggle'; m.textContent = '●';
      m.style.cssText = 'width:40px;height:40px;border:0;border-radius:50%;background:transparent;color:#ff4500';
      const chat = hd.querySelector('#header-action-item-chat-button').parentElement;
      const keep = () => { if (m.nextElementSibling !== chat) { m.setAttribute('slot', 'actions'); hd.insertBefore(m, chat); } };
      keep(); new MutationObserver(keep).observe(hd, { childList: true });
    }
  };
  if (document.body) build(); else addEventListener('DOMContentLoaded', build, { once: true });
})();
