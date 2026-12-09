// Drives Etch's real panel in the test browser (shot.js --drive) and saves the frames the trailer needs.
// tools/trailer/build.py runs it; it reads ETCH_SCRIPT (the userscript), ETCH_SEED (the demo data, its job's
// size set to the clip's), ETCH_CLIP (the clip), ETCH_OUT and ETCH_MODE:
//   room   the panel alone on a transparent page, 400 css px wide, cut at 602 px tall: Create for 2 s, a click on
//          Captions, a click on Play, then at frame 200 a click on the timeline at 7.3 s (the dancer in green)
//   close  a Discord stand-in page, 1190 x 700 (the monitor's shape): the clip in the chat with captions drawn by
//          Etch's own drawCaptions (copied out of the script), the panel's Captions tab in step, 4.6 s to 13.8 s
// Frames go to ETCH_OUT as f_###.png (277 of them), the room's with events.json (where the clicks were, in panel
// css pixels). Playback is faked by seeking each frame, so every frame is exact; the Play button says Pause.
const fs = require('fs'), path = require('path');
const OUT = process.env.ETCH_OUT, MODE = process.env.ETCH_MODE, CLIP = process.env.ETCH_CLIP;
const SRC = fs.readFileSync(process.env.ETCH_SCRIPT, 'utf8');
const N = 277;

function captionCode() {
    // Etch's own caption drawing, copied out of the script so the chat's copy looks exactly like an export
    const a = SRC.indexOf('    const FONT'), s = SRC.indexOf('function drawCaptions', a);
    let i = SRC.indexOf('{', s), depth = 0;
    for (; i < SRC.length; i++) { if (SRC[i] === '{') depth++; else if (SRC[i] === '}' && --depth === 0) break; }
    const sizes = SRC.match(/const SIZES = [^;]+;/)[0], clamp = SRC.match(/const clamp = [^;]+;/)[0];
    return sizes + '\n' + clamp + '\n' + SRC.slice(a, i + 1) + '\nwindow.__drawCaptions = drawCaptions;';
}

