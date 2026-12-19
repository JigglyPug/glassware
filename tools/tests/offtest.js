// Drives tools/tests/offtest.py on the made-up pages of tools/tests/fixtures/offpage.js (never real data), with
// Enhanced lava on. Then the way
// people use the switches: the script's master switch off, back on, and the lava's own switch off (where the script has
// one). After each step it lists what still shows: lava layers that can be seen, the wax, and whether the media moved
// (a layer left in the page without its styles takes up room and pushes the page down).
(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const poll = async (f, ms) => { for (let t = 0; t < ms; t += 100) { const v = f(); if (v) return v; await w(100); } return f(); };
  const site = location.hostname;
  const cmd = n => { const c = (window.__cmds || []).find(x => x.n === n); if (!c) return false; c.f(); return true; };
  // the page and its media are built before the script starts (tools/tests/fixtures/offpage.js), as on the real sites
  const media = document.getElementById('gw-media');
  if (!media) return { error: 'the made-up page has no media' };
  const shown = el => {
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false; }
    return true;
  };
  const LAYERS = 'canvas, div.lava-blobs, div.molten-art, div.molten-blobs, div.mfd-art, div.mfd-blobs';
  const anchor = () => { const r = media.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; };
  const state = () => {
    const layers = [...document.querySelectorAll(LAYERS)].filter(e => !e.closest('[id*="panel"],[class*="panel"]') && shown(e));
    return {
      layers: layers.map(e => e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).trim().split(/\s+/).join('.') : '') + (/^(fixed|absolute)$/.test(getComputedStyle(e).position) ? '' : ' (in the page, ' + getComputedStyle(e).position + ')')),
      wax: document.documentElement.hasAttribute('data-molten-gl') || layers.some(e => e.tagName === 'CANVAS' && !e.className && !e.closest('div.molten-art, div.mfd-art')),
      at: anchor(),
    };
  };
  const centred = () => document.querySelector('canvas.lava-centre.on, canvas.lava-video.on, div.molten-art.on.centred, div.mfd-art.on.centred');
  const before = anchor();
  const out = { ready: !!(await poll(centred, 20000)) };
  await w(800);
  out.on = state(); out.before = before;
  const names = (window.__cmds || []).map(c => c.n), master = names.find(n => /^Turn Molten[\w ]* on\/off$/.test(n));
  if (!master) return Object.assign(out, { error: 'no master switch in the menu: ' + names.join(', ') });
  cmd(master); await w(1500); out.off = state();
  cmd(master); out.backOn = !!(await poll(centred, 6000)); await w(800); out.on2 = state();
  if (names.includes('Turn lava on/off')) { cmd('Turn lava on/off'); await w(1500); out.lavaOff = state(); cmd('Turn lava on/off'); }
  return out;
})()
