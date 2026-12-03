// Drives Etch's side of the Claude-tab hand-off for tools/tests/handofftest.py (shot.js --drive). ETCH_CASE says what
// happens after Sync: result (captions come back), close (the tab is closed first), signin, limit, or blocked (the tab
// never opened: run with --opentab fail or throw). Returns what the panel, storage and the opened tab show.
const path = require('path');
module.exports = async (page) => {
  const CASE = process.env.ETCH_CASE || 'result';
  const sleep = ms => page.waitForTimeout(ms);
  await page.locator('input[type=file]').first().setInputFiles(path.join(__dirname, '..', 'seeds', 'etch-clip.mp4'));
  await page.locator('textarea.who').first().waitFor({ timeout: 20000 });
  await page.locator('textarea.who').first().fill('Girl in the brown shirt: US WATCHING IN HORROR\nGirl in green: USER2\nIt\'s a dance clip from the group chat');
  await sleep(800);
  await page.locator('button', { hasText: /^1\. Sync$/ }).first().click();
  const panelText = () => page.evaluate(() => { const p = document.querySelector('etch-panel'); return p && p.shadowRoot ? p.shadowRoot.textContent : ''; });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => (window.__opened || []).length)) break; if (/couldn't be opened/.test(await panelText())) break; await sleep(250); }
  await sleep(400);
  const at = await page.evaluate(() => { const h = window.__gm.handoff; return { opened: window.__opened || [], handoff: !!h, sheets: h && h.sheets ? h.sheets.length : 0, job: h && h.job, textLen: h && h.text ? h.text.length : 0, lines: h && h.text ? ((h.text.split("The person's message, line by line:")[1] || '').match(/^\d+\. .*$/gm) || []) : [], waiting: 'waiting' in window.__gm }; });
  if (CASE === 'result') await page.evaluate(j => GM_setValue('result', { job: j, ts: Date.now(), ok: true, captions: [
    { line: 1, who: 'brown shirt', text: 'US WATCHING IN HORROR', start: 0.4, end: 2.6, box: [0.1, 0.2, 0.3, 0.7], place: 'top', status: 'ok', note: '', choices: [] },
    { line: 2, who: 'green shirt', text: 'USER2', start: 2.7, end: 5.5, box: [0.5, 0.2, 0.3, 0.7], place: 'bottom', status: 'ask', note: 'Show USER2 as a caption?', choices: [] }],
    skipped: [{ line: 3, why: 'description' }] }), at.job);
  if (CASE === 'signin') await page.evaluate(j => GM_setValue('result', { job: j, ts: Date.now(), signin: true }), at.job);
  if (CASE === 'limit') await page.evaluate(j => GM_setValue('result', { job: j, ts: Date.now(), ok: false, limit: true, error: 'You are out of free messages until 9 PM' }), at.job);
  if (CASE === 'close') await page.evaluate(() => window.__closeTab(0));
  await sleep(CASE === 'close' ? 2500 : 1200);
  let asked = null;
  if (CASE === 'result') {
    const r = () => document.querySelector('etch-panel').shadowRoot;
    const btn = label => page.evaluate(l => { const b = [...document.querySelector('etch-panel').shadowRoot.querySelectorAll('button')].find(b => b.textContent.trim() === l); if (b) b.click(); return !!b; }, label);
    asked = { card: await page.evaluate(() => [...document.querySelector('etch-panel').shadowRoot.querySelectorAll('.cap.k-ask')].map(c => c.textContent).join(' | ')),
      skipped: await page.evaluate(() => (document.querySelector('etch-panel').shadowRoot.querySelector('.skipped') || {}).textContent || '') };
    asked.render = await btn('Render'); await sleep(300);
    asked.renderErr = await page.evaluate(() => (document.querySelector('etch-panel').shadowRoot.querySelector('.err') || {}).textContent || '');
    asked.show = await btn('Show it'); await sleep(300);
    asked.after = await page.evaluate(() => ({ asks: [...document.querySelector('etch-panel').shadowRoot.querySelectorAll('.cap.k-ask')].length, statuses: window.__gm.job.captions.map(c => c.status) }));
  }
  return Object.assign(at, { asked }, await page.evaluate(() => {
    const p = document.querySelector('etch-panel'), r = p && p.shadowRoot, job = window.__gm.job;
    return { after: { handoff: 'handoff' in window.__gm, waiting: 'waiting' in window.__gm, captions: job && Array.isArray(job.captions) ? job.captions.length : 0,
      err: r && r.querySelector('.err') ? r.querySelector('.err').textContent : '', stage: r && r.querySelector('.stage') ? r.querySelector('.stage').textContent : '',
      busy: !!(r && [...r.querySelectorAll('button')].some(b => b.textContent.trim() === 'Stop')), text: r ? r.textContent : '' }, errs: window.__errs };
  }));
};
