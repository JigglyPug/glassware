// Drives tools/tests/hooktest.py: plays a made-up add-on against a script's open panel on its stand-in page.
// 1. No add-on: the script lists itself on <html data-gw-scripts>, and nothing is tagged or copied anywhere.
// 2. An add-on turns on (<style id="gw-addon-sheet"> + <html data-gw-addon>): the panel and its parts are tagged
//    data-gw, and the sheet reaches the panel even inside a closed shadow root (its rule shows in the computed style).
// 3. The add-on turns off: every tag and every copy of the sheet is gone.
(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const poll = async (f, ms) => { for (let t = 0; t < ms; t += 100) { const v = f(); if (v) return v; await w(100); } return f(); };
  const all = () => (typeof __all === 'function' ? __all() : [...document.querySelectorAll('*')]);
  const de = document.documentElement, slug = window.__hookSlug;
  await w(1200);
  const tags = () => all().filter(e => e.hasAttribute && e.hasAttribute('data-gw'));
  const copies = () => all().filter(e => e.tagName === 'STYLE' && e.hasAttribute('data-gw-addon'));
  const out = { listed: (de.getAttribute('data-gw-scripts') || '').split(' '), before: { tags: tags().length, copies: copies().length } };
  const sheet = document.createElement('style'); sheet.id = 'gw-addon-sheet';
  sheet.textContent = '[data-gw~=panel]{outline:3px solid rgb(1, 2, 3) !important}';
  (document.head || de).append(sheet); de.setAttribute('data-gw-addon', '1');
  const panel = await poll(() => tags().find(e => e.getAttribute('data-gw').split(' ').includes('panel')), 3000);
  await w(300);
  const kinds = {}; for (const e of tags()) for (const k of e.getAttribute('data-gw').split(' ')) kinds[k] = (kinds[k] || 0) + 1;
  out.on = { kinds, panel: !!panel, styled: panel ? getComputedStyle(panel).outlineColor : null, copies: copies().length };
  // a change to the sheet reaches the copies when the add-on bumps its attribute
  sheet.textContent = '[data-gw~=panel]{outline:3px solid rgb(4, 5, 6) !important}'; de.setAttribute('data-gw-addon', '2');
  await w(300); out.updated = panel ? getComputedStyle(panel).outlineColor : null;
  // skipped: this script stays as it is while the add-on stays on for others
  de.setAttribute('data-gw-skip', slug); await w(300); out.skipped = { tags: tags().length, copies: copies().length };
  de.removeAttribute('data-gw-skip'); await w(300);
  de.removeAttribute('data-gw-addon'); sheet.remove(); await w(400);
  out.after = { tags: tags().length, copies: copies().length, styled: panel ? getComputedStyle(panel).outlineColor : null };
  return out;
})()
