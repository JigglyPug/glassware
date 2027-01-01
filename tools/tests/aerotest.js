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
    layers: ['aero-scene', 'aero-scene-b', 'aero-veil', 'aero-live', 'aero-front', 'aero-caustics'].filter(id => document.getElementById(id)),
    copies: all().filter(e => e.tagName === 'STYLE' && e.hasAttribute('data-gw-addon')).length,
    tags: all().filter(e => e.hasAttribute && e.hasAttribute('data-gw')).length,
  });
  const shown = () => [...document.querySelectorAll('#aero-scene,#aero-scene-b')].find(c => c.style.opacity === '1');
  // the scene's size and a sample of it: a grid of 96 points, so a recolour shows wherever the wax is
  const sceneInfo = () => {
    const c = shown(); if (!c) return null; const x = c.getContext('2d'), px = [];
    for (let j = 1; j < 9; j++) for (let i = 1; i < 13; i++) { const p = x.getImageData((c.width * i / 13) | 0, (c.height * j / 9) | 0, 1, 1).data; px.push(p[0], p[1], p[2]); }
    return { w: c.width, h: c.height, px };
  };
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
  } else if (C === 'aqua' || C === 'nocaustic') {
    // Aqua's scene, and the caustic light over it and over the panels (or none of it, with the setting off)
    out.scene = await poll(sceneInfo, 15000) || null;
    await poll(() => de.style.getPropertyValue('--aero-caustic') && document.getElementById('aero-caustics'), C === 'aqua' ? 8000 : 2500);
    out.on = traces(); out.caustic = de.style.getPropertyValue('--aero-caustic').slice(0, 20); out.play = de.style.getPropertyValue('--aero-caustic-play');
    const wrap = document.getElementById('aero-caustics');
    out.wrap = wrap ? { style: wrap.dataset.style, canvases: [...wrap.children].map(c => [c.width, c.height, parseFloat(c.style.width)]) } : null;
  } else if (C === 'elsewhere' || C === 'offsite' || C === 'skip' || C === 'night') {
    await w(1500); out.on = traces(); out.glow = de.style.getPropertyValue('--aero-glow');
  } else if (C === 'prism') {
    // Prism's closed panel gets Aero's sheet through the hook
    await w(1500);
    const panel = await poll(() => all().find(e => e.getAttribute && (e.getAttribute('data-gw') || '').split(' ').includes('panel')), 4000);
    out.panel = !!panel; out.hasSheet = panel ? /--aero-gel/.test([...panel.getRootNode().querySelectorAll('style[data-gw-addon]')].map(s => s.textContent).join('')) : false;
    out.font = panel ? getComputedStyle(panel).fontFamily : null;
    // the caustic light reaches the closed panel too, on its own layer
    out.caustic = panel ? await poll(() => /url\(/.test(getComputedStyle(panel, '::after').backgroundImage) && getComputedStyle(panel, '::after').position, 6000) : null;
    cmd('Turn Aero Bubble on/off'); await w(800); out.off = traces();
  }
  out.errs = window.__errs || [];
  return out;
})()
