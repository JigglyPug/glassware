// ==UserScript==
// @name         Molten for Reddit Mobile
// @namespace    molten-tools
// @version      1.5.7
// @description  Molten glass for Reddit on your phone: a gentle lava-lamp background made from the post you're looking at, clear-glass posts and comments, best video quality, art-colored seek bar (and address bar, where the browser supports it), Arctic Shift profile lookup, and no "Open in app" nagging. Tap the lava button in the top bar for settings.
// @match        https://www.reddit.com/*
// @match        https://sh.reddit.com/*
// @exclude      https://www.reddit.com/media*
// @noframes
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      i.redd.it
// @connect      preview.redd.it
// @connect      external-preview.redd.it
// @connect      styles.redditmedia.com
// @connect      a.thumbs.redditmedia.com
// @connect      b.thumbs.redditmedia.com
// @connect      packaged-media.redd.it
// @author       JigglyPug
// @license      MIT
// @icon         https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/icons/molten-for-reddit-mobile.png?v=4
// @homepageURL  https://jigglypug.github.io/glassware/mobile/molten-for-reddit-mobile/
// @supportURL   https://github.com/JigglyPug/glassware/issues
// @updateURL    https://raw.githubusercontent.com/JigglyPug/glassware/main/mobile/molten-for-reddit-mobile/molten-for-reddit-mobile.user.js
// @downloadURL  https://raw.githubusercontent.com/JigglyPug/glassware/main/mobile/molten-for-reddit-mobile/molten-for-reddit-mobile.user.js
// ==/UserScript==

/* Molten for Reddit Mobile: the phone build of Molten for Reddit (lighter lava, bottom-sheet settings, no app nagging).
     - Lava Lamp: the background is the video that's playing, or the image of the post you're looking at,
       blurred, color-boosted and slowly breathing, with soft color blobs. Calm / User / Crazy profiles.
       Falls back to the subreddit's banner/icon, then a built-in palette.
     - Glass: posts, comments, sidebars, header and menus become clear glass over the lava
     - Art colors: the installed-app (PWA) title bar and the video seek bar match the current art
     - Video: best quality instead of Reddit's pick, see-through bars around narrow/wide videos
     - Reddit tweaks: default comment sort, auto-expand "more replies", hide the right sidebar or legal links
     - Search: a 🔍 on profiles and a Search tab for Arctic Shift (posts / comments, subreddit, dates)
     - One master switch that stops everything live
   Click the orange lava button in the top bar to open the settings. Open Reddit tabs sync live.
   Reddit changes its layout often: if a surface stays solid, use General > "Copy layout report". */

