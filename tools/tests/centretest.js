// Drives tools/tests/centretest.py on made-up pages (never real data): a portrait picture, then a portrait video, sitting
// left of the window's centre. The source is split into four coloured quarters (red top left, blue top right, teal
// bottom left, orange bottom right), so the lava canvas can be read back: the four colours must meet at the media's
// centre (the picture is centred on it), the picture must reach every corner of the layer (nothing left empty), and
// pulse and tilt must pivot on the media's centre.
(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  // test only: pictures load with CORS (shot.js allows it for media.example.net), so the lava canvas can be read back.
  // The real sites' pictures stay unreadable there, which is fine: the canvas is only shown, never read.
  { const I = window.Image; window.Image = function (...a) { const i = new I(...a); i.crossOrigin = 'anonymous'; return i; }; window.Image.prototype = I.prototype; }
  const poll = async (f, ms) => { for (let t = 0; t < ms; t += 100) { const v = f(); if (v) return v; await w(100); } return f(); };
  const paint = (c, t) => {
    const g = c.getContext('2d'), W = c.width, H = c.height;
    g.fillStyle = '#e00000'; g.fillRect(0, 0, W / 2, H / 2); g.fillStyle = '#0040ff'; g.fillRect(W / 2, 0, W / 2, H / 2);
    g.fillStyle = '#00a0a0'; g.fillRect(0, H / 2, W / 2, H / 2); g.fillStyle = '#ff7a00'; g.fillRect(W / 2, H / 2, W / 2, H / 2);
    if (t != null) { g.fillStyle = 'rgba(0,0,0,' + (0.01 * (t % 2)) + ')'; g.fillRect(2, 2, 2, 2); }   // a new frame each time
  };
  // what the lava canvas shows at a point of the window: the canvas fills its layer, placed as its computed style says
  let box = null;
  const px = (cv, x, y) => {
    const cx = Math.round((x - box.l) / box.w * cv.width), cy = Math.round((y - box.t) / box.h * cv.height);
    return cv.getContext('2d').getImageData(Math.min(cv.width - 1, Math.max(0, cx)), Math.min(cv.height - 1, Math.max(0, cy)), 1, 1).data;
  };
  const name = d => { if (d[3] < 200) return 'empty'; const ref = { red: [224, 0, 0], blue: [0, 64, 255], teal: [0, 160, 160], orange: [255, 122, 0] }; let best = '', bd = 1e9; for (const k in ref) { const e = ref[k].reduce((s, v, i) => s + (v - d[i]) ** 2, 0); if (e < bd) { bd = e; best = k; } } return bd < 6000 ? best : 'other ' + [d[0], d[1], d[2]].join(','); };
  const look = (cv, layer, m) => {
    const r = m.getBoundingClientRect(), mx = (r.left + r.right) / 2, my = (r.top + r.bottom) / 2;
    const cs = getComputedStyle(layer), o = cs.transformOrigin.split(' ').map(parseFloat);
    // a fixed layer inside a box with a transform is placed from that box (YouTube Music's player page), not the window
    const host = layer.parentElement, hs = host && host !== document.body && getComputedStyle(host), hb = hs && hs.transform !== 'none' ? host.getBoundingClientRect() : { left: 0, top: 0 };
    box = { l: hb.left + parseFloat(cs.left), t: hb.top + parseFloat(cs.top), w: parseFloat(cs.width), h: parseFloat(cs.height) };
    const d = 24, c = [[box.l + 3, box.t + 3], [box.l + box.w - 3, box.t + 3], [box.l + 3, box.t + box.h - 3], [box.l + box.w - 3, box.t + box.h - 3]];
    return {
      // the four quarters meet at the media's centre
      ul: name(px(cv, mx - d, my - d)), ur: name(px(cv, mx + d, my - d)), ll: name(px(cv, mx - d, my + d)), lr: name(px(cv, mx + d, my + d)),
      // and the picture reaches the layer's corners
      corners: c.map(([x, y]) => name(px(cv, x, y))),
      // the pivot, back in window pixels, against the media's centre
      pivotOff: [Math.round(box.l + o[0] - mx), Math.round(box.t + o[1] - my)],
    };
  };
  const site = location.hostname;
  // YouTube Music: the album art on the open player page (fixed inside a box with a transform, like the real one)
  if (site === 'music.youtube.com') {
    const lay = document.createElement('ytmusic-app-layout'); lay.setAttribute('player-page-open', '');
    const pp = document.createElement('ytmusic-player-page'); pp.style.cssText = 'position:fixed;inset:0;z-index:2;will-change:transform;transform:translateY(40px);display:block';
    const si = document.createElement('div'); si.id = 'song-image'; si.style.cssText = 'position:absolute;left:160px;top:120px;width:420px;height:420px';
    const img = document.createElement('img'); img.crossOrigin = 'anonymous'; img.src = 'https://media.example.net/centre.png'; img.style.cssText = 'width:100%;height:100%;object-fit:contain';
    si.append(img); pp.append(si); lay.append(pp); document.body.append(lay);
    const c = await poll(() => document.querySelector('ytmusic-player-page > canvas.lava-centre.on'), 8000);
    await w(300);
    return { picture: c ? look(c, c, img) : 'the album art never got centred on the player page' };
  }
  // YouTube: the playing video on a watch page, left of centre with the recommendations beside it
  if (site === 'www.youtube.com') {
    const vsrc = document.createElement('canvas'); vsrc.width = 320; vsrc.height = 180; let t = 0;
    const frame = () => paint(vsrc, t++);
    frame(); const tick = setInterval(frame, 50);
    const holder = document.createElement('div'); holder.style.cssText = 'position:absolute;left:60px;top:80px;width:800px;height:450px;z-index:1';
    const v = document.createElement('video'); v.className = 'html5-main-video'; v.muted = true; v.autoplay = true; v.style.cssText = 'width:100%;height:100%;display:block';
    v.srcObject = vsrc.captureStream(20); holder.append(v); document.body.append(holder); v.play().catch(() => {});
    const vc = await poll(() => { const c = document.querySelector('canvas.lava-video.on'); return c && c.style.transformOrigin ? c : null; }, 8000);
    await w(600);
    const out = { video: vc ? look(vc, vc, v) : 'the video layer never got centred on the video' };
    clearInterval(tick);
    return out;
  }
  const discord = site === 'discord.com';
  const feed = document.createElement(discord ? 'div' : 'main'); feed.style.cssText = 'display:block;position:absolute;left:0;top:0;width:100%;padding:80px 0 0 200px;box-sizing:border-box;z-index:1';
  // Reddit: the picture in a post. Discord: the picture in a message in the chat list
  const post = document.createElement(discord ? 'li' : 'shreddit-post'); post.style.cssText = 'display:block;width:600px;min-height:700px;background:rgba(30,30,32,.5)';
  if (discord) post.id = 'chat-messages-1-2';
  const holder = discord ? document.createElement('div') : post; if (discord) { holder.id = 'message-accessories-2'; post.append(holder); }
  // tools/tests/fixtures/centre.png, served by shot.js
  const pic = document.createElement('img'); pic.crossOrigin = 'anonymous'; pic.src = 'https://media.example.net/centre.png'; pic.style.cssText = 'display:block;margin:40px 0 0 150px;width:225px;height:400px';
  holder.append(pic);
  if (discord) { const ol = document.createElement('ol'); ol.setAttribute('data-list-id', 'chat-messages'); ol.style.cssText = 'list-style:none;margin:0;padding:0'; ol.append(post); feed.append(ol); } else feed.append(post);
  document.body.append(feed);

  const out = {};
  const art = await poll(() => document.querySelector('div.molten-art.on.centred, div.mfd-art.on.centred'), 8000);
  out.picture = art ? look(art.querySelector('canvas'), art, pic) : 'the art layer never got centred on the picture';
  // scrolled: the picture follows the post (waiting for it, not a fixed time: scroll events and frames come late when
  // several browsers share the machine; one that never follows still fails)
  feed.style.paddingBottom = '2000px'; scrollTo(0, 60);
  if (art) { let r = null; for (let t = 0; t < 3000; t += 100) { await w(100); r = look(art.querySelector('canvas'), art, pic); if (!r.pivotOff[0] && !r.pivotOff[1]) break; } out.scrolled = r; }
  scrollTo(0, 0); await w(300);

  // a video in its place (a stream from a canvas, the way Reddit's play from the page), with black bars baked in at the
  // top and bottom that the lava leaves out
  const vsrc = document.createElement('canvas'); vsrc.width = 180; vsrc.height = 400; let t = 0;
  const frame = () => { const g = vsrc.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 180, 400); const inner = document.createElement('canvas'); inner.width = 180; inner.height = 320; paint(inner, t++); g.drawImage(inner, 0, 40); };
  frame(); const tick = setInterval(frame, 50);
  const player = document.createElement('shreddit-player'); player.style.cssText = 'display:block;margin:40px 0 0 150px;width:225px;height:500px';
  const v = document.createElement('video'); v.muted = true; v.autoplay = true; v.playsInline = true; v.style.cssText = 'width:100%;height:100%;display:block';
  v.srcObject = vsrc.captureStream(20); player.append(v); pic.replaceWith(player); v.play().catch(() => {});
  const vc = await poll(() => { const c = document.querySelector('canvas.lava-video.on, canvas.mfd-video.on'); return c && c.style.transformOrigin ? c : null; }, 8000);
  await w(4500);   // the bars are found from a few frames, a second apart
  out.video = vc ? look(vc, vc, v) : 'the video layer never got centred on the video';
  clearInterval(tick);
  return out;
})()
