// Drives tools/tests/aerotest.py inside a page with Aero Bubble running (and, in one case, Prism beside it).
// window.__aeroCase says what to look at; the answer goes back as JSON.
(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const poll = async (f, ms) => { for (let t = 0; t < ms; t += 100) { const v = f(); if (v) return v; await w(100); } return f(); };
  const all = () => (typeof __all === 'function' ? __all() : [...document.querySelectorAll('*')]);
  const de = document.documentElement, C = window.__aeroCase;
  const cmd = n => { const c = (window.__cmds || []).find(x => x.n === n); if (c) c.f(); return !!c; };
  // everything Aero Bubble can leave in the page
  const traces = () => ({
    sheet: !!document.getElementById('gw-addon-sheet'), site: !!document.getElementById('aero-site'),
    addon: de.hasAttribute('data-gw-addon'), aeroSite: de.getAttribute('data-aero-site'), light: de.hasAttribute('data-aero-light'), skip: de.getAttribute('data-gw-skip'),
    vars: [...de.style].filter(v => v.startsWith('--aero')),
    layers: ['aero-scene', 'aero-scene-b', 'aero-veil', 'aero-live', 'aero-front'].filter(id => document.getElementById(id)),
    copies: all().filter(e => e.tagName === 'STYLE' && e.hasAttribute('data-gw-addon')).length,
    tags: all().filter(e => e.hasAttribute && e.hasAttribute('data-gw')).length,
  });
  const shown = () => [...document.querySelectorAll('#aero-scene,#aero-scene-b')].find(c => c.style.opacity === '1');
  const sceneInfo = () => { const c = shown(); if (!c) return null; const x = c.getContext('2d'), p = x.getImageData(c.width >> 1, c.height >> 2, 1, 1).data; return { w: c.width, h: c.height, px: [...p.slice(0, 3)] }; };
  const out = { errs: null };
  if (C === 'cycle') {
    // a restyled site: everything comes, goes with the main switch, and comes back
    out.on = traces(); out.scene = await poll(sceneInfo, 15000) || null;
    cmd('Turn Aero Bubble on/off'); await w(600); out.off = traces();
    cmd('Turn Aero Bubble on/off'); await poll(sceneInfo, 15000); out.again = traces(); out.sceneAgain = sceneInfo();
    // a new art colour recolours the scene
    const before = sceneInfo();
    de.setAttribute('data-gw-art-molten-tools', '20,210,90'); await w(300);
    out.gel = getComputedStyle(de).getPropertyValue('--aero-gel').trim();
    out.recoloured = await poll(() => { const s = sceneInfo(); return s && before && String(s.px) !== String(before.px) ? s : null; }, 15000);
    de.removeAttribute('data-gw-art-molten-tools'); await w(300);
    out.gelBack = getComputedStyle(de).getPropertyValue('--aero-gel').trim();
  } else if (C === 'elsewhere' || C === 'offsite' || C === 'skip' || C === 'night') {
    await w(1500); out.on = traces();
  } else if (C === 'prism') {
    // Prism's closed panel gets Aero's sheet through the hook
    await w(1500);
    const panel = await poll(() => all().find(e => e.getAttribute && (e.getAttribute('data-gw') || '').split(' ').includes('panel')), 4000);
    out.panel = !!panel; out.hasSheet = panel ? /--aero-gel/.test([...panel.getRootNode().querySelectorAll('style[data-gw-addon]')].map(s => s.textContent).join('')) : false;
    out.font = panel ? getComputedStyle(panel).fontFamily : null;
    cmd('Turn Aero Bubble on/off'); await w(800); out.off = traces();
  }
  out.errs = window.__errs || [];
  return out;
})()