(function boot() {
  'use strict';
  if (window.top !== window.self) return;
  // the mobile build stays out of the way on computers (the desktop Molten for Reddit handles those)
  try { if (!matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) > 900) return; } catch (e) { /* run anyway */ }
  if (!document.documentElement) {
    const mo = new MutationObserver(() => { if (document.documentElement) { mo.disconnect(); boot(); } });
    mo.observe(document, { childList: true });
    return;
  }

  function gwAddon(name, parts, pageParts) {   // glassware:addon (lets an add-on such as Aero Bubble restyle this script, stamped by tools/frame.py)
      // Nothing happens until an add-on is installed: the script lists itself on <html data-gw-scripts> and watches one
      // attribute. While an add-on is on (<html data-gw-addon>, and this script not in data-gw-skip), its sheet
      // (<style id="gw-addon-sheet">) is copied into every root this script registers (its shadow roots), and the parts it
      // names are tagged data-gw="<part>": `parts` inside those roots, `pageParts` in the page (checked once a second).
      // Turned off, the copies and the tags go at once. Colours the script reports go on <html data-gw-art-<name>>.
      const roots = [], tagged = new Set(), FILTER = ['class', 'aria-checked', 'aria-selected', 'aria-pressed', 'hidden'];
      let de = null, mo = null, queued = false, tick = 0;
      const on = () => !!de && de.hasAttribute('data-gw-addon') && !(de.getAttribute('data-gw-skip') || '').split(' ').includes(name);
      const tag = () => {
          queued = false;
          const want = new Map(), add = (e, k) => want.set(e, (want.get(e) || []).concat(k));
          if (on()) {
              for (const r of roots) for (const k in parts || {}) { if (r.matches && r.matches(parts[k])) add(r, k); for (const e of r.querySelectorAll(parts[k])) add(e, k); }
              for (const k in pageParts || {}) for (const e of document.querySelectorAll(pageParts[k])) add(e, k);
          }
          for (const e of tagged) if (!want.has(e)) { e.removeAttribute('data-gw'); tagged.delete(e); }
          for (const [e, ks] of want) { const v = ks.join(' '); if (e.getAttribute('data-gw') !== v) e.setAttribute('data-gw', v); tagged.add(e); }
      };
      const queue = () => { if (!queued) { queued = true; requestAnimationFrame(tag); } };
      const sync = () => {
          for (let i = roots.length - 1; i >= 0; i--) if (roots[i].nodeType === 1 && !roots[i].isConnected) roots.splice(i, 1);
          const sheet = on() ? document.getElementById('gw-addon-sheet') : null, css = sheet ? sheet.textContent : '';
          for (const r of roots) {
              if (r.nodeType !== 11) continue;
              let s = r.querySelector('style[data-gw-addon]');
              if (!sheet) { if (s) s.remove(); continue; }
              if (!s) { s = document.createElement('style'); s.setAttribute('data-gw-addon', ''); }
              if (s.textContent !== css) s.textContent = css;
              if (s !== r.lastElementChild) r.append(s);
          }
          if (sheet && !mo) { mo = new MutationObserver(queue); for (const r of roots) mo.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: FILTER }); if (pageParts) tick = setInterval(queue, 1000); }
          if (!sheet && mo) { mo.disconnect(); mo = null; clearInterval(tick); }
          tag();
      };
      // at document-start there may be no <html> yet: list the script and start watching once there is
      const start = () => {
          de = document.documentElement;
          const listed = (de.getAttribute('data-gw-scripts') || '').split(' ').filter(Boolean);
          if (!listed.includes(name)) de.setAttribute('data-gw-scripts', listed.concat(name).join(' '));
          new MutationObserver(sync).observe(de, { attributes: true, attributeFilter: ['data-gw-addon', 'data-gw-skip'] });
          sync();
      };
      if (document.documentElement) start();
      else { const wait = new MutationObserver(() => { if (document.documentElement) { wait.disconnect(); start(); } }); wait.observe(document, { childList: true }); }
      return {
          root(r) { if (!r || roots.includes(r)) return; roots.push(r); if (mo) mo.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: FILTER }); if (de) sync(); },
          art(cols) {
              const v = (cols || []).filter(c => c && c.length >= 3).map(c => c.slice(0, 3).map(n => Math.round(n)).join(',')).join(' '), k = 'data-gw-art-' + name;
              if (!de) return;
              if (!v) de.removeAttribute(k); else if (de.getAttribute(k) !== v) de.setAttribute(k, v);
          },
      };
  }   // glassware:addon end

  // The add-on hook (gwAddon, stamped by tools/frame.py): lets an add-on such as Aero Bubble restyle this script's
  // parts. It does nothing until one is installed.
  const ADDON = gwAddon('molten-for-reddit-mobile', {panel: '#ytt-panel', head: '.ytt-head', icon: '.ytt-icon', title: '.ytt-title', tagline: '.ytt-tagline', mode: '.ytt-mode', close: '.ytt-x',
      context: '.ytt-ctx', chip: '.ytt-chip', tabs: '.ytt-tabs', tab: '.ytt-tab', selected: '.ytt-tab.on, .ytt-segbtn.on', body: '.ytt-body',
      section: '.ytt-sec', label: '.ytt-label', row: '.ytt-row', card: '.ytt-master', switch: 'input.ytt-switch', segments: '.ytt-seg', segment: '.ytt-segbtn',
      slider: 'input[type=range]', field: '.ytt-num, .ytt-text, .ytt-secret', button: '.ytt-btn, .ytt-pick', footer: '.ytt-foot', hint: '.ytt-hint, .ytt-note'},
      {'lava-art': 'div.molten-art', 'lava-blobs': 'div.lava-blobs', 'lava-video': 'canvas.lava-video', 'lava-button': 'button.lava-float'});

  // =====================================================================
  //  Helpers
  // =====================================================================
  const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  function gmGet(k, d) {
    try {
      if (typeof GM_getValue === 'function') {
        const v = GM_getValue(k);
        return v === undefined || v === null ? d : v;
      }
    } catch (e) { /* ignore */ }
    return d;
  }
  function gmSet(k, v) { try { if (typeof GM_setValue === 'function') GM_setValue(k, v); } catch (e) { /* ignore */ } }
  function gmWatch(k, fn) {
    try {
      if (typeof GM_addValueChangeListener === 'function') {
        GM_addValueChangeListener(k, (name, oldV, newV, remote) => { if (remote) fn(newV); });
      }
    } catch (e) { /* ignore */ }
  }

  // Running totals of what the script did for you, shown under that feature's switch ("Skipped 37
  // app prompts so far"). Kept per device in Tampermonkey since install, shared by every tab, and
  // saved a moment after counting so a burst (a long thread opening replies) is one write.
  const COUNTS = (() => {
    const KEY = 'counts';
    const WORDS = {
      dismissed: ['Answered ', ' prompt', ' so far'],
      appPrompts: ['Skipped ', ' app prompt', ' so far'],
      replies: ['Opened ', ' reply thread', ' so far'],
    };
    let add = {}, timer = 0;
    const get = k => ((gmGet(KEY, {}) || {})[k] || 0) + (add[k] || 0);
    const text = k => { const n = get(k), w = WORDS[k]; return w[0] + n.toLocaleString() + w[1] + (n === 1 ? '' : 's') + w[2]; };
    function paint() {
      for (const s of document.querySelectorAll('#ytt-panel [data-ytt-count]')) {
        const k = s.getAttribute('data-ytt-count');
        s.textContent = text(k); s.hidden = !get(k);
      }
    }
    function flush() {
      timer = 0;
      if (!Object.keys(add).length) return;
      const c = Object.assign({}, gmGet(KEY, {}));
      for (const k in add) c[k] = (c[k] || 0) + add[k];
      add = {};
      gmSet(KEY, c);
    }
    function bump(k) { add[k] = (add[k] || 0) + 1; if (!timer) timer = setTimeout(flush, 2000); paint(); }
    // the count line for a feature's row (hidden until there's something to count)
    function line(row, k) {
      const box = row && row.querySelector('.ytt-label');
      if (!box) return;
      const s = document.createElement('span');
      s.className = 'ytt-hint ytt-count';
      s.setAttribute('data-ytt-count', k);
      box.append(s);
      s.textContent = text(k); s.hidden = !get(k);
    }
    addEventListener('pagehide', flush);
    gmWatch(KEY, paint);
    return { bump, line };
  })();
  // Light or dark glass for the panel. 'appearance' is auto (match the device), light or dark,
  // kept per device and shared by every tab.
  const LOOK = {
    get() { const v = gmGet('appearance', 'auto'); return v === 'light' || v === 'dark' ? v : 'auto'; },
    dark() { const a = this.get(); return a === 'dark' || (a === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); },
    apply() {
      const p = document.getElementById('ytt-panel');
      if (!p) return;
      p.setAttribute('data-theme', this.dark() ? 'dark' : 'light');
      const m = p.querySelector('.ytt-mode');
      if (m) m.setAttribute('aria-checked', String(this.dark()));
      // "Match my device" follows along when the switch up top (or another tab) picks a theme
      for (const i of p.querySelectorAll('input[data-gw-match]')) i.checked = this.get() === 'auto';
    },
    // the sun/moon switch for the panel header
    toggle(onChange) {
      const NS = 'http://www.w3.org/2000/svg';
      const ico = (cls, paths) => {
        const s = document.createElementNS(NS, 'svg');
        s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
        s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('class', cls);
        for (const d of paths) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); }
        return s;
      };
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ytt-mode'; b.title = 'Light or dark';
      b.setAttribute('role', 'switch'); b.setAttribute('aria-label', 'Dark mode');
      const knob = document.createElement('span'); knob.className = 'ytt-knob';
      b.append(knob,
        ico('ytt-sun', ['M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7', 'M12 2.5v2', 'M12 19.5v2', 'M2.5 12h2', 'M19.5 12h2', 'M5.3 5.3l1.4 1.4', 'M17.3 17.3l1.4 1.4', 'M5.3 18.7l1.4-1.4', 'M17.3 6.7l1.4-1.4']),
        ico('ytt-moon', ['M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6Z']));
      b.addEventListener('click', () => { gmSet('appearance', this.dark() ? 'light' : 'dark'); this.apply(); onChange && onChange(); });
      return b;
    },
  };
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => LOOK.apply()); } catch (e) {}
  gmWatch('appearance', () => LOOK.apply());
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const clone = o => JSON.parse(JSON.stringify(o));

  // Master switch: off = every feature and style stops; only the button and panel stay.
  let ENABLED = gmGet('enabled', true) !== false;
  const STYLES = [];
  function rawStyle(css) {
    const s = document.createElement('style');
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
    return s;
  }
  function makeStyle(css) {
    const s = rawStyle(css);
    STYLES.push(s);
    if (!ENABLED) s.media = 'not all';
    return s;
  }
  const addStyle = makeStyle;
  const coreStyle = rawStyle; // button + panel: never switched off
  function setStylesEnabled(on) { for (const el of STYLES) el.media = on ? '' : 'not all'; }

  // =====================================================================
  //  Settings (one copy, shared by every open Reddit tab)
  // =====================================================================
  const PROFILE_KEYS = ['bgBlur', 'bgBrightness', 'bgSaturate', 'bgScale', 'blobs', 'blobSteps',
    'motionSpeed', 'motionAmount', 'randomize'];
  const PRESETS = {
    calm: { bgBlur: 0.55, bgBrightness: 0.55, bgSaturate: 1.3, bgScale: 1.15, blobs: true, blobSteps: 20, motionSpeed: 0.35, motionAmount: 0.4, randomize: true },
    user: { bgBlur: 0.45, bgBrightness: 0.62, bgSaturate: 1.6, bgScale: 1.15, blobs: true, blobSteps: 24, motionSpeed: 0.6, motionAmount: 0.6, randomize: true },
    crazy: { bgBlur: 0.3, bgBrightness: 0.8, bgSaturate: 2.6, bgScale: 1.25, blobs: true, blobSteps: 45, motionSpeed: 1.4, motionAmount: 1.4, randomize: true },
  };
  const PROFILE_NAMES = { calm: 'Calm', user: 'Balanced', crazy: 'Crazy' };
  const SHARED_DEFAULTS = {
    on: true,             // the lava itself (glass stays either way)
    followScroll: true,   // the lava follows the post in the middle of the screen
    videoSource: 'post',  // phones: posts and profiles only, not every autoplaying video in the feed
    videoFps: 8,
    videoWidth: 64,
    videoStrength: 0.45,  // how strongly a playing video shows through (phones: subtle)
    videoCropBars: true,
    pauseOnScroll: true,  // freeze the lava's motion while you scroll (smoother on long feeds)
    enhancedLava: false,  // the blobs drawn as wax on the GPU (off until asked: it's the heaviest look)
    wax: 'clear',         // the GPU wax: 'clear' (like glue, the picture shows through) or 'solid'
    glowRims: true,       // the GPU wax: a bright edge and wet shine on every shape
    debug: false,
  };
  function loadLavaStore() {
    const st = gmGet('lava', null);
    const out = { v: 2, profile: 'user', profiles: {}, shared: Object.assign({}, SHARED_DEFAULTS, st && st.shared) };
    for (const p of Object.keys(PRESETS)) out.profiles[p] = Object.assign({}, PRESETS[p], st && st.profiles && st.profiles[p]);
    // older versions had dimmer presets for the dark glass; bring untouched ones up to the brighter v2 values
    if (st && st.v !== 2) {
      const OLD = { calm: 0.5, user: 0.6, crazy: 0.8 };
      for (const p of Object.keys(OLD)) if (out.profiles[p].bgBrightness === OLD[p]) out.profiles[p].bgBrightness = PRESETS[p].bgBrightness;
    }
    out.v = 2;
    if (st && PRESETS[st.profile]) out.profile = st.profile;
    return out;
  }
  let lavaStore = loadLavaStore();
  const lava = Object.assign({}, lavaStore.shared, lavaStore.profiles[lavaStore.profile]);
  const CONFIG = lava;
  let lavaSaveTimer = 0;
  const saveLava = () => {
    clearTimeout(lavaSaveTimer);
    lavaSaveTimer = setTimeout(() => gmSet('lava', clone(lavaStore)), 250);
  };

  const GLASS_DEFAULTS = {
    tint: 0.04,         // faint white frost on the glass panes (0 = perfectly clear)
    blur: 0,            // px frosted blur behind the panes; 0 = clear glass (and the fastest)
    radius: 16,         // px card corners
    chrome: 0.5,        // frost on the header and sidebars, 0-1 (the header needs some: posts scroll under it)
    edges: true,        // a thin bright edge around each glass pane
    textShadow: true,   // soft shadow under text, for readability over bright lava
    cleanup: true,      // look for leftover solid backgrounds and clear them
    clearVideo: true,   // see-through bars around videos instead of black
  };
  // v2 = clear glass. Settings saved by the old dark-glass version are not carried over.
  const glassSaved = gmGet('glass', {});
  const glass = Object.assign({}, GLASS_DEFAULTS, glassSaved && glassSaved.v === 2 ? glassSaved : {});
  if (typeof glass.chrome !== 'number') glass.chrome = glass.chrome ? 0.6 : GLASS_DEFAULTS.chrome;
  const saveGlass = () => gmSet('glass', Object.assign({}, glass, { v: 2 }));

  const GEN_DEFAULTS = { titleColor: true, titleTone: 'dark', seekColor: true, seekTone: 'bright' };
  const gen = Object.assign({}, GEN_DEFAULTS, gmGet('general', {}));
  gen.titleColor = gen.seekColor; // one switch on phones: the address bar follows the seek bar
  const saveGen = () => gmSet('general', Object.assign({}, gen));

  const RD_DEFAULTS = {
    commentSort: '',        // '' = Reddit's choice | confidence | top | new | controversial | old | qa
    autoExpand: false,      // open "more replies" as you scroll to them
    hideRightSidebar: false,
    hideFooter: false,      // the Reddit Rules / Privacy Policy / © links in the right sidebar
    videoQuality: 'best',   // best | auto | 1080 | 720 | 480
  };
  RD_DEFAULTS.hideAppPrompts = true;   // "Open in app" banners and pop-ups
  const rd = Object.assign({}, RD_DEFAULTS, gmGet('reddit', {}));
  rd.hideRightSidebar = false; rd.hideFooter = false; // desktop-only
  const saveRd = () => gmSet('reddit', Object.assign({}, rd));

  const log = (...a) => lava.debug && console.log('[molten]', ...a);

  // =====================================================================
  //  Lava layers: art (two, for crossfades) + video canvas + blobs
  // =====================================================================
  const CSS_YT = `
:root {
  --bg-player-opacity:1;
  --accent:white
}

@keyframes lava-pulse {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.08);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes lava-drift {
  0% {
    transform: translate(0%, 0%);
  }
  25% {
    transform: translate(-3%, 2%);
  }
  50% {
    transform: translate(2%, -3%);
  }
  75% {
    transform: translate(-2%, -2%);
  }
  100% {
    transform: translate(0%, 0%);
  }
}

@keyframes lava-tilt {
  0% {
    transform: rotate(-4deg);
  }
  50% {
    transform: rotate(4deg);
  }
  100% {
    transform: rotate(-4deg);
  }
}

@keyframes lava-blobs {
  0% {
    background-position: 18% 130%, 78% 140%, 35% 150%, 88% 115%;
  }
  12.5% {
    background-position: 26% 108%, 60% 118%, 55% 128%, 65% 100%;
  }
  25% {
    background-position: 38% 88%, 38% 100%, 68% 108%, 48% 92%;
  }
  37.5% {
    background-position: 20% 68%, 55% 82%, 50% 90%, 70% 78%;
  }
  50% {
    background-position: 45% 48%, 25% 62%, 30% 70%, 85% 55%;
  }
  62.5% {
    background-position: 15% 28%, 50% 45%, 60% 50%, 55% 38%;
  }
  75% {
    background-position: 35% 5%, 70% 20%, 20% 30%, 75% 15%;
  }
  87.5% {
    background-position: 55% -10%, 30% 0%, 45% 8%, 40% -5%;
  }
  100% {
    background-position: 20% -25%, 68% -20%, 40% -15%, 85% -30%;
  }
}

div.lava-blobs {
  position:fixed;
  inset:-15%;
  height:140vh;
  z-index:-49;
  pointer-events:none;
  display:none;
  background-repeat:no-repeat;
  background-image:radial-gradient(circle farthest-side,var(--accent) 0%,var(--accent) 45%,transparent 58%),radial-gradient(circle farthest-side,rgba(255,255,255,1) 0%,rgba(255,255,255,.95) 40%,transparent 54%),radial-gradient(circle farthest-side,var(--accent) 0%,var(--accent) 48%,transparent 62%),radial-gradient(circle farthest-side,rgba(255,255,255,.85) 0%,rgba(255,255,255,.95) 38%,transparent 51%);
  background-size:55% 55%,40% 40%,65% 65%,35% 35%;
  mix-blend-mode:soft-light;
  filter:blur(20px) brightness(50) saturate(150%);
  animation:lava-blobs 90s steps(var(--bg-swirl-steps,40)) alternate infinite
}
`;
  addStyle(CSS_YT);

  const SEL_ART = 'div.molten-art';
  const SEL_VIDEO = 'canvas.lava-video';
  const SEL_BLOBS = 'div.lava-blobs';
  const SEL_BEFORE = SEL_ART;   // names used by the shared motion generator
  const SEL_AFTER = SEL_BLOBS;

  const overridesEl = makeStyle('');
  function writeOverrides() {
    let css =
      ':root{' +
      '--bg-blur:calc(' + CONFIG.bgBlur + ' * 100px);' +
      '--bg-brightness:' + CONFIG.bgBrightness + ';' +
      '--bg-saturate:' + CONFIG.bgSaturate + ';' +
      '--bg-scale:' + CONFIG.bgScale + ';' +
      '--bg-swirl-steps:' + Math.max(1, Math.round(CONFIG.blobSteps)) + ';' +
      '}';
    if (!CONFIG.blobs) css += SEL_BLOBS + '{display:none!important}';
    overridesEl.textContent = css;
  }
  writeOverrides();

  addStyle(
    SEL_ART + ',' + SEL_VIDEO + '{position:fixed;top:-15%;left:-15%;width:130%;height:140vh;pointer-events:none;' +
    'filter:blur(var(--bg-blur)) saturate(var(--bg-saturate)) brightness(var(--bg-brightness));' +
    'transform:scale(var(--bg-scale));transform-origin:center center;' +
    'animation:lava-pulse 10s ease-in-out infinite,lava-drift 15s ease-in-out infinite,lava-tilt 20s ease-in-out infinite;' +
    'animation-composition:add;will-change:transform}' +
    SEL_ART + '{z-index:-52;background:var(--molten-art-img) center/cover no-repeat #111;opacity:0;transition:opacity .9s ease}' +
    SEL_ART + '.on{opacity:1}' +
    SEL_ART + '>canvas{position:absolute;inset:0;width:100%;height:100%;display:none}' +
    SEL_ART + '.centred{background:#111}' + SEL_ART + '.centred>canvas{display:block}' +
    SEL_VIDEO + '{z-index:-50;object-fit:cover;opacity:0;transition:opacity .6s ease}' +
    SEL_VIDEO + '.on{opacity:1}' +
    'html:not([data-molten-on]) ' + SEL_ART + ',html:not([data-molten-on]) ' + SEL_VIDEO + ',' +
    'html:not([data-molten-on]) ' + SEL_BLOBS + '{display:none!important}' +
    'html[data-molten-on] ' + SEL_BLOBS + '{display:block}' +
    'html[data-molten-gl] ' + SEL_BLOBS + '{display:none!important}' +
    'html[data-molten-scrolling] ' + SEL_ART + ',html[data-molten-scrolling] ' + SEL_VIDEO + ',html[data-molten-scrolling] ' + SEL_BLOBS +
    '{animation-play-state:paused!important}'
  );

  /* ----------------------------- RANDOM LAVA -----------------------------
     The random "shape" of the motion is rolled once (and again on Shuffle / new song).
     Speed and amount are applied on top, so moving those sliders changes the motion
     smoothly instead of re-rolling it, and the current position in the cycle is kept. */
  const motion = () => ({
    speed: Math.max(0.05, Number(CONFIG.motionSpeed) || 1),
    amount: Math.max(0, Number(CONFIG.motionAmount) || 0),
  });
  // the motion itself (keyframes, rerolls, the wax's paths) is shared by every Molten script: gwLavaCore, below
  const CORE = gwLavaCore({ prefix: 'lava', art: SEL_BEFORE + ',' + SEL_VIDEO, blobs: SEL_AFTER + ',' + SEL_BLOBS, motion, pale: () => waxPale() });

  // The blob layer fades out/in around a reseed so the new path never visibly jumps.
  addStyle(SEL_AFTER + ',' + SEL_BLOBS + '{opacity:var(--lava-fade,1);transition:opacity .35s ease}');

  const artStyleEl = makeStyle('');
  const blobStyleEl = makeStyle('');
  function applyArt() {
    if (CONFIG.randomize) artStyleEl.textContent = CORE.art();
    else { artStyleEl.textContent = ''; CORE.stop('art'); }
  }
  function applyBlobs() {
    if (CONFIG.randomize && CONFIG.blobs) blobStyleEl.textContent = CORE.blobs();
    else { blobStyleEl.textContent = ''; CORE.stop('blobs'); }
  }
  // force = "Shuffle motion now" (new art + blob motion); otherwise a per-song blob reseed
  function fadeReseed(force) {
    if (!force && (!CONFIG.randomize || !CONFIG.reseedPerSong || !CONFIG.blobs || !lavaActive())) return;
    document.documentElement.style.setProperty('--lava-fade', '0');
    setTimeout(function () {
      CORE.reroll(force ? 'both' : 'blobs');
      if (force) applyArt();
      applyBlobs();
      document.documentElement.style.setProperty('--lava-fade', '1');
      log('motion reseeded');
    }, 380);
  }
  const reseedBlobs = () => fadeReseed(false);
  applyArt();
  applyBlobs();


  /* ---------- art sources ---------- */
  // Built-in fallback art (generated, so the lava always has something to melt).
  function fallbackArt() {
    const c = document.createElement('canvas');
    c.width = c.height = 400;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 400, 400);
    g.addColorStop(0, '#3a0a1e'); g.addColorStop(1, '#8a2a12');
    x.fillStyle = g; x.fillRect(0, 0, 400, 400);
    const dots = ['#ff9a3d', '#ff4f6d', '#ffd166', '#c13cff', '#ff7a1a'];
    let s = 99;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 12; i++) {
      const col = dots[i % dots.length], cx = r() * 400, cy = r() * 400, rad = 40 + r() * 130;
      const rg = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
      rg.addColorStop(0, col); rg.addColorStop(1, col + '00');
      x.fillStyle = rg; x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill();
    }
    return c.toDataURL('image/jpeg', 0.9);
  }
  const FALLBACK = fallbackArt();

  const isHttp = s => typeof s === 'string' && /^https?:/i.test(s);
  const SKIP_IMG = /avatar|snoovatar|communityicon|emoji|award|icon_|\/icon|redditstatic\.com\/(?!.*banner)|flair/i;
  // a post you opened: /comments/<id>/... (a profile's Comments tab, /user/name/comments/, is not one)
  const isPostPage = () => /\/comments\/[a-z0-9]+(\/|$)/i.test(location.pathname);
  // someone's profile: opening it is a deliberate choice, like opening a post
  const isProfile = () => /^\/(user|u)\/[^/]+/i.test(location.pathname) && !isPostPage();

  // Best picture inside one post: its video poster, else its largest real image.
  let postArtEl = null;   // the element postArt's picture shows in (a player or a picture), for gwCentreFrame
  function postArt(post) {
    postArtEl = null;
    if (!post) return '';
    const players = post.querySelectorAll('shreddit-player, shreddit-player-2, [poster]');
    for (const p of players) {
      const poster = p.getAttribute('poster') || p.getAttribute('preview');
      if (isHttp(poster)) { postArtEl = p; return poster; }
    }
    let best = '', bestArea = 0, bestEl = null;
    for (const img of post.querySelectorAll('img')) {
      const src = img.currentSrc || img.src;
      if (!isHttp(src) || SKIP_IMG.test(src)) continue;
      const r = img.getBoundingClientRect();
      const area = r.width * r.height;
      if (r.width < 80 || r.height < 60) continue;
      if (area > bestArea) { best = src; bestArea = area; bestEl = img; }
    }
    postArtEl = bestEl;
    return best;
  }
  function subredditArt() {
    let best = '', bestArea = 0;
    for (const img of document.querySelectorAll('img')) {
      const src = img.currentSrc || img.src;
      if (!isHttp(src) || !/styles\.redditmedia\.com|communityIcon|banner/i.test(src)) continue;
      const r = img.getBoundingClientRect();
      const area = Math.max(1, r.width * r.height);
      if (area > bestArea) { best = src; bestArea = area; }
    }
    return best;
  }
  // The post closest to the middle of the screen that has a picture.
  function centerPost() {
    const mid = window.innerHeight / 2;
    let best = null, bestD = Infinity;
    for (const p of document.querySelectorAll('shreddit-post')) {
      const r = p.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight || r.height < 40) continue;
      const d = Math.abs((r.top + r.bottom) / 2 - mid);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best;
  }
  let artFromNext = null;
  function currentArt() {
    artFromNext = null;
    if (isPostPage()) {
      const main = [...document.querySelectorAll('main shreddit-post, shreddit-post')].find(p => !p.closest('shreddit-comment, shreddit-comment-tree')) || null;
      const a = postArt(main);
      if (a) { artFromNext = postArtEl; return a; }
    } else if (lava.followScroll) {
      const a = postArt(centerPost());
      if (a) { artFromNext = postArtEl; return a; }
    }
    return subredditArt() || '';
  }

  /* ---------- art layers with crossfade ---------- */
  let artNow = '';
  let artFlip = 0;
  let artToken = 0;
  function artLayers() {
    const list = document.body ? [...document.body.querySelectorAll(':scope > ' + SEL_ART)] : [];
    while (document.body && list.length < 2) {
      const d = document.createElement('div');
      d.className = 'molten-art';
      d.setAttribute('aria-hidden', 'true');
      document.body.prepend(d);
      list.push(d);
    }
    return list;
  }
  // The picture fills the background centred on the post it comes from (gwCentreFrame), on a canvas in the art layer,
  // and pulse and tilt pivot on it while the drift wanders around it. With no post picture on screen (a subreddit's
  // banner, the built-in art) it's centred on the window as before.
  let artFrom = null, artPic = null, centreQueued = 0;
  function centreArt() {
    centreQueued = 0;
    const cur = artLayers()[artFlip]; if (!cur) return;
    const shown = artFrom && artFrom.isConnected && artPic && artPic.naturalWidth ? gwShown(artFrom, artPic.naturalWidth, artPic.naturalHeight) : null;
    let o = null;
    if (shown) {
      const cv = cur.querySelector('canvas') || cur.appendChild(document.createElement('canvas'));
      o = gwCentreFrame(artPic, shown.src, shown.rect, cv, 384, cur);
    }
    cur.classList.toggle('centred', !!o);
    gwCentred(cur, o);
  }
  const queueCentre = () => { if (!centreQueued) centreQueued = requestAnimationFrame(centreArt); };
  function setArt(url) {
    if (!url) url = FALLBACK;
    const from = artFromNext;
    if (url === artNow) { if (from !== artFrom) { artFrom = from; queueCentre(); } return; }
    const token = ++artToken;
    let probe = null;
    const show = () => {
      if (token !== artToken) return;
      const layers = artLayers();
      if (layers.length < 2) return;
      artFlip = 1 - artFlip;
      const next = layers[artFlip], prev = layers[1 - artFlip];
      next.style.setProperty('--molten-art-img', 'url("' + url.replace(/"/g, '%22') + '")');
      artFrom = from; artPic = probe;
      centreArt();
      next.classList.add('on');
      prev.classList.remove('on');
      artNow = url;
      TITLE.fromUrl(url);
      waxColorFor(url);
      log('art:', url.slice(0, 90));
    };
    if (url.startsWith('data:')) return show();
    probe = new Image();
    probe.onload = show;
    probe.onerror = () => { if (token === artToken && !artNow) setArt(FALLBACK); };
    probe.src = url;
  }
  let artTimer = 0;
  function scheduleArt(delay = 350) {
    clearTimeout(artTimer);
    artTimer = setTimeout(() => { if (ENABLED && lava.on) setArt(currentArt()); }, delay);
  }

  /* ---------- video background ---------- */
  const vs = {
    key: '', on: false, drawn: false, lastTime: -1, nextSample: 0,
    union: null, samples: 0, rect: null, lastEnsure: 0, lastClean: 0,
    buf: null, bctx: null, small: null, sctx: null, cropBroken: false, colorAt: 0, unreadable: false,
  };
  let vCanvas = null;

  // Playing videos live inside Reddit's player components (shadow DOM). Looking them up is kept cheap:
  // only player components are opened, and the list is refreshed every 1.5 s, not every frame.
  let videoList = [];
  let videoScanAt = 0;
  const PLAYERS = 'shreddit-player, shreddit-player-2, shreddit-media-lightbox-listener, shreddit-dynamic-ad-link';
  // components whose insides get the glass colors (comments, posts, the comment box, action rows)
  const hostLooks = new WeakMap();
  const SHADOW_HOSTS = 'shreddit-comment, shreddit-comment-tree, shreddit-post, shreddit-comment-action-row, ' +
    'comment-composer-host, shreddit-composer, faceplate-textarea-input, shreddit-async-loader, faceplate-search-input';
  /* ---------- One shared stylesheet for Reddit's sealed-off (shadow DOM) parts ----------
     Page styles can't reach inside Reddit's components, so a single stylesheet object is shared into
     each component's shadow root, once (it's adopted, not copied, so a thousand comments cost nothing
     extra). Changing a setting rewrites that one sheet and every component updates at once. */
  /* Leftover dark bits Reddit paints with fixed colors inside its components: thin dark lines
     (thread lines) turn white, small dark circles (the vote arrows' orbs) go clear inside a pill,
     or white glass on their own. Each component is checked on its first few scans only. */
  const MARK_CSS = chip =>
    '[data-molten-line]{border-color:rgba(255,255,255,.32)!important}' +
    '[data-molten-line="bg"]{background-color:rgba(255,255,255,.32)!important}' +
    '[data-molten-orb]{background-color:transparent!important}' +
    '[data-molten-orb="chip"]{background-color:' + chip + '!important}' +
    '[data-molten-pre]::before{background-color:rgba(255,255,255,.32)!important;border-color:rgba(255,255,255,.32)!important}' +
    '[data-molten-post]::after{background-color:rgba(255,255,255,.32)!important;border-color:rgba(255,255,255,.32)!important}' +
    '[data-molten-line="grad"]{background-image:linear-gradient(90deg,transparent calc(50% - .5px),rgba(255,255,255,.32) calc(50% - .5px),' +
      'rgba(255,255,255,.32) calc(50% + .5px),transparent calc(50% + .5px))!important}' +
    // one pill = one piece of glass: the arrow / icon buttons inside it stay clear
    '.button-secondary,.button-bordered{background-color:' + chip + '!important;box-shadow:none!important}' +
    '.button-secondary .button-secondary,.button-secondary .button,.button-bordered .button,.rpl-vote-button-group button,' +
    '[class*="button-group"] button{background-color:transparent!important;box-shadow:none!important}' +
    '.button-secondary .button:hover,.rpl-vote-button-group button:hover{background-color:rgba(255,255,255,.14)!important}';
  function darkOf(s) {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(s);
    if (!m) return false;
    const a = m[4] === undefined ? 1 : +m[4];
    return a >= 0.15 && 0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3] < 120;
  }
  const NOT_SURFACE = 'img,video,canvas,svg,picture,input,textarea,a,p,span:not([class]),faceplate-img,shreddit-player,shreddit-player-2';
  const THREAD = '[class*="threadline"],[class*="thread-line"],[class*="branchline"],[data-testid*="thread"],[class*="treeline"]';
  function pseudoLine(e, which) {
    const ps = getComputedStyle(e, which);
    if (!ps.content || ps.content === 'none') return false;
    const w = parseFloat(ps.width) || 0, h = parseFloat(ps.height) || 0;
    const thin = (w > 0 && w <= 3) || (h > 0 && h <= 3);
    const border = ['Top', 'Right', 'Bottom', 'Left'].some(k => parseFloat(ps['border' + k + 'Width']) > 0 && darkOf(ps['border' + k + 'Color']));
    return border || (thin && darkOf(ps.backgroundColor));
  }
  function threadLines(root) {
    for (const t of root.querySelectorAll(THREAD)) {
      if (t.textContent.trim()) continue;
      if (!t.hasAttribute('data-molten-pre') && pseudoLine(t, '::before')) t.setAttribute('data-molten-pre', '');
      if (!t.hasAttribute('data-molten-post') && pseudoLine(t, '::after')) t.setAttribute('data-molten-post', '');
      const bi = getComputedStyle(t).backgroundImage;
      if (bi && /gradient/.test(bi) && !t.hasAttribute('data-molten-line')) t.setAttribute('data-molten-line', 'grad');
      sweepList([t, ...t.querySelectorAll('*')]);
    }
  }
  const sweep = root => { sweepList(root.querySelectorAll('*')); threadLines(root); };
  function sweepList(list) {
    for (const e of list) {
      if (e.hasAttribute('data-molten-line') || e.hasAttribute('data-molten-orb') || e.matches(NOT_SURFACE)) continue;
      const cs = getComputedStyle(e);
      if (cs.display === 'none') continue;
      const r = e.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      const bgDark = darkOf(cs.backgroundColor);
      if (bgDark && (r.width <= 3 || r.height <= 3) && Math.max(r.width, r.height) >= 6) { e.setAttribute('data-molten-line', 'bg'); continue; }
      const borderDark = ['Top', 'Right', 'Bottom', 'Left'].some(k => parseFloat(cs['border' + k + 'Width']) > 0 &&
        cs['border' + k + 'Style'] !== 'none' && darkOf(cs['border' + k + 'Color']));
      if (borderDark && !e.textContent.trim()) e.setAttribute('data-molten-line', '');
      if (bgDark && r.width <= 64 && r.height <= 64) {
        // inside a pill: clear, so the pill reads as one piece
        let p = e.parentElement || (e.parentNode && e.parentNode.host), inPill = false;
        for (let i = 0; p && i < 4; i++, p = p.parentElement) {
          const pc = getComputedStyle(p).backgroundColor;
          if (!/rgba\(0, 0, 0, 0\)|transparent/.test(pc)) { inPill = true; break; }
        }
        e.setAttribute('data-molten-orb', inPill ? '' : 'chip');
      }
    }
  }

  const SHADOW = (() => {
    let sheet = null;
    try { sheet = new CSSStyleSheet(); } catch (e) { sheet = null; }
    const done = new WeakSet();
    const fallback = new Set();
    let adoptT = 0;
    let seekColor = '';
    let tokens = '';
    let chip = 'rgba(255,255,255,.18)';
    function css() {
      if (!ENABLED) return '';
      let c =
        // Reddit re-declares its colors inside its components, so the glass colors are set here too
        (tokens ? ':host,*{' + tokens + '}' : '') +
        // comment thread connectors are painted with the page color to hide the line under them; lines go white
        '.branchline{background:transparent!important;background-color:transparent!important}' +
        '.branchline,.threadline,[class*="threadline"],[class*="thread-line"]{border-color:rgba(255,255,255,.32)!important}' +
        // vote / comment / share pills and the comment box: white glass, not grey
        '.button-secondary,.button-bordered,[class*="bg-secondary-background"]{background-color:' + chip + '!important}' +
        '[part="container"],.input-container,textarea{background-color:transparent!important}' +
        MARK_CSS(chip) +
        // the "Suggested videos" screen at the end of a video: frosted glass over the last frame, white glass cards
        ':host div.recommendation-overlay,.recommendation-overlay{background:rgba(255,255,255,.07)!important;-webkit-backdrop-filter:blur(22px) saturate(1.35)!important;' +
          'backdrop-filter:blur(22px) saturate(1.35)!important;text-shadow:0 1px 3px rgba(0,0,0,.45)}' +
        '.recommendation-overlay a,.overlay-recommendations a{background:' + chip + '!important;border-color:rgba(255,255,255,.3)!important;' +
          'border-radius:14px!important}' +
        '.recommendation-overlay a:hover,.overlay-recommendations a:hover{background:rgba(255,255,255,.28)!important}' +
        '.recommendation-overlay [class*="text-coolgray"]{color:rgba(255,255,255,.85)!important}' +
        '.recommendation-overlay h3,.recommendation-overlay [class*="text-coolgray-200"]{color:#fff!important}';
      if (glass.clearVideo) {
        c += ':host,:host>div,video,[class*="container"],[class*="wrapper"],[part*="container"],[part*="video"]{' +
          'background-color:transparent!important;--color-media-background:transparent!important}' +
          'video{background:transparent!important}';
      }
      if (seekColor) c += 'shreddit-progress-bar{--slider-fill:' + seekColor + '!important}';
      return c;
    }
    function apply(sr) {
      if (!sr || done.has(sr)) return;
      done.add(sr);
      // new components restyle the page once they're in (see redrawPosts), so their buttons don't start out blank
      clearTimeout(adoptT); adoptT = setTimeout(redrawPosts, 400);
      if (sheet) {
        try { sr.adoptedStyleSheets = [...sr.adoptedStyleSheets, sheet]; return; } catch (e) { /* fall back below */ }
      }
      const st = document.createElement('style');
      st.textContent = css();
      sr.appendChild(st);
      fallback.add(st);
    }
    function refresh() {
      const c = css();
      if (sheet) { try { sheet.replaceSync(c); } catch (e) { /* ignore */ } }
      for (const st of [...fallback]) { if (st.isConnected) st.textContent = c; else fallback.delete(st); }
    }
    function setSeek(color) { if (color !== seekColor) { seekColor = color; refresh(); } }
    function setTokens(t, c) { if (t !== tokens || c !== chip) { tokens = t; chip = c; refresh(); } }
    refresh();
    return { apply, refresh, setSeek, setTokens };
  })();
  const refreshPlayerSheets = () => SHADOW.refresh();

  // One pass every 1.5 s: share the sheet into new players and comments, collect videos, set quality.
  // when a video ends Reddit shows its suggestions screen; style it straight away, not on the next scan
  const endWatched = new WeakSet();
  function watchEnd(v) {
    if (endWatched.has(v)) return;
    endWatched.add(v);
    const again = () => { for (const t of [30, 250, 800]) setTimeout(() => { if (ENABLED) scanPlayers(); }, t); };
    v.addEventListener('ended', again);
    v.addEventListener('emptied', again);
  }
  function scanPlayers() {
    const list = [...document.querySelectorAll('video')];
    // every part inside a player, however deep (the end-of-video suggestions screen sits a few levels in)
    const walk = (sr, depth) => {
      SHADOW.apply(sr);
      for (const v of sr.querySelectorAll('video')) { list.push(v); watchEnd(v); }
      if (depth >= 5) return;
      for (const inner of sr.querySelectorAll('*')) if (inner.shadowRoot) walk(inner.shadowRoot, depth + 1);
    };
    for (const h of document.querySelectorAll(PLAYERS)) if (h.shadowRoot) walk(h.shadowRoot, 0);
    // and the parts the videos themselves sit in, in case Reddit wraps the player in something new
    for (const v of list) {
      let root = v.getRootNode();
      for (let i = 0; root && root !== document && i < 6; i++) { SHADOW.apply(root); root = root.host && root.host.getRootNode(); }
    }
    for (const c of document.querySelectorAll(SHADOW_HOSTS)) {
      const sr = c.shadowRoot;
      if (!sr) continue;
      SHADOW.apply(sr);
      // parts nested one level deeper: looked for on the first few scans only (they render soon after)
      const n = hostLooks.get(c) || 0;
      if (n >= 3) continue;
      hostLooks.set(c, n + 1);
      for (const inner of sr.querySelectorAll('*')) if (inner.shadowRoot) { SHADOW.apply(inner.shadowRoot); if (ENABLED) sweep(inner.shadowRoot); }
      if (ENABLED && n >= 1) {   // after the colors above have settled
        sweep(sr);
        // comment pieces outside the component that carry no text (thread lines, connectors)
        sweepList([...c.querySelectorAll(':scope > div, :scope > span')].filter(e => !e.textContent.trim()));
        threadLines(c);
      }
    }
    if (ENABLED && glass.clearVideo) clearAroundPlayers();
    videoList = list;
    QUALITY.apply();
  }

  /* The black around a narrow (portrait) video is painted by the boxes wrapped around the player, not by
     the player itself: e.g. a bg-black wrapper, or the paused-frame picture behind the video. Walk up from
     each player to its post and clear any solid black box on the way. Each player is checked once. */
  const clearedPlayers = new WeakSet();
  function clearAroundPlayers() {
    for (const h of document.querySelectorAll('shreddit-player, shreddit-player-2')) {
      if (clearedPlayers.has(h)) continue;
      clearedPlayers.add(h);
      for (let e = h, i = 0; e && i < 8 && e.tagName !== 'SHREDDIT-POST' && e !== document.body; e = e.parentElement, i++) {
        const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(getComputedStyle(e).backgroundColor);
        if (m && (m[4] === undefined || +m[4] > 0.5) && +m[1] < 40 && +m[2] < 40 && +m[3] < 40) e.setAttribute('data-molten-vclear', '');
      }
    }
  }

  /* ---------- Video quality ----------
     Reddit lists every MP4 it has for a video in the player's packaged-media-json attribute, then picks
     one for you. "Best" (or a cap) switches the player to the one you want, keeping your place. */
  const QUALITY = (() => {
    const done = new WeakMap(); // video -> { url, at }
    const original = new Map(); // video we switched -> the file Reddit picked for it
    const file = u => { try { return new URL(u, location.href).pathname; } catch (e) { return u; } };
    // swap a video's file without losing its place, sound setting or play state
    function swap(v, url) {
      const t = v.currentTime, playing = !v.paused, muted = v.muted;
      v.src = url;
      v.addEventListener('loadedmetadata', () => {
        try { if (t > 0) v.currentTime = t; v.muted = muted; } catch (e) { /* ignore */ }
        if (playing) v.play().catch(() => { /* ignore */ });
      }, { once: true });
    }
    // Auto (or Molten off): give every video we switched its own file back
    function restore() {
      for (const [v, url] of original) {
        original.delete(v);
        done.delete(v);
        if (!v.isConnected) continue;
        const cur = v.currentSrc || v.getAttribute('src') || '';
        if (file(cur) !== file(url)) { swap(v, url); log('video quality -> back to Reddit\'s choice'); }
      }
    }
    function apply() {
      for (const v of original.keys()) if (!v.isConnected) original.delete(v);
      if (!ENABLED || !rd.videoQuality || rd.videoQuality === 'auto') { if (original.size) restore(); return; }
      const cap = { best: 1e9, '1080': 1080, '720': 720, '480': 480 }[rd.videoQuality] || 1e9;
      for (const h of document.querySelectorAll('shreddit-player, shreddit-player-2')) {
        const json = h.getAttribute('packaged-media-json');
        if (!json || !h.shadowRoot) continue;
        let opts;
        try {
          opts = JSON.parse(json).playbackMp4s.permutations.map(p => p.source).filter(s => s && s.url && s.dimensions);
        } catch (e) { continue; }
        if (!opts.length) continue;
        const side = s => Math.min(s.dimensions.width, s.dimensions.height); // "720p" = the short side
        opts.sort((a, b) => side(b) - side(a));
        const pick = opts.find(s => side(s) <= cap) || opts[opts.length - 1];
        const v = h.shadowRoot.querySelector('video');
        if (!v) continue;
        const cur = v.currentSrc || v.getAttribute('src') || '';
        if (!/packaged-media/.test(cur) || file(cur) === file(pick.url)) continue;
        const rec = done.get(v);
        if (rec && rec.url === pick.url && Date.now() - rec.at < 15000) continue; // Reddit fought back: don't loop
        done.set(v, { url: pick.url, at: Date.now() });
        if (!original.has(v)) original.set(v, cur);
        swap(v, pick.url);
        log('video quality ->', side(pick) + 'p');
      }
    }
    return { apply };
  })();

  /* ---------- Black-bar crop from the poster ----------
     Reddit's MP4 videos are served without permission to read their pixels, so the live crop can't look
     at the video. The poster (its first frame) can be fetched and measured instead, once per video. */
  const posterCrops = new Map(); // poster url -> fractions | null | 'pending'
  function barsOf(img) {
    const W = 64, H = Math.max(8, Math.round(64 * (img.naturalHeight || img.height) / (img.naturalWidth || img.width)));
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    const col = new Float32Array(W), row = new Float32Array(H);
    for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) {
      const i = (y * W + k) * 4, l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      col[k] += l / H; row[y] += l / W;
    }
    const T = 18;
    let x0 = 0, x1 = W - 1, y0 = 0, y1 = H - 1;
    while (x0 < x1 && col[x0] <= T) x0++;
    while (x1 > x0 && col[x1] <= T) x1--;
    while (y0 < y1 && row[y0] <= T) y0++;
    while (y1 > y0 && row[y1] <= T) y1--;
    const sw = (x1 - x0 + 1) / W, sh = (y1 - y0 + 1) / H;
    if (sw < 0.35 || sh < 0.35 || (sw > 0.97 && sh > 0.97)) return null;
    return { sx: x0 / W, sy: y0 / H, sw, sh };
  }
  function posterOf(v) {
    const host = v.getRootNode && v.getRootNode().host;
    return v.poster || (host && host.getAttribute('poster')) || '';
  }
  function posterCrop(url) {
    if (!isHttp(url)) return null;
    const c = posterCrops.get(url);
    if (c !== undefined) return c === 'pending' ? null : c;
    posterCrops.set(url, 'pending');
    TITLE.image(url).then(img => posterCrops.set(url, img ? barsOf(img) : null)).catch(() => posterCrops.set(url, null));
    return null;
  }
  function videos() {
    const now = Date.now();
    if (now - videoScanAt > 1500) { videoScanAt = now; scanPlayers(); }
    return videoList;
  }
  // the page element a video belongs to (videos sit inside Reddit's sealed-off player parts)
  function pageHost(n) {
    for (let i = 0; n && i < 8; i++) {
      const root = n.getRootNode();
      if (root === document) return n;
      n = root.host;
    }
    return n;
  }
  const inComments = v => { const h = pageHost(v); return !!(h && h.closest && h.closest('shreddit-comment, shreddit-comment-tree, #comment-tree')); };
  function findVideo() {
    if (lava.videoSource === 'off') return null;
    if (lava.videoSource === 'post' && !isPostPage() && !isProfile()) return null;
    const W = window.innerWidth, H = window.innerHeight;
    const post = isPostPage();
    let best = null, bestArea = 0;
    for (const v of videos()) {
      if (!v.isConnected || !(v.videoWidth > 16 && v.videoHeight > 16 && v.readyState >= 2)) continue;
      // a paused (or finished) video keeps its frame in the lava, but only the one already showing;
      // pausing doesn't swap the lava back to the thumbnail
      if ((v.paused || v.ended) && v !== lastVideoEl) continue;
      // on a post page only the post's own video counts, never GIFs / videos in the comments,
      // and it keeps driving the lava while you scroll down through the comments
      if (post) {
        const h = pageHost(v);
        if (inComments(v) || !(h && h.closest && h.closest('shreddit-post'))) continue;
        return v;
      }
      const r = v.getBoundingClientRect();
      const area = Math.max(0, Math.min(r.right, W) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
      // only a video that's mostly on screen takes over (not one just peeking in at the bottom)
      if (area < 0.5 * r.width * r.height || area < 20000) continue;
      if (area > bestArea) { best = v; bestArea = area; }
    }
    return best;
  }
  function ensureLayers() {
    if (!document.body) return;
    artLayers();
    if (!vCanvas || !vCanvas.isConnected) {
      vCanvas = document.body.querySelector(':scope > ' + SEL_VIDEO) || document.createElement('canvas');
      vCanvas.className = 'lava-video' + (vs.on ? ' on' : '');
      vCanvas.width = 128; vCanvas.height = 72;
      vCanvas.setAttribute('aria-hidden', 'true');
      document.body.prepend(vCanvas);
    }
    if (!document.body.querySelector(':scope > ' + SEL_BLOBS)) {
      const d = document.createElement('div');
      d.className = 'lava-blobs';
      d.setAttribute('aria-hidden', 'true');
      document.body.prepend(d);
    }
  }
  function removeLayers() {
    for (const n of document.querySelectorAll(SEL_ART + ',' + SEL_VIDEO + ',' + SEL_BLOBS)) n.remove();
    vCanvas = null;
    artNow = '';
    vs.drawn = false;
  }
  function setVideoOn(on) {
    if (on === vs.on) return;
    vs.on = on;
    if (vCanvas) vCanvas.classList.toggle('on', on);
    log('video background', on ? 'ON' : 'OFF');
  }
  function resetCrop() { vs.union = null; vs.samples = 0; vs.rect = null; vs.nextSample = 0; }

  function sampleCrop(v) {
    const W = 64;
    const H = Math.max(8, Math.round(W * v.videoHeight / v.videoWidth));
    if (!vs.small) {
      vs.small = document.createElement('canvas');
      vs.sctx = vs.small.getContext('2d', { willReadFrequently: true });
    }
    if (vs.small.width !== W || vs.small.height !== H) { vs.small.width = W; vs.small.height = H; }
    vs.sctx.drawImage(v, 0, 0, W, H);
    let d;
    try { d = vs.sctx.getImageData(0, 0, W, H).data; } catch (e) { vs.cropBroken = true; return; }
    const col = new Float32Array(W), row = new Float32Array(H);
    let total = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        col[x] += l / H; row[y] += l / W; total += l;
      }
    }
    if (total / (W * H) < 12) return;
    const T = 18;
    let x0 = 0, x1 = W - 1, y0 = 0, y1 = H - 1;
    while (x0 < x1 && col[x0] <= T) x0++;
    while (x1 > x0 && col[x1] <= T) x1--;
    while (y0 < y1 && row[y0] <= T) y0++;
    while (y1 > y0 && row[y1] <= T) y1--;
    const u = vs.union;
    vs.union = u ? { x0: Math.min(u.x0, x0), x1: Math.max(u.x1, x1), y0: Math.min(u.y0, y0), y1: Math.max(u.y1, y1) } : { x0, x1, y0, y1 };
    vs.samples++;
    if (vs.samples < 3) return;
    const b = vs.union, bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1;
    if (bw < W * 0.35 || bh < H * 0.35) { vs.rect = null; return; }
    const sx = b.x0 / W, sy = b.y0 / H, sw = bw / W, sh = bh / H;
    if (sw > 0.97 && sh > 0.97) { vs.rect = null; return; }
    vs.rect = { sx: sx * v.videoWidth, sy: sy * v.videoHeight, sw: sw * v.videoWidth, sh: sh * v.videoHeight };
  }

  function drawVideo(v) {
    const key = (v.currentSrc || '') + '|' + v.videoWidth + 'x' + v.videoHeight;
    if (key !== vs.key) { vs.key = key; resetCrop(); vs.drawn = false; vs.colorAt = 0; vs.unreadable = false; }
    const now = performance.now();
    const crop = CONFIG.videoCropBars && !vs.cropBroken;
    if (crop && now >= vs.nextSample) { sampleCrop(v); vs.nextSample = now + (vs.samples < 12 ? 1000 : 4000); }
    let r = (crop && vs.rect) || null;
    if (!r && CONFIG.videoCropBars && vs.cropBroken) {
      const f = posterCrop(posterOf(v));
      if (f) r = { sx: f.sx * v.videoWidth, sy: f.sy * v.videoHeight, sw: f.sw * v.videoWidth, sh: f.sh * v.videoHeight };
    }
    r = r || { sx: 0, sy: 0, sw: v.videoWidth, sh: v.videoHeight };
    const bw = Math.max(8, Math.min(1024, Math.round(CONFIG.videoWidth) || 128));
    const bh = Math.min(512, Math.max(16, Math.round(bw * r.sh / r.sw)));
    if (!vs.buf) { vs.buf = document.createElement('canvas'); vs.bctx = vs.buf.getContext('2d'); }
    if (vs.buf.width !== bw || vs.buf.height !== bh) { vs.buf.width = bw; vs.buf.height = bh; }
    vs.bctx.drawImage(v, r.sx, r.sy, r.sw, r.sh, 0, 0, bw, bh);
    if (vCanvas) {
      // centred on the video on screen (the part without bars), or on the window if it can't be placed
      const shown = gwShown(v, v.videoWidth, v.videoHeight, r);
      const o = shown && gwCentreFrame(vs.buf, { sx: 0, sy: 0, sw: bw, sh: bh }, shown.rect, vCanvas, Math.max(192, bw));
      if (!o) {
        if (vCanvas.width !== bw || vCanvas.height !== bh) { vCanvas.width = bw; vCanvas.height = bh; }
        vCanvas.getContext('2d').drawImage(vs.buf, 0, 0);
      }
      gwCentred(vCanvas, o);
      vs.moved = false;
    }
    vs.lastTime = v.currentTime;
    vs.drawn = true;
    // the playing video's own colour for the title bar, seek bar and wax, every 2 seconds, as Molten Tools does on
    // YouTube (Reddit streams its videos from the page, so their frames can be read; if one can't, the poster's stays)
    if (!vs.unreadable && now >= vs.colorAt) {
      vs.colorAt = now + 2000;
      const col = TITLE.fromFrame(vs.buf);
      if (col === false) vs.unreadable = true;
      else if (col) try { waxWant = col; } catch (e) { /* the wax comes later in the script */ }
    }
  }

  /* ---------- on/off ---------- */
  const lavaActive = () => ENABLED && lava.on;
  /* ---------- Enhanced lava: the blobs drawn as wax on the GPU ---------- */
  // glassware:lavacore start: The lava's motion, stamped by tools/lava.py from tools/lava/core.js; edit it there
  // gwLavaCore(o): the lava's motion, written once for every Molten script. The random shape of the motion is rolled
  // once (and again on Shuffle, or per song for the blobs); speed and amount scale it, so moving those sliders changes
  // the motion smoothly and keeps its place in the cycle. Enhanced lava's wax follows the same blob paths.
  //   o.prefix    keyframe names start with it ('lava', 'mfd')
  //   o.art       selector list of the picture and video layers (pulse, drift, tilt)
  //   o.blobs     selector list of the blob layer (background-position paths)
  //   o.motion()  { speed, amount } of the profile in use
  //   o.pale()    the lighter wax colour every other blob gets
  // Returns:
  //   art()            the CSS (keyframes and rule) for the picture and video layers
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
      return css + o.art + '{animation-name:' + p + '-pulse-r' + n + ',' + p + '-drift-r' + n + ',' + p + '-tilt-r' + n + ';' +
        'animation-duration:' + durs.map(x => r1(x) + 's').join(',') + ';animation-delay:' + delays.map(x => r1(x) + 's').join(',') + '}';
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

  // gwCentred(layer, o): the motion of a layer whose picture is centred on its media (o from gwCentreFrame) pivots on the
  // media's centre; with o null it pivots on the layer's own centre, as it always did.
  function gwCentred(layer, o) {
    layer.style.transformOrigin = o ? o.ox + ' ' + o.oy : '';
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

  // gwCentreFrame(src, part, rect, out, width, layer): the lava's picture filling the background, centred on the media
  // it comes from (the album art, the video, the post's picture) instead of the window. Draws part ({ sx, sy, sw, sh }
  // of src, a picture, video or canvas) into the canvas `out`, which fills the lava layer `layer` (out itself by default),
  // with the picture's centre on the centre of `rect` (where that part shows, in window pixels, from gwShown), zoomed
  // like the lava always was (covering the layer) and as much more as it takes to still cover it from there, so no side
  // is left empty when the media sits off-centre. The layer's place is read from its computed style, untransformed (its
  // on-screen box moves with the pulse and tilt; and a phone's vh isn't its window height). Sizes out to the layer's
  // shape at the given width. Returns the media's centre in the layer as transform-origin percentages ({ ox, oy }) for
  // gwCentred, so pulse and tilt pivot on the media (the drift still wanders around it); null if nothing showed.
  function gwCentreFrame(src, part, rect, out, width, layer) {
    const el = layer || out, cs = getComputedStyle(el), px = v => parseFloat(v) || 0, base = gwFixedBase(el);
    const lw = px(cs.width), lh = px(cs.height), ox = base.x + px(cs.left), oy = base.y + px(cs.top);
    if (lw < 2 || lh < 2 || part.sw < 1 || part.sh < 1) return null;
    const cw = Math.max(16, Math.round(width || 256)), ch = Math.max(16, Math.round(cw * lh / lw));
    if (out.width !== cw || out.height !== ch) { out.width = cw; out.height = ch; }
    const x = out.getContext('2d'), fx = cw / lw, fy = ch / lh;
    // the media's centre in the layer, and the size that covers the layer from there: twice the way to its far edges
    const cx = rect.left + rect.width / 2 - ox, cy = rect.top + rect.height / 2 - oy;
    const k = Math.max(2 * Math.max(cx, lw - cx) / part.sw, 2 * Math.max(cy, lh - cy) / part.sh), dw = part.sw * k, dh = part.sh * k;
    x.clearRect(0, 0, cw, ch);
    x.drawImage(src, part.sx, part.sy, part.sw, part.sh, (cx - dw / 2) * fx, (cy - dh / 2) * fy, dw * fx, dh * fy);
    return { ox: (cx / lw * 100).toFixed(2) + '%', oy: (cy / lh * 100).toFixed(2) + '%' };
  }
  // glassware:lavacore end
  // glassware:lava start: Enhanced lava, stamped by tools/lava.py from tools/lava/lava.js; edit it there
  // Enhanced lava: wax drawn on the GPU (WebGL2), ported from Glass Arcade's lamp. One source, tools/lava/lava.js,
  // stamped into every lava script by tools/lava.py; edit it there. The wax replaces a script's CSS blobs and sits
  // over its media, which stays the liquid: the canvas is see-through except where there's wax.
  //   gwLava(o) -> { ok, el, start(), stop(), destroy() }   or { ok: false } when it can't run (no WebGL2, a shader
  //   that won't compile): the script keeps its own blobs. Nothing is ever logged.
  //   o.z         the canvas's z-index (the blobs' place)
  //   o.scene(t, W, H)  the wax this frame: [{ x, y, r, layer }] in css px (layer 0 back, 4 far, 1 middle, 2 front)
  //   o.colors()  { body: [r, g, b] } 0..255: the colour the wax takes (the rest is derived from it)
  //   o.look()    { clear: 0..1, day: 0..1, rim: true|false }: clear liquid like glue or solid wax; daylight for light
  //               themes; a glowing rim and wet shine on every shape (eased in and out over a few frames)
  //   o.light     true on phones: half resolution, 30 fps, one sharp layer, no blur chain
  //   o.lost()    the GPU dropped the context: show your own blobs until o.back() is called
  function gwLava(o) {
    const VS = `#version 300 es
  in vec2 aPos; out vec2 vUv;
  void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
    // The lava pass: the wax as metaball fields in depth layers, shaded as a glossy translucent material in a
    // studio of softboxes. Written premultiplied over a clear background, so the page's media shows through.
    const LAVA = `#version 300 es
  precision highp float; precision highp int;
  uniform vec2 uRes; uniform float uTime; uniform float uScale; uniform highp sampler2D uData;
  uniform vec3 uHot, uBody, uDeep, uRimA, uRimB, uBg0;
  uniform vec2 uTilt; uniform float uDay; uniform float uClear; uniform float uLayers;
  uniform float uRim;   // 1 = a glowing rim just inside each shape's edge, and wet white highlights (so shapes read apart)
  layout(location = 0) out vec4 outColor;
  float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p)));
  uint h = q.x * 1597334677u ^ q.y * 3812015801u;
  h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16;
  return float(h & 0xffffffu) / 16777215.0;
  }
  float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  const float REACH = 1.9;
  const float KS = 2.6462;
  vec4 F; vec4 RL; vec2 G0; vec2 G1; vec2 G2; vec2 G4; vec4 C0; vec4 C1; vec4 C2; vec4 C4;
  // data texture (512 x 8): row 0 x, y, r, layer; row 1 x2, y2, kind, 0; row 2 colour, amount;
  // row 3 the 16 x 32 cells (list start, count); rows 4-7 the lists, four blob indices a texel
  void fields(vec2 p) {
  F = vec4(0.0); RL = vec4(0.0); G0 = vec2(0.0); G1 = vec2(0.0); G2 = vec2(0.0); G4 = vec2(0.0);
  C0 = vec4(0.0); C1 = vec4(0.0); C2 = vec4(0.0); C4 = vec4(0.0);
  int cx = clamp(int(p.x / uRes.x * 16.0), 0, 15), cy = clamp(int(p.y / uRes.y * 32.0), 0, 31);
  vec4 cell = texelFetch(uData, ivec2(cy * 16 + cx, 3), 0);
  int start = int(cell.x + 0.5), count = int(cell.y + 0.5);
  for (int j = 0; j < 8192; j++) {
    if (j >= count) break;
    int kk = start + j;
    vec4 iv = texelFetch(uData, ivec2((kk >> 2) & 511, 4 + (kk >> 11)), 0);
    int i = int(iv[kk & 3] + 0.5);
    vec4 b = texelFetch(uData, ivec2(i, 0), 0);
    vec4 e = texelFetch(uData, ivec2(i, 1), 0);
    vec2 d = p - b.xy;
    if (e.z > 1.5) { float l = length(d); d = d / max(l, 1e-4) * (l - e.x); }
    else if (e.z > 0.5) { vec2 ab = e.xy - b.xy; float hh = clamp(dot(d, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0); d -= ab * hh; }
    float R2 = b.z * b.z * (REACH * REACH);
    float q = dot(d, d) / R2;
    if (q >= 1.0) continue;
    float k = 1.0 - q, w = k * k * k * KS;
    vec2 gr = (-6.0 * k * k * KS / R2) * d;
    vec4 bc = texelFetch(uData, ivec2(i, 2), 0);
    vec4 col = vec4(mix(uBody, bc.rgb, bc.a), bc.a) * w;
    int L = int(b.w + 0.01);
    if (L == 0) { F.x += w; RL.x += w * b.z; G0 += gr; C0 += col; }
    else if (L == 1) { F.y += w; RL.y += w * b.z; G1 += gr; C1 += col; }
    else if (L == 2) { F.z += w; RL.z += w * b.z; G2 += gr; C2 += col; }
    else { F.w += w; RL.w += w * b.z; G4 += gr; C4 += col; }
  }
  RL /= max(F, vec4(1e-5));
  }
  float softbox(vec3 R, vec3 Ld, vec3 T, vec2 hsz, float soft) {
  float c = dot(R, Ld);
  if (c <= 0.0) return 0.0;
  vec3 pr = R / c - Ld; vec3 B = cross(Ld, T);
  vec2 q = abs(vec2(dot(pr, T), dot(pr, B))) - hsz;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return 1.0 - smoothstep(-soft, soft, d);
  }
  vec3 environment(vec3 R, float soft) {
  vec2 tl = uTilt * 0.25;
  vec3 key = normalize(vec3(-0.55 - tl.x, -0.62 - tl.y, 0.56));
  vec3 fill = normalize(vec3(0.62 - tl.x, -0.42 - tl.y, 0.66));
  vec3 strip = normalize(vec3(0.9 - tl.x, 0.05, 0.42));
  vec3 below = normalize(vec3(0.0, 1.0, 0.06));
  vec3 above = normalize(vec3(-0.1, -1.0, 0.08));
  vec3 c = vec3(0.0);
  c += vec3(1.0, 0.96, 0.9) * 26.0 * softbox(R, key, normalize(vec3(1.0, -0.6, 0.0)), vec2(0.2, 0.11), 0.025 + soft);
  c += vec3(1.0, 0.97, 0.93) * 9.0 * softbox(R, key, normalize(vec3(1.0, -0.6, 0.0)), vec2(0.55, 0.4), 0.2 + soft);
  c += vec3(1.0, 0.98, 0.95) * 18.0 * softbox(R, fill, normalize(vec3(1.0, 0.9, 0.0)), vec2(0.07, 0.045), 0.015 + soft);
  c += vec3(1.0) * 9.0 * softbox(R, strip, vec3(0.0, 1.0, 0.0), vec2(0.5, 0.03), 0.015 + soft);
  c += uRimB * 4.0 * softbox(R, below, vec3(1.0, 0.0, 0.0), vec2(1.4, 0.16), 0.12 + soft);
  c += uRimA * 1.6 * softbox(R, above, vec3(1.0, 0.0, 0.0), vec2(1.2, 0.12), 0.1 + soft);
  float up = R.y;
  c += mix(vec3(0.008, 0.007, 0.01), uBg0 * 0.8 + 0.012, smoothstep(-0.3, 0.9, up));
  c += uDay * vec3(0.62, 0.63, 0.66) * (0.55 + 0.45 * smoothstep(-0.6, 0.8, up));
  return c;
  }
  vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  vec3 grade(vec3 c) {
  float l = max(max(c.r, c.g), c.b);
  float m = aces(vec3(l)).r;
  vec3 o = c * (m / max(l, 1e-4));
  return mix(o, vec3(m), smoothstep(0.75, 2.5, l) * 0.3);
  }
  // one layer, premultiplied (blur in design units: how far out of focus it is)
  vec4 shadeLayer(int layer, vec2 p, float blur, float dim) {
  float f = layer == 0 ? F.x : layer == 1 ? F.y : layer == 2 ? F.z : F.w;
  if (f < 0.02) return vec4(0.0);
  vec2 g = layer == 0 ? G0 : layer == 1 ? G1 : layer == 2 ? G2 : G4;
  float rl = layer == 0 ? RL.x : layer == 1 ? RL.y : layer == 2 ? RL.z : RL.w;
  vec4 cc = (layer == 0 ? C0 : layer == 1 ? C1 : layer == 2 ? C2 : C4) / max(f, 1e-5);
  vec3 base = cc.rgb;
  float gl = length(g);
  float edgeW = clamp((0.8 + blur * uScale) * gl, 0.002, 0.85);
  float cover = smoothstep(1.0 - edgeW, 1.0 + edgeW, f);
  float halo = smoothstep(0.02, 1.0, f);
  vec3 glow = base * halo * halo * 0.1 * dim;
  float c3 = pow(max(f, 1e-4) / KS, 1.0 / 3.0);
  float hn = sqrt(max(REACH * REACH * c3 - (REACH * REACH - 1.0), 0.0));
  float dh = (REACH * REACH / 3.0) * pow(max(f, 1e-4) / KS, -2.0 / 3.0) / KS / (2.0 * max(hn, 0.05));
  vec2 slope = rl * dh * g;
  vec2 q = p / uScale;
  float h = clamp(hn, 0.0, 1.0);
  slope += (vec2(vnoise(q * 0.09 + uTime * 0.05), vnoise(q * 0.09 + 17.0 - uTime * 0.04)) - 0.5) * 0.35 * h;
  vec3 n = normalize(vec3(-slope, 1.0));
  vec3 deep = pow(base, vec3(1.8)) * 0.7;
  vec3 hot = mix(base, mix(uHot, vec3(1.0, 0.9, 0.6), 0.3), 0.45);
  float thick = smoothstep(0.0, 0.9, h);
  vec3 albedo = mix(mix(base, deep, 0.5), mix(base, hot, 0.35), thick);
  vec3 key = normalize(vec3(-0.55 - uTilt.x * 0.25, -0.62 - uTilt.y * 0.25, 0.56));
  float wrap = clamp((dot(n, key) + 0.45) / 1.45, 0.0, 1.0);
  vec3 diffuse = albedo * (0.14 + 0.95 * wrap);
  float rimThin = pow(1.0 - h, 2.2);
  float fromBelow = clamp(n.y * 0.8 + 0.4, 0.0, 1.0);
  vec3 sss = base * base * 1.4 * rimThin * (0.2 + 0.6 * fromBelow);
  vec3 V = vec3(0.0, 0.0, 1.0);
  float fres = 0.045 + 0.955 * pow(1.0 - clamp(n.z, 0.0, 1.0), 5.0);
  float soft = 0.015 + blur * 0.03;
  vec3 spec = environment(reflect(-V, n), soft) * fres;
  vec2 gp = q / 1.5; vec2 cell = floor(gp);
  float gh = hash(cell + float(layer) * 17.0);
  vec2 gc = cell + vec2(hash(cell + 5.3), hash(cell + 9.1));
  float sparkle = step(0.991, gh) * smoothstep(0.25, 0.0, length(gp - gc)) * (0.5 + 0.5 * sin(uTime * 2.3 + gh * 50.0)) * h / (1.0 + blur);
  vec3 c = diffuse * (1.0 - fres) + sss + spec + sparkle * 1.2;
  float a = 1.0;
  if (uClear > 0.001) {
    // clear but milky like glue, lightly tinted, lumpy; what's behind shows through where it's thin
    vec3 glue = mix(vec3(0.83, 0.85, 0.9), base, min(1.0, 0.66 + 0.12 * uDay));
    vec2 lump = ((vec2(vnoise(q * 0.055 + uTime * 0.03), vnoise(q * 0.055 + 9.0 - uTime * 0.025)) - 0.5) * 0.7
               + (vec2(vnoise(q * 0.12 + 3.0), vnoise(q * 0.12 + 21.0)) - 0.5) * 0.18) * h;
    vec3 ng = normalize(vec3(-slope - lump, 1.0));
    float path = h * (2.0 + 2.6 * uDay);
    vec3 absorb = exp(-(1.0 - clamp(glue, 0.02, 0.98)) * path * 0.7);
    float wrapG = clamp((dot(ng, key) + 0.6) / 1.6, 0.0, 1.0);
    vec3 milk = glue * (0.2 + 0.34 * thick) * (0.45 + 0.75 * wrapG) * (1.0 - 0.45 * uDay);
    float fresG = 0.04 + 0.96 * pow(1.0 - clamp(ng.z, 0.0, 1.0), 4.0);
    vec3 sheen = environment(reflect(-V, ng), soft + 0.09) * fresG;
    float rimG = smoothstep(0.55, 0.05, ng.z);
    float band = smoothstep(0.75, 0.4, ng.z) * (1.0 - rimG);
    float caustic = pow(clamp(dot(normalize(ng.xy + 1e-4), -normalize(key.xy)), 0.0, 1.0), 3.0) * smoothstep(0.2, 0.9, h);
    vec3 light = milk + glue * caustic * 0.35 + vec3(0.9, 0.93, 1.0) * rimG * 0.22 + sheen + sparkle * 0.5;
    vec3 transmit = absorb * (1.0 - band * (0.45 + 0.25 * uDay)) * (1.0 - fresG * (1.0 - 0.5 * uDay)) * mix(0.78, 0.7, uDay);
    float through = dot(transmit, vec3(0.3333));
    // the media behind shows through at the transmission; the tint it would take is put back as light
    vec3 clearC = (light + glue * 0.18 * (1.0 - through)) / max(1.0 - through, 0.05);
    c = mix(c, clearC, uClear);
    a = mix(1.0, 1.0 - through, uClear);
  }
  c *= mix(1.0, 1.35, uDay);
  // the rim (a setting, on by default): a bright band just inside every shape's edge, half the wax's own colour and
  // half the light from below (a cooler step, like a jelly sweet lit from behind), and crisp wet highlights on top.
  // It's laid on premultiplied, so on clear wax the band is as solid as on solid wax.
  if (uRim > 0.001) {
    float dpx = (f - 1.0) / max(gl, 1e-5), wr = uScale;
    vec3 sb = base / max(max(base.r, max(base.g, base.b)), 1e-3);
    vec3 tr = uRimB / max(max(uRimB.r, max(uRimB.g, uRimB.b)), 1e-3);
    vec3 rimC = mix(sb, tr, 0.5) * mix(1.4, 1.2, uDay);   // brighter in the dark, so shapes still read at night
    float band = (1.0 - smoothstep(wr * 2.0, wr * 7.0, dpx)) * step(-wr, dpx);
    float rimA = clamp(band * 0.85 + pow(rimThin, 1.6) * 0.12, 0.0, 1.0) * (1.0 - smoothstep(0.5, 4.0, blur));
    float k = rimA * 0.9 * uRim;
    vec3 P = c * a * (1.0 - k) + rimC * k;
    a = a * (1.0 - k) + k;
    vec3 Rw = reflect(-V, n);
    float wet = smoothstep(0.86, 0.91, dot(Rw, key)) + 0.8 * smoothstep(0.93, 0.96, dot(Rw, normalize(vec3(0.6, -0.35, 0.72))));
    P += vec3(1.0) * wet * smoothstep(0.15, 0.6, h) * 1.1 / (1.0 + blur) * uRim;
    c = P / max(a, 1e-4);
    glow += sb * halo * halo * 0.1 * dim * uRim;
  }
  c = grade(c);
  // out of focus: in the dark it sinks into shadow, in daylight it fades
  c *= mix(dim, 1.0, uDay); a *= mix(1.0, dim, uDay);
  glow = grade(glow) * (1.0 - 0.85 * uClear) * (1.0 - 0.8 * uDay);
  float A = a * cover;
  return vec4(c * A + glow * (1.0 - cover), A);
  }
  vec4 over(vec4 top, vec4 under) { return top + under * (1.0 - top.a); }
  void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 wob = vec2(vnoise(p / uScale * 0.03 + vec2(uTime * 0.11, 0.0)), vnoise(p / uScale * 0.03 + vec2(5.0, uTime * 0.09))) - 0.5;
  fields(p + wob * 5.0 * uScale);
  vec4 col = vec4(0.0);
  if (uLayers > 0.5) {
    col = shadeLayer(0, p, 11.0, 0.55);
    col = over(shadeLayer(4, p, 1.6, 0.9), col);
    col = over(shadeLayer(1, p, 0.0, 1.0), col);
    col = over(shadeLayer(2, p, 5.0, 1.0), col);
  } else col = shadeLayer(1, p, 0.0, 1.0);
  outColor = col;
  }`;
    // One step of the blur chain, each half the size of the last (by hand: mipmaps come out blocky on some GPUs).
    const DOWN = `#version 300 es
  precision highp float;
  in vec2 vUv; uniform sampler2D uA; uniform vec2 uTexel;
  out vec4 oA;
  void main() {
  vec2 d = uTexel * 0.75;
  oA = 0.25 * (textureLod(uA, vUv + vec2(d.x, d.y), 0.0) + textureLod(uA, vUv + vec2(-d.x, d.y), 0.0)
             + textureLod(uA, vUv + vec2(d.x, -d.y), 0.0) + textureLod(uA, vUv + vec2(-d.x, -d.y), 0.0));
  }`;
    // The composite: the lava up to full size with a little lens fringing, and bloom from the blur chain.
    // (Panels frost themselves with CSS backdrop-filter over this canvas.)
    const COMP = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uLava, uL1, uL2, uL3, uL4, uL5;
  uniform float uDay; uniform float uBloom;
  out vec4 outColor;
  vec4 stepL(int i, vec2 uv) {
  if (i <= 0) return textureLod(uLava, uv, 0.0);
  if (i == 1) return textureLod(uL1, uv, 0.0);
  if (i == 2) return textureLod(uL2, uv, 0.0);
  if (i == 3) return textureLod(uL3, uv, 0.0);
  if (i == 4) return textureLod(uL4, uv, 0.0);
  return textureLod(uL5, uv, 0.0);
  }
  vec4 lavaLod(vec2 uv, float lod) {
  lod = clamp(lod, 0.0, 5.0); float fl = floor(lod); int i = int(fl);
  vec4 a = stepL(i, uv);
  return lod - fl < 0.01 ? a : mix(a, stepL(i + 1, uv), lod - fl);
  }
  void main() {
  vec2 cd = vUv - 0.5; float ca = dot(cd, cd) * 0.006;
  vec4 m = textureLod(uLava, vUv, 0.0);
  vec4 col = vec4(textureLod(uLava, vUv + cd * ca, 0.0).r, m.g, textureLod(uLava, vUv - cd * ca, 0.0).b, m.a);
  if (uBloom > 0.5) {
    vec3 bl = max(lavaLod(vUv, 2.5).rgb - 0.6, 0.0) * 0.6 + max(lavaLod(vUv, 4.0).rgb - 0.5, 0.0) * 0.5
            + max(lavaLod(vUv, 5.5).rgb - 0.42, 0.0) * 0.4;
    col.rgb += bl * (1.0 - 0.8 * uDay);
  }
  outColor = col;
  }`;
    const TW = 512, TH = 8, NB = 512, CX = 16, CY = 32, CELLS = CX * CY, IDX = TW * 4 * 4, STEPS = 5;
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    // the tiny turn keeps the browser from culling the canvas under an opaque bar fixed or sticky across the top of
    // the page (Reddit's, YouTube's): it works out the hidden part from the top but takes it off the bottom of a WebGL
    // canvas, so the wax stopped that bar's height above the bottom. A turned layer is never culled; the corners
    // move less than a thousandth of a pixel
    cv.style.cssText = 'position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;pointer-events:none!important;' +
      'transform:rotate(0.0001deg)!important;' +
      'z-index:' + o.z + '!important;display:block!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important';
    let gl = null;
    try { gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false }); } catch (e) { gl = null; }
    if (!gl) return { ok: false };
    let progs, vbo, dataTex, lava = 0, fbo = 0, lw = 0, lh = 0;
    const stepT = [], stepF = [], stepW = [], stepH = [];
    const data = new Float32Array(TW * TH * 4);
    const cellCount = new Int32Array(CELLS), cellStart = new Int32Array(CELLS), cellFill = new Int32Array(CELLS);
    const bx0 = new Int32Array(NB), bx1 = new Int32Array(NB), by0 = new Int32Array(NB), by1 = new Int32Array(NB);
    function shader(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }
    function program(fs) {
      const v = shader(gl.VERTEX_SHADER, VS), f = shader(gl.FRAGMENT_SHADER, fs);
      if (!v || !f) return null;
      const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    }
    function texture(w, h, internal, format, type, filter) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, internal, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    let half = false;   // RGBA16F targets when the GPU can render to them: smoother wax, no banding in the glow
    function setup() {
      const pl = program(LAVA), pd = program(DOWN), pc = program(COMP);
      if (!pl || !pd || !pc) return false;
      progs = { lava: pl, down: pd, comp: pc };
      half = !!gl.getExtension('EXT_color_buffer_float');
      vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      dataTex = texture(TW, TH, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
      lava = 0; lw = lh = 0;
      return true;
    }
    if (!setup()) return { ok: false };
    function rt(w, h) {
      return half ? texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR) : texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    }
    function fb(t) {
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      return f;
    }
    // the canvas: the window's size at up to 1.5 device pixels per css pixel
    let W = 0, H = 0, cssW = 1, cssH = 1;
    function size() {
      cssW = Math.max(1, innerWidth); cssH = Math.max(1, innerHeight);
      const k = Math.min(1.5, devicePixelRatio || 1);
      const w = Math.max(1, Math.round(cssW * k)), h = Math.max(1, Math.round(cssH * k));
      if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; }
      W = w; H = h;
    }
    const quality = o.light ? 0.5 : 0.7;
    let autoScale = 1, slowAvg = 0, settle = 0, lastFrame = 0, targetMs = 16.7, deltas = [];
    function targets() {
      const q = quality * autoScale;
      const w = Math.max(64, Math.round(W * q / 8) * 8), h = Math.max(64, Math.round(H * q / 8) * 8);
      if (w === lw && h === lh && lava) return;
      if (lava) { gl.deleteTexture(lava); gl.deleteFramebuffer(fbo); for (let i = 0; i < STEPS; i++) { gl.deleteTexture(stepT[i]); gl.deleteFramebuffer(stepF[i]); } }
      lw = w; lh = h; lava = rt(w, h); fbo = fb(lava);
      let sw = w, sh = h;
      for (let i = 0; i < STEPS; i++) {
        sw = Math.max(1, (sw + 1) >> 1); sh = Math.max(1, (sh + 1) >> 1);
        stepW[i] = sw; stepH[i] = sh; stepT[i] = rt(sw, sh); stepF[i] = fb(stepT[i]);
      }
    }
    // the frame-time adapter: when frames run long the lava pass shrinks a step (down to 0.5x of the window on
    // a computer), and grows back once they recover
    const floor = o.light ? 1 : 0.5 / quality;
    function pace(now) {
      if (lastFrame) {
        const ms = now - lastFrame;
        if (deltas.length < 30) { deltas.push(ms); if (deltas.length === 30) targetMs = Math.max(6, deltas.slice().sort((a, b) => a - b)[15]); }
        if (ms < 100) slowAvg += ((slowAvg || ms) - slowAvg) * 0 + (ms - slowAvg) * 0.05;
        if (++settle > 240) {
          if (slowAvg > targetMs * 1.25 && autoScale > floor + 1e-6) { autoScale = Math.max(floor, autoScale - 0.1); settle = 0; }
          else if (slowAvg < targetMs * 1.03 && autoScale < 1 && settle > 900) { autoScale = Math.min(1, autoScale + 0.1); settle = 0; }
        }
      }
      lastFrame = now;
    }
    // the blobs, packed with the screen cut into 16 x 32 cells, each listing only the blobs that reach it
    function pack(blobs, k) {
      const n = Math.min(blobs.length, NB), cw = lw / CX, ch = lh / CY, margin = 6 * k;
      cellCount.fill(0);
      for (let i = 0; i < n; i++) {
        const b = blobs[i], x = b.x * k, y = b.y * k, r = b.r * k;
        let d = i * 4;
        data[d] = x; data[d + 1] = y; data[d + 2] = r; data[d + 3] = b.layer;
        d = (TW + i) * 4; data[d] = 0; data[d + 1] = 0; data[d + 2] = 0; data[d + 3] = 0;
        d = (2 * TW + i) * 4;
        if (b.rgb) { data[d] = b.rgb[0] / 255; data[d + 1] = b.rgb[1] / 255; data[d + 2] = b.rgb[2] / 255; data[d + 3] = 1; }
        else { data[d] = data[d + 1] = data[d + 2] = data[d + 3] = 0; }
        const reach = r * 1.9 + margin;
        bx0[i] = Math.max(0, Math.floor((x - reach) / cw)); bx1[i] = Math.min(CX - 1, Math.floor((x + reach) / cw));
        by0[i] = Math.max(0, Math.floor((y - reach) / ch)); by1[i] = Math.min(CY - 1, Math.floor((y + reach) / ch));
        for (let cy = by0[i]; cy <= by1[i]; cy++) for (let cx = bx0[i]; cx <= bx1[i]; cx++) cellCount[cy * CX + cx]++;
      }
      let total = 0;
      for (let c = 0; c < CELLS; c++) { cellStart[c] = total; total += cellCount[c]; cellFill[c] = 0; }
      for (let i = 0; i < n; i++)
        for (let cy = by0[i]; cy <= by1[i]; cy++) for (let cx = bx0[i]; cx <= bx1[i]; cx++) {
          const c = cy * CX + cx, kk = cellStart[c] + cellFill[c];
          if (kk >= IDX) continue;
          cellFill[c]++;
          data[((4 + (kk >> 11)) * TW + ((kk >> 2) & 511)) * 4 + (kk & 3)] = i;
        }
      for (let c = 0; c < CELLS; c++) { const d = (3 * TW + c) * 4; data[d] = cellStart[c]; data[d + 1] = cellFill[c]; }
    }
    const lin = c => c / 255;
    const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    function palette() {
      const c = (o.colors && o.colors()) || {};
      const body = (c.body || [255, 140, 90]).map(lin);
      return {
        hot: mixc(body, [1, 1, 1], 0.45), body, deep: body.map(v => v * 0.45),
        rimA: mixc(body, [1, 1, 1], 0.6), rimB: mixc(body, [1, 0.8, 0.5], 0.35), bg0: body.map(v => v * 0.35),
      };
    }
    function quad() { gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    const t0 = performance.now();
    let rimK = null;   // starts where the setting is; eases after that
    function draw(now) {
      size(); targets();
      const t = (now - t0) / 1000, k = lw / cssW, L = o.look ? o.look() : { clear: 1, day: 0 }, P = palette();
      const rimTo = L.rim === false ? 0 : 1; rimK = rimK === null ? rimTo : rimK + (rimTo - rimK) * 0.1;
      let blobs = o.scene(t, cssW, cssH) || [];
      // one sharp layer: the out-of-focus back and far wax is left out, the rest drawn sharp
      if (o.light) blobs = blobs.filter(b => b.layer === 1 || b.layer === 2).map(b => Object.assign({}, b, { layer: 1 }));
      // lava pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, lw, lh);
      gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const pl = progs.lava, u = pl.u; gl.useProgram(pl.p);
      gl.uniform2f(u.uRes, lw, lh); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uScale, lw / 400);
      gl.uniform2f(u.uTilt, 0, -1); gl.uniform1f(u.uDay, L.day); gl.uniform1f(u.uClear, L.clear); gl.uniform1f(u.uLayers, o.light ? 0 : 1); gl.uniform1f(u.uRim, rimK);
      for (const [n, v] of [['uHot', P.hot], ['uBody', P.body], ['uDeep', P.deep], ['uRimA', P.rimA], ['uRimB', P.rimB], ['uBg0', P.bg0]]) if (u[n]) gl.uniform3fv(u[n], v);
      pack(blobs, k);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dataTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TW, TH, gl.RGBA, gl.FLOAT, data);
      gl.uniform1i(u.uData, 0);
      quad();
      // the blur chain (not on the light tier)
      if (!o.light) {
        const pd = progs.down; gl.useProgram(pd.p); gl.uniform1i(pd.u.uA, 0);
        for (let i = 0; i < STEPS; i++) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, stepF[i]); gl.viewport(0, 0, stepW[i], stepH[i]);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, i ? stepT[i - 1] : lava);
          gl.uniform2f(pd.u.uTexel, 1 / (i ? stepW[i - 1] : lw), 1 / (i ? stepH[i - 1] : lh));
          quad();
        }
      }
      // composite onto the canvas
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const pc = progs.comp; gl.useProgram(pc.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, lava); gl.uniform1i(pc.u.uLava, 0);
      for (let i = 0; i < STEPS; i++) { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, o.light ? lava : stepT[i]); gl.uniform1i(pc.u['uL' + (i + 1)], 1 + i); }
      gl.uniform1f(pc.u.uDay, L.day); gl.uniform1f(pc.u.uBloom, o.light ? 0 : 1);
      quad();
      gl.activeTexture(gl.TEXTURE0);
    }
    // the loop: only while started, visible and not lost; 30 fps on the light tier
    let raf = 0, running = false, lost = false, last = 0;
    function frame(now) {
      raf = 0;
      if (!running || lost || document.hidden) return;
      raf = requestAnimationFrame(frame);
      if (o.light && now - last < 1000 / 30 - 2) return;
      last = now;
      pace(now);
      draw(now);
    }
    function kick() { if (running && !lost && !document.hidden && !raf) { lastFrame = 0; raf = requestAnimationFrame(frame); } }
    const onVis = () => { if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; } else kick(); };
    document.addEventListener('visibilitychange', onVis);
    cv.addEventListener('webglcontextlost', e => {
      e.preventDefault(); lost = true; if (raf) cancelAnimationFrame(raf); raf = 0; lava = 0;
      if (o.lost) o.lost();
    });
    cv.addEventListener('webglcontextrestored', () => {
      if (!setup()) return;
      lost = false; if (o.back) o.back(); kick();
    });
    return {
      ok: true, el: cv,
      start() { running = true; kick(); },
      stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      still() { if (!lost) { size(); targets(); draw(performance.now()); } },
      destroy() {
        running = false; if (raf) cancelAnimationFrame(raf); raf = 0;
        document.removeEventListener('visibilitychange', onVis);
        const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
        cv.remove();
      },
    };
  }
  // glassware:lava end
  let GL = null, glFailed = false;
  const glWanted = () => lavaActive() && !!CONFIG.blobs && !!lava.enhancedLava && !glFailed && !!document.body;
  // the wax takes the colour picked from the picture on screen, eased over a second or so
  let waxBody = [255, 120, 70], waxWant = null, waxDay = 0;
  const waxPale = () => waxBody.map(v => v + (255 - v) * 0.45);
  function waxColors() {
    if (waxWant) waxBody = waxBody.map((v, i) => v + (waxWant[i] - v) * 0.04);
    return { body: waxBody };
  }
  function waxLook() {
    waxDay += ((LOOK.dark() ? 0 : 1) - waxDay) * 0.06;
    return { clear: lava.wax === 'solid' ? 0 : 1, day: waxDay, rim: lava.glowRims !== false };
  }
  function waxColorFor(url) {
    if (!GL || !url) return;
    try { TITLE.colorOf(url).then(c => { if (c) waxWant = c; }, () => {}); } catch (e) { /* the colour reader comes later in the script */ }
  }
  function glSync() {
    const want = glWanted();
    if (want && !GL) {
      const L = gwLava({ z: -49, scene: CORE.scene, colors: waxColors, look: waxLook, light: true,   // phones: half size, 30 fps, one sharp layer
        lost: () => document.documentElement.removeAttribute('data-molten-gl'),
        back: () => document.documentElement.setAttribute('data-molten-gl', '') });
      if (!L.ok) { glFailed = true; return; }   // no WebGL2 or a shader that won't build: the CSS blobs stay
      GL = L;
      waxDay = LOOK.dark() ? 0 : 1;
      document.body.prepend(GL.el);
      document.documentElement.setAttribute('data-molten-gl', '');
      GL.start();
      waxColorFor(artNow);
    } else if (!want && GL) {
      GL.destroy(); GL = null;
      document.documentElement.removeAttribute('data-molten-gl');
    }
  }
  function applyRootState() {
    document.documentElement.toggleAttribute('data-molten-on', lavaActive());
    document.documentElement.toggleAttribute('data-molten-glass', ENABLED);
    glSync();
  }

  let vTimer = 0;
  let scrolling = false;
  let lastVideoEl = null;
  function videoTick() {
    clearTimeout(vTimer);
    let delay = 1000;
    try {
      const now = Date.now();
      if (now - vs.lastEnsure > 1000) {
        vs.lastEnsure = now;
        ensureToggle();
        if (lavaActive()) ensureLayers();
      }
      if (!ENABLED) { vTimer = setTimeout(videoTick, 2000); return; }
      if (glass.cleanup && !document.hidden && !scrolling && now - vs.lastClean > 2500) { vs.lastClean = now; GLASS.clean(); }
      if (now - videoScanAt > 1500) { videoScanAt = now; scanPlayers(); }
      const v = lavaActive() ? findVideo() : null;
      setVideoOn(!!v);
      if (v !== lastVideoEl) {
        lastVideoEl = v;
        // a video's poster is the best color source for the title bar while it plays
        const host = v && (v.getRootNode().host || v.closest('shreddit-player, shreddit-player-2'));
        const poster = host && (host.getAttribute('poster') || '');
        if (v && isHttp(poster)) TITLE.fromUrl(poster);
        else if (!v && artNow) TITLE.fromUrl(artNow);
      }
      if (v && !document.hidden) {
        delay = (v.paused || v.ended) ? 300 : Math.round(1000 / Math.max(1, Math.min(60, CONFIG.videoFps || 15)));
        if (!vs.drawn || v.currentTime !== vs.lastTime || vs.moved) drawVideo(v);
      }
    } catch (e) {
      log('video loop error:', e && e.message);
    }
    vTimer = setTimeout(videoTick, delay);
  }

  function lavaLive(key) {
    writeOverrides();
    if (key === 'randomize' || key === 'blobs') { applyArt(); applyBlobs(); }
    if (key === 'motionSpeed' || key === 'motionAmount') {
      cancelAnimationFrame(motionFrame);
      motionFrame = requestAnimationFrame(() => { applyArt(); applyBlobs(); });
    }
    if (key === 'on') { applyRootState(); if (lava.on) { ensureLayers(); artNow = ''; scheduleArt(0); } else setVideoOn(false); }
    if (key === 'followScroll') scheduleArt(0);
    if (key === 'videoCropBars') { resetCrop(); vs.cropBroken = false; }
    if (key === 'videoSource' || key === 'videoWidth') { vs.drawn = false; videoTick(); }
    glSync();
  }
  let motionFrame = 0;
  function lavaSet(k, v) {
    if (PROFILE_KEYS.includes(k)) lavaStore.profiles[lavaStore.profile][k] = v;
    else lavaStore.shared[k] = v;
    lava[k] = v;
    lavaLive(k);
    saveLava();
  }
  function lavaUseStore(next) {
    lavaStore = next;
    const wasOn = lava.on;
    Object.assign(lava, lavaStore.shared, lavaStore.profiles[lavaStore.profile]);
    writeOverrides();
    applyArt();
    applyBlobs();
    if (wasOn !== lava.on) lavaLive('on');
  }
  function lavaSwitchProfile(p) { if (PRESETS[p]) { lavaStore.profile = p; lavaUseStore(lavaStore); saveLava(); } }
  function lavaResetProfile() { lavaStore.profiles[lavaStore.profile] = Object.assign({}, PRESETS[lavaStore.profile]); lavaUseStore(lavaStore); saveLava(); }
  function lavaResetShared() { lavaStore.shared = Object.assign({}, SHARED_DEFAULTS); lavaUseStore(lavaStore); saveLava(); }
  gmWatch('lava', () => { lavaUseStore(loadLavaStore()); UI.refresh(); });

  // =====================================================================
  //  Glass skin
  // =====================================================================
  const GLASS = (() => {
    const el = makeStyle('');

    // Is Reddit in light mode? (dark text on a light page)
    function isLight() {
      const h = document.documentElement;
      if (h.classList.contains('theme-light')) return true;
      if (h.classList.contains('theme-dark')) return false;
      const c = getComputedStyle(document.body || h).color;
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);
      return m ? (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) < 128 : false;
    }

    /* Clear glass: nothing is painted dark. Surfaces are see-through with at most a faint white frost
       and a thin bright edge, text is white with a soft shadow, like writing etched on the glass of a
       lava lamp. Works the same in Reddit's light and dark modes. */
    function write() {
      const f = Math.max(0, Math.min(0.6, Number(glass.tint) || 0));
      const w = a => 'rgba(255,255,255,' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
      const frost = w(f);                       // cards
      const frostHi = w(f + 0.07);              // hover / selected
      const chip = w(Math.max(0.16, f + 0.14)); // buttons, chips, search: white, not grey
      const edge = glass.edges ? w(0.26 + f) : 'transparent'; // one crisp bright edge per pane
      const line = 'rgba(255,255,255,.22)';     // Reddit's own lines (thread lines, dividers): white, fewer
      const ch = Math.max(0, Math.min(1, Number(glass.chrome) || 0)); // header + sidebar frost
      const chBlur = Math.round(ch * 28);
      const menu = 'rgba(255,255,255,.14)';     // popups: still glass, just blurred more so they read
      const blur = Math.max(0, Number(glass.blur) || 0);
      const bf = blur ? '-webkit-backdrop-filter:blur(' + blur + 'px) saturate(1.3);backdrop-filter:blur(' + blur + 'px) saturate(1.3);' : '';
      const R = Math.max(0, Number(glass.radius) || 0) + 'px';
      const G = 'html[data-molten-glass]';
      const clear = 'background:transparent!important;background-color:transparent!important;background-image:none!important;box-shadow:none!important;';
      const cardCss = 'background:' + frost + '!important;background-color:' + frost + '!important;' +
        'border:1px solid ' + edge + '!important;border-radius:' + R + '!important;box-shadow:none!important;';
      // Frosted card: the blur sits on a ::before layer, never on the element itself (backdrop-filter on an
      // element re-anchors everything fixed/sticky inside it, which broke the scrolling left sidebar).
      const frosted = sels => {
        const list = sels.map(x => G + ' ' + x);
        return list.join(',') + '{' + clear + 'isolation:isolate;position:relative;' +
          'border:1px solid ' + edge + '!important;border-radius:' + R + '!important}' +
          list.map(x => x + '::before').join(',') + '{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;' +
          'border-radius:inherit;background:' + frost + ';' + bf + '}';
      };
      const tokens =
        '--color-neutral-background:transparent!important;' +
        '--color-neutral-background-weak:' + frost + '!important;' +
        '--color-neutral-background-strong:' + frost + '!important;' +
        '--color-neutral-background-container:' + frost + '!important;' +
        '--color-neutral-background-container-strong:' + frost + '!important;' +
        '--color-neutral-background-container-hover:' + frostHi + '!important;' +
        '--color-neutral-background-hover:' + frostHi + '!important;' +
        '--color-neutral-background-selected:' + frostHi + '!important;' +
        '--color-neutral-background-pressed:' + frostHi + '!important;' +
        '--color-secondary-background:' + chip + '!important;' +
        '--color-secondary-background-hover:' + frostHi + '!important;' +
        '--color-secondary-background-selected:' + frostHi + '!important;' +
        '--color-button-secondary-background:' + chip + '!important;' +
        '--color-button-secondary-background-hover:' + frostHi + '!important;' +
        '--color-button-secondary-background-pressed:' + frostHi + '!important;' +
        '--color-interactive-pressed:' + frostHi + '!important;' +
        '--color-media-background:transparent!important;' +
        // Reddit draws many thin grey lines that overlap the glass edges: keep the main ones (white), drop the weak ones
        '--color-neutral-border:' + line + '!important;' +
        '--color-neutral-border-weak:transparent!important;' +
        '--color-neutral-border-medium:' + line + '!important;'+
        '--color-neutral-content:#fff!important;' +
        '--color-neutral-content-strong:#fff!important;' +
        '--color-neutral-content-weak:rgba(255,255,255,.82)!important;' +
        '--color-secondary-plain:#fff!important;' +
        '--color-secondary-plain-weak:rgba(255,255,255,.82)!important;' +
        '--color-secondary-weak:rgba(255,255,255,.82)!important;' +
        '--color-secondary-onbackground:#fff!important;' +
        '--shreddit-content-background:transparent!important;' +
        '--color-tone-1:#fff!important;' +
        '--color-tone-2:rgba(255,255,255,.82)!important;' +
        '--color-tone-3:rgba(255,255,255,.7)!important;' +
        '--color-tone-4:rgba(255,255,255,.32)!important;' +
        '--color-tone-5:' + frostHi + '!important;' +
        '--color-tone-6:' + frost + '!important;' +
        '--color-tone-7:transparent!important';
      // the same tokens inside Reddit's sealed-off parts; there the faint lines are thread lines, so keep them (white)
      SHADOW.setTokens(tokens.replace('--color-neutral-border-weak:transparent!important;', '--color-neutral-border-weak:' + line + '!important;'),
        chip);
      const shadow = glass.textShadow ? '0 1px 3px rgba(0,0,0,.55),0 0 1px rgba(0,0,0,.35)' : 'none';

      let css =
        // 1) Reddit's own color tokens, on every element (Reddit re-declares them deeper in the page,
        //    e.g. on the header's .theme-beta). Backgrounds go clear, text goes white.
        G + ',' + G + ' *{' + tokens + '}' +
        // 2) The page itself is see-through so the lava shows everywhere
        G + '{background:#000!important;color:#fff}' +
        G + ' body{color:#fff;text-shadow:' + shadow + '}' +
        G + ' body,' + G + ' shreddit-app,' + G + ' .grid-container,' + G + ' .main-container,' + G + ' #main-content,' +
        G + ' main,' + G + ' shreddit-feed,' + G + ' [data-molten-clear],' + G + ' .branchline,' +
        G + ' #left-sidebar-container,' + G + ' flex-left-nav-container,' + G + ' nav[aria-label="Primary"],' + G + ' left-nav-top-section,' +
        G + ' reddit-sidebar-nav,' + G + ' #left-sidebar,' +
        G + ' #right-sidebar-container,' + G + ' #right-sidebar-contents,' + G + ' faceplate-partial,' +
        G + ' [slot="credit-bar"],' + G + ' #pdp-credit-bar,' +
        G + ' reddit-header-large > *,' + G + ' reddit-header-large header,' + G + ' reddit-header-large nav,' + G + ' reddit-header-small > *,' +
        G + ' shreddit-comment{' + clear + '}' +
        // 3) Posts and the comment area: clear glass panes with a bright edge
        frosted(['shreddit-post', 'shreddit-comment-tree', 'shreddit-ad-post']) +
        G + ' [data-molten-glass-card],' + G + ' aside.subreddit-right-rail-community-info{' + cardCss + '}' +
        G + ' shreddit-post{margin-bottom:10px}' +
        G + ' hr{border-color:transparent!important}' + MARK_CSS(chip) +
        G + ' reddit-header-large header{border-bottom-color:transparent!important}' +
        // inputs: search bar (inside reddit-search-large's shadow DOM), comment box
        G + ' reddit-search-large,' + G + ' faceplate-search-input{--color-input-background:transparent!important}' +
        G + ' faceplate-search-input::part(container){background:transparent!important}' +
        G + ' faceplate-search-input,' + G + ' shreddit-composer,' + G + ' comment-composer-host{background:' + chip + '!important;border-radius:' + R + '!important}' +
        G + ' textarea{background-color:transparent!important;color:#fff!important}' +
        // see-through video bars (player hosts; the shadow-DOM part is handled per player)
        (glass.clearVideo ? G + ' shreddit-player,' + G + ' shreddit-player-2,' + G + ' shreddit-aspect-ratio,' +
          G + ' [data-molten-vclear],' + G + ' shreddit-player img.preview-image,' + G + ' shreddit-player [slot="poster"],' +
          G + ' shreddit-player-2 [slot="poster"]{background:transparent!important;background-color:transparent!important}' : '') +
        // "watch next" cards when a video ends
        G + ' .recommendation-overlay{background:rgba(255,255,255,.07)!important;-webkit-backdrop-filter:blur(22px) saturate(1.35)!important;' +
          'backdrop-filter:blur(22px) saturate(1.35)!important}' +
        G + ' .overlay-recommendations a{background:' + chip + '!important;border-color:' + edge + '!important;' +
        '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}' +
        // menus and dialogs: glass too, blurred harder so they stay readable over busy lava
        G + ' [role="menu"],' + G + ' [role="dialog"],' + G + ' faceplate-dropdown-menu [slot="menu"],' + G + ' faceplate-menu{' +
        'background:' + menu + '!important;border:1px solid ' + edge + '!important;border-radius:' + R + '!important;' +
        '-webkit-backdrop-filter:blur(26px) saturate(1.4)!important;backdrop-filter:blur(26px) saturate(1.4)!important}';
      // Header + sidebar frost. The header is fixed and posts scroll under it, so it gets a real blur
      // (on a ::before layer, so nothing inside it is affected); the sidebars get a white haze.
      if (ch > 0) {
        css += G + ' reddit-header-large{isolation:isolate}' +
          G + ' reddit-header-large::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;' +
          'background:' + w(0.04 + ch * 0.14) + ';-webkit-backdrop-filter:blur(' + chBlur + 'px) saturate(1.4);' +
          'backdrop-filter:blur(' + chBlur + 'px) saturate(1.4)}' +
          G + ' #left-sidebar-container,' + G + ' #right-sidebar-container > *{background:' + w(ch * 0.12) + '!important;border-radius:' + R + '}';
      }
      el.textContent = css;
    }

    /* Leftover solid backgrounds Reddit paints with fixed colors (not its tokens): find big opaque blocks
       under a few sample points and clear them. Runs every 2 s, only while the page is visible. */
    const SKIP = 'img,video,canvas,svg,button,input,textarea,shreddit-post,shreddit-comment,shreddit-player,shreddit-player-2,' +
      '[role="menu"],[role="dialog"],faceplate-menu,#ytt-panel,#ytt-toggle,.molten-art,.lava-blobs';
    function rgbaOf(s) {
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(s);
      return m ? { a: m[4] === undefined ? 1 : +m[4], lum: 0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3] } : null;
    }
    function clean() {
      const W = window.innerWidth, H = window.innerHeight, light = isLight();
      const seen = new Set();
      for (const fx of [0.08, 0.3, 0.5, 0.7, 0.92]) {
        for (const fy of [0.15, 0.5, 0.85]) {
          for (const e of document.elementsFromPoint(fx * W, fy * H) || []) {
            if (seen.has(e)) continue;
            seen.add(e);
            if (e === document.documentElement || e === document.body || e.hasAttribute('data-molten-clear')) continue;
            if (e.hasAttribute('data-molten-glass-card') || e.matches(SKIP) || e.closest(SKIP)) continue; // content, keep looking underneath
            const r = e.getBoundingClientRect();
            const area = r.width * r.height;
            const big = area >= W * H * 0.06 || (r.height >= H * 0.5 && r.width >= 180);
            if (!big) continue;
            const c = rgbaOf(getComputedStyle(e).backgroundColor);
            if (!c || c.a < 0.85) continue;
            if (c.lum > 225 || c.lum < 60) {
              // page-sized blocks go clear; card-sized ones (sidebar boxes) become glass cards
              const cs = getComputedStyle(e);
              const pinned = /fixed|sticky/.test(cs.position) || /auto|scroll/.test(cs.overflowY);
              const card = !pinned && area < W * H * 0.35 && r.width < W * 0.6 && r.height < H * 0.9;
              e.setAttribute(card ? 'data-molten-glass-card' : 'data-molten-clear', '');
              log(card ? 'glassed' : 'cleared', 'solid background', e.tagName.toLowerCase() + (e.id ? '#' + e.id : ''));
            }
          }
        }
      }
    }
    function unclean() {
      for (const e of document.querySelectorAll('[data-molten-clear],[data-molten-glass-card]')) { e.removeAttribute('data-molten-clear'); e.removeAttribute('data-molten-glass-card'); }
    }

    // Text you can paste back to get the skin tuned for whatever Reddit changed.
    function report() {
      const out = ['Molten for Reddit layout report', location.pathname.replace(/\/comments\/.*/, '/comments/...').replace(/\/(user|u)\/[^/]+/i, '/user/...'),
        'html class: ' + document.documentElement.className, 'light mode: ' + isLight(), ''];
      const cs = getComputedStyle(document.documentElement);
      const vars = [];
      for (let i = 0; i < cs.length; i++) {
        const p = cs[i];
        if (p.startsWith('--') && /background|surface|container|neutral|tone/.test(p)) vars.push(p + ': ' + cs.getPropertyValue(p).trim());
      }
      out.push('Color variables (' + vars.length + '):', ...vars.slice(0, 120), '');
      out.push('Solid surfaces on screen:');
      const W = window.innerWidth, H = window.innerHeight, seen = new Set();
      for (const fx of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        for (const fy of [0.1, 0.3, 0.5, 0.7, 0.9]) {
          for (const e of document.elementsFromPoint(fx * W, fy * H) || []) {
            if (seen.has(e)) continue;
            seen.add(e);
            const c = getComputedStyle(e).backgroundColor;
            const a = rgbaOf(c);
            if (!a || a.a < 0.5) continue;
            const r = e.getBoundingClientRect();
            out.push('  ' + e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') +
              (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '') +
              '  ' + c + '  ' + Math.round(r.width) + 'x' + Math.round(r.height) + (e.shadowRoot ? '  (shadow)' : ''));
          }
        }
      }
      // first comment's thread lines and the first vote pill, wherever they live
      const roots = [document];
      for (const h of document.querySelectorAll('shreddit-comment, shreddit-post, shreddit-comment-action-row')) {
        if (h.shadowRoot) roots.push(h.shadowRoot);
        if (roots.length > 12) break;
      }
      const desc = (e, where) => {
        const c = getComputedStyle(e), b = getComputedStyle(e, '::before'), a = getComputedStyle(e, '::after'), r = e.getBoundingClientRect();
        return '  [' + where + '] ' + e.tagName.toLowerCase() + '.' + String(e.className).trim().split(/\s+/).filter(x => !/^\d/.test(x)).slice(-4).join('.') +
          '  ' + Math.round(r.width) + 'x' + Math.round(r.height) + '  bg ' + c.backgroundColor + (c.backgroundImage !== 'none' ? ' img ' + c.backgroundImage.slice(0, 60) : '') +
          '  border-l ' + c.borderLeftWidth + ' ' + c.borderLeftColor + '  border-b ' + c.borderBottomWidth + ' ' + c.borderBottomColor +
          (b.content !== 'none' ? '  ::before ' + b.width + 'x' + b.height + ' ' + b.backgroundColor + ' ' + b.borderLeftColor : '') +
          (a.content !== 'none' ? '  ::after ' + a.width + 'x' + a.height + ' ' + a.backgroundColor + ' ' + a.borderLeftColor : '') +
          ([...e.attributes].some(x => x.name.startsWith('data-molten')) ? '  (molten)' : '');
      };
      out.push('', 'Thread lines and vote buttons:');
      let shown = 0;
      for (const [i, rt] of roots.entries()) {
        for (const e of rt.querySelectorAll(THREAD + ',.rpl-vote-button-group,.rpl-vote-button-group button')) {
          out.push(desc(e, i ? 'inside ' + rt.host.tagName.toLowerCase() : 'page'));
          if (++shown >= 14) break;
        }
        if (shown >= 14) break;
      }
      const tags = new Set();
      for (const e of document.querySelectorAll('*')) if (e.tagName.includes('-')) tags.add(e.tagName.toLowerCase());
      out.push('', 'Components on page: ' + [...tags].sort().join(', '));
      return out.join('\n');
    }

    return { write, clean, unclean, report, isLight };
  })();
  gmWatch('glass', v => { Object.assign(glass, GLASS_DEFAULTS, v || {}); GLASS.write(); refreshPlayerSheets(); UI.refresh(); });

  // =====================================================================
  //  Title bar color (installed-app / PWA)
  // =====================================================================
  const TITLE = (() => {
    let source = '';       // URL the current color came from
    let wanted = null;     // [r,g,b] we want shown, null = site default
    let shown = null;      // [r,g,b] currently written
    let anim = 0;
    let lastVideo = '';
    const cache = new Map();

    function metas() {
      let list = [...document.querySelectorAll('meta[name="theme-color"]')];
      if (!list.length && document.head) {
        const m = document.createElement('meta');
        m.name = 'theme-color';
        m.dataset.yttMade = '1';
        document.head.appendChild(m);
        list = [m];
      }
      for (const m of list) if (!m.dataset.yttOrig && !m.dataset.yttMade) m.dataset.yttOrig = m.getAttribute('content') || '';
      return list;
    }
    const css = c => 'rgb(' + c.map(Math.round).join(',') + ')';
    function write(c) {
      for (const m of metas()) {
        if (c) { const v = css(c); if (m.getAttribute('content') !== v) m.setAttribute('content', v); }
        else if (m.dataset.yttMade) m.remove();
        else if (m.dataset.yttOrig !== undefined) m.setAttribute('content', m.dataset.yttOrig);
      }
      shown = c;
    }
    // short fade between colors (the title bar can't animate on its own)
    function show(c) {
      wanted = c;
      cancelAnimationFrame(anim);
      if (!c || !shown) { write(c); return; }
      const from = shown.slice();
      const t0 = performance.now();
      const step = () => {
        const t = Math.min(1, (performance.now() - t0) / 450);
        write(from.map((v, i) => v + (c[i] - v) * t));
        if (t < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    }

    function rgbToHsl(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      let h = 0, s = 0;
      const l = (mx + mn) / 2;
      if (mx !== mn) {
        const d = mx - mn;
        s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
        h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h /= 6;
      }
      return [h, s, l];
    }
    function hslToRgb(h, s, l) {
      if (!s) return [l * 255, l * 255, l * 255];
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
      const f = t => {
        if (t < 0) t += 1; if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
    }

    // Most "colorful" common color in the picture (ignores near-black / near-white).
    function pick(img) {
      const W = 40, H = 40;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data; // throws if the image is cross-origin tainted
      const buckets = new Map();
      let ar = 0, ag = 0, ab = 0, an = 0;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        ar += r; ag += g; ab += b; an++;
        const [, s, l] = rgbToHsl(r, g, b);
        if (l < 0.07 || l > 0.93) continue;
        const key = (r >> 5) << 6 | (g >> 5) << 3 | (b >> 5);
        const w = 0.2 + s * s * 3;
        const e = buckets.get(key) || [0, 0, 0, 0];
        e[0] += r * w; e[1] += g * w; e[2] += b * w; e[3] += w;
        buckets.set(key, e);
      }
      let best = null;
      for (const e of buckets.values()) if (!best || e[3] > best[3]) best = e;
      return best && best[3] > 0.5 ? [best[0] / best[3], best[1] / best[3], best[2] / best[3]] : [ar / an, ag / an, ab / an];
    }
    function tone(c) {
      let [h, s, l] = rgbToHsl(c[0], c[1], c[2]);
      if (gen.titleTone === 'vivid') { s = Math.min(1, s * 1.15); l = Math.min(0.5, Math.max(0.3, l)); }
      else if (gen.titleTone === 'muted') { s *= 0.4; l = Math.min(0.3, Math.max(0.16, l)); }
      else { s *= 0.85; l = Math.min(0.24, Math.max(0.12, l * 0.6)); } // dark (default): readable with white text
      return hslToRgb(h, s, l);
    }

    function loadImg(src, cors) {
      return new Promise((res, rej) => {
        const im = new Image();
        if (cors) im.crossOrigin = 'anonymous';
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = src;
      });
    }
    // Fallback when the image host doesn't allow reading pixels: fetch it through the userscript manager.
    function gmFetch(url) {
      return new Promise((res, rej) => {
        if (typeof GM_xmlhttpRequest !== 'function') return rej(new Error('no GM_xmlhttpRequest'));
        GM_xmlhttpRequest({
          method: 'GET', url, responseType: 'blob', timeout: 8000,
          onload: r => (r.status >= 200 && r.status < 300 && r.response) ? res(r.response) : rej(new Error('HTTP ' + r.status)),
          onerror: rej, ontimeout: rej,
        });
      });
    }
    async function colorOf(url) {
      if (cache.has(url)) return cache.get(url);
      let col = null;
      try { col = pick(await loadImg(url, true)); } catch (e) {
        try {
          const blob = await gmFetch(url);
          const obj = URL.createObjectURL(blob);
          try { col = pick(await loadImg(obj, false)); } finally { URL.revokeObjectURL(obj); }
        } catch (e2) { log('title color: could not read', url, e2 && e2.message); }
      }
      if (col) {
        cache.set(url, col);
        if (cache.size > 60) cache.delete(cache.keys().next().value);
      }
      return col;
    }

    const active = () => gen.titleColor || gen.seekColor;
    // the video seek bar: same art color, brightened so it stands out (or exactly the title bar color)
    let seekShown = null;
    function seekTone(c) {
      if (gen.seekTone === 'title') return tone(c);
      let [h, s, l] = rgbToHsl(c[0], c[1], c[2]);
      if (s < 0.08) return hslToRgb(h, s, 0.8);
      return hslToRgb(h, Math.min(1, Math.max(s, 0.55)), Math.min(0.7, Math.max(0.55, l)));
    }
    function setSeekCol(c) { seekShown = c; SHADOW.setSeek(c ? css(c) : ''); }
    // an open panel's color swatches follow along (they show the color being faded to, not a frame of the fade)
    const told = () => document.dispatchEvent(new CustomEvent('ytt-colors'));
    function apply(col) {
      ADDON.art([col]);   // for an add-on (Aero Bubble) to colour its scene from the same art
      if (gen.titleColor) show(tone(col)); else if (wanted || shown) show(null);
      setSeekCol(gen.seekColor ? seekTone(col) : null);
      told();
    }
    function clear() { show(null); setSeekCol(null); ADDON.art([]); told(); }
    // a readable copy of any image (direct if allowed, otherwise fetched through the userscript manager)
    async function image(url) {
      try {
        const im = await loadImg(url, true);
        const c = document.createElement('canvas');
        c.width = c.height = 1;
        const x = c.getContext('2d');
        x.drawImage(im, 0, 0, 1, 1);
        x.getImageData(0, 0, 1, 1);
        return im;
      } catch (e) {
        const blob = await gmFetch(url);
        const obj = URL.createObjectURL(blob);
        try { return await loadImg(obj, false); } finally { setTimeout(() => URL.revokeObjectURL(obj), 5000); }
      }
    }

    async function fromUrl(url) {
      if (!active() || !url) return;
      source = url;
      const col = await colorOf(url);
      if (source !== url || !active()) return; // a newer image took over
      if (col) { apply(col); log('art color', css(col), 'from', url); }
      else clear(); // couldn't read this art: show the site's own color rather than the previous song's
    }

    // every second: re-assert the color if Reddit rewrote the tag
    // If something else keeps rewriting it (another theme script), stop competing: two scripts
    // taking turns is what makes the title bar flash.
    let rewrites = [];
    let yielded = false;
    function tick() {
      if (!active() || yielded) return;
      if (wanted && shown && !anim) {
        const m = document.querySelector('meta[name="theme-color"]');
        if (m && m.getAttribute('content') !== css(shown)) {
          const now = Date.now();
          rewrites = rewrites.filter(t => now - t < 20000);
          rewrites.push(now);
          if (rewrites.length >= 3) {
            yielded = true;
            log('title bar: another script keeps changing the title bar color, so Molten stopped setting it ' +
              '(turn the other script off for Reddit to let Molten color it)');
            UI.refresh();
            return;
          }
          write(shown);
        }
      }
    }
    function refresh() {
      if (!gen.titleColor) show(null);
      if (!gen.seekColor) setSeekCol(null);
      if (!active()) { source = ''; return; }
      const src = source || artNow;
      source = '';
      if (src) fromUrl(src);
    }
    function off() { source = ''; clear(); }

    // a video frame (a canvas copy of it): false when it can't be read, so the caller stops trying
    function fromFrame(cv) {
      if (!active() || !cv) return null;
      let col; try { col = pick(cv); } catch (e) { return false; }
      if (col) apply(col);
      return col;
    }

    return { fromUrl, fromFrame, colorOf, tick, refresh, off, image, yielded: () => yielded, color: () => (wanted ? css(wanted) : ''), seek: () => (seekShown ? css(seekShown) : '') };
  })();
  gmWatch('general', v => { Object.assign(gen, GEN_DEFAULTS, v || {}); gen.titleColor = gen.seekColor; TITLE.refresh(); UI.refresh(); });

  // =====================================================================
  //  Reddit tweaks
  // =====================================================================
  const RD = (() => {
    const style = makeStyle('');
    function writeCss() {
      style.textContent = (rd.hideRightSidebar
        ? '#right-sidebar-container,#right-sidebar,[slot="right-sidebar"],aside#right-sidebar-container{display:none!important}' +
          '.main-container,#main-content{max-width:none!important}'
        : '') +
        (rd.hideFooter ? '[data-molten-footer]{display:none!important}' : '');
    }

    // The legal links block (Reddit Rules, Privacy Policy, ... Reddit, Inc. ©): find its box and mark it.
    function markFooter() {
      if (!ENABLED || !rd.hideFooter) return;
      for (const a of document.querySelectorAll('a[href*="redditinc.com/policies/content-policy"]:not([data-molten-seen])')) {
        a.setAttribute('data-molten-seen', '');
        let box = a.parentElement;
        for (let i = 0; box && i < 8; i++, box = box.parentElement) {
          if (box.querySelector('a[href*="privacy-policy"]') && /Reddit, Inc\./.test(box.textContent)) break;
        }
        if (box && box.getBoundingClientRect().height < 500) box.setAttribute('data-molten-footer', '');
      }
    }

    // Default comment sort: add ?sort= to comment links as you click them, and on direct loads.
    const sortedUrl = href => {
      try {
        const u = new URL(href, location.href);
        if (!/\/comments\//.test(u.pathname) || u.searchParams.has('sort')) return null;
        u.searchParams.set('sort', rd.commentSort);
        return u.href;
      } catch (e) { return null; }
    };
    function onPointer(e) {
      if (!ENABLED || !rd.commentSort) return;
      const a = e.target.closest && e.target.closest('a[href*="/comments/"]');
      if (!a) return;
      const next = sortedUrl(a.href);
      if (next) a.href = next;
    }
    function onLoad() {
      if (!ENABLED || !rd.commentSort || !isPostPage()) return;
      const next = sortedUrl(location.href);
      const key = 'molten.sorted:' + location.pathname;
      // if this browser won't let the page read its storage, leave the sort alone: without the note below
      // it couldn't tell a first visit from a sort you picked yourself, and would keep forcing its own
      let seen = true;
      try { seen = !!sessionStorage.getItem(key); } catch (e) { /* storage blocked */ }
      if (next && !seen) {
        try { sessionStorage.setItem(key, '1'); } catch (e) { /* ignore */ }
        location.replace(next);
      }
    }

    // Auto-expand "more replies" when they scroll into view (capped, so a huge thread can't run away).
    let clicks = 0;
    const seenBtns = new WeakSet();
    const io = new IntersectionObserver(entries => {
      for (const en of entries) {
        if (!en.isIntersecting || !ENABLED || !rd.autoExpand || clicks >= 150) continue;
        io.unobserve(en.target);
        clicks++;
        en.target.click();
        COUNTS.bump('replies');
        log('expanded replies', clicks);
      }
    }, { rootMargin: '300px 0px' });
    const MORE = /^(\d+\s+)?more repl(y|ies)$|^view more comments$|^more replies$|^\d+\s+more repl/i;
    function scanMore() {
      if (!ENABLED || !rd.autoExpand || !isPostPage()) return;
      for (const b of document.querySelectorAll('shreddit-comment-tree button, shreddit-comment button, faceplate-partial button')) {
        if (seenBtns.has(b)) continue;
        if (!MORE.test(norm(b.textContent))) continue;
        seenBtns.add(b);
        io.observe(b);
      }
    }

    function init() {
      writeCss();
      document.addEventListener('pointerdown', onPointer, true);
      document.addEventListener('auxclick', onPointer, true);
      onLoad();
      setInterval(() => { scanMore(); markFooter(); }, 1500);
    }
    return { init, writeCss, onLoad, markFooter, resetClicks: () => { clicks = 0; } };
  })();
  gmWatch('reddit', v => { Object.assign(rd, RD_DEFAULTS, v || {}); rd.hideRightSidebar = false; rd.hideFooter = false; RD.writeCss(); APP.run(); UI.refresh(); });

  // =====================================================================
  //  Search: Arctic Shift profile lookup (from "Arctic Shift Lookup for Reddit Profiles")
  // =====================================================================
  const SR_DEFAULTS = {
    profileButton: true,  // a 🔍 next to the name on profile pages
    type: 'posts',        // what the 🔍 opens: posts | comments
    limit: '25',          // 25 | 50 | 100 | auto
    sort: 'desc',         // desc = newest first | asc = oldest first
  };
  const srch = Object.assign({}, SR_DEFAULTS, gmGet('search', {}));
  const saveSrch = () => gmSet('search', Object.assign({}, srch));

  const ARCTIC = (() => {
    const MARK = 'data-arctic-lookup';
    const PROFILE_PATH = /^\/(?:user|u)\/([A-Za-z0-9_-]{3,20})(?:\/|$)/;
    // https://arctic-shift.photon-reddit.com/search?fun=posts_search|comments_search&author=&subreddit=
    //   &after=&before=&limit=&sort=  (+ title= for posts, body= for comments)
    function url(o) {
      const p = new URLSearchParams();
      p.set('fun', (o.type === 'comments' ? 'comments' : 'posts') + '_search');
      if (o.author) p.set('author', o.author);
      if (o.subreddit) p.set('subreddit', o.subreddit.replace(/^\/?r\//i, ''));
      if (o.keyword) p.set(o.type === 'comments' ? 'body' : 'title', o.keyword);
      if (o.after) p.set('after', o.after);
      if (o.before) p.set('before', o.before);
      p.set('limit', o.limit || srch.limit);
      p.set('sort', o.sort || srch.sort);
      return 'https://arctic-shift.photon-reddit.com/search?' + p.toString();
    }
    const profileName = () => { const m = location.pathname.match(PROFILE_PATH); return m ? m[1] : null; };
    function open(o) { window.open(url(Object.assign({ type: srch.type }, o)), '_blank', 'noopener'); }

    function makeButton(name) {
      const a = document.createElement('a');
      a.href = url({ author: name, type: srch.type });
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = '🔍';
      a.title = 'Search u/' + name + "'s " + srch.type + ' on Arctic Shift';
      a.setAttribute(MARK, name.toLowerCase());
      a.style.cssText = 'margin-left:6px;text-decoration:none;cursor:pointer;font-size:0.8em;display:inline;vertical-align:middle;';
      a.addEventListener('click', e => e.stopPropagation(), true);
      return a;
    }
    // The element showing the profile's name
    function findNameElement(name) {
      const lower = name.toLowerCase();
      const matches = el => { const t = el.textContent.trim().toLowerCase(); return t === lower || t === 'u/' + lower || t === '/u/' + lower; };
      for (const el of document.querySelectorAll('h1, h2')) if (matches(el)) return el;
      const mainH1 = document.querySelector('main h1, [data-testid="profile-main"] h1');
      if (mainH1) return mainH1;
      for (const el of document.querySelectorAll('p, span')) if (el.children.length === 0 && matches(el)) return el;
      return null;
    }
    function run() {
      const name = ENABLED && srch.profileButton ? profileName() : null;
      for (const b of document.querySelectorAll('a[' + MARK + ']')) {
        if (!name || b.getAttribute(MARK) !== name.toLowerCase()) b.remove();
        else b.href = url({ author: name, type: srch.type }); // follow setting changes
      }
      if (!name || document.querySelector('a[' + MARK + '="' + name.toLowerCase() + '"]')) return;
      const target = findNameElement(name);
      if (target) target.appendChild(makeButton(name));
    }
    function init() { run(); setInterval(run, 1000); }
    return { init, run, url, open, profileName };
  })();
  gmWatch('search', v => { Object.assign(srch, SR_DEFAULTS, v || {}); ARCTIC.run(); UI.refresh(); });

  // =====================================================================
  //  The orange button
  // =====================================================================
  function makeIcon() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '22');
    svg.setAttribute('height', '22');
    svg.setAttribute('aria-hidden', 'true');
    [[9, 15, 5], [15.5, 8.5, 3.2], [16.5, 17, 2]].forEach(c => {
      const e = document.createElementNS(NS, 'circle');
      e.setAttribute('cx', c[0]); e.setAttribute('cy', c[1]); e.setAttribute('r', c[2]);
      e.setAttribute('fill', 'currentColor');
      svg.appendChild(e);
    });
    return svg;
  }
  function syncButton() {
    const b = document.getElementById('ytt-toggle');
    if (!b) return;
    b.classList.toggle('lava-on', ENABLED && lava.on);
    b.classList.toggle('mt-off', !ENABLED);
    b.classList.toggle('open', !!document.getElementById('ytt-panel'));
    b.title = ENABLED ? 'Molten for Reddit settings' : 'Molten for Reddit is off (click to turn it back on)';
  }
  function ensureToggle() {
    let b = document.getElementById('ytt-toggle');
    if (!b) {
      b = document.createElement('button');
      b.id = 'ytt-toggle';
      b.type = 'button';
      b.setAttribute('aria-label', 'Molten for Reddit Mobile settings');
      b.appendChild(makeIcon());
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); UI.toggle(); });
    }
    // Sit just left of the chat icon in the header's right-hand group (same row, same slot).
    const chat = document.querySelector('#header-action-item-chat-button, [id^="header-action-item"], #expand-user-drawer-button, #login-button, ' +
      'reddit-header-large [slot="actionItems"] > :last-child');
    let anchor = chat;
    for (let i = 0; anchor && i < 4 && !anchor.hasAttribute('slot') && anchor.parentElement; i++) {
      const pd = getComputedStyle(anchor.parentElement).display;
      if (/flex|grid/.test(pd)) break;
      anchor = anchor.parentElement;
    }
    const host = anchor && anchor.parentElement;
    if (host) {
      if (anchor.getAttribute('slot')) b.setAttribute('slot', anchor.getAttribute('slot')); else b.removeAttribute('slot');
      if (b.nextElementSibling !== anchor) host.insertBefore(b, anchor);
    } else if (document.body && b.parentElement !== document.body) {
      document.body.appendChild(b); // header not found: float in the corner
    }
    b.classList.toggle('lava-float', !host);
    syncButton();
  }
  coreStyle(
    '#ytt-panel .ytt-grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}' +
    '#ytt-panel .ytt-mini{display:block;font-size:11.5px;opacity:.75}' +
    '#ytt-panel input[type=date]{min-width:0}' +
    '#ytt-panel input.ytt-text + input.ytt-text{margin-top:6px}' +
    '#ytt-panel .ytt-tab{font-size:12px}'
  );
  coreStyle(
    '#ytt-toggle{width:40px;height:40px;margin:0 4px;padding:0;border:0;border-radius:50%;background:transparent;' +
    'color:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;opacity:.65;flex:none}' +
    '#ytt-toggle:hover,#ytt-toggle.open{background:rgba(128,128,128,.18);opacity:1}' +
    '#ytt-toggle.lava-on{opacity:1;color:#ff4500}' +
    '#ytt-toggle.mt-off{opacity:.35}' +
    '#ytt-toggle.lava-float{position:fixed;right:16px;bottom:16px;z-index:2147483000;background:rgba(0,0,0,.55);color:#ff4500}'
  );

  // =====================================================================
  //  Master switch
  // =====================================================================
  function setEnabled(on, fromOtherTab) {
    on = !!on;
    if (on === ENABLED) return;
    ENABLED = on;
    if (!fromOtherTab) gmSet('enabled', on);
    setStylesEnabled(on);
    applyRootState();
    refreshPlayerSheets();
    ARCTIC.run();
    QUALITY.apply(); // off: videos go back to Reddit's own file
    if (on) {
      GLASS.write();
      applyArt(); applyBlobs();
      if (lava.on) { ensureLayers(); artNow = ''; scheduleArt(0); }
      TITLE.refresh();
    } else {
      setVideoOn(false);
      removeLayers();
      GLASS.unclean();
      TITLE.off();
    }
    vs.lastEnsure = 0;
    videoTick();
    syncButton();
    UI.refresh();
    console.log('[molten] Molten for Reddit ' + (on ? 'on' : 'off'));
  }
  gmWatch('enabled', v => setEnabled(v !== false, true));

  // =====================================================================
  //  Settings panel
  // =====================================================================
  const UI = (() => {
    const TAB_KEY = 'ytt.tab';
    const ACCENT = '#ff4500';   // the panel's accent: Reddit's OrangeRed

    coreStyle(
      // Light and dark glass (the Glassware recipe): only these neutrals swap; the orange stays.
      '#ytt-panel{--mt-glass:rgba(22,22,28,.8);--mt-solid:#1c1c22;--mt-text:#f2f2f5;--mt-sub:rgba(235,235,245,.62);--mt-line:rgba(255,255,255,.09);--mt-edge:rgba(255,255,255,.12);' +
      '--mt-hl:rgba(255,255,255,.1);--mt-drop:rgba(0,0,0,.6);--mt-ctl:rgba(255,255,255,.06);--mt-ctl-hi:rgba(255,255,255,.08);--mt-btn:rgba(255,255,255,.1);--mt-btn-hi:rgba(255,255,255,.18);' +
      '--mt-sw-off:rgba(255,255,255,.22);--mt-input:rgba(0,0,0,.4);--mt-input-edge:rgba(255,255,255,.16);--mt-ink:#ff936b;--mt-good:#9be29b;--mt-bad:#ff8a8a;--mt-knob:#55555f;color-scheme:dark}' +
      '#ytt-panel[data-theme=light]{--mt-glass:rgba(255,255,255,.84);--mt-solid:#fafafc;--mt-text:#1d1d1f;--mt-sub:rgba(29,29,31,.64);--mt-line:rgba(0,0,0,.07);--mt-edge:rgba(255,255,255,.8);' +
      '--mt-hl:#fff;--mt-drop:rgba(0,0,0,.34);--mt-ctl:rgba(0,0,0,.055);--mt-ctl-hi:rgba(0,0,0,.07);--mt-btn:rgba(0,0,0,.06);--mt-btn-hi:rgba(0,0,0,.11);' +
      '--mt-sw-off:rgba(0,0,0,.16);--mt-input:rgba(255,255,255,.75);--mt-input-edge:rgba(0,0,0,.12);--mt-ink:#c73600;--mt-good:#1f7a3a;--mt-bad:#b4271b;--mt-knob:#fff;color-scheme:light}' +
      // sun/moon switch: light or dark glass (the device's choice until it's flipped)
      // glassware:frame start: shared controls, stamped by tools/frame.py; edit them there
      '#ytt-panel button{display:inline-block;height:auto;min-height:0;align-items:center;line-height:inherit;vertical-align:middle}' +
      '#ytt-panel .ytt-mode{position:relative!important;flex:none!important;display:flex!important;align-items:center!important;justify-content:space-between!important;width:50px!important;height:28px!important;margin:0 0 0 auto!important;padding:0 7px!important;border:0!important;border-radius:14px!important;background:var(--mt-ctl-hi)!important;color:var(--mt-sub)!important;cursor:pointer!important;box-sizing:border-box!important;min-width:0!important;min-height:0!important;max-height:none!important;line-height:1!important;text-transform:none!important;letter-spacing:normal!important}' +
      '#ytt-panel .ytt-mode svg{position:relative!important;z-index:1!important;flex:none!important;display:block!important;width:13px!important;height:13px!important;transition:color .18s!important}' +
      '#ytt-panel .ytt-mode .ytt-knob{position:absolute!important;top:3px!important;left:3px!important;width:22px!important;height:22px!important;border-radius:50%!important;background:var(--mt-knob)!important;box-shadow:0 1px 3px rgba(0,0,0,.25)!important;transition:transform .2s cubic-bezier(.3,.7,.3,1)!important}' +
      '#ytt-panel[data-theme=dark] .ytt-mode .ytt-knob{transform:translateX(22px)!important}' +
      '#ytt-panel .ytt-mode .ytt-sun,#ytt-panel[data-theme=dark] .ytt-mode .ytt-moon{color:var(--mt-text)!important}' +
      '#ytt-panel[data-theme=dark] .ytt-mode .ytt-sun{color:var(--mt-sub)!important}' +
      '#ytt-panel .ytt-x{flex:none!important;display:grid!important;place-items:center!important;width:36px!important;height:36px!important;margin:0 0 0 8px!important;padding:0!important;border:0!important;border-radius:50%!important;background:var(--mt-ctl-hi)!important;color:var(--mt-sub)!important;cursor:pointer!important;box-sizing:border-box!important;min-width:0!important;min-height:0!important;max-height:none!important;line-height:1!important;text-transform:none!important;letter-spacing:normal!important}' +
      '#ytt-panel .ytt-x:hover{background:var(--mt-btn-hi)!important;color:var(--mt-text)!important}' +
      '#ytt-panel input.ytt-switch{flex:none!important;position:relative!important;width:46px!important;height:28px!important;margin:0!important;padding:0!important;border:0!important;border-radius:14px!important;background:var(--mt-sw-off)!important;cursor:pointer!important;transition:background .18s!important;box-sizing:border-box!important;min-width:0!important;min-height:0!important;max-height:none!important;line-height:1!important;text-transform:none!important;letter-spacing:normal!important;appearance:none!important;-webkit-appearance:none!important}' +
      '#ytt-panel input.ytt-switch::after{content:""!important;position:absolute!important;top:2px!important;left:2px!important;width:24px!important;height:24px!important;border-radius:50%!important;background:#fff!important;box-shadow:0 1px 3px rgba(0,0,0,.25)!important;transition:transform .18s cubic-bezier(.3,.7,.3,1)!important}' +
      '#ytt-panel input.ytt-switch:checked{background:' + ACCENT + '!important;box-shadow:0 0 12px -2px color-mix(in srgb,' + ACCENT + ' 70%,transparent)!important}' +
      '#ytt-panel input.ytt-switch:checked::after{transform:translateX(18px)!important}' +
      '#ytt-panel .ytt-mode:focus-visible,#ytt-panel .ytt-x:focus-visible,#ytt-panel input.ytt-switch:focus-visible{outline:2px solid ' + ACCENT + '!important;outline-offset:2px!important}' +
      // glassware:frame end
      '#ytt-panel{position:fixed;top:16px;right:16px;width:400px;box-sizing:border-box;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);' +
      'display:flex;flex-direction:column;z-index:2147483647;background:radial-gradient(120% 40% at 0% 0%,rgba(255,69,0,.16),transparent 64%),var(--mt-glass);' +
      '-webkit-backdrop-filter:blur(28px) saturate(170%);backdrop-filter:blur(28px) saturate(170%);color:var(--mt-text);' +
      'border:1px solid var(--mt-edge);border-radius:22px;box-shadow:0 0 0 .5px rgba(255,69,0,.35),0 0 40px -12px rgba(255,69,0,.45),0 14px 44px var(--mt-drop),inset 0 1px 0 var(--mt-hl);' +
      'font:13px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;transition:opacity .15s ease;text-align:left}' +
      '#ytt-panel.ytt-peek{opacity:.18}' +
      '#ytt-panel *{box-sizing:border-box;font-family:inherit !important;letter-spacing:normal}' +
      '#ytt-panel .ytt-head{display:flex;align-items:flex-start;justify-content:space-between;padding:14px 18px 10px 18px}' +
      '#ytt-panel .ytt-title{font-weight:650;font-size:16px}' +
      '#ytt-panel .ytt-sub{opacity:.55;font-size:12px}' +
      '#ytt-panel .ytt-tagline{font-size:12px;color:var(--mt-ink);margin:1px 0 2px}' +
      '#ytt-panel .ytt-tabs{display:flex;gap:4px;margin:0 14px 6px;padding:4px;background:var(--mt-ctl);border-radius:12px}' +
      '#ytt-panel .ytt-tab{flex:1;padding:7px 4px;border:0;border-radius:9px;background:transparent;color:var(--mt-text);' +
      'cursor:pointer;font-size:12.5px;font-weight:550;opacity:.65}' +
      '#ytt-panel .ytt-tab:hover{opacity:1}' +
      '#ytt-panel .ytt-tab.on{background:rgba(255,69,0,.2);color:var(--mt-ink);opacity:1}' +
      // on light glass over Reddit's own orange, the orange-red tint darkens the tab: a lighter tint and deeper text keep it readable
      '#ytt-panel[data-theme=light] .ytt-tab.on{background:rgba(255,69,0,.1);color:#a82e00}' +
      '#ytt-panel .ytt-body{overflow-y:auto;padding:2px 16px 16px;scrollbar-width:thin !important}' +
      '#ytt-panel .ytt-sec{margin:18px 0 4px;display:flex;align-items:center;gap:7px;color:var(--mt-ink);font:700 10.5px/1.2 ui-monospace,"SF Mono","Cascadia Mono",Menlo,monospace !important;letter-spacing:.16em;text-transform:uppercase}' +
      '#ytt-panel .ytt-sec::before{content:"";width:6px;height:6px;border-radius:1px;background:var(--mt-ink);transform:rotate(45deg);flex:none}' +
      '#ytt-panel .ytt-brand{display:flex;align-items:center;gap:11px;min-width:0}' +
      '#ytt-panel .ytt-icon{width:34px;height:34px;border-radius:10px;flex:none;display:grid;place-items:center;' +
      'background:radial-gradient(circle at 25% 20%,#ffb23d,transparent 60%),radial-gradient(circle at 85% 30%,#ff2d6f,transparent 60%),' +
      'radial-gradient(circle at 40% 95%,#ff6a1f,transparent 65%),#7a2cd6;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}' +
      '#ytt-panel .ytt-icon{position:relative}' +
      '#ytt-panel .ytt-icon-img{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;display:block}' +
      '#ytt-panel .ytt-icon svg{width:20px;height:20px;display:block}' +
      '#ytt-panel .ytt-ctx{display:flex;align-items:center;gap:8px;margin:0 16px 10px;min-width:0}' +
      '#ytt-panel .ytt-host{font:12.5px ui-monospace,"SF Mono","Cascadia Mono",Menlo,monospace !important;opacity:.85;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#ytt-panel .ytt-chip{font:700 10px/1 ui-monospace,"SF Mono","Cascadia Mono",Menlo,monospace !important;letter-spacing:.12em;text-transform:uppercase;' +
      'padding:5px 8px;border-radius:6px;background:rgba(255,69,0,.16);color:var(--mt-ink);flex:none}' +
      '#ytt-panel .ytt-chip.off{background:var(--mt-ctl-hi);color:var(--mt-sub)}' +
      '#ytt-panel .ytt-foot{padding:9px 16px 12px;font-size:11.5px;opacity:.55;border-top:1px solid var(--mt-line)}' +
      '#ytt-panel .ytt-seg.inline{margin-top:0;flex:none}' +
      '#ytt-panel .ytt-seg.inline .ytt-segbtn{flex:none;padding:6px 11px}' +
      '#ytt-panel .ytt-seg.grid{display:grid;gap:4px}' +
      '#ytt-panel .ytt-pickrow{padding:0}' +
      '#ytt-panel .ytt-pick{display:inline-flex;align-items:center;gap:7px;flex:none;max-width:180px;padding:6px 10px 6px 12px;border:0;border-radius:9px;' +
      'background:var(--mt-ctl-hi);color:var(--mt-ink);font-size:12.5px;font-weight:650;cursor:pointer}' +
      '#ytt-panel .ytt-pick:hover,#ytt-panel .ytt-pick.open{background:rgba(255,69,0,.18)}' +
      '#ytt-panel .ytt-pick span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#ytt-panel .ytt-chev{width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(45deg);transition:transform .15s;flex:none}' +
      '#ytt-panel .ytt-pick.open .ytt-chev{transform:translateY(1px) rotate(-135deg)}' +
      '#ytt-panel .ytt-seg[hidden]{display:none !important}' +
      '#ytt-panel .ytt-seg.grid .ytt-segbtn{padding:7px 4px;line-height:1.25;min-width:0;white-space:normal;overflow-wrap:break-word}' +
      // The panel lives in the page, so undo site-wide text rules it would otherwise inherit (no-wrap buttons and labels).
      '#ytt-panel,#ytt-panel *{white-space:normal}' +
      '#ytt-panel label{color:inherit!important;text-shadow:inherit!important;font-weight:inherit}' +   // sites style <label> (Reddit dark mode: white)
      '#ytt-panel .ytt-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 0;cursor:default}' +
      '#ytt-panel label.ytt-row{cursor:pointer}' +
      '#ytt-panel .ytt-label{flex:1;min-width:0}' +
      '#ytt-panel .ytt-count{opacity:.9}#ytt-panel .ytt-count[hidden]{display:none}' +
      '#ytt-panel .ytt-hint{display:block;opacity:.65;font-size:11.5px;margin-top:1px}' +
      '#ytt-panel .ytt-field{padding:7px 0}' +
      '#ytt-panel .ytt-field-head{display:flex;justify-content:space-between;gap:8px}' +
      '#ytt-panel .ytt-default{opacity:.4;font-size:11px;white-space:nowrap}' +
      '#ytt-panel .ytt-slider{display:grid;grid-template-columns:1fr 70px;gap:10px;align-items:center;margin-top:4px}' +
      '#ytt-panel input[type=range]{width:100%;accent-color:' + ACCENT + ';margin:0;cursor:pointer}' +
      '#ytt-panel input.ytt-num,#ytt-panel select.ytt-sel,#ytt-panel input.ytt-text{background:var(--mt-input);color:var(--mt-text);' +
      'border:1px solid var(--mt-input-edge);border-radius:8px;padding:5px 7px;font-size:12.5px;outline:none}' +
      '#ytt-panel input.ytt-num:focus,#ytt-panel select.ytt-sel:focus,#ytt-panel input.ytt-text:focus{border-color:' + ACCENT + '}' +
      '#ytt-panel input.ytt-num{width:70px}' +
      '#ytt-panel input.ytt-text{width:100%;margin-top:4px}' +
      '#ytt-panel .ytt-names-list{margin-top:4px;filter:blur(5px);transition:filter .2s;word-break:break-word}' +
      '#ytt-panel .ytt-names:hover .ytt-names-list{filter:none}' +
      '#ytt-panel select.ytt-sel{max-width:170px;cursor:pointer}' +
      '#ytt-panel select.ytt-sel option{background:var(--mt-solid);color:var(--mt-text)}' +
      '#ytt-panel .ytt-btns{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;margin-top:14px}.ytt-btns>.ytt-btn{text-align:center}' +
      '#ytt-panel .ytt-btn{padding:7px 11px;border:0;border-radius:8px;background:var(--mt-btn);color:var(--mt-text);cursor:pointer;font-size:12.5px}' +
      '#ytt-panel .ytt-btn:hover{background:var(--mt-btn-hi)}' +
      '#ytt-panel .ytt-btn.primary{background:' + ACCENT + ';color:#1a1a1a;font-weight:650}' +
      '#ytt-panel .ytt-btn.primary:hover{background:#ff662e}' +
      '#ytt-panel .ytt-status{min-height:16px;font-size:12px;color:var(--mt-good);margin-top:8px}' +
      '#ytt-panel .ytt-status.err{color:var(--mt-bad)}' +
      '#ytt-panel .ytt-info{background:var(--mt-ctl);border-radius:10px;padding:9px 11px;margin:8px 0 4px;font-size:12px}' +
      '#ytt-panel .ytt-info b{font-weight:650}' +
      '#ytt-panel .ytt-note{opacity:.65;font-size:11.5px;margin-top:12px}' +
      '#ytt-panel .ytt-off{opacity:.4;pointer-events:none}' +
      '#ytt-panel [data-fold][hidden]{display:none!important}' +
      '#ytt-panel details{margin-top:10px}' +
      '#ytt-panel .ytt-master{margin:10px 0 2px;padding:4px 12px;border-radius:12px;background:rgba(255,69,0,.1);border:1px solid rgba(255,69,0,.25)}' +
      '#ytt-panel .ytt-master .ytt-label{font-weight:650;font-size:14px}' +
      '#ytt-panel .ytt-master .ytt-hint{font-weight:400;font-size:11.5px}' +
      '#ytt-panel .ytt-seg{display:flex;gap:4px;padding:4px;margin-top:6px;background:var(--mt-ctl);border-radius:12px}' +
      '#ytt-panel .ytt-segbtn{flex:1;padding:8px 4px;border:0;border-radius:9px;background:transparent;color:var(--mt-text);cursor:pointer;font-size:12.5px;font-weight:600;opacity:.65}' +
      '#ytt-panel .ytt-segbtn:hover{opacity:1}' +
      '#ytt-panel .ytt-segbtn.on{background:' + ACCENT + ';color:#1a1a1a;opacity:1}' +
      '#ytt-panel .ytt-seg-hint{margin:6px 0 2px}' +
      '#ytt-panel .ytt-swatch{width:44px;height:24px;border-radius:6px;border:1px solid var(--mt-input-edge);flex:none}' +
      '#ytt-panel summary{cursor:pointer;opacity:.7;font-size:12px;padding:4px 0}'
    );

    function gwCloseIcon() {   // glassware:icon (the close button's ×, stamped by tools/frame.py)
        const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
        for (const [k, v] of [['viewBox', '0 0 24 24'], ['width', '13'], ['height', '13'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2.2'], ['stroke-linecap', 'round'], ['aria-hidden', 'true']]) s.setAttribute(k, v);
        for (const d of ['M6 6l12 12', 'M18 6 6 18']) { const q = document.createElementNS(NS, 'path'); q.setAttribute('d', d); s.append(q); }
        return s;
    }   // glassware:icon end
    function gwSheetGestures(sheet, grip, close, wall) {   // glassware:sheet (a phone sheet's touch handling, stamped by tools/frame.py)
        // Touches inside the sheet stay inside: none reach the page behind (wall: where they stop, the shadow
        // host when there is one, so the panel's own listeners still hear them). Pull the handle or the
        // header (grip: a selector, or a test of the touched element) down and the sheet follows the finger; let go past 90px, or flick, and
        // it closes; any shorter and it springs back. Buttons and switches in the header still just tap.
        for (const t of ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'click']) (wall || sheet).addEventListener(t, e => e.stopPropagation());
        let y0 = null, t0 = 0, dy = 0;
        const isGrip = typeof grip === 'function' ? grip : t => !!t.closest(grip);
        sheet.addEventListener('touchstart', e => {
            const t = e.target;
            if (e.touches.length !== 1 || !t.closest || !isGrip(t) || t.closest('button,input,select,textarea,a,label,[role="tab"],[role="switch"]')) return;
            y0 = e.touches[0].clientY; t0 = Date.now(); dy = 0; sheet.style.transition = 'none';
        }, { passive: true });
        sheet.addEventListener('touchmove', e => {
            if (y0 === null) return;
            dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = dy ? 'translateY(' + dy + 'px)' : '';
            if (dy > 4 && e.cancelable) e.preventDefault();   // the page mustn't scroll or pull-to-refresh underneath
        }, { passive: false });
        const end = () => {
            if (y0 === null) return;
            const flick = dy > 30 && dy / Math.max(1, Date.now() - t0) > 0.6; y0 = null;
            sheet.style.transition = 'transform .2s ease';
            if (dy > 90 || flick) { sheet.style.transform = 'translateY(100%)'; setTimeout(() => { close(); sheet.style.transform = ''; sheet.style.transition = ''; }, 180); }
            else sheet.style.transform = '';
        };
        sheet.addEventListener('touchend', end); sheet.addEventListener('touchcancel', end);
    }   // glassware:sheet end
    const el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined && text !== null) e.textContent = text;
      return e;
    };
    const fmt = (v, step) => {
      const dec = String(step).includes('.') ? String(step).split('.')[1].length : 0;
      return Number(v).toFixed(dec);
    };

    const ICON_SRC = 'data:image/webp;base64,UklGRh4LAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSBECAAABh+SokSRHUlQb7X/5o7V3DCIiXVEK8UdQgU4hptrQIVS5LXUukhgkUSuHRVCuwArxnlDQRpJyjP/+HbOBiP5PAOOiLMXSXKK/6JjYAoO2JEmKJMk8qrl7mflpZd/o/z9kj2GYubky/RjjGCQiJoAIRXR7AxY3n9x/eLvbITqIn9r8nK6z1fJyOt+/vGrdLtdtqdUOUEQT83uvHj6ZkOHieO9k/3zZNCEhJKRO6b17+QKsX5tBwGxjd7Or5lsOQOXW/ddUiRwrweWnow4CHAYGE0qIPO1gMmxk7KhWTKAhV5txD3DttjGbIjKORXGp3ebkApOxuZivXQbrvUrOwZ2hJH2+0Tgn4AYlFl9gkpb7arnxUaQFGs1XT6/IW+7NVg/kvLBW83siczXTO2Qu9U+7qWGpyQ2VyK6Tnjq5iT7pK730ld4/wJ3e/75Vev8A9+891+yYZde2OLc6Jfn8yhXKbT27xKkdH52lZg4uj8hcV/tXR7NwWmZ7uz3YILPdC5/vTuWkHBsf9tvl1odpVX9yxCqa0Q2S1r1+sGqiNxrjyEdcv1U6tBE0TQWUjBmOShMUSfJqekdGibgytyVRJeE6H076slEOdnC5ACQscGUtNOpJMujXZsHGxyedCoiKsWultPNZjT4ZTrf33h9FqcZQAddSQqyW8+nJjfGNXr9BP5l+FtdS2/Xpwf7WWU9trQYAAFZQOCDmCAAAkCgAnQEqYABgAD4pEoZCIaEKrgM+DAFCUAWI+HIE9mf5AfKpzb3rbPt0egvmA+Gvrw8wbn6/t36mP2z9Xf0Hf4f1AP7D6Sv/I9k30N/LW/cD4MP7D/xv2q9pjS/ZUYp7mwtFvzvGbvEP6BjYraj8q/uXp6/3Xp4/8P+T9En0Z/xf8X8BX80/pn+97EnosBK/76MKG/zOnPeWP/tYj0R1HOne+RgJgw6Ozada7ArKoKZAfNxTnmmpfVH8btjK1M8q0KhKm+DSrP1S3YRQrjTjuHWoSCQj0XwqwGuNXutpFb9xND2iVugTe78LBj/Gm7XFg9c2GYIhgAQ+TTinFgIjBDuaE4LGfJbQRNQL87xKBCb3hPzZSfK4xtFMko01Fw5Somlb31rW1XB2dJPMXwVlz7DikfnRat819tMvXvEF11IND4NJYTHGySR+/kJgAP7wFKdDG5bnW5qvTDP6sxRJvh60hc5OxSQO+ypV0AutzbZfOle7ipe/mlINP/CVl+Uw0EiFLMVm06gk5cEAqs3Y6ItCfScQq7Ns7/96Tqf0fJ8AAtSsXhQNaLweb9fuZ//+1ccU8vVrCeF5vf4lh/aiv7P5F7+NHPIfxz7zZEEf+I3qsifuZi9venFEy1Gp7qn+GJ1r11ndttZgGiV32fcA4W9w+SBrUEmWLII0zNsxarzRl94YyLOgH/uApk95JsUarnFExC+mXfyakDou2XjbWW+tA/hzH7TVWYGV/M4o7/0k9ds7epxIvsI0jYNxrJLv2zjOpHG1R9+D00y+UMG/qTrWAYLkzKTPcQWBCAL574ucEC0JFmc4Z2fa+mihM1t3LHxi5C4d/zHKTMjzknWgtmReI/e9SvooWNUvrxXIMyf2hKbAbrR+wr4m3rYkyJ2wGzrxJNij9QNfhfh/+fGTQXW3bf7cZ/20LtfoCTWCfiyV90itaFS9r6aHf9Mb9eqo9l9YdiFv/3uLUm05f1XzP+Uq0dHm/krXxTsmtcvk3wm7uSsLhiWvPO8F1ZjEMyrvyd6OFc++Ovx9Sbh8JcxSCAQU/3jgr0T/0Wz3DQk1BHlRXJ/HONhkHwlTzzXXECqfpOJVt4S4OxFnERLe88dPITVwZqppVrbrVnIlb6rlPzMP4ToxddvUO1i0mmHkKJFyYxfsd8fP8+IahAq3v5QYhrvMPox4RUeCGSgMNtuoZ1av/y8J5cg5y/hlrlHhgc414jetRVI1csJcVMhyqz5PPG8XJAll0tfnyQF7+/tPKnC5XFkPu+Bt2eU0v8QghQx7oPeCwmBqNGxg/gCvtlU38xvkB2aDmZJsv/K+RkYsshv2Up63VgzLMjoq0YBkUnSxyJFEirz5g+G/WuZBPXZ56a0SSrZ8hjOyhJ9GZ9PJmnbeeJ/VGf598LGfU3tsotzzGxt94t4QbJTjqmbezA+UwNzS3UHs7SAsHraIJBxcWc7U15ZQfDZTPnXbcyBXjzxKbEDx2LAeI/b6gMJJia3daMwp97WR5lOZ0STz/5v/ToCxfLspHzxX45X/smno97OXfMdziCUv1Q5zC8DqIu+RS8qwRql1yiB8l8ducSAA04nT9bzPxiqZ3ZO8Cy5lMdsE/zfwDherQ7n9OMRiVVRggYE5Ute79qgJaEE1xU2K8p/NWqORl/f3vkmmTUzKfh8OLqkA2Bptef0RZZfT0A2A97AZY9Z5XPTD+ldSAR2sVHrW+yVES2FbIn3y/Y0Ptr+4UDaUyzjp2XXpD7mRs5rFMf6jQ71kIcKwvrX3WPIrN7NdSEcx9yuSEDQ6yRTE/MxnkZuIZx3u9cpJtnGDvFkcFrg7mQis02cnUiF0OycAijy8yMeU/qvXVKu5nMlVGuQuBQ83RHhuXXihBfmr+O//GhO2ZkZdESl7gb+ln80/YAGX/gRNfocY9fyh5ePa+f2MX1SVfswn5EYL/8YYkp09ex0CQ4l/+fEhNUGqzO4iXPEL+8KCdaGrmfler/EvL7igZRev8yOL/UmRtdrIAPxt83TNGL3k1OdHr0MGWDF/ggslR/i5dYt4aev+inib7/XfkhbPFa3znZmEFLu0yU//g1Y/RIxgE6mbLhVr1bss0bEMNquB1VIFPwnPRwRaHuDI1kQAUL7Ig5ViylgHPug+gm0t/bZQMf6TlMAsBkN9PJzzc4dWlJoe3W84h3UUM8JUhGs4l/Usq7kckI5dBf+9iIj5CesMaI4eVqQq3azJQ/eW5udN6Kq17MR5z0zz/paUD2eIUo4i33SLOsCJI9KgRoKk2JAaI6XVsQaJlH1haf3rUyOW2vdYfWvGTjhd0+MMN3t4ZlJJqgfHNgImaJi9gfBANj4d9a0oiQCDcnZICApgz41U+zbWUCxF3YRzVmuDO0bg+IGjFO+LeTQ8n9q/ffocYNlIqkFsxCqYU32oxI0WKOlzYYiUoZ1cMWc5dcztRnDBt9UyIXHzezUWdwJkbT8S6axwrjFO1sywte43eaUPaTn6d7ASH3g0UPbRcz1P1PQ/6v+MVc4wX4jKJxu2zKBPU2R6qmEd1ShJOOltZs71X8hABaNFQP3UgA1B2mfrUgFX+Kb7r3mmdckQDVZGP/N5FYO+fgg+eotW3XU1wsZBGITldTO8WgXg6DAygsROSFYPEGgKk7dSXlVM8Bwnjhld07fwAKamrhFb7pf1JM4IH8fni5o5WtjyBBDwuZAGs6zUAeMtrBD94708NtABv7AshssGdWiXN2f8cDi9Famdzj/nbJErSzP94H3H08ExLaUUBdEIjORJ5jnBXOKFGkSWoAI06s05XitgzIVdM4aNsdg2794Il5Qocd5hqvX6jS1gfJUR6h8s7+p5jzi3glmw4d8DY+NGpcZpfIayfRp7L6AKv/f6c/FIS5GZkI5rb5udAtb51veSRJggYC9vHZkZbB0YCGuGdioAHsmFOmJIFnNvBpLq6Ks5vyBnDcjkS9uxSNITnOTovzh4hO7GceHlQAAbubgYFNd0O+BBHSzUsojQlMiU/vslcpJ+BXRsy23PAQBU8vAZ0/5myQmberuy02KwAA=='; // app icon (assets/icons), embedded by tools/panel_icons.py
    const VERSION = (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version) || '';
    function iconTile() {
      const tile = el('div', 'ytt-icon');
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', 'M6 6.5h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-6.2L8 19.3v-2.8H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z');
      p.setAttribute('fill', '#fff');
      svg.append(p);
      tile.append(svg);
      const img = el('img', 'ytt-icon-img');
      img.alt = '';
      img.addEventListener('error', () => img.remove());
      img.src = ICON_SRC;
      tile.append(img);
      return tile;
    }

    function labelBlock(label, hint) {
      const l = el('span', 'ytt-label', label);
      if (hint) l.append(el('span', 'ytt-hint', hint));
      return l;
    }
    function section(parent, title) { parent.append(el('div', 'ytt-sec', title)); }
    // The settings that belong to a switch sit in a fold straight after its row, and show only while it's
    // on (kind 'off': only while it's off; 'far': its switch or choice is somewhere else). Nothing saved changes.
    function fold(show, kind) { const d = el('div'); d.setAttribute('data-fold', kind || 'on'); d.hidden = !show; return d; }

    function toggleRow(parent, label, hint, get, set) {
      const row = el('label', 'ytt-row');
      const c = el('input', 'ytt-switch');
      c.type = 'checkbox';
      c.checked = !!get();
      c.addEventListener('change', () => set(c.checked));
      row.append(labelBlock(label, hint), c);
      parent.append(row);
      return row;
    }

    // Slider + typed number. The slider range is a convenience; the box accepts any number.
    function sliderRow(parent, label, hint, o, get, set, def) {
      const f = el('div', 'ytt-field');
      const head = el('div', 'ytt-field-head');
      head.append(labelBlock(label, hint));
      if (def !== undefined) head.append(el('span', 'ytt-default', 'default ' + def + (o.unit ? ' ' + o.unit : '')));
      const grid = el('div', 'ytt-slider');
      const r = el('input');
      r.type = 'range'; r.min = o.min; r.max = o.max; r.step = o.step;
      const n = el('input', 'ytt-num');
      n.type = 'number'; n.step = o.step;
      if (o.hardMin !== undefined) n.min = o.hardMin;
      // typed values may go past the slider, but not wildly (a typo like 50 for 0.50 would grind the page)
      const hardMax = o.hardMax !== undefined ? o.hardMax : o.max * 3;
      n.max = hardMax;
      const show = v => { r.value = v; n.value = fmt(v, o.step); };
      show(get());
      r.addEventListener('input', () => { const v = parseFloat(r.value); n.value = fmt(v, o.step); set(v); });
      r.addEventListener('pointerdown', () => panelEl && panelEl.classList.add('ytt-peek'));
      n.addEventListener('change', () => {
        let v = parseFloat(n.value);
        if (!isFinite(v)) { show(get()); return; }
        if (o.hardMin !== undefined) v = Math.max(o.hardMin, v);
        v = Math.min(hardMax, v);
        show(v);
        set(v);
      });
      grid.append(r, n);
      f.append(head, grid);
      parent.append(f);
      return f;
    }

    // Choices are segmented buttons. 2-3 short options sit inline on the right. Longer sets show the
    // current choice as a compact pill; tapping it opens the buttons underneath, and picking one folds them away.
    function selectRow(parent, label, hint, options, get, set) {
      const short = options.length <= 3 && options.every(([, t]) => t.length <= 12);
      const cur = String(get());
      const seg = el('div', 'ytt-seg ' + (short ? 'inline' : 'grid'));
      // Equal columns; long labels get 3 to a row so they wrap onto two lines instead of spilling out.
      if (!short) seg.style.gridTemplateColumns = 'repeat(' + Math.min(options.length, options.some(([, t]) => t.length > 10) ? 3 : 4) + ',minmax(0,1fr))';
      let pill = null;
      for (const [val, text] of options) {
        const b = el('button', 'ytt-segbtn' + (String(val) === cur ? ' on' : ''), text);
        b.type = 'button';
        b.addEventListener('click', () => {
          for (const x of seg.children) x.classList.toggle('on', x === b);
          if (pill) { pill.firstChild.textContent = text; seg.hidden = true; pill.classList.remove('open'); }
          set(val);
        });
        seg.append(b);
      }
      if (short) {
        const row = el('div', 'ytt-row');
        row.append(labelBlock(label, hint), seg);
        parent.append(row);
        return row;
      }
      const field = el('div', 'ytt-field');
      const row = el('div', 'ytt-row ytt-pickrow');
      const now = options.find(([v]) => String(v) === cur) || options[0];
      pill = el('button', 'ytt-pick');
      pill.type = 'button';
      pill.append(el('span', null, now[1]), el('i', 'ytt-chev'));
      pill.addEventListener('click', () => { seg.hidden = !seg.hidden; pill.classList.toggle('open', !seg.hidden); });
      seg.hidden = true;
      row.append(labelBlock(label, hint), pill);
      field.append(row, seg);
      parent.append(field);
      return field;
    }

    function btn(parent, text, fn, primary) {
      const b = el('button', 'ytt-btn' + (primary ? ' primary' : ''), text);
      b.type = 'button';
      b.addEventListener('click', fn);
      parent.append(b);
      return b;
    }

    let panelEl = null;
    let bodyEl = null;
    let tab = lsGet(TAB_KEY) || 'lava';

    /* Panel layout
         General  on/off · colors from the art (title bar, seek bar) · troubleshooting
         Lava     the background (profiles, motion, blobs) · the glass over it · how it behaves
         Video    quality · see-through bars · playing videos in the lava
         Reddit   comments · layout
         Search   Arctic Shift lookup for profiles                                                */
    function swatchRow(parent, get) {
      const row = el('div', 'ytt-row');
      const chip = el('span', 'ytt-swatch');
      const lb = labelBlock('Current color', ' ');
      const show = () => { const c = get(); chip.style.background = c || 'transparent'; lb.lastChild.textContent = c || 'Nothing yet (site default)'; };
      show();
      // follow the color live while the panel is open
      const on = () => { if (!row.isConnected) return document.removeEventListener('ytt-colors', on); show(); };
      document.addEventListener('ytt-colors', on);
      row.append(lb, chip);
      parent.append(row);
    }

    // ---------------- General ----------------
    function buildGeneral(body) {
      const master = el('div', 'ytt-master');
      toggleRow(master, 'Molten for Reddit', ENABLED
        ? 'Everything is on. Turn off to stop every feature at once.'
        : 'Everything is off. Your settings are kept.',
        () => ENABLED, v => { setEnabled(v); render(); });
      body.append(master);
      if (!ENABLED) {
        body.append(el('div', 'ytt-note', 'Only this button stays while it is off. Other open Reddit tabs switch with it. Your settings are kept.'));
        return;
      }
      const set = k => v => { gen[k] = v; saveGen(); TITLE.refresh(); render(); };
      const get = k => () => gen[k];

      section(body, 'Colors from the art');
      toggleRow(body, 'Match the video seek bar to the art', 'The address bar follows too, in browsers that support it',
        get('seekColor'), v => { gen.seekColor = v; gen.titleColor = v; saveGen(); TITLE.refresh(); render(); });
      const k = fold(gen.seekColor);
      selectRow(k, 'Seek bar tone', null, [['bright', 'Bright'], ['title', 'Darker']], get('seekTone'), set('seekTone'));
      swatchRow(k, TITLE.seek);
      body.append(k);

      section(body, 'Appearance');
      toggleRow(body, 'Match my device', 'Light or dark follows your device until you flip the switch up top',
        () => LOOK.get() === 'auto', v => { gmSet('appearance', v ? 'auto' : (LOOK.dark() ? 'dark' : 'light')); LOOK.apply(); render(); }).querySelector('input').setAttribute('data-gw-match', '');

      section(body, 'Troubleshooting');
      toggleRow(body, 'Log to the console', 'Lines start with [molten] (F12)', () => lava.debug, v => { lavaSet('debug', v); render(); });
      const status = el('div', 'ytt-status');
      const b = el('div', 'ytt-btns');
      btn(b, 'Copy layout report', async () => {
        const text = GLASS.report();
        try { await navigator.clipboard.writeText(text); status.textContent = 'Copied. Paste it to whoever is tuning the skin.'; }
        catch (e) { console.log(text); status.textContent = 'Could not copy; the report is in the console (F12).'; }
      });
      body.append(b, status);
      body.append(el('div', 'ytt-note', 'The report lists the colors and pieces on screen, without post text or usernames. ' +
        'The address bar color shows in browsers that support it.'));
    }

    // ---------------- Lava: background + glass + behaviour ----------------
    // a row of choice buttons (the Calm / Balanced / Crazy style)
    function choiceRow(parent, label, hint, options, current, pick) {
      if (label) parent.append(labelBlock(label, hint));
      const seg = el('div', 'ytt-seg');
      for (const [key, name] of options) {
        const b = el('button', 'ytt-segbtn' + (key === current ? ' on' : ''), name);
        b.type = 'button';
        b.addEventListener('click', () => { pick(key); render(); });
        seg.append(b);
      }
      parent.append(seg);
    }
    // Glass looks: how much white frost sits on posts and on the header
    const GLASS_LOOKS = { clear: { tint: 0.03, chrome: 0.4 }, soft: { tint: 0.09, chrome: 0.6 }, frosted: { tint: 0.18, chrome: 0.85 } };
    const glassLook = () => Object.keys(GLASS_LOOKS).reduce((best, k) =>
      Math.abs(GLASS_LOOKS[k].tint - glass.tint) < Math.abs(GLASS_LOOKS[best].tint - glass.tint) ? k : best, 'clear');
    // Video looks: how strongly (and smoothly) a playing video shows in the lava
    const VIDEO_LOOKS = { off: null, subtle: { videoStrength: 0.45, videoFps: 8, videoWidth: 64 }, strong: { videoStrength: 0.9, videoFps: 12, videoWidth: 96 } };
    const videoLook = () => lava.videoSource === 'off' ? 'off' : (lava.videoStrength >= 0.7 ? 'strong' : 'subtle');

    function buildLava(body) {
      toggleRow(body, 'Lava background', 'When off, the glass sits over a plain dark page', () => lava.on, v => { lavaSet('on', v); render(); });
      const look = fold(lava.on);
      section(look, 'Lava');
      choiceRow(look, null, null, Object.keys(PRESETS).map(p => [p, PROFILE_NAMES[p]]), lavaStore.profile, p => lavaSwitchProfile(p));
      look.append(el('div', 'ytt-hint ytt-seg-hint', { calm: 'Soft and slow. Easiest on the battery.', user: 'A bit more color and movement.',
        crazy: 'Bright, busy and fast. Uses the most battery.' }[lavaStore.profile]));
      toggleRow(look, 'Enhanced lava', 'Studio-shaded wax on the GPU', () => lava.enhancedLava, v => { lavaSet('enhancedLava', v); render(); });
      const wx = fold(lava.enhancedLava);
      toggleRow(wx, 'Glowing rims', 'A bright edge and wet shine on the wax', () => lava.glowRims, v => { lavaSet('glowRims', v); render(); });
      choiceRow(wx, 'Wax', 'Clear lets the picture show through', [['clear', 'Clear'], ['solid', 'Solid']], lava.wax, v => { lavaSet('wax', v); render(); });
      look.append(wx);
      body.append(look);
      section(body, 'Glass');
      choiceRow(body, null, null, [['clear', 'Clear'], ['soft', 'Soft'], ['frosted', 'Frosted']], glassLook(), k => {
        Object.assign(glass, GLASS_LOOKS[k]); saveGlass(); GLASS.write();
      });
      body.append(el('div', 'ytt-hint ytt-seg-hint', 'How much white frost sits on posts and the top bar.'));
      body.append(el('div', 'ytt-note', 'With no picture on screen, the lava uses the subreddit\'s banner or icon, then a built-in palette.'));
    }

    function buildVideo(body) {
      section(body, 'Quality');
      choiceRow(body, null, null, [['best', 'Best'], ['auto', 'Auto'], ['1080', '1080p'], ['720', '720p'], ['480', '480p']],
        rd.videoQuality || 'best', k => { rd.videoQuality = k; saveRd(); QUALITY.apply(); });
      body.append(el('div', 'ytt-hint ytt-seg-hint', 'Best picks the sharpest file Reddit offers. Auto lets Reddit decide, which saves data.'));
      toggleRow(body, 'See-through video bars', 'The black around narrow or wide videos shows the glass instead',
        () => glass.clearVideo, v => { glass.clearVideo = v; saveGlass(); GLASS.write(); refreshPlayerSheets(); render(); });
      section(body, 'Video in the lava');
      choiceRow(body, null, null, [['off', 'Off'], ['subtle', 'Subtle'], ['strong', 'Strong']], videoLook(), k => {
        if (k === 'off') lavaSet('videoSource', 'off');
        else {
          if (lava.videoSource === 'off') lavaSet('videoSource', 'post');
          for (const [key, val] of Object.entries(VIDEO_LOOKS[k])) lavaSet(key, val);
        }
        MOB.apply();
      });
      body.append(el('div', 'ytt-hint ytt-seg-hint', 'A playing video on a post or profile shows through the lava. Strong is smoother and uses more battery.'));
    }

    // ---------------- Reddit ----------------
    function buildReddit(body) {
      const set = k => v => { rd[k] = v; saveRd(); RD.writeCss(); RD.markFooter(); render(); };
      const get = k => () => rd[k];
      section(body, 'Comments');
      selectRow(body, 'Default sort', 'Applied when you open a post', [
        ['', "Reddit's choice"], ['confidence', 'Best'], ['top', 'Top'], ['new', 'New'],
        ['controversial', 'Controversial'], ['old', 'Old'], ['qa', 'Q&A']], get('commentSort'), set('commentSort'));
      COUNTS.line(toggleRow(body, 'Auto-expand "more replies"', 'Opens collapsed reply threads as you scroll to them', get('autoExpand'), set('autoExpand')), 'replies');
      section(body, 'Mobile');
      COUNTS.line(toggleRow(body, 'Hide "Open in app" prompts', 'Banners, buttons and pop-ups pushing the Reddit app (taps "Continue" for you)',
        get('hideAppPrompts'), v => { rd.hideAppPrompts = v; saveRd(); APP.run(); render(); }), 'appPrompts');
    }

    // ---------------- Search (Arctic Shift) ----------------
    function buildSearch(body) {
      const set = k => v => { srch[k] = v; saveSrch(); ARCTIC.run(); render(); };
      const get = k => () => srch[k];
      const here = ARCTIC.profileName();

      section(body, here ? 'This profile' : 'Look someone up');
      const name = el('input', 'ytt-text');
      name.type = 'text';
      name.placeholder = 'username';
      name.value = here || '';
      const sub = el('input', 'ytt-text');
      sub.type = 'text';
      sub.placeholder = 'in subreddit (optional)';
      const key = el('input', 'ytt-text');
      key.type = 'text';
      key.placeholder = 'Keyword in post titles or comment text (optional)';
      const after = el('input', 'ytt-text'); after.type = 'date'; after.title = 'After';
      const before = el('input', 'ytt-text'); before.type = 'date'; before.title = 'Before';
      const f1 = el('div', 'ytt-field');
      f1.append(labelBlock('Username', here ? 'From the profile you are on' : null), name);
      const f2 = el('div', 'ytt-field');
      f2.append(labelBlock('Filters', 'All optional'), sub, key);
      const dates = el('div', 'ytt-grid2');
      const da = el('label', 'ytt-mini'); da.append('After', after);
      const db = el('label', 'ytt-mini'); db.append('Before', before);
      dates.append(da, db);
      f2.append(dates);
      body.append(f1, f2);
      const status = el('div', 'ytt-status');
      const go = type => () => {
        const author = name.value.trim().replace(/^\/?u(ser)?\//i, '');
        if (!author && !sub.value.trim()) { status.textContent = 'Enter a username or a subreddit.'; status.classList.add('err'); return; }
        ARCTIC.open({ type, author, subreddit: sub.value.trim(), keyword: key.value.trim(), after: after.value, before: before.value });
      };
      const b = el('div', 'ytt-btns');
      btn(b, 'Search posts', go('posts'), srch.type === 'posts');
      btn(b, 'Search comments', go('comments'), srch.type === 'comments');
      body.append(b, status);

      section(body, 'The 🔍 on profiles');
      toggleRow(body, 'Show 🔍 next to the name', 'On profile pages; opens their history on Arctic Shift', get('profileButton'), set('profileButton'));
      const o = fold(srch.profileButton);
      selectRow(o, 'Opens', null, [['posts', 'Posts'], ['comments', 'Comments']], get('type'), set('type'));
      body.append(o);
      section(body, 'Results');
      selectRow(body, 'How many', null, [['25', '25'], ['50', '50'], ['100', '100'], ['auto', 'All']], get('limit'), set('limit'));
      selectRow(body, 'Order', null, [['desc', 'Newest'], ['asc', 'Oldest']], get('sort'), set('sort'));
      body.append(el('div', 'ytt-note', 'Arctic Shift is an independent archive of Reddit posts and comments; it opens in a new tab.'));
    }

    function render() {
      if (!panelEl) return;
      const keepScroll = bodyEl.scrollTop;
      bodyEl.textContent = '';
      for (const b of panelEl.querySelectorAll('.ytt-tab')) b.classList.toggle('on', b.dataset.tab === tab);
      const chip = panelEl.querySelector('.ytt-chip');
      if (chip) { chip.textContent = ENABLED ? 'On' : 'Off'; chip.classList.toggle('off', !ENABLED); }
      if (!ENABLED && tab !== 'general') {
        bodyEl.append(el('div', 'ytt-info', 'Molten for Reddit is off. Turn it back on in the General tab.'));
        const b = el('div', 'ytt-btns');
        btn(b, 'Go to General', () => { tab = 'general'; lsSet(TAB_KEY, tab); render(); }, true);
        bodyEl.append(b);
      } else if (tab === 'general') buildGeneral(bodyEl);
      else if (tab === 'video') buildVideo(bodyEl);
      else if (tab === 'reddit') buildReddit(bodyEl);
      else if (tab === 'search') buildSearch(bodyEl);
      else buildLava(bodyEl);
      bodyEl.scrollTop = keepScroll;
    }
    // re-draw after another tab changed shared settings (not while you're typing in this one)
    function refresh() {
      if (!panelEl) return;
      const a = document.activeElement;
      if (a && panelEl.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.type !== 'checkbox') return;
      render();
    }

    function open() {
      if (panelEl) return;
      panelEl = el('div');
      panelEl.id = 'ytt-panel';

      const head = el('div', 'ytt-head');
      const t = el('div');
      t.append(el('div', 'ytt-title', 'Molten for Reddit'), el('div', 'ytt-tagline', 'Molten glass for Reddit, pocket size'));
      const x = el('button', 'ytt-x'); x.append(gwCloseIcon());
      x.type = 'button';
      x.title = 'Close';
      x.addEventListener('click', close);
      const brand = el('div', 'ytt-brand');
      brand.append(iconTile(), t);
      head.append(brand, LOOK.toggle(), x);
      const ctx = el('div', 'ytt-ctx');
      ctx.append(el('span', 'ytt-host', location.hostname.replace(/^www\./, '')), el('span', 'ytt-chip'));

      const tabs = el('div', 'ytt-tabs');
      for (const [id, name] of [['general', 'General'], ['lava', 'Lava'], ['video', 'Video'], ['reddit', 'Reddit'], ['search', 'Search']]) {
        const b = el('button', 'ytt-tab', name);
        b.type = 'button';
        b.dataset.tab = id;
        b.addEventListener('click', () => {
          tab = id;
          lsSet(TAB_KEY, id);
          bodyEl.scrollTop = 0;
          render();
        });
        tabs.append(b);
      }

      bodyEl = el('div', 'ytt-body');
      const foot = el('div', 'ytt-foot', 'Lava button or Tampermonkey menu \u00b7 v' + VERSION);
      panelEl.append(head, ctx, tabs, bodyEl, foot);

      // keep Reddit's keyboard shortcuts from firing while you type in the panel
      for (const type of ['keydown', 'keypress', 'keyup']) {
        panelEl.addEventListener(type, e => {
          if (type === 'keydown' && e.key === 'Escape') close();
          e.stopPropagation();
        });
      }
      // clicks and touches inside the panel shouldn't reach Reddit (it would open the post underneath);
      // pull the handle or the header down to close
      gwSheetGestures(panelEl, t => t === panelEl || !!t.closest('.ytt-head'), close);

      document.body.append(panelEl);
      ADDON.root(panelEl);
      LOOK.apply();
      render();
      syncButton();
    }

    function close() {
      if (!panelEl) return;
      panelEl.remove();
      panelEl = null;
      bodyEl = null;
      syncButton();
    }

    function toggle() { if (panelEl) close(); else open(); }

    // end "see-through while dragging"
    document.addEventListener('pointerup', () => panelEl && panelEl.classList.remove('ytt-peek'), true);
    document.addEventListener('pointercancel', () => panelEl && panelEl.classList.remove('ytt-peek'), true);

    return { open, close, toggle, refresh };
  })();

  if (typeof GM_registerMenuCommand === 'function') {
    try {
      GM_registerMenuCommand('Open Molten for Reddit', () => UI.open());
      GM_registerMenuCommand('Turn Molten for Reddit on/off', () => setEnabled(!ENABLED));
    } catch (e) { /* ignore */ }
  }

  // =====================================================================
  //  Start
  // =====================================================================
  applyRootState();
  GLASS.write();
  // Reddit swaps pages without reloading: react to scrolling and page changes.
  let lastPath = location.pathname;
  setInterval(() => {
    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      RD.resetClicks();
      RD.onLoad();
      scheduleArt(600);
      setTimeout(() => { if (ENABLED && glass.cleanup) GLASS.clean(); }, 900);
    }
  }, 500);
  let scrollIdle = 0, settleT = 0;
  window.addEventListener('resize', () => { queueCentre(); vs.moved = true; }, { passive: true });
  /* After a scroll, phone browsers can leave the vote, comment and share buttons blank (they sit inside Reddit's own
     components) until something restyles the page: a tap, or any change in the panel. When scrolling stops, the
     page is restyled the same way (a value on the page root changes, which reaches inside every component) and the
     posts on screen get a one-frame layer of their own, so they're drawn again too. */
  let restyleN = 0;
  function redrawPosts() {
    if (!ENABLED) return;
    document.documentElement.style.setProperty('--molten-restyle', String(++restyleN % 1000));
    const h = innerHeight;
    for (const p of document.querySelectorAll('shreddit-post, shreddit-ad-post')) {
      const r = p.getBoundingClientRect();
      if (r.bottom < -h / 2 || r.top > h * 1.5 || p.style.transform) continue;
      p.style.transform = 'translateZ(0)';
      requestAnimationFrame(() => requestAnimationFrame(() => { if (p.style.transform === 'translateZ(0)') p.style.transform = ''; }));
    }
  }
  window.addEventListener('scroll', () => {
    if (!ENABLED) return;
    queueCentre(); vs.moved = true;   // the lava's picture and video follow their post
    if (lava.followScroll && !isPostPage()) scheduleArt(450);
    if (lava.pauseOnScroll) {
      if (!scrolling) { scrolling = true; document.documentElement.setAttribute('data-molten-scrolling', ''); }
      clearTimeout(scrollIdle);
      scrollIdle = setTimeout(() => { scrolling = false; document.documentElement.removeAttribute('data-molten-scrolling'); }, 250);
    }
    clearTimeout(settleT); settleT = setTimeout(redrawPosts, 300);
  }, { passive: true });
  // and once the first posts have loaded in
  setTimeout(redrawPosts, 1500);
  const startArt = () => {
    if (lavaActive()) { ensureLayers(); setArt(currentArt()); }
    // re-check once Reddit's images have loaded in
    setTimeout(() => scheduleArt(0), 1500);
    // the glass colors depend on light/dark mode, which Reddit sets after load
    setTimeout(() => GLASS.write(), 800);
    // first sweep for leftover solid backgrounds as soon as the page has painted
    setTimeout(() => { if (ENABLED && glass.cleanup) GLASS.clean(); }, 900);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startArt, { once: true });
  else startArt();
  RD.init();
  ARCTIC.init();
  setInterval(() => { if (ENABLED) TITLE.tick(); }, 1000);
  videoTick();

  // =====================================================================
  //  Mobile: bottom-sheet settings, touch sizes, video strength, "Open in app" prompts
  // =====================================================================
  const MOB = (() => {
    const style = makeStyle('');
    function apply() {
      const s = Math.max(0, Math.min(1, +lava.videoStrength || SHARED_DEFAULTS.videoStrength));
      style.textContent = SEL_VIDEO + '.on{opacity:' + s + '!important}';
    }
    apply();
    gmWatch('lava', () => setTimeout(apply, 0));
    return { apply };
  })();

  // Settings as a sheet from the bottom, sized for thumbs. (16px text in fields stops the browser zooming in.)
  coreStyle(
    '#ytt-panel{top:auto!important;left:0!important;right:0!important;bottom:0!important;width:100%!important;max-width:100%!important;box-sizing:border-box!important;' +
    'max-height:84vh!important;max-height:84dvh!important;border-radius:24px 24px 0 0!important;padding-bottom:env(safe-area-inset-bottom)!important}' +
    '#ytt-panel::before{content:"";display:block;width:40px;height:4px;border-radius:2px;background:var(--mt-sw-off);margin:8px auto 0}' +
    '#ytt-panel .ytt-head{padding-top:8px!important}' +
    '#ytt-panel .ytt-tab{font-size:13.5px!important;padding:10px 2px!important}' +
    '#ytt-panel .ytt-row{padding:11px 0!important}' +
    '#ytt-panel .ytt-label{font-size:14.5px}' +
    '#ytt-panel .ytt-hint{font-size:12.5px!important}' +
    '#ytt-panel input.ytt-text,#ytt-panel input.ytt-num,#ytt-panel select.ytt-sel{font-size:16px!important;min-height:40px}' +
    '#ytt-panel input.ytt-num{width:78px!important}' +
    '#ytt-panel .ytt-slider{grid-template-columns:1fr 78px!important}' +
    '#ytt-panel input[type=range]{height:32px}' +
    '#ytt-panel .ytt-btn{padding:11px 15px!important;font-size:14px!important}' +
    '#ytt-panel .ytt-segbtn{padding:11px 4px!important;font-size:14px!important}' +
    // mobile Reddit gives buttons a fixed height and Title Case labels: undo both inside the panel
    '#ytt-panel,#ytt-panel *{text-transform:none!important}' +
    '#ytt-panel .ytt-sec{text-transform:uppercase!important}' +
    '#ytt-panel .ytt-chip{text-transform:uppercase!important}' +
    '#ytt-panel button{display:inline-flex!important;align-items:center!important;justify-content:center!important;' +
    'height:auto!important;min-height:40px;line-height:1.2!important;box-sizing:border-box!important}' +
    // ...but the sun/moon switch keeps its own track and knob, the same size as in every panel
    '#ytt-panel .ytt-tab{min-height:38px}' +
    '#ytt-panel .ytt-seg-hint{margin:8px 0 4px!important}' +
    '#ytt-toggle.lava-float{right:14px!important;bottom:calc(14px + env(safe-area-inset-bottom))!important;width:46px!important;height:46px!important}'
  );

  /* "Open in app" nagging. Reddit keeps renaming these (xpromo-..., app-upsell-..., #blocking-modal), and puts
     their buttons inside sealed-off parts (shadow DOM), so they're found three ways: by name, by being a sheet /
     dialog / full-screen overlay that talks about the app, and by buttons that only say "Open in app".
     A pop-up gets its "Continue" / "Not now" / close tapped when it has one, then it's hidden and the page is
     unlocked (scrolling, taps). Anything that hides content until you open the app is hidden too; NSFW / age gates
     are left alone. */
  const APP = (() => {
    const BUTTON_TEXT = /^(open|view|continue|use|watch|read)( it)? in (the )?(reddit )?app$|^open in reddit( app)?$|^(open|get|use|download|try) (the )?(reddit )?app$|^switch to (the )?app$|^view in reddit app$/i;
    const SHEET_TEXT = /reddit app|in the app|in app\b|get the app|open in reddit|keep using reddit|see reddit in|app to keep|use the app|download the app|better in the app/i;
    const STAY_TEXT = /^(continue|not now|no thanks|maybe later|later|continue in (the )?browser|stay in (the )?browser|keep using (the )?(web|browser|mobile web|website)|use (the )?(browser|website|mobile web)|continue (on|in) (the )?(web|website|mobile web)|close|dismiss|[x×✕])$/i;
    const NAME_HIT = /XPROMO|UPSELL|APP-SELECTOR|OPEN-IN-APP|INSTALL-APP|APP-BANNER|BLOCKING-BOTTOM-SHEET/;
    const GATE = /NSFW|AGE-|MATURE|QUARANTIN/;
    const SHEETS = '[role="dialog"], dialog, faceplate-dialog, faceplate-modal, faceplate-bottom-sheet, [class*="bottom-sheet"], ' +
      '[class*="BottomSheet"], [id*="bottom-sheet"], #blocking-modal, shreddit-experience-tree';
    const clicked = new WeakSet();
    const hidden = new Set();
    // Pop-ups, sheets and backdrops we hid (not just "Open in app" buttons). Only these can lock the
    // page, so only these may unlock it; Reddit's own pop-ups (image viewer, login, share) keep theirs.
    const blockers = new Set();
    // Buttons whose label was already checked, so each pass only looks at new ones.
    const checkedBtn = new WeakSet();
    const POPUPS = '[role="dialog"], dialog[open], faceplate-dialog, faceplate-modal, faceplate-bottom-sheet, #blocking-modal';
    function otherPopupOpen() {
      for (const e of document.querySelectorAll(POPUPS)) {
        if (e.closest('[data-molten-app-hide]') || e.closest('#ytt-panel')) continue;
        const r = e.getBoundingClientRect();
        if (r.width * r.height > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden') return true;
      }
      return false;
    }
    coreStyle('[data-molten-app-hide]{display:none!important}' +
      'html[data-molten-unlock],html[data-molten-unlock] body{overflow-y:auto!important;touch-action:auto!important}');
    const clean = s => (s || '').replace(/\s+/g, ' ').trim();
    // text including what's inside sealed-off parts (a few levels deep)
    function deepText(e, depth = 0) {
      let s = e.textContent || '';
      if (depth < 3) {
        if (e.shadowRoot) s += ' ' + deepText(e.shadowRoot, depth + 1);
        for (const c of e.querySelectorAll ? e.querySelectorAll('*') : []) if (c.shadowRoot) s += ' ' + deepText(c.shadowRoot, depth + 1);
      }
      return s.length > 4000 ? s.slice(0, 4000) : s;
    }
    function deepButtons(e, depth = 0, out = []) {
      const root = e.shadowRoot && depth === 0 ? [e, e.shadowRoot] : [e];
      for (const r of root) {
        for (const b of r.querySelectorAll('button, a, [role="button"], faceplate-tracker')) out.push(b);
        if (depth < 3) for (const c of r.querySelectorAll('*')) if (c.shadowRoot) deepButtons(c.shadowRoot, depth + 1, out);
      }
      return out;
    }
    const label = b => clean(b.getAttribute && (b.getAttribute('aria-label') || '')) || clean(b.textContent);
    const hide = (e, why) => {
      if (e.hasAttribute('data-molten-app-hide')) return;
      e.setAttribute('data-molten-app-hide', '');
      hidden.add(e);
      if (why !== 'button') blockers.add(e);
      log('hid app prompt (' + why + '):', e.tagName.toLowerCase() + (e.id ? '#' + e.id : ''));
    };
    function dismiss(e, why) {
      if (!e.hasAttribute('data-molten-app-hide')) COUNTS.bump('appPrompts');
      const stay = deepButtons(e).find(b => STAY_TEXT.test(label(b)) && !BUTTON_TEXT.test(label(b)));
      if (stay && !clicked.has(stay)) { clicked.add(stay); try { stay.click(); } catch (x) { /* ignore */ } log('tapped "' + label(stay) + '" on an app prompt'); }
      hide(e, why);
    }
    function unlock() {
      const html = document.documentElement, body = document.body;
      html.setAttribute('data-molten-unlock', '');
      for (const el of [html, body]) {
        if (!el) continue;
        if (el.style.overflow === 'hidden' || el.style.overflowY === 'hidden') { el.style.overflow = ''; el.style.overflowY = ''; }
        if (el.style.pointerEvents === 'none') el.style.pointerEvents = '';
        if (el.hasAttribute('inert')) el.removeAttribute('inert');
      }
      // "fixed body" scroll lock: put the page back where it was
      if (body && body.style.position === 'fixed') {
        const y = -parseInt(body.style.top || '0', 10) || 0;
        body.style.position = ''; body.style.top = ''; body.style.width = '';
        if (y) window.scrollTo(0, y);
      }
      for (const el of document.querySelectorAll('shreddit-app[inert], main[inert], #main-content[inert]')) el.removeAttribute('inert');
      // the blurred backdrop a pop-up leaves behind
      for (const el of document.querySelectorAll('div[style*="backdrop-filter"], div[style*="inset: 0"], div[style*="inset:0"]')) {
        const st = el.getAttribute('style') || '';
        if (/position:\s*fixed/.test(st) && /backdrop-filter|inset:\s*0/.test(st) && clean(el.textContent).length < 40 && !el.closest('#ytt-panel')) hide(el, 'backdrop');
      }
    }
    function run() {
      if (!ENABLED || !rd.hideAppPrompts) {
        for (const e of hidden) e.removeAttribute('data-molten-app-hide');
        hidden.clear(); blockers.clear();
        document.documentElement.removeAttribute('data-molten-unlock');
        return;
      }
      for (const e of hidden) if (!e.isConnected) { hidden.delete(e); blockers.delete(e); }
      const before = blockers.size;
      // 1. by name
      for (const e of document.getElementsByTagName('*')) {
        const tag = e.tagName;
        if (tag.indexOf('-') < 0 || !NAME_HIT.test(tag) || GATE.test(tag) || e.hasAttribute('data-molten-app-hide')) continue;
        dismiss(e, 'name');
      }
      // 2. sheets, dialogs and full-screen overlays that talk about the app
      const cands = new Set(document.querySelectorAll(SHEETS));
      if (document.body) for (const el of document.body.children) {
        if (el.id === 'ytt-panel' || el.id === 'ytt-toggle') continue;
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed' && cs.display !== 'none') cands.add(el);
      }
      for (const e of cands) {
        if (e.hasAttribute('data-molten-app-hide') || e.closest('#ytt-panel') || GATE.test(e.tagName)) continue;
        // a prompt is short; anything with this much text already can't be one, so skip the deep read
        if ((e.textContent || '').length >= 700) continue;
        const txt = deepText(e);
        if (txt.length < 700 && SHEET_TEXT.test(txt) && !/nsfw|18\+|mature|age verification|verify your age/i.test(txt)) dismiss(e, 'sheet');
      }
      // 3. buttons and banners that only say "Open in app"
      const roots = [document];
      for (const h of document.querySelectorAll('reddit-header-large, reddit-header-small, shreddit-post, faceplate-banner')) if (h.shadowRoot) roots.push(h.shadowRoot);
      for (const r of roots) for (const e of r.querySelectorAll('a, button, faceplate-tracker, [role="button"]')) {
        if (checkedBtn.has(e) || e.hasAttribute('data-molten-app-hide') || (e.closest && e.closest('#ytt-panel'))) continue;
        const t = label(e);
        if (t) checkedBtn.add(e);                      // a label can arrive late, so only empty ones are looked at again
        if (t.length < 30 && BUTTON_TEXT.test(t)) hide((e.closest && e.closest('faceplate-tracker')) || e, 'button');
      }
      // Unlock only for a pop-up we hid: right after hiding it, or if the page is still locked while it's
      // on the page and no other pop-up is open (that lock belongs to Reddit's own pop-up).
      const locked = document.body && document.body.style.position === 'fixed';
      if (blockers.size > before || (locked && blockers.size && !otherPopupOpen())) unlock();
    }
    return { run };
  })();
  setInterval(() => { if (!document.hidden) APP.run(); }, 1500);
  document.addEventListener('DOMContentLoaded', () => APP.run(), { once: true });
  log('Molten for Reddit Mobile ' + ((typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version) || '') + ' loaded');
})();