module.exports = async (page) => {
    fs.mkdirSync(OUT, { recursive: true });
    const q = sel => page.evaluate(sel => { const e = __all().find(x => x.matches && x.matches(sel) && x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
    const byText = (t, tag = 'button') => page.evaluate(([t, tag]) => { const e = __all().find(x => x.tagName === tag.toUpperCase() && x.textContent.trim() === t && x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, [t, tag]);
    const seekPanel = (t, playing) => page.evaluate(async ([t, playing]) => {
        const v = __all().find(x => x.matches && x.matches('video.pv')); if (!v) return 'no video';
        if (Math.abs(v.currentTime - t) > 1e-3) { const p = new Promise(r => v.addEventListener('seeked', r, { once: true })); v.currentTime = t; await p; }
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const b = __all().find(x => x.matches && x.matches('button.go')); if (b) b.textContent = playing ? 'Pause' : 'Play';
        return 'ok';
    }, [t, playing]);
    const waitVideo = () => page.waitForFunction(() => { const v = __all().find(x => x.matches && x.matches('video.pv')); return v && v.readyState >= 2; }, null, { timeout: 15000 });
    const events = [];
    const tab = await byText('Create'); if (!tab) throw new Error('no Create tab: the panel did not open');

    if (MODE === 'room') {
        await page.evaluate(() => {
            for (const s of ['header', 'main']) { const e = document.querySelector(s); if (e) e.style.visibility = 'hidden'; }
            document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent';
        });
        await page.mouse.move(5, 5);
        const P = await page.evaluate(() => __panelRect());
        const H = 602;
        const shot = async f => page.screenshot({ path: path.join(OUT, `f_${String(f).padStart(3, '0')}.png`), clip: { x: P.x, y: P.y, width: P.w, height: H }, omitBackground: true });
        const local = r => ({ x: r.x + r.w / 2 - P.x, y: r.y + r.h / 2 - P.y });
        let f = 0, last = null;
        const hold = async until => { for (; f < until; f++) { if (last) fs.copyFileSync(last, path.join(OUT, `f_${String(f).padStart(3, '0')}.png`)); else { await shot(f); last = path.join(OUT, `f_${String(f).padStart(3, '0')}.png`); } } };
        const fresh = async () => { await shot(f); last = path.join(OUT, `f_${String(f).padStart(3, '0')}.png`); f++; };
        await fresh(); await hold(58);
        const cap = await byText('Captions'); const cp = local(cap);
        await page.mouse.move(cap.x + cap.w / 2, cap.y + cap.h / 2); await page.waitForTimeout(250);
        await fresh(); await hold(64);
        await page.mouse.down(); await page.mouse.up(); events.push({ f: 64, ...cp });
        await waitVideo(); await page.waitForTimeout(400);
        await seekPanel(1.2, false); await page.mouse.move(P.x + 200, P.y + 330); await page.waitForTimeout(250);
        await fresh(); await hold(96);
        const go = await q('button.go'); const gp = local(go);
        await page.mouse.move(go.x + go.w / 2, go.y + go.h / 2); await page.waitForTimeout(250);
        await fresh(); await hold(102);
        events.push({ f: 102, ...gp });
        for (; f < 200; ) { await seekPanel(1.2 + (f - 102) / 30, true); await fresh(); }
        const tl = await q('.tl'); const T = 7.3, dur = 18.4;
        const tx = tl.x + tl.w * T / dur, ty = tl.y + tl.h / 2;
        events.push({ f: 200, x: tx - P.x, y: ty - P.y });
        await page.mouse.move(tx, ty);
        for (; f < N; ) { await seekPanel(T + (f - 200) / 30, true); await fresh(); }
        fs.writeFileSync(path.join(OUT, 'events.json'), JSON.stringify({ panel: P, height: H, events }));
        return { frames: f, panel: P };
    }

    if (MODE === 'close') {
        const b64 = fs.readFileSync(CLIP).toString('base64');
        await page.evaluate(([b64, code, job]) => {
            const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
            const url = URL.createObjectURL(new Blob([u8], { type: 'video/mp4' }));
            for (const s of ['header', 'main']) { const e = document.querySelector(s); if (e) e.remove(); }
            const st = document.createElement('style');
            st.textContent = `
              body{margin:0;background:#313338;font:15px Inter,system-ui,sans-serif;color:#dbdee1;overflow:hidden}
              .dc{position:fixed;inset:0;display:grid;grid-template-columns:64px 180px 1fr}
              .rail{background:#1e1f22;display:flex;flex-direction:column;align-items:center;gap:10px;padding-top:12px}
              .rail i{width:44px;height:44px;border-radius:50%;display:block}
              .rail i.on{border-radius:14px}
              .side{background:#2b2d31;padding:14px 10px}
              .side .srv{height:22px;border-radius:6px;background:#3a3c42;width:70%;margin:2px 6px 18px}
              .side .ch{display:flex;align-items:center;gap:8px;height:30px;padding:0 8px;border-radius:6px;color:#949ba4;font-size:14px}
              .side .ch.on{background:#404249;color:#f2f3f5}
              .side .ch b{font-weight:500}
              .chat{position:relative;display:flex;flex-direction:column}
              .top{height:48px;border-bottom:1px solid #26282c;display:flex;align-items:center;padding:0 16px;gap:8px;color:#f2f3f5;font-weight:600}
              .msgs{flex:1;padding:14px 18px;display:flex;flex-direction:column;gap:16px;justify-content:flex-end}
              .m{display:grid;grid-template-columns:40px 1fr;gap:12px}
              .av{width:40px;height:40px;border-radius:50%}
              .nm{font-weight:600;color:#f2f3f5;font-size:15px}.nm span{font-weight:400;color:#949ba4;font-size:12px;margin-left:8px}
              .tx{margin-top:3px;color:#dbdee1;font-size:15px;line-height:1.35}
              .bar{height:10px;border-radius:5px;background:#4e5058;margin-top:8px}
              .emb{position:relative;margin-top:8px;width:366px;aspect-ratio:16/9;border-radius:8px;overflow:hidden;background:#000}
              .emb video,.emb canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;margin:0;border-radius:0}
              .box{margin:0 18px 18px;height:44px;border-radius:8px;background:#383a40;display:flex;align-items:center;padding:0 14px;color:#6d6f78}`;
            document.head.append(st);
            const d = document.createElement('div'); d.className = 'dc';
            d.innerHTML = `<div class="rail">${['#5865f2', '#e8457f', '#3ba55d', '#f0b232', '#949ba4'].map((c, i) => `<i class="${i === 1 ? 'on' : ''}" style="background:${c}"></i>`).join('')}</div>
              <div class="side"><div class="srv"></div>${['general', 'clips', 'memes', 'dance-team', 'music'].map((c, i) => `<div class="ch ${i === 1 ? 'on' : ''}"># <b>${c}</b></div>`).join('')}</div>
              <div class="chat"><div class="top"># clips</div><div class="msgs">
                <div class="m"><div class="av" style="background:#5865f2"></div><div><div class="nm">Molten <span>Today at 8:12 PM</span></div><div class="bar" style="width:54%"></div></div></div>
                <div class="m"><div class="av" style="background:#3ba55d"></div><div><div class="nm">Lava <span>Today at 8:20 PM</span></div><div class="bar" style="width:30%"></div></div></div>
                <div class="m"><div class="av" style="background:#3ba55d"></div><div><div class="nm">Lava <span>Today at 8:31 PM</span></div><div class="bar" style="width:62%"></div><div class="bar" style="width:38%"></div></div></div>
                <div class="m"><div class="av" style="background:#f0b232"></div><div><div class="nm">Pug <span>Today at 8:33 PM</span></div><div class="bar" style="width:46%"></div></div></div>
                <div class="m"><div class="av" style="background:#e8457f"></div><div><div class="nm">Glass <span>Today at 8:40 PM</span></div>
                  <div class="emb"><video muted playsinline preload="auto"></video><canvas></canvas></div></div></div>
              </div><div class="box">Message #clips</div></div>`;
            document.body.prepend(d);
            const v = d.querySelector('.emb video'); v.src = url;
            eval(code);
            window.__emb = { v, cv: d.querySelector('.emb canvas'), job };
        }, [b64, captionCode(), JSON.parse(fs.readFileSync(process.env.ETCH_SEED, 'utf8')).job]);
        await page.waitForFunction(() => window.__emb.v.readyState >= 2, null, { timeout: 15000 });
        const cap = await byText('Captions'); await page.mouse.move(cap.x + cap.w / 2, cap.y + cap.h / 2); await page.mouse.down(); await page.mouse.up();
        await waitVideo(); await page.mouse.move(2, 690); await page.waitForTimeout(500);
        const vp = page.viewportSize();
        for (let f = 0; f < N; f++) {
            const t = 4.6 + f / 30;
            await seekPanel(t, true);
            await page.evaluate(async t => {
                const { v, cv, job } = window.__emb;
                if (Math.abs(v.currentTime - t) > 1e-3) { const p = new Promise(r => v.addEventListener('seeked', r, { once: true })); v.currentTime = t; await p; }
                const r = cv.getBoundingClientRect(), W = Math.round(r.width * 2), H = Math.round(r.height * 2);
                cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
                __drawCaptions(g, W, H, t, job, { color: '#ffffff', size: 'm' });
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            }, t);
            await page.screenshot({ path: path.join(OUT, `f_${String(f).padStart(3, '0')}.png`), clip: { x: 0, y: 0, width: vp.width, height: vp.height } });
        }
        return { frames: N, viewport: vp };
    }
    throw new Error('ETCH_MODE must be room or close');
};
