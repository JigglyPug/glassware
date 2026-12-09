// Enhanced lava's renderer (tools/lava/lava.js) on its own, in the test browser:
//   - no WebGL2, and a shader that won't build: it says it can't run (the script keeps its blobs), logging nothing
//   - a lost GPU context: it hands back to the script's blobs, then comes back when the context does
//   - a hidden tab, and stop(): it draws nothing at all
//   - every look (solid, clear, daylight, glowing rims on and off, the phone tier) draws without an error
// node tools/tests/lavatest.js   (tools/check.py runs it when the renderer changes). Prints "== lava: clean" or the issues.
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const LAVA = fs.readFileSync(path.join(__dirname, '..', 'lava', 'lava.js'), 'utf8');
const SCENE = `(t, W, H) => [{ x: W * .4, y: H * .5, r: 90, layer: 1 }, { x: W * .55, y: H * .5, r: 70, layer: 2 }, { x: W * .7, y: H * .4, r: 60, layer: 0 }, { x: W * .25, y: H * .6, r: 50, layer: 4 }]`;
// the software GPU in the test browser warns about read-backs on its own; that isn't the renderer talking
const NOISE = /GL Driver Message|GPU stall due to ReadPixels/;

async function page(b, init) {
  const p = await b.newPage({ viewport: { width: 800, height: 500 } });
  const said = [];
  p.on('console', m => { if (!NOISE.test(m.text())) said.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', e => said.push('error: ' + e));
  if (init) await p.addInitScript(init);
  await p.goto('data:text/html,<body style="margin:0;background:%23222"></body>');
  await p.addScriptTag({ content: LAVA + '\nwindow.gwLava = gwLava;' });
  return [p, said];
}

(async () => {
  const b = await chromium.launch(), bad = [];
  try {
    // no WebGL2
    { const [p, said] = await page(b, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' ? null : g.call(this, k, ...a); }; });
      if (await p.evaluate(s => gwLava({ z: 0, scene: eval(s) }).ok, SCENE)) bad.push('without WebGL2 it still said it could run');
      if (said.length) bad.push('without WebGL2 it logged: ' + said.join(' | ')); }
    // a shader that won't build
    { const [p, said] = await page(b, () => { const g = WebGL2RenderingContext.prototype.getShaderParameter; WebGL2RenderingContext.prototype.getShaderParameter = function (s, n) { return n === this.COMPILE_STATUS ? false : g.call(this, s, n); }; });
      if (await p.evaluate(s => gwLava({ z: 0, scene: eval(s) }).ok, SCENE)) bad.push('with a shader that won\'t build it still said it could run');
      if (said.length) bad.push('with a failing shader it logged: ' + said.join(' | ')); }
    // every look, then hidden, lost and stopped
    { const [p, said] = await page(b);
      const r = await p.evaluate(async s => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), ev = [], out = {};
        let look = { clear: 0, day: 0, rim: true };
        const L = gwLava({ z: 0, scene: eval(s), look: () => look, colors: () => ({ body: [230, 80, 140] }), lost: () => ev.push('lost'), back: () => ev.push('back') });
        if (!L.ok) return { ok: false };
        document.body.append(L.el);
        const gl = L.el.getContext('webgl2'); let draws = 0; const d = gl.drawArrays.bind(gl); gl.drawArrays = (...a) => { draws++; return d(...a); };
        const errs = [];
        for (const lk of [{ clear: 0, day: 0, rim: true }, { clear: 1, day: 0, rim: true }, { clear: 0, day: 1, rim: false }, { clear: 1, day: 1, rim: false }]) {
          look = lk; L.still(); const e = gl.getError(); if (e) errs.push(JSON.stringify(lk) + ' gl error ' + e);
        }
        // something was drawn: the middle of the wax isn't clear
        const px = new Uint8Array(4); gl.readPixels(Math.round(L.el.width * .4), Math.round(L.el.height * .5), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        out.drawn = px[3] > 0;
        L.start(); await wait(500); out.running = draws > 0;
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'));
        await wait(100); let k = draws; await wait(600); out.hidden = draws - k;
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'));
        await wait(400); out.resumed = draws > k;
        const lose = gl.getExtension('WEBGL_lose_context'); lose.loseContext(); await wait(300); k = draws; await wait(400); out.lost = draws - k;
        lose.restoreContext(); await wait(700); out.restored = draws > k;
        L.stop(); k = draws; await wait(400); out.stopped = draws - k;
        L.destroy(); out.removed = !L.el.isConnected;
        out.events = ev.join(','); out.errs = errs; return out;
      }, SCENE);
      if (!r.ok && r.ok !== undefined) bad.push('it would not run in the test browser');
      else {
        if (r.errs.length) bad.push('drawing a look gave a GL error: ' + r.errs.join('; '));
        if (!r.drawn) bad.push('nothing was drawn where the wax is');
        if (!r.running) bad.push('started, it drew nothing');
        if (r.hidden) bad.push(`it drew ${r.hidden} times while the tab was hidden`);
        if (!r.resumed) bad.push('it did not pick up again when the tab came back');
        if (r.lost) bad.push(`it drew ${r.lost} times with the GPU context lost`);
        if (r.events !== 'lost,back') bad.push(`the script was told "${r.events}" instead of "lost,back"`);
        if (!r.restored) bad.push('it did not draw again once the context came back');
        if (r.stopped) bad.push(`it drew ${r.stopped} times after stop()`);
        if (!r.removed) bad.push('destroy() left the canvas in the page');
      }
      if (said.length) bad.push('it logged: ' + said.join(' | ')); }
    // under an opaque bar fixed or sticky across the top (Reddit's, YouTube's), the wax still reaches the bottom of the
    // window: the browser used to cull that bar's height off the bottom of the canvas
    for (const kind of ['sticky', 'fixed']) {
      const p = await b.newPage({ viewport: { width: 400, height: 600 } });
      await p.goto(`data:text/html,<body style="margin:0;background:%23333"><header style="position:${kind};top:0;width:100%;z-index:5;height:56px;background:%230f0f0f"></header><div style="height:3000px"></div></body>`);
      await p.addScriptTag({ content: LAVA + '\nwindow.gwLava = gwLava;' });
      const ok = await p.evaluate(() => {
        // a column of wax down the middle, from under the bar to past the bottom
        const L = gwLava({ z: -49, light: true, colors: () => ({ body: [255, 120, 70] }), look: () => ({ clear: 0, day: 0, rim: false }),
          scene: (t, W, H) => Array.from({ length: 40 }, (_, i) => ({ x: W / 2, y: i * H / 36, r: 30, layer: 1 })) });
        if (!L.ok) return false; document.body.append(L.el); L.still(); return true;
      });
      await p.waitForTimeout(250);
      const png = await p.screenshot();   // the whole window: a clipped capture is drawn differently and hides the fault
      const bright = await p.evaluate(async b64 => {
        const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const d = x.getImageData(195, 592, 10, 8).data;   // the bottom rows, in the middle
        let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, d[i]); return m;
      }, png.toString('base64'));
      if (!ok || typeof bright !== 'number') bad.push(`the ${kind} bar case could not read the window`);
      else if (bright < 120) bad.push(`under an opaque ${kind} bar the wax stops short of the bottom of the window`);
      await p.close();
    }
    // the phone tier: one sharp layer, no blur chain, still draws
    { const [p, said] = await page(b);
      const ok = await p.evaluate(s => { const L = gwLava({ z: 0, light: true, scene: eval(s) }); if (!L.ok) return false; document.body.append(L.el); L.still(); return !L.el.getContext('webgl2').getError(); }, SCENE);
      if (!ok) bad.push('the phone tier did not draw cleanly');
      if (said.length) bad.push('the phone tier logged: ' + said.join(' | ')); }
  } finally { await b.close(); }
  console.log(bad.length ? '== lava: ' + bad.length + ' issue(s)\n' + bad.map(x => '   ' + x).join('\n') : '== lava: clean (no WebGL2, a failing shader, a lost context, a hidden tab, stop, every look, an opaque bar across the top, the phone tier)');
  process.exit(bad.length ? 1 : 0);
})();
