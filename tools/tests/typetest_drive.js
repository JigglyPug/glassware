// Drives one panel for tools/tests/typetest.py (shot.js --drive): on each tab (TYPING_TABS, after the one the panel opens
// on), clicks into every text field the panel shows, types, waits a moment the way a person pauses mid-sentence, then
// presses Shift and a letter. A panel that redraws while someone types throws the field away, and the Shift+letter
// after the pause lands nowhere. Returns what went wrong, field by field.
module.exports = async (page) => {
  const TABS = JSON.parse(process.env.TYPING_TABS || '[]'), out = [], seen = new Set();
  const FIELDS = 'textarea, input:not([type]), input[type=text], input[type=search], input[type=password], input[type=url], input[type=email], input[type=number], [contenteditable="true"]';
  await page.evaluate(() => {
    window.__deep = () => { let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement; return a; };
    window.__walk = () => { const o = []; const w = r => r.querySelectorAll('*').forEach(e => { o.push(e); if (e.shadowRoot) w(e.shadowRoot); }); w(document); return o; };
    window.__sig = e => e ? [e.tagName, e.getAttribute('type') || '', e.className && e.className.baseVal === undefined ? e.className : '', e.getAttribute('aria-label') || '', e.getAttribute('placeholder') || ''].join('|') : '';
  });
  const fields = sel => page.evaluate(sel => window.__fields = window.__walk().filter(e => e.matches(sel) && !e.disabled && !e.readOnly && !e.closest('header')
    && (r => r.width > 0 && r.height > 0)(e.getBoundingClientRect())).map(window.__sig), sel);
  const val = () => page.evaluate(() => { const a = window.__deep(); return { sig: window.__sig(a), value: a ? (a.isContentEditable ? a.textContent : a.value) : null }; });
  const tabLabels = () => page.evaluate(() => window.__walk().filter(e => e.tagName === 'BUTTON' && e.getAttribute('role') === 'tab' && (r => r.width > 0)(e.getBoundingClientRect()))
    .map(e => e.textContent.trim()).filter(Boolean));
  // tabs are paths: a sub-tab (Favorites' Channels, Messages...) is opened through its parent tab
  const click = label => page.evaluate(t => { const b = window.__walk().find(e => e.tagName === 'BUTTON' && e.textContent.trim() === t && (r => r.width > 0)(e.getBoundingClientRect())); if (b) b.click(); return !!b; }, label);
  const top = await tabLabels(), queue = [[]].concat((top.length ? top : TABS).map(l => [l])), done = new Set(), known = new Set(top);
  while (queue.length) {
    const path = queue.shift(), tab = path.join(' › ') || null; if (done.has(tab)) continue; done.add(tab);
    let ok = true;
    for (const l of path) { if (!(await click(l))) { ok = false; break; } await page.waitForTimeout(500); }
    if (!ok) { out.push(`${tab}: the tab button wasn't found`); continue; }
    if (path.length) for (const l of await tabLabels()) if (!known.has(l)) { known.add(l); queue.push(path.concat(l)); }   // sub-tabs that just appeared
    const sigs = await fields(FIELDS);
    for (let i = 0; i < sigs.length; i++) {
      const sig = sigs[i]; if (seen.has(sig)) continue; seen.add(sig);
      await page.evaluate(() => { const a = window.__deep(); if (a && a !== document.body && a.blur) a.blur(); }); await page.waitForTimeout(400);
      const name = `${tab || 'first tab'} · ${sig.split('|')[0].toLowerCase()} ${JSON.stringify((sig.split('|')[3] || sig.split('|')[4] || sig.split('|')[2]).split('\n')[0].slice(0, 40))}`;
      const el = await page.evaluateHandle(sig => window.__walk().find(e => window.__sig(e) === sig && (r => r.width > 0)(e.getBoundingClientRect())), sig);
      if (!el.asElement()) continue;
      try { await el.asElement().click({ timeout: 3000 }); } catch { out.push(`${name}: couldn't be clicked into`); continue; }
      const num = sig.startsWith('INPUT|number');
      if (await el.evaluate(e => e.maxLength > 0 && (e.value || '').length + 4 > e.maxLength)) { await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Backspace'); }
      await page.keyboard.type(num ? '7' : 'ab', { delay: 40 });
      const a = await val();
      if (a.sig !== sig) { out.push(`${name}: typing took the focus out of it (now in ${a.sig || 'nothing'})`); continue; }
      await page.waitForTimeout(1600);   // a pause mid-sentence
      const b = await val();
      if (b.sig !== sig) { out.push(`${name}: a pause in typing took the focus out of it`); continue; }
      if (num) continue;
      await page.keyboard.press('Shift+KeyQ'); await page.keyboard.type('z', { delay: 40 }); await page.waitForTimeout(400);
      const c = await val();
      if (c.sig !== sig || !String(c.value).includes('abQz')) out.push(`${name}: Shift and a letter after the pause went missing (the field reads ${JSON.stringify(String(c.value).slice(-12))})`);
    }
  }
  return { fields: [...seen], problems: out };
};
