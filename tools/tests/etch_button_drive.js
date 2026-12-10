// Clicks Etch's button with the real mouse, where it sits, for tools/tests/handofftest.py: on a stand-in of Reddit's top
// bar (fixtures/reddit-header.js) a button placed outside the bar's slots shows but is covered, so the click never lands.
module.exports = async (page) => {
  for (let i = 0; i < 40 && !(await page.$('#etch-btn')); i++) await page.waitForTimeout(250);
  await page.waitForTimeout(800);
  const b = await page.$('#etch-btn'); if (!b) return { found: false };
  const box = await b.boundingBox(); if (!box) return { found: true, shown: false };
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const top = await page.evaluate(([x, y]) => { let e = document.elementFromPoint(x, y); while (e && e.shadowRoot && e.shadowRoot.elementFromPoint(x, y) && e.shadowRoot.elementFromPoint(x, y) !== e) e = e.shadowRoot.elementFromPoint(x, y); return e ? (e.id || e.tagName) : null; }, [x, y]);
  await page.mouse.click(x, y); await page.waitForTimeout(500);
  // in line with Reddit's own icons: its middle level with the chat button's
  const off = await page.evaluate(() => { const e = document.getElementById('etch-btn').getBoundingClientRect(), c = document.getElementById('header-action-item-chat-button').getBoundingClientRect();
    return Math.round(((e.top + e.height / 2) - (c.top + c.height / 2)) * 10) / 10; });
  return { found: true, shown: true, slot: await b.getAttribute('slot'), top, off, opened: await page.evaluate(() => !!document.querySelector('etch-panel')) };
};
