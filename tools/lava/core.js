  // gwLavaCore(o): the lava's motion, written once for every Molten script. The random shape of the motion is rolled
  // once (and again on Shuffle, or per song for the blobs); speed and amount scale it, so moving those sliders changes
  // the motion smoothly and keeps its place in the cycle. Enhanced lava's wax follows the same blob paths.
  //   o.prefix    keyframe names start with it ('lava', 'mfd')
  //   o.art       selector list of the picture and video layers (pulse, drift, tilt)
  //   o.blobs     selector list of the blob layer (background-position paths)
  //   o.motion()  { speed, amount } of the profile in use
  //   o.pale()    the lighter wax colour every other blob gets
  // Returns:
  //   art()            the CSS (keyframes and rule) for the picture and video layers; one marked gw-lined
  //                    (gwLined) leaves the drift out
  //   blobs()          the CSS for the blob layer
  //   reroll(which)    a new random shape: 'art', 'blobs' or 'both' (the next art() or blobs() starts it from the top)
  //   stop(which)      the CSS was taken away: the next art() or blobs() starts from the top
  //   scene(t, W, H)   where each wax shape is at time t (seconds) in a W x H window, for gwLava's scene
  function gwLavaCore(o) {
    const rnd = (a, b) => a + Math.random() * (b - a), r1 = n => Math.round(n * 100) / 100, sign = () => (Math.random() < 0.5 ? -1 : 1);
    const STOPS = 9;
    const newArt = () => ({
      peak: rnd(0.04, 0.12), mid: Math.random(), drift: [0, 1, 2, 3].map(() => [rnd(-1, 1), rnd(-1, 1)]),
      tilt: sign() * rnd(2, 6), back: rnd(0.6, 1.2), d: [rnd(8, 14), rnd(12, 20), rnd(16, 26)], ph: [Math.random(), Math.random(), Math.random()],
    });
    function newBlobs() {
      const b = {
        speed: [0, 1, 2, 3].map(() => rnd(0.7, 1.4)), sy: [130, 140, 150, 115].map(v => v + rnd(-12, 12)),
        ey: [-25, -20, -15, -30].map(v => v + rnd(-10, 10)), x0: [0, 1, 2, 3].map(() => rnd(10, 90)), dx: [], wy: [], dur: rnd(70, 120), ph: Math.random(),
      };
      for (let i = 0; i < STOPS; i++) { b.dx.push([0, 1, 2, 3].map(() => rnd(-28, 28))); b.wy.push([0, 1, 2, 3].map(() => rnd(-10, 10))); }
      return b;
    }
    let artBase = newArt(), blobBase = newBlobs(), artRun = null, blobRun = null, serial = 0;
    // a new negative delay that keeps the animation at the same point of its cycle
    function keepPhase(run, i, dur, ph) {
      if (!run) return -ph * dur;
      const elapsed = (performance.now() - run.at) / 1000 - run.delays[i];
      return -(elapsed / run.durs[i]) * dur;
    }
    function art() {
      const m = o.motion(), b = artBase, n = ++serial, p = o.prefix;
      const peak = 1 + b.peak * m.amount, mid = 1 + b.peak * m.amount * (0.25 + 0.75 * b.mid);
      let css = '@keyframes ' + p + '-pulse-r' + n + '{0%{transform:scale(1)}35%{transform:scale(' + r1(mid) + ')}65%{transform:scale(' + r1(peak) + ')}100%{transform:scale(1)}}';
      css += '@keyframes ' + p + '-drift-r' + n + '{0%{transform:translate(0%,0%)}';
      for (let i = 1; i <= 4; i++) css += (i * 20) + '%{transform:translate(' + r1(b.drift[i - 1][0] * 4 * m.amount) + '%,' + r1(b.drift[i - 1][1] * 4 * m.amount) + '%)}';
      css += '100%{transform:translate(0%,0%)}}';
      const a = b.tilt * m.amount;
      css += '@keyframes ' + p + '-tilt-r' + n + '{0%{transform:rotate(' + r1(a) + 'deg)}50%{transform:rotate(' + r1(-a * b.back) + 'deg)}100%{transform:rotate(' + r1(a) + 'deg)}}';
      const durs = b.d.map(x => x / m.speed), delays = durs.map((d, i) => keepPhase(artRun, i, d, b.ph[i]));
      artRun = { durs, delays, at: performance.now() };
      const d = durs.map(x => r1(x) + 's'), l = delays.map(x => r1(x) + 's');
      // a layer lined up with its media (gwLined) keeps the pulse and the tilt, which turn around the media's centre,
      // and leaves out the drift, which slid the copy up to 4% of the layer (a hundred pixels) off the media it matches
      const lined = o.art.split(',').filter(x => !x.includes('::')).map(x => x.trim() + '.gw-lined').join(',');
      return css + o.art + '{animation-name:' + p + '-pulse-r' + n + ',' + p + '-drift-r' + n + ',' + p + '-tilt-r' + n + ';' +
        'animation-duration:' + d.join(',') + ';animation-delay:' + l.join(',') + '}' +
        (lined ? lined + '{animation-name:' + p + '-pulse-r' + n + ',' + p + '-tilt-r' + n + ';animation-duration:' + d[0] + ',' + d[2] + ';animation-delay:' + l[0] + ',' + l[2] + '}' : '');
    }
    function blobs() {
      const m = o.motion(), b = blobBase, name = o.prefix + '-blobs-r' + (++serial), x = b.x0.slice();
      let css = '@keyframes ' + name + '{';
      for (let i = 0; i < STOPS; i++) {
        const t = i / (STOPS - 1), wob = Math.sin(Math.PI * t), pos = [];   // no wobble at the off-screen ends
        for (let k = 0; k < 4; k++) {
          x[k] = Math.min(95, Math.max(5, x[k] + b.dx[i][k] * m.amount));
          const y = b.sy[k] + (b.ey[k] - b.sy[k]) * Math.pow(t, b.speed[k]) + b.wy[i][k] * m.amount * wob;
          pos.push(Math.round(x[k]) + '% ' + Math.round(y) + '%');
        }
        css += r1(t * 100) + '%{background-position:' + pos.join(',') + '}';
      }
      const dur = b.dur / m.speed, delay = keepPhase(blobRun, 0, dur, b.ph);
      blobRun = { durs: [dur], delays: [delay], at: performance.now() };
      return css + '}' + o.blobs + '{animation-name:' + name + ';animation-duration:' + r1(dur) + 's;animation-delay:' + r1(delay) + 's}';
    }
    function reroll(which) {
      if (which !== 'blobs') { artBase = newArt(); artRun = null; }
      if (which !== 'art') { blobBase = newBlobs(); blobRun = null; }
    }
    function stop(which) {
      if (which !== 'blobs') artRun = null;
      if (which !== 'art') blobRun = null;
    }
    // Where each CSS blob is at time t, on the paths its keyframes follow (smoothly, where the CSS steps): the blob
    // layer is 130% x 140% of the window, offset by 15%, and each blob a circle in a box of these sizes. Then slow wax
    // rising and sinking behind them (Glass Arcade's background drift).
    const BLOB_SIZE = [0.55, 0.40, 0.65, 0.35], BLOB_LAYER = [1, 2, 1, 0];
    const DRIFT = Array.from({ length: 8 }, (_, i) => [((i * 0.6180339 + 0.13) % 1), ((i * 0.3819660 + 0.71) % 1), 18 + ((i * 0.7548776) % 1) * 26, (i * 2.3999632) % 6.283]);
    function scene(t, W, H) {
      const m = o.motion(), b = blobBase, dur = b.dur / m.speed;
      const p = (t / dur + b.ph) % 2, u = p < 1 ? p : 2 - p;
      const xs = [], ys = [], x = b.x0.slice();
      for (let i = 0; i < STOPS; i++) {
        const ti = i / (STOPS - 1), wob = Math.sin(Math.PI * ti);
        for (let k = 0; k < 4; k++) x[k] = Math.min(95, Math.max(5, x[k] + b.dx[i][k] * m.amount));
        xs.push(x.slice());
        ys.push([0, 1, 2, 3].map(k => b.sy[k] + (b.ey[k] - b.sy[k]) * Math.pow(ti, b.speed[k]) + b.wy[i][k] * m.amount * wob));
      }
      const sp = u * (STOPS - 1), i0 = Math.floor(sp), i1 = Math.min(STOPS - 1, i0 + 1), f = sp - i0;
      const Wl = W * 1.3, Hl = H * 1.4, out = [];
      for (let k = 0; k < 4; k++) {
        const X = xs[i0][k] + (xs[i1][k] - xs[i0][k]) * f, Y = ys[i0][k] + (ys[i1][k] - ys[i0][k]) * f;
        const bw = Wl * BLOB_SIZE[k], bh = Hl * BLOB_SIZE[k];
        out.push({ x: -0.15 * W + (Wl - bw) * X / 100 + bw / 2, y: -0.15 * H + (Hl - bh) * Y / 100 + bh / 2, r: Math.max(bw, bh) * 0.15, layer: BLOB_LAYER[k], rgb: k % 2 ? o.pale() : null });
      }
      const s = W / 400;
      DRIFT.forEach(([dx, dy, r, ph], i) => {
        const v = (0.025 + dy * 0.03) * m.speed, yy = ((dy + Math.sin(t * v + ph) * 0.55 + 0.5) % 1 + 1) % 1;
        out.push({ x: dx * W + Math.sin(t * 0.2 * m.speed + ph * 2) * 20 * m.amount, y: yy * (H + 80) - 40, r: r * s * 0.8, layer: i % 3 === 0 ? 4 : 0 });
      });
      return out;
    }
    return { art, blobs, reroll, stop, scene };
  }

  // gwShown(el, sw, sh, crop): where a picture or video frame (sw x sh) actually shows inside the element el, which
  // fits it the way its CSS says (contain, the default for video; cover; fill): { src: the part of the source that's on
  // screen, rect: where that part is, in window pixels }. crop (source pixels) narrows it to the part worth showing,
  // without bars baked into a video. Returns null while el isn't on screen.
  function gwShown(el, sw, sh, crop) {
    const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || b.bottom < 0 || b.top > innerHeight) return null;
    // a picture or video follows its object-fit; anything else (a player element showing a poster) fits it inside
    const fit = /^(IMG|VIDEO|CANVAS)$/.test(el.tagName) ? getComputedStyle(el).objectFit : 'contain';
    const sx = fit === 'fill' ? b.width / sw : 0, sy = sx ? b.height / sh : 0;
    const k = sx ? 1 : (fit === 'cover' ? Math.max : Math.min)(b.width / sw, b.height / sh);
    const kx = sx || k, ky = sy || k, fx = b.left + (b.width - sw * kx) / 2, fy = b.top + (b.height - sh * ky) / 2;
    const c = crop || { sx: 0, sy: 0, sw, sh };
    // the crop's place on screen, clipped to the element's box (cover spills over it)
    const L = Math.max(b.left, fx + c.sx * kx), T = Math.max(b.top, fy + c.sy * ky);
    const R = Math.min(b.right, fx + (c.sx + c.sw) * kx), B = Math.min(b.bottom, fy + (c.sy + c.sh) * ky);
    if (R - L < 2 || B - T < 2) return null;
    return { src: { sx: (L - fx) / kx, sy: (T - fy) / ky, sw: (R - L) / kx, sh: (B - T) / ky }, rect: { left: L, top: T, width: R - L, height: B - T } };
  }

  // gwLined(layer, o): marks a layer lined up with its media (o from gwEdgeFrame) or not (o null): the motion pivots on
  // the media's centre and leaves out the drift (art(), above), or goes back to covering the window.
  function gwLined(layer, o) {
    layer.style.transformOrigin = o ? o.ox + ' ' + o.oy : '';
    layer.classList.toggle('gw-lined', !!o);
  }

  // Where a position:fixed layer's top and left are measured from: the window, unless an ancestor has a transform, a
  // filter or will-change: transform (YouTube Music's player page has), which makes that ancestor the box it's fixed
  // in. Looked up once a second per layer (the walk reads styles).
  const gwBases = new WeakMap();
  function gwFixedBase(el) {
    const now = performance.now(), hit = gwBases.get(el);
    let host = hit && now - hit.at < 1000 ? hit.host : undefined;
    if (host === undefined) {
      host = null;
      for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
        const c = getComputedStyle(n);
        if (c.transform !== 'none' || c.filter !== 'none' || c.perspective !== 'none' || /transform|filter|perspective/.test(c.willChange) || /paint|layout|strict|content/.test(c.contain)) { host = n; break; }
      }
      gwBases.set(el, { host, at: now });
    }
    if (!host) return { x: 0, y: 0 };
    const r = host.getBoundingClientRect();
    return { x: r.left + host.clientLeft, y: r.top + host.clientTop };
  }

  // gwEdgeFrame(src, part, rect, out, width, layer): the lava's picture lined up with the media it comes from. Draws
  // part ({ sx, sy, sw, sh } of src, a picture, video or canvas) into the canvas `out`, which fills the lava layer
  // `layer` (out itself by default), exactly over `rect` (where that part shows, in window pixels, from gwShown), then
  // pulls its outer rows and columns out to the layer's edges, so the blur flows straight out of the media's own edges.
  // The layer's place is read from its computed style, untransformed (its on-screen box moves with the pulse and
  // tilt; and a phone's vh isn't its window height). Sizes out to the layer's shape at the given width. Returns the
  // media's centre in the layer as transform-origin percentages ({ ox, oy }), so pulse, drift and tilt pivot on the
  // media; null if nothing showed.
  function gwEdgeFrame(src, part, rect, out, width, layer) {
    const el = layer || out, cs = getComputedStyle(el), px = v => parseFloat(v) || 0, base = gwFixedBase(el);
    const lw = px(cs.width), lh = px(cs.height), ox = base.x + px(cs.left), oy = base.y + px(cs.top);
    if (lw < 2 || lh < 2) return null;
    const cw = Math.max(16, Math.round(width || 256)), ch = Math.max(16, Math.round(cw * lh / lw));
    if (out.width !== cw || out.height !== ch) { out.width = cw; out.height = ch; }
    const x = out.getContext('2d'), fx = cw / lw, fy = ch / lh;
    const L = (rect.left - ox) * fx, T = (rect.top - oy) * fy, R = L + rect.width * fx, B = T + rect.height * fy;
    x.clearRect(0, 0, cw, ch);
    if (R - L < 1 || B - T < 1) return null;
    // the edges are pulled out from a row and column 4% inside the picture: the outermost ones often carry a frame
    // (album covers with a white one washed the whole lava grey), a JPEG's dark border, or a sliver of a video's bars
    const { sx, sy, sw, sh } = part, e = Math.min(1, sw / 4, sh / 4);
    const ix = Math.min(Math.max(1.5, sw * 0.04), sw / 8), iy = Math.min(Math.max(1.5, sh * 0.04), sh / 8);
    const x0 = sx + ix, y0 = sy + iy, x1 = sx + sw - ix - e, y1 = sy + sh - iy - e, iw = sw - 2 * ix, ih = sh - 2 * iy;
    const one = (a, b, c, d, dx, dy, dW, dH) => { if (dW > 0.5 && dH > 0.5) x.drawImage(src, a, b, c, d, dx, dy, dW, dH); };
    one(x0, y0, e, ih, 0, T, L, B - T); one(x1, y0, e, ih, R, T, cw - R, B - T);                         // left and right
    one(x0, y0, iw, e, L, 0, R - L, T); one(x0, y1, iw, e, L, B, R - L, ch - B);                         // top and bottom
    one(x0, y0, e, e, 0, 0, L, T); one(x1, y0, e, e, R, 0, cw - R, T);                                   // the corners
    one(x0, y1, e, e, 0, B, L, ch - B); one(x1, y1, e, e, R, B, cw - R, ch - B);
    x.drawImage(src, sx, sy, sw, sh, L, T, R - L, B - T);
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    return { ox: ((cx - ox) / lw * 100).toFixed(2) + '%', oy: ((cy - oy) / lh * 100).toFixed(2) + '%' };
  }
