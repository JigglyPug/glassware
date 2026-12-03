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
  return { found: true, shown: true, slot: await b.getAttribute('slot'), top, opened: await page.evaluate(() => !!document.querySelector('etch-panel')) };
};
