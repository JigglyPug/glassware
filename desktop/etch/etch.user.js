// ==UserScript==
// @name         Etch
// @namespace    jigglypug
// @version      1.3.2
// @description  Meme captions synced to who's in the clip. Say what the captions are in your own words, and Etch times each one and renders a video sized for Discord. Syncs through your Claude account, or your own API key.
// @match        *://discord.com/*
// @match        *://*.discord.com/*
// @match        *://www.reddit.com/*
// @match        *://chat.reddit.com/*
// @match        *://web.whatsapp.com/*
// @match        *://web.telegram.org/*
// @match        *://app.slack.com/*
// @match        *://www.messenger.com/*
// @match        *://teams.microsoft.com/*
// @match        *://teams.live.com/*
// @match        *://chat.google.com/*
// @match        https://claude.ai/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_openInTab
// @grant        GM_xmlhttpRequest
// @connect      api.anthropic.com
// @require      https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/lib/mediabunny-1.66.5.min.js#sha256=36c271a0888166ea2109668d0ae83eadf1494a84bd7cd30aa06d415054e0b71f
// @run-at       document-idle
// @noframes
// @author       JigglyPug
// @license      MIT
// @icon         https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/icons/etch.png?v=1
// @homepageURL  https://jigglypug.github.io/glassware/desktop/etch/
// @supportURL   https://github.com/JigglyPug/glassware/issues
// @updateURL    https://raw.githubusercontent.com/JigglyPug/glassware/main/desktop/etch/etch.user.js
// @downloadURL  https://raw.githubusercontent.com/JigglyPug/glassware/main/desktop/etch/etch.user.js
// ==/UserScript==

// the leading ';' ends the library's last statement: Tampermonkey joins them with only a line break
;(function () {
    'use strict';

    // The add-on hook (gwAddon, stamped by tools/frame.py): lets an add-on such as Aero Bubble restyle this script's
    // parts. It does nothing until one is installed.
    const ADDON = gwAddon('etch', {panel: '.panel', head: '.head', icon: '.logo, .icon', title: '.title', tagline: '.sub, .tagline', mode: '.mode', close: '.x',
        context: '.ctx, .siteline', chip: '.chip, .pill', tabs: '.tabs', tab: '.tabs > button',
        selected: '.tabs > .on, .tabs > [aria-selected=true], .seg > .on, .seg > [aria-checked=true], .seg > [aria-selected=true], .seg > [aria-pressed=true]',
        body: '.body, .scroll', section: '.sec', label: '.sec > .label, .lbl', row: '.row', card: '.card, .master', switch: '.sw', segments: '.seg', segment: '.seg > button',
        slider: 'input[type=range]', field: 'input[type=text], input[type=number], input[type=password], input[type=search], textarea', button: '.btn', footer: '.foot, .ft',
        toast: '.toast', menu: '.menu', grip: '.grab'});

    /* ───────────────────────── the app ───────────────────────── */

    // Written by tools/new_script.py from the script's spec. The panel (frame, glass, light and
    // dark, controls) is built from this; the script's own work goes in FEATURES below.
    const APP = {
        "name": "Etch",
        "slug": "etch",
        "tagline": "Captions timed to who's on screen.",
        "accent": "#e8457f",
        "rgb": "232,69,127",
        "on": "#111114",
        "ink": "#c83b6d",
        "inkDark": "#e8457f",
        "tabs": [
                "Create",
                "Captions",
                "Settings"
        ],
        "master": false,
        "counters": [
                {
                        "key": "clips",
                        "row": "button",
                        "did": "Etched",
                        "one": "clip",
                        "many": "clips"
                }
        ],
        "sections": [
                {
                        "tab": "Create",
                        "title": "Text",
                        "rows": [
                                {
                                        "key": "color",
                                        "type": "choice",
                                        "title": "Text color",
                                        "desc": "With a black outline either way",
                                        "options": [
                                                [
                                                        "white",
                                                        "White"
                                                ],
                                                [
                                                        "yellow",
                                                        "Yellow"
                                                ],
                                                [
                                                        "pink",
                                                        "Pink"
                                                ],
                                                [
                                                        "cyan",
                                                        "Cyan"
                                                ]
                                        ],
                                        "default": "white"
                                },
                                {
                                        "key": "size",
                                        "type": "choice",
                                        "title": "Text size",
                                        "desc": "Measured against the video's height",
                                        "options": [
                                                [
                                                        "s",
                                                        "Small"
                                                ],
                                                [
                                                        "m",
                                                        "Medium"
                                                ],
                                                [
                                                        "l",
                                                        "Large"
                                                ]
                                        ],
                                        "default": "m"
                                }
                        ]
                },
                {
                        "tab": "Create",
                        "title": "Export",
                        "rows": [
                                {
                                        "key": "export",
                                        "type": "choice",
                                        "title": "File size",
                                        "desc": "Discord's limits for free, Nitro Basic and Nitro",
                                        "options": [
                                                [
                                                        "20",
                                                        "20 MB"
                                                ],
                                                [
                                                        "50",
                                                        "50 MB"
                                                ],
                                                [
                                                        "500",
                                                        "500 MB"
                                                ],
                                                [
                                                        "orig",
                                                        "Original"
                                                ]
                                        ],
                                        "default": "20"
                                }
                        ]
                },
                {
                        "tab": "Settings",
                        "title": "Sync",
                        "rows": [
                                {
                                        "key": "model",
                                        "type": "choice",
                                        "title": "Model",
                                        "desc": "Haiku costs least, Opus reads crowded scenes best",
                                        "options": [
                                                [
                                                        "haiku",
                                                        "Haiku"
                                                ],
                                                [
                                                        "sonnet",
                                                        "Sonnet"
                                                ],
                                                [
                                                        "opus",
                                                        "Opus"
                                                ]
                                        ],
                                        "default": "sonnet"
                                },
                                {
                                        "key": "lookup",
                                        "type": "toggle",
                                        "title": "Look things up",
                                        "desc": "Follows links and searches for shows, songs or quotes your lines mention",
                                        "default": true
                                },
                                {
                                        "key": "tidy",
                                        "type": "toggle",
                                        "title": "Delete older Etch chats",
                                        "desc": "When a sync finishes, the chats Etch made for that clip are deleted, keeping the newest",
                                        "default": true
                                },
                                {
                                        "key": "warn",
                                        "type": "choice",
                                        "title": "Ask first above",
                                        "desc": "Tokens one sync may use before Etch checks with you",
                                        "options": [
                                                [
                                                        "10",
                                                        "10k"
                                                ],
                                                [
                                                        "25",
                                                        "25k"
                                                ],
                                                [
                                                        "50",
                                                        "50k"
                                                ]
                                        ],
                                        "default": "25"
                                },
                                {
                                        "key": "daily",
                                        "type": "choice",
                                        "title": "Syncs per day",
                                        "desc": "Etch stops there until tomorrow",
                                        "options": [
                                                [
                                                        "10",
                                                        "10"
                                                ],
                                                [
                                                        "20",
                                                        "20"
                                                ],
                                                [
                                                        "50",
                                                        "50"
                                                ],
                                                [
                                                        "0",
                                                        "No limit"
                                                ]
                                        ],
                                        "default": "20"
                                }
                        ]
                },
                {
                        "tab": "Settings",
                        "title": "Button",
                        "rows": [
                                {
                                        "key": "button",
                                        "type": "toggle",
                                        "title": "Etch button",
                                        "desc": "Next to the site's own buttons. When off, open Etch from the Tampermonkey menu",
                                        "default": true
                                }
                        ]
                }
        ]
    };
    const ICON_SRC = 'data:image/webp;base64,UklGRhwLAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSBECAAABh+SokSRHUlQb7X/5o7V3DCIiXVEK8UdQgU4hptrQIVS5LXUukhgkUSuHRVCuwArxnlDQRpJyjP/+HbOBiP5PAOOiLMXSXKK/6JjYAoO2JEmKJMk8qrl7mflpZd/o/z9kj2GYubky/RjjGCQiJoAIRXR7AxY3n9x/eLvbITqIn9r8nK6z1fJyOt+/vGrdLtdtqdUOUEQT83uvHj6ZkOHieO9k/3zZNCEhJKRO6b17+QKsX5tBwGxjd7Or5lsOQOXW/ddUiRwrweWnow4CHAYGE0qIPO1gMmxk7KhWTKAhV5txD3DttjGbIjKORXGp3ebkApOxuZivXQbrvUrOwZ2hJH2+0Tgn4AYlFl9gkpb7arnxUaQFGs1XT6/IW+7NVg/kvLBW83siczXTO2Qu9U+7qWGpyQ2VyK6Tnjq5iT7pK730ld4/wJ3e/75Vev8A9+891+yYZde2OLc6Jfn8yhXKbT27xKkdH52lZg4uj8hcV/tXR7NwWmZ7uz3YILPdC5/vTuWkHBsf9tvl1odpVX9yxCqa0Q2S1r1+sGqiNxrjyEdcv1U6tBE0TQWUjBmOShMUSfJqekdGibgytyVRJeE6H076slEOdnC5ACQscGUtNOpJMujXZsHGxyedCoiKsWultPNZjT4ZTrf33h9FqcZQAddSQqyW8+nJjfGNXr9BP5l+FtdS2/Xpwf7WWU9trQYAAFZQOCDkCAAAcCkAnQEqYABgAD4pEohCoaEhE5oE3BgChLGAYzojxM+kG7ci+u7x3dvv5gP2m9XH0b7yB6AHSbftF+3XtbYKIst9Z/ovyp0B/sR+n4rd4t/Mv8h+W2RZ/aTq3HI5UAP0N/qvtu+O7/O/y/n6/OP7v/xf8V8A38m/qH/I/v/5EfNd6/f2v9kX9jRC//XcOYDsnZ5GvhNrTPUoZOewfUwOb+h5lPEEHVVCrbTKkFfZbV50PaVMHRYrkAG8T6I5DeuqgDwEIlADjUnIqGWWMrGLt13D6AeCftJDGZU9ZETD/1rb9sRfouLkH+SJfquq1Kf6gAWYEx0jXowifBg+3z6CwivEfTbfcJe+ig73jBgiVAs/A6Dt9orWRG5+eiOGZsHbQzyYMfddG+SEx7DUdeOEeiU90ca4JzgDH82K8bZwld+NAimsEvuXPfYD09OHn1EX7/1ysAD+m6rZSKPgPD4kDdfxMBIX0u5/vYFodiCQ82uRNxWOUB6fFHz8tWBSok3l8xPDOy/8duga9Wc4db1IDgC0xzVi2ZhijkjQp5GIgCHCPgsP/5QH/QDzOcC3Ruwn/WjyeYHQ1/Qd/+w+D2k8PxEGykl/J+23sdC/34p/x12ip5DhFVM8Jkgrw7H/ObHWP2QrhPgd1vwsAroH/7CrBPogAG4ZBpuSMLLnc/REUV0hX1RzHnm+PXRC+blNUZtMHlb44wYB6YY1gQAmvAVfFroVcU3+oPWA/QVp4hVIKFB2TyoH9eQgJcfNAkpTZk+mmPuVUSFqXxddyI125PlSUI6xq4Y+/TEt7Kf/qg/dA/vP+XPJfCbxafX6F3T4dhHsWsW82Oe1APAzdZrgA53+ye9Ib1BxL4m+i9//mw+Yoxn1x9oOiGo+WEI3wnkFqh7Ry3OdNZCdH1kHwSnJAlrHQUedCeofmibKB+hqkFPieQiSseOSd/tcXFpSw93kBj73lbOGuNZ2HAEGPTZa6I+5Z9XEb4rdooMxrxrNOQTdQ0L3xLXGhi42EQUnHRxa4y7CPJKQge8vCVsyOLddilHVtaOvmrW9PYU0gELVmAln+scK7G/bdKtsp6k1g5BWII4BtboOo4d2GrH7rJJf7yuBRXlS0YGRfAeFvGFSM8mMY7rC6daaaINvjsWfaB/lR3Z7N+HxdBtfkPP/lajUiyT3FDbjY6vWvexnigKlWNKOregtZYduBn69+IgCEgF6Puj+RMByAlceUgB7FxqzFScxjJhb3wflivDStVwWh/pmF4Z0zqhP2QkRMLOETdBKs/0Ixfno7biqZQupT63fPBc2cQYA21Zx/rPOck10t7/rGZI6HjdzEw22jhAmNjP/+zWWRa07qv9mfbT29PBL5lN4TtCqA/r9+xIWSBsAv06a0zk926abYrl3JK1NqbDceqJ6kgnmPhYynvYfPMBd6LQlsjO92hN467iiQTHzPE4Ux1BSqou3Vus5qO+cDiKzssgTizM42juEPJz0vd3ovR+WIRwV0UtcA4VGAFqyn+Lc8Z+4frooUirpIzA8GUnqzwP56qnd/bXf/B125zxewZ/7y2/5ShoFTIn6pq4a+8vFw7DGil3lmWHv9cf4Ejd66cq1cuLPvaWvot1R6ZSEV9TiiiZifRN+nGyUbo21YW9ZQB5IKLM89kv9pqx4MRi19EepJvq/MZhdgPWVe8A49Kfh8pAXXfCb690oqTZzp2oNBUadPgos2k0Q/qRGgo0qdLkXyCdiHlmsji1GKxnGLEDo1ifQu/A/D2RFlWnswRwKbaHv+iHGrZ79vv6g7I4r5i//ON2fuhMTNzjn5aeImk7krC2JIdN4wr4xG4Emqb/YjvxkTWD2k5q0t3WdbdeHJg6zYuwRvm94eH/kF8/Fp6ba3w1v/c3+GRa2Iz00suREfwfkYpvbNJ2O6n9mBezjdWslcRZiB53+JVf/sFf9yh7PjgCv4xfkKFL74Mv82bXivf8/k1PgSd0LSjdejcmOPz1BgBBeiD/boSTFe8D596fzjzvpbZ8GyN02pyJTT4o6nBiOmAKuY+UIfFa4P/6o97Lll2yx+si+6xZefrb/yNRvWXmj4+vpbskIZ9HsFxX4zyxFHa55w3AFEYIIgFb2V8+f59j7umlHjL3Jw7wYjKsVu1mRooF94mxC09bPm3eVZWEkZf6ch8OvrRYx9z5Bkm8I6jZJDuS/57tYckXsTaIVrK/gIBjcrPZi9n1gi/wRemutKH1vqSOJ2iq+HmbdSpjz7qXH7IFB3g782QymweC+ly2dF+9j/8qoY+Zn8OZlIes26+uW9EFhbHDy/sJap5nM+H2t+dz28M7f3w7XPayuAmw8qUj2E//xVrRfHu1BZ3tK6xXbqkM1qOfo+j15vGPzjl7Yx2jnrJz2sca6X1KVZpk3BazjM4z2XWI2eaeiDXsV9YCGyAtxT2k14Mb0PDWTPmXkOeJEOF6GPm2w+oEDC7Je+1dEttZprea3HBvz2gx6H6DQgfV9sQw1E+88nHoj2dcsFlUjKR75PIClWrAEFc7rjkiHwr7nSs2FKTdp1LdWP8Vz579CbhqjzQYKQ8J4d/OO5+VD7axQQSJJSCSK7lh6IgQRQq98IPNDmVfRlhVnhhzZ652pmPTSYZB8o4yuef3knkQLVOZGbhwh7MiHzxGu/jyzxPlF0u5iuPkCyR3E/F69hFyp4rpthSAIs8sf9DMYAby+YND7PZY7c3k/QfZPviNFk5BIr2rqa+OTd/AVR1tD8VikrS8nb18TVeJJFkrmsseDb6U8Z/Huz2zMfIJu+1XybFR9HzTFA20QuJs1GjoeXsZw08PBLi+iPi2BHH9AUz+SaJ7YkKLJFl3XtRhvI3J0nCppBck7eqrZxGhHolRDukS2qgJp1VXC4sl5caRNKLNBAXFGqIvtbWfpeRhRz5Rtpr2uO/fsANlwMeAlpY9n1l6UQC1oYndQi3oww9A5S6sYD4OemAeEZSP1vVvA8kn9+BZ4+S/TRiaVTByvMHdsvYPuveI13sYgBXjpiAJwLH0Nekk5TT5J/uR4gRS0AAA='; // app icon (assets/icons), embedded by tools/panel_icons.py
    const VERSION = (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version) || '1.3.2';
    const HOST = location.hostname;

    /* ───────────────────────── storage ───────────────────────── */

    const clone = o => JSON.parse(JSON.stringify(o));
    const get = (k, d) => { try { const v = GM_getValue(k); return v === undefined ? clone(d) : v; } catch { return clone(d); } };
    const set = (k, v) => { try { GM_setValue(k, v); } catch {} };
    const del = k => { try { GM_deleteValue(k); } catch {} };

    const ROWS = APP.sections.flatMap(s => s.rows);
    const DEFAULTS = Object.assign({ enabled: true, log: false, appearance: 'auto' }, Object.fromEntries(ROWS.map(r => [r.key, r.default])));

    // Every saved value is checked against its control, so old or broken data never breaks the panel.
    function loadSettings() {
        const saved = get('settings', {}), s = clone(DEFAULTS);
        for (const k of Object.keys(s)) if (saved && k in saved) s[k] = saved[k];
        for (const k of ['enabled', 'log']) s[k] = s[k] !== false && s[k] !== true ? DEFAULTS[k] : s[k];
        if (!['auto', 'light', 'dark'].includes(s.appearance)) s.appearance = 'auto';
        for (const r of ROWS) {
            const v = s[r.key];
            if (r.type === 'toggle' && typeof v !== 'boolean') s[r.key] = r.default;
            if (r.type === 'choice' && !r.options.some(o => o[0] === v)) s[r.key] = r.default;
            if (r.type === 'slider') s[r.key] = typeof v === 'number' && isFinite(v) ? Math.min(r.max, Math.max(r.min, v)) : r.default;
        }
        return s;
    }
    const S = { settings: loadSettings() };
    function save(patch) { S.settings = Object.assign(loadSettings(), patch); set('settings', S.settings); FEATURES.apply(S.settings); ui.render(); }

    const log = (...a) => { if (S.settings.log) console.log('%c[' + APP.slug + ']', 'color:' + APP.accent + ';font-weight:600', ...a); };

    // Counters for things the script does on its own, per device since install (CLAUDE.md: Counters).
    const COUNTS = {
        all() { const c = get('counts', {}); return c && typeof c === 'object' ? c : {}; },
        bump(key, n = 1) { const c = this.all(); c[key] = (+c[key] || 0) + n; set('counts', c); },
        line(row, key) {
            const def = APP.counters.find(c => c.key === key), n = +this.all()[key] || 0;
            if (!def || !n) return;
            row.querySelector('.tx')?.append(h('div', { class: 'cnt', text: `${def.did} ${n.toLocaleString()} ${n === 1 ? def.one : def.many} so far` }));
        },
    };

    /* ───────────────────────── the clip, the sync and the render ───────────────────────── */

    // The video library (Mediabunny, from @require). The test browser loads scripts without it, so
    // everything that needs it checks first and says so in words.
    const MB = () => (typeof Mediabunny !== 'undefined' ? Mediabunny : null);
    const API = 'https://api.anthropic.com/v1/messages';
    const MODELS = { haiku: 'claude-haiku-5-5', sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' };
    const COLORS = { white: '#ffffff', yellow: '#ffe14d', pink: '#ff7ac6', cyan: '#5ce1ff' };
    const SIZES = { s: .055, m: .07, l: .09 };
    const LIMITS = { '20': 20e6, '50': 50e6, '500': 500e6 };
    const KEEP_DAYS = 7, MAX_SECONDS = 180, SHEET = { cols: 4, rows: 4, w: 320 };
    const STATUS = ['ok', 'ambiguous', 'not_found', 'shortened', 'unsure', 'ask'];
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const even = v => Math.max(2, Math.round(v / 2) * 2);
    const clock = t => { t = Math.max(0, +t || 0); const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };
    const mb = n => (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB';
    const kTok = n => (n >= 1000 ? (n / 1000).toFixed(n < 10000 ? 1 : 0) + 'k' : String(n));
    const today = () => new Date().toISOString().slice(0, 10);

    // Saved values are read back through checkers: a value of the wrong shape is dropped, never trusted.
    const readKey = () => { const k = get('apikey', ''); return typeof k === 'string' && /^sk-ant-[\w-]{20,200}$/.test(k.trim()) ? k.trim() : ''; };
    function cleanCaption(c, n, dur) {
        if (!c || typeof c !== 'object') return null;
        const line = Number.isInteger(c.line) && c.line >= 1 && c.line <= n ? c.line : null;
        let start = +c.start, end = +c.end;
        if (line === null || !isFinite(start) || !isFinite(end)) return null;
        start = clamp(start, 0, dur); end = clamp(end, 0, dur);
        if (end - start < .3) end = Math.min(dur, start + .3);
        const box = Array.isArray(c.box) && c.box.length === 4 && c.box.every(v => typeof v === 'number' && isFinite(v))
            ? c.box.map(v => clamp(v, 0, 1)) : null;
        const choices = Array.isArray(c.choices) ? c.choices.slice(0, 3).map(o => o && Array.isArray(o.box) && o.box.length === 4 && o.box.every(v => typeof v === 'number' && isFinite(v))
            ? { box: o.box.map(v => clamp(v, 0, 1)), time: clamp(+o.time || start, 0, dur), label: String(o.label || '').slice(0, 24) } : null).filter(Boolean) : [];
        const more = Array.isArray(c.lines) ? c.lines.filter(v => Number.isInteger(v) && v >= 1 && v <= n) : [];
        return {
            line, lines: [...new Set([line, ...more])].sort((a, b) => a - b).slice(0, 6), start, end, box, choices,
            text: String(c.text ?? '').replace(/\s+/g, ' ').trim().slice(0, 140),
            who: String(c.who ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
            place: c.place === 'top' ? 'top' : 'bottom',
            status: STATUS.includes(c.status) ? c.status : 'ok',
            note: String(c.note ?? '').replace(/\s+/g, ' ').trim().slice(0, 220),
        };
    }
    function cleanJob(o) {
        if (!o || typeof o !== 'object' || o.v !== 1) return null;
        const dur = +o.duration;
        if (!(typeof o.name === 'string' && o.name && dur > 0 && dur <= MAX_SECONDS + 1 && +o.size > 0)) return null;
        if (Date.now() - (+o.savedAt || 0) > KEEP_DAYS * 864e5) return null;   // kept for a week, then let go
        const lines = typeof o.lines === 'string' ? o.lines.slice(0, 4000) : '';
        const n = parseLines(lines).length;
        const caps = Array.isArray(o.captions) ? o.captions.slice(0, 40).map(c => cleanCaption(c, n, dur)).filter(Boolean) : [];
        return { v: 1, name: o.name.slice(0, 200), size: +o.size, duration: dur, width: +o.width || 0, height: +o.height || 0, fps: +o.fps || 30, skipped: cleanSkipped(o.skipped, n), n: Number.isInteger(o.n) && o.n > 0 ? Math.min(o.n, 9999) : 0,
            bars: Array.isArray(o.bars) && o.bars.length === 2 ? o.bars.map(v => clamp(+v || 0, 0, .3)) : [0, 0],
            lines, captions: caps, phase: ['new', 'synced', 'done'].includes(o.phase) ? o.phase : 'new', savedAt: +o.savedAt || Date.now() };
    }
    const readJob = () => cleanJob(get('job', null));
    const readDraft = () => { const d = get('draft', ''); return typeof d === 'string' ? d.slice(0, 4000) : ''; };
    const syncsToday = () => { const d = get('syncs', null); return d && d.day === today() && Number.isInteger(d.n) ? d.n : 0; };

    // The message, numbered line by line as written. Claude works out which lines are captions and which are context.
    function parseLines(text) {
        return String(text || '').split('\n').map(l => l.trim()).filter(Boolean).slice(0, 60).map(l => ({ text: l.slice(0, 400) }));
    }
    // lines that came back as neither a caption nor context: a caption line Claude dropped
    function missingLines(job) {
        if (!job || !job.captions.length) return [];
        const n = parseLines(job.lines).length, seen = new Set((job.skipped || []).map(s => s.line));
        for (const c of job.captions) for (const l of c.lines || [c.line]) seen.add(l);
        return Array.from({ length: n }, (_, i) => i + 1).filter(l => !seen.has(l));
    }
    // lines Claude used as context only (a description, a header, a credit, a link): line number and a word or two on why
    function cleanSkipped(list, n) {
        if (!Array.isArray(list)) return [];
        const seen = new Set();
        return list.slice(0, 60).map(s => s && Number.isInteger(s.line) && s.line >= 1 && s.line <= n && !seen.has(s.line) && seen.add(s.line)
            ? { line: s.line, why: String(s.why ?? '').replace(/\s+/g, ' ').trim().slice(0, 30) } : null).filter(Boolean).sort((x, y) => x.line - y.line);
    }

    // What the panel and the button show. The clip itself (WORK.file) only ever lives in memory.
    const WORK = { file: null, job: readJob(), busy: '', stage: '', progress: 0, eta: 0, out: null, ask: null, err: '', conv: null, stop: false, preview: {}, sel: new Set(), after: false, fresh: false };
    if (!WORK.job) WORK.job = null;
    function saveJob() { if (WORK.job) { WORK.job.savedAt = Date.now(); set('job', WORK.job); } else set('job', null); }

    // Rough cost before anything is sent: each 1280×720 sheet is about 1,230 image tokens.
    function estimate(job, lines) {
        if (!job) return 0;
        const frames = frameCount(job.duration), sheets = Math.ceil(frames / (SHEET.cols * SHEET.rows));
        const sh = SHEET.rows * Math.round(SHEET.w * (job.height / job.width || .5625));
        return Math.round(sheets * (SHEET.cols * SHEET.w * sh) / 750 + 1100 + (lines || '').length / 3.5 + 1800 + (S.settings.lookup && /https?:\/\/|\b(quote|show|song|movie|release|episode)\b/i.test(lines || '') ? 6000 : 0));
    }
    const frameCount = d => clamp(Math.ceil(d / .5), 8, 64);

    /* reading the clip */
    async function openInput(file) {
        const M = MB(); if (!M) throw new Error('The video tools did not load. Update Tampermonkey, then reinstall Etch.');
        return new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
    }
    async function probe(file) {
        const input = await openInput(file);
        const vt = await input.getPrimaryVideoTrack();
        if (!vt) throw new Error('This file has no video in it.');
        const duration = await input.computeDuration();
        let fps = 30; try { const st = await vt.computePacketStats(90); if (st.averagePacketRate > 1) fps = st.averagePacketRate; } catch {}
        return { input, vt, duration, width: vt.displayWidth, height: vt.displayHeight, fps };
    }
    async function pickFile(file) {
        WORK.err = ''; WORK.out = null; WORK.ask = null;
        if (!file || !/^video\//.test(file.type || '') && !/\.(mp4|mov|m4v|webm|mkv)$/i.test(file.name)) { WORK.err = 'That file isn\'t a video. Etch reads MP4, MOV, WebM and MKV.'; ui.render(); return; }
        WORK.busy = 'read'; WORK.stage = 'Reading the clip'; ui.render(); DOCK.state('working');
        try {
            const p = await probe(file);
            if (p.duration > MAX_SECONDS) throw new Error(`Clips up to ${MAX_SECONDS / 60} minutes. This one is ${clock(p.duration)}.`);
            const same = WORK.job && WORK.job.name === file.name && WORK.job.size === file.size;
            WORK.file = file;
            WORK.job = same ? WORK.job : { v: 1, name: file.name, size: file.size, duration: p.duration, width: p.width, height: p.height, fps: p.fps, bars: [0, 0],
                lines: WORK.job ? WORK.job.lines : readDraft(), captions: [], phase: 'new', savedAt: Date.now() };
            saveJob(); DOCK.state('idle');
        } catch (e) { WORK.err = say(e); DOCK.state('error'); }
        WORK.busy = ''; ui.render();
    }

    // Frames for the contact sheets, a fast low-res pass for cuts and black bars, and loud moments in the
    // voice range of the sound (where lines of dialogue are).
    // 20 ms loudness steps in, phrases out ([start, end] in seconds); none when the sound is flat or silent
    function findPhrases(raw, t0) {
        const n = raw.length; if (n < 10) return [];
        const db = raw.map((v, i) => (raw[Math.max(0, i - 1)] + v + raw[Math.min(n - 1, i + 1)]) / 3);
        const pct = (arr, p) => { const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
        const g10 = pct(db, .1), g95 = pct(db, .95); if (g95 - g10 < 6) return [];
        const base = new Float32Array(n);
        for (let i = 0; i < n; i += 5) { const v = pct(db.slice(Math.max(0, i - 100), i + 100), .3); for (let k = i; k < Math.min(n, i + 5); k++) base[k] = v; }
        const floor = g10 + .25 * (g95 - g10), out = [];
        for (let i = 0; i < n;) {
            if (db[i] > base[i] + 4 && db[i] > floor) {
                let j = i; while (j < n && db[j] > base[j] + 4 && db[j] > floor) j++;
                const s = t0 + i * .02, e = t0 + j * .02;
                if (out.length && s - out[out.length - 1][1] < .15) out[out.length - 1][1] = e; else out.push([s, e]);
                i = j;
            } else i++;
        }
        return out.filter(([s, e]) => e - s >= .18).map(([s, e]) => [+s.toFixed(2), +e.toFixed(2)]);
    }
    async function analyze(job, win) {
        const { input, vt } = await probe(WORK.file);
        const spans = win ? win.slice().sort((a, b) => a[0] - b[0]) : [[0, job.duration]], each = win ? SHEET.cols * SHEET.rows : frameCount(job.duration);
        const times = spans.flatMap(([w0, w1]) => Array.from({ length: each }, (_, i) => +(w0 + (w1 - w0) * (i + .5) / each).toFixed(2))), n = times.length;
        const th = even(SHEET.w * job.height / job.width), per = SHEET.cols * SHEET.rows, sheets = [];
        const sink = new (MB().CanvasSink)(vt, { width: SHEET.w, height: th, fit: 'fill' });
        let i = 0, sheet = null, g = null;
        for await (const wc of sink.canvasesAtTimestamps(times)) {
            if (WORK.stop) throw new Error('stopped');
            if (i % per === 0) { sheet = document.createElement('canvas'); sheet.width = SHEET.cols * SHEET.w; sheet.height = Math.ceil(Math.min(per, n - i) / SHEET.cols) * th; g = sheet.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, sheet.width, sheet.height); sheets.push({ canvas: sheet, from: times[i], to: times[Math.min(n, i + per) - 1] }); }
            const x = (i % per % SHEET.cols) * SHEET.w, y = Math.floor(i % per / SHEET.cols) * th;
            if (wc) g.drawImage(wc.canvas, x, y, SHEET.w, th);
            g.font = '600 15px system-ui,sans-serif'; const lab = times[i].toFixed(1) + 's', lw = g.measureText(lab).width + 10;
            g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(x + 4, y + 4, lw, 21); g.fillStyle = '#ffe14d'; g.fillText(lab, x + 9, y + 20);
            g.strokeStyle = 'rgba(255,255,255,.35)'; g.strokeRect(x + .5, y + .5, SHEET.w - 1, th - 1);
            i++; WORK.progress = i / n * .5; ui.tick();
        }
        // cuts and letterbox from 4 frames a second, 64px wide
        const small = new (MB().CanvasSink)(vt, { width: 64, height: even(64 * job.height / job.width), fit: 'fill' });
        const st = Array.from({ length: Math.ceil(job.duration * 4) }, (_, k) => k / 4);
        const cuts = [], rowMax = []; let prev = null, k = 0;
        for await (const wc of small.canvasesAtTimestamps(st)) {
            if (WORK.stop) throw new Error('stopped');
            if (wc) {
                const c = wc.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, gray = new Float32Array(c.width * c.height);
                for (let p = 0; p < gray.length; p++) gray[p] = d[p * 4] * .3 + d[p * 4 + 1] * .59 + d[p * 4 + 2] * .11;
                for (let r = 0; r < c.height; r++) { let m = 0; for (let q = 0; q < c.width; q++) m = Math.max(m, gray[r * c.width + q]); rowMax[r] = Math.max(rowMax[r] || 0, m); }
                if (prev) { let s = 0; for (let p = 0; p < gray.length; p++) s += Math.abs(gray[p] - prev[p]); if (s / gray.length > 28) cuts.push(+st[k].toFixed(2)); }
                prev = gray;
            }
            k++; WORK.progress = .5 + k / st.length * .35; ui.tick();
        }
        const rows = rowMax.length, dark = r => rowMax[r] < 22;
        let top = 0; while (top < rows * .3 && dark(top)) top++;
        let bot = 0; while (bot < rows * .3 && dark(rows - 1 - bot)) bot++;
        job.bars = [top / rows, bot / rows];
        // Sung or spoken phrases: voice-range loudness (250 to 3500 Hz) in 20 ms steps, against the loudness of the 4 seconds
        // around it, so a line sung over music still stands out. Each phrase is where the voice rises 4 dB over that, with
        // gaps under 0.15 s joined. This is what lets a replaced lyric land on the phrase it replaces.
        let phrases = [];
        try {
            const at = await input.getPrimaryAudioTrack();
            if (at) {
                const ab = new (MB().AudioBufferSink)(at), db = [];
                let acc = 0, cnt = 0, hp = 0, lpv = 0, lastIn = 0, t0 = null;
                for await (const w of ab.buffers()) {
                    if (WORK.stop) throw new Error('stopped');
                    if (t0 === null) t0 = w.timestamp;
                    const ch = w.buffer.getChannelData(0), sr = w.buffer.sampleRate, step = Math.round(sr / 50);
                    const aH = Math.exp(-2 * Math.PI * 250 / sr), aL = Math.exp(-2 * Math.PI * 3500 / sr);
                    for (let j = 0; j < ch.length; j++) {
                        hp = aH * (hp + ch[j] - lastIn); lastIn = ch[j]; lpv = lpv * aL + hp * (1 - aL);
                        acc += lpv * lpv; if (++cnt >= step) { db.push(10 * Math.log10(acc / cnt + 1e-12)); acc = 0; cnt = 0; }
                    }
                }
                phrases = findPhrases(db, t0 || 0);
            }
        } catch (e) { if (e.message === 'stopped') throw e; log('sound skipped', e.message); }
        return { sheets, cuts: cuts.slice(0, 60), phrases: phrases.slice(0, 150) };
    }

    /* asking the model */
    const SYSTEM = [
        `You time meme captions to a video clip so they land on the exact moment they're about, the first time, with no back and forth.`,
        `You get contact sheets of the clip's frames, each frame labelled with its time in seconds (top-left, yellow), read left to right and top to bottom. You also get the scene cuts and the sung or spoken phrases found in the audio, each with its start and end. The phrase times are exact to 0.02 seconds; the frames are only about half a second apart, so time anything sung or said by the phrases, not the frames. Last comes the person's message, numbered line by line.`,
        `Work in this order.`,
        `1. Read the whole message. It's written the way a person would explain it to a friend. Some lines are captions to put on screen. Others are context: a description of the clip or who is in it, headers like "Original caption:", what the clip parodies, a song credit, a link. Decide which is which yourself. Context lines go in "skipped" with a word or two on what they were ("description", "header", "credit", "link", "original lyric").`,
        `2. Study the clip before placing anything: when each person or thing first appears, when each phrase is sung or said, where the cuts are. If the message names a song, show or link, look it up with your tools when that helps (its lyrics show which phrase is which) and mention what you used in the first caption's note.`,
        `3. Match every caption to its moment. A caption about a person starts when they first become recognizable. When the message gives original words and replacements (lyrics, subtitles, "original" and "changed" captions), the replacements go on screen in order, each on the phrase where its original is sung or said, and the originals go in "skipped". A sung word split by a breath ("Dan" and "cing") is one phrase. A caption with no subject or phrase goes where it fits best.`,
        `4. Time it. Start on the moment itself: the phrase's start, or the frame where the subject appears. End at the phrase's end, the next caption's start or a cut that changes the subject, whichever comes first, but keep each caption up at least 1.2 seconds when the gap allows, running it on through the pause after its phrase. Captions shouldn't overlap unless two subjects are on screen at once.`,
        `5. Every line that isn't context goes on screen. Never drop one. If there are more caption lines than moments, make them fit: give each less time, put two on screen at once, or join two short neighbouring lines into one caption ("Im Not" and "Fixing" become "Im Not Fixing"), list both numbers in "lines", say what you did in that caption's note and give it status "shortened".`,
        `6. Check before answering: every caption line is there, each starts on its moment (a phrase start or an entrance), none overlap without reason, and none sits on a face.`,
        `Placement: "box" is the subject's area as [x, y, width, height] in fractions of the full frame (0 to 1), from the frame where the caption starts, so the text can sit beside them instead of on their face (null when it has no subject). "place" is "top" or "bottom", whichever side has more empty space near the subject.`,
        `Keep each caption's words and spelling exactly as written, extra letters and all. Only drop leftovers of copying and pasting: a trailing backslash, markdown link brackets, stray quote marks.`,
        `"line" is the number of the message line the caption's text came from, and "lines" every line it covers.`,
        `"status": "ok"; "ambiguous" when more than one person fits (pick the likeliest, and list each candidate in "choices" with its box, the time you saw it and a short label like "left" or "red cap"); "not_found" when nothing fits (put your closest guess in "note" with its time, and still give your best start and end); "shortened" as in step 5, or when the shot is shorter than the caption needs; "ask" only when the message really doesn't say whether a line belongs on screen: time it anyway and put a short question in "note" ("Show the song credit as a caption?"). Don't flag anything you're sure of. "note": one short plain sentence for the person, empty when status is ok. Write notes without "I".`,
        `Answer with a short timed plan first, one line per caption (its start and end, its line number, its text and the moment it's on, like "2.78 to 5.06, line 11, WEB GP-UUUUUU on 'rearranging furniture'"), then the JSON in a json code block, shaped like this:`,
        JSON.stringify({ captions: [{ line: 3, lines: [3], who: 'top hat, dancing', text: '...', start: .8, end: 2.4, box: [.1, .2, .3, .7], place: 'top', status: 'ok', note: '', choices: [] }], skipped: [{ line: 1, why: 'description' }] }),
    ].join('\n');

    function jpeg(canvas) { return canvas.toDataURL('image/jpeg', .72).split(',')[1]; }
    // the clip's facts and the numbered lines, the same for the API and for a Claude tab
    function clipText(job, data, lines, only) {
        const bars = job.bars[0] + job.bars[1] > .02 ? `\nThe picture has black bars: ${Math.round(job.bars[0] * 100)}% of the height at the top and ${Math.round(job.bars[1] * 100)}% at the bottom.` : '';
        return `Clip: ${job.duration.toFixed(1)} s, ${job.width}×${job.height}, ${Math.round(job.fps)} fps.${bars}
Scene cuts at: ${data.cuts.length ? data.cuts.join(', ') + ' s' : 'none found'}.
Sung or spoken phrases from the audio, start to end in seconds: ${data.phrases.length ? data.phrases.map(([s, e]) => s + '–' + e).join(', ') : 'none found (no clear voice)'}.
The person's message, line by line:
${lines.map((l, i) => `${i + 1}. ${l.text}`).join('\n')}${only ? `\nOnly answer for ${only.length === 1 ? 'line ' + only[0] : 'lines ' + only.join(', ')}; the others are done.` : ''}`;
    }
    const wantsLookup = lines => S.settings.lookup && lines.some(l => /https?:\/\/|\b(quote|show|song|movie|film|series|episode|release|lyric|parody|video)/i.test(l.text));
    function buildRequest(job, data, lines, only) {
        const content = [];
        data.sheets.forEach((s, i) => {
            content.push({ type: 'text', text: `Sheet ${i + 1}: frames from ${s.from.toFixed(1)}s to ${s.to.toFixed(1)}s.` });
            content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpeg(s.canvas) } });
        });
        content.push({ type: 'text', text: clipText(job, data, lines, only) });
        const tools = wantsLookup(lines)
            ? [{ type: 'web_search_20260318', name: 'web_search', max_uses: 3, allowed_callers: ['direct'] }, { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 3, max_content_tokens: 12000 }] : null;
        const body = { model: MODELS[S.settings.model] || MODELS.sonnet, max_tokens: 8000, system: SYSTEM, messages: [{ role: 'user', content }] };
        if (tools) body.tools = tools;
        return body;
    }
    // One request, with a time limit. Every way it can fail ends in a sentence a person can act on.
    function post(body, key) {
        return new Promise((resolve, reject) => {
            const fail = m => reject(new Error(m));
            if (typeof GM_xmlhttpRequest !== 'function') return fail('Etch can\'t reach the API from here. Update Tampermonkey and try again.');
            WORK.req = GM_xmlhttpRequest({
                method: 'POST', url: API, timeout: 150000, data: JSON.stringify(body),
                headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
                onload: r => {
                    let j = null; try { j = JSON.parse(r.responseText); } catch {}
                    if (r.status === 200 && j && Array.isArray(j.content)) return resolve(j);
                    const msg = j && j.error && typeof j.error.message === 'string' ? j.error.message : '';
                    if (r.status === 401 || r.status === 403) return fail('The API key was turned down. Check it in Settings.');
                    if (r.status === 429) return fail('The API is busy or your key hit its rate limit. Try again in a minute.');
                    if (r.status === 400 && /tool/i.test(msg) && body.tools) { delete body.tools; return post(body, key).then(resolve, reject); }
                    if (r.status === 400 && /credit|balance|billing/i.test(msg)) return fail('Your API account is out of credit.');
                    if (r.status === 400 || r.status === 413) return fail('The API couldn\'t take this clip. Try a shorter one.');
                    if (r.status >= 500) return fail('The API is having trouble right now. Try again in a moment.');
                    fail('The answer came back broken. Try again.');
                },
                onerror: () => fail('Couldn\'t reach the API. Check your connection and try again.'),
                ontimeout: () => fail('The sync took longer than 2 minutes and was stopped. Try again, or try a shorter clip.'),
                onabort: () => fail('stopped'),
            });
        });
    }
    // the captions in an answer's text: the JSON object with a "captions" list (in a code block or not)
    function captionsIn(text) {
        const tries = [...String(text).matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map(m => m[1]);
        const a = text.indexOf('{'), b = text.lastIndexOf('}');
        if (a >= 0 && b > a) tries.push(text.slice(a, b + 1));
        for (const s of tries) { try { const o = JSON.parse(s); if (o && Array.isArray(o.captions)) return { captions: o.captions, skipped: Array.isArray(o.skipped) ? o.skipped : [] }; } catch {} }
        return null;
    }
    function readAnswer(j) {
        const ans = captionsIn(j.content.filter(b => b && b.type === 'text' && typeof b.text === 'string').map(b => b.text).join(''));
        if (!ans) throw new Error(j.stop_reason === 'max_tokens' ? 'The answer was cut off. Try fewer lines at once.' : 'The answer came back broken. Try again.');
        return ans;
    }
    function readCaptions(raw, n, dur) {
        const caps = (Array.isArray(raw) ? raw.slice(0, 40) : []).map(c => cleanCaption(c, n, dur)).filter(Boolean);
        if (!caps.length) throw new Error('No captions came back. Say which words go on screen, and who or what they go with.');
        return caps.sort((x, y) => x.start - y.start);
    }

    async function sync(pick) {
        const only = Array.isArray(pick) && pick.length ? [...new Set(pick)].sort((a, b) => a - b) : null;
        const job = WORK.job, key = readKey(), lines = parseLines(job && job.lines);
        WORK.err = ''; WORK.ask = null;
        if (!job || !WORK.file) { WORK.err = 'Pick a clip first.'; return ui.render(); }
        if (!lines.length) { WORK.err = 'Write what the captions should say first, and who or what each one goes with.'; return ui.render(); }
        const limit = +S.settings.daily, used = syncsToday();
        if (limit && used >= limit) { WORK.err = `That's ${used} syncs today, your limit. It resets at midnight UTC.`; return ui.render(); }
        const tokens = estimate(job, job.lines);
        if (key && tokens > +S.settings.warn * 1000 && !(WORK.ask && WORK.ask.ok)) { WORK.ask = { tokens, only }; return ui.render(); }
        WORK.busy = 'sync'; WORK.stop = false; WORK.progress = 0; WORK.stage = 'Looking through the clip'; ui.render(); DOCK.state('working', 'Looking through the clip.');
        try {
            // some lines again: one sheet of frames around each of their captions, not the whole clip (the whole clip for a
            // line with nothing to go on yet, or more than 4 of them)
            const wins = only && only.map(l => job.captions.find(c => (c.lines || [c.line]).includes(l) && c.status !== 'not_found'))
                .map(c => c && [Math.max(0, c.start - 1), Math.min(job.duration, c.end + 1)]);
            job.n = (job.n || 0) + 1; saveJob(); WORK.sel = new Set();
            const data = await analyze(job, wins && wins.length <= 4 && wins.every(Boolean) ? wins : null);
            WORK.stage = key ? 'Matching your lines to the clip' : 'Claude is matching your lines in a background tab'; WORK.progress = .9; ui.render();
            DOCK.state('working', key ? 'Matching your lines to the clip.' : 'Claude is matching your lines in a background tab.');
            const ans = key ? readAnswer(await post(buildRequest(job, data, lines, only), key)) : await viaTab(job, data, lines, only);
            set('syncs', { day: today(), n: syncsToday() + 1 });
            took(job, readCaptions(ans.captions, lines.length, job.duration), only, cleanSkipped(ans.skipped, lines.length));
            if (!only) ui.tab = 1;
        } catch (e) { if (e.message !== 'stopped') { WORK.err = say(e); DOCK.say('error', 'Sync stopped', WORK.err, [['Open', () => ui.show(0)]]); } else DOCK.state('idle'); }
        WORK.busy = ''; WORK.ask = null; ui.render();
    }
    // captions that came back: kept with the clip, and the button says how it went
    function took(job, caps, only, skipped) {
        const mine = c => (c.lines || [c.line]).some(l => only.includes(l));
        job.captions = only ? job.captions.filter(c => !mine(c)).concat(caps.filter(mine)).sort((x, y) => x.start - y.start) : caps;
        if (!only) job.skipped = skipped || [];
        job.phase = 'synced'; WORK.out = null; WORK.preview = {}; saveJob();
        const asks = job.captions.filter(c => c.status === 'ask');
        if (asks.length) return DOCK.say('warn', asks.length === 1 ? 'One question' : asks.length + ' questions', asks[0].note || 'Should one line be a caption?', [['Captions', () => ui.show(1)]]);
        const gone = missingLines(job);
        if (gone.length) return DOCK.say('warn', gone.length === 1 ? 'A line came back empty' : gone.length + ' lines came back empty',
            `Line ${gone[0]} isn't a caption or context. Sync it from the Captions tab.`, [['Captions', () => ui.show(1)]]);
        const bad = job.captions.filter(c => c.status !== 'ok');
        if (!bad.length) DOCK.say('done', 'Synced', `${job.captions.length} ${job.captions.length === 1 ? 'caption' : 'captions'} timed. Render when you're ready.`, [['Captions', () => ui.show(1)], ['Render', () => render()]]);
        else DOCK.say(bad.some(c => c.status === 'not_found') ? 'error' : 'warn', bad.some(c => c.status === 'not_found') ? 'Not found' : 'Check this', bad[0].note || 'One caption needs a look.', [['Captions', () => ui.show(1)]]);
    }

    /* syncing through a Claude tab, when there's no API key */
    // Etch saves the sync (its words and frame sheets) and opens claude.ai/new in a background tab with a one-time
    // id in the address. Only that tab takes it (it remembers the id through signing in), sends it in a new chat,
    // reads the answer and hands the captions back. The chat stays in your recents.
    const HAND = { TTL: 10 * 60 * 1000, WAIT: 12 * 60 * 1000, POLL: 3000, TAB: 'etch.tab' };
    const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    const isId = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
    const newTabId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    // Everything the hand-off keeps in storage is read back through these: a value of the wrong shape is cleared or skipped.
    function handoffOk(d) {
        return isObj(d) && isId(d.tab) && isId(d.job) && typeof d.text === 'string' && d.text.length > 0 && d.text.length < 60000
            && typeof d.ts === 'number' && isFinite(d.ts) && d.ts <= Date.now() + 60000
            && (d.title === undefined || (typeof d.title === 'string' && d.title.length <= 140))
            && (d.clip === undefined || (isObj(d.clip) && typeof d.clip.name === 'string' && typeof d.clip.size === 'number'))
            && Array.isArray(d.sheets) && d.sheets.length >= 1 && d.sheets.length <= 8
            && d.sheets.every(s => typeof s === 'string' && s.length > 100 && s.length < 3e6 && /^[A-Za-z0-9+/]+=*$/.test(s));
    }
    function cleanResult(v) {
        if (!isObj(v) || !isId(v.job)) return null;
        return { job: v.job, ok: v.ok === true, signin: v.signin === true, limit: v.limit === true,
            error: typeof v.error === 'string' ? v.error.replace(/\s+/g, ' ').trim().slice(0, 300) : '', captions: Array.isArray(v.captions) ? v.captions.slice(0, 40) : [],
            skipped: Array.isArray(v.skipped) ? v.skipped.slice(0, 60) : [] };
    }
    function cleanWaiting(v) {
        if (!isObj(v) || !isId(v.id) || typeof v.ts !== 'number' || !(Date.now() - v.ts < HAND.WAIT) || typeof v.name !== 'string' || typeof v.size !== 'number') return null;
        const only = (Array.isArray(v.only) ? v.only : [v.only]).filter(l => Number.isInteger(l) && l > 0).slice(0, 60);
        return { id: v.id, ts: v.ts, name: v.name, size: v.size, only: only.length ? only : null };
    }
    function viaTab(job, data, lines, only) {
        return new Promise((resolve, reject) => {
            const id = Date.now().toString(36), tab = newTabId(), sheets = data.sheets.map(s => jpeg(s.canvas));
            const text = [SYSTEM, wantsLookup(lines) ? '' : 'Don\'t search the web for this one.', '',
                `The ${sheets.length} attached ${sheets.length === 1 ? 'image is the contact sheet' : 'images are the contact sheets, in order'}:`,
                ...data.sheets.map((s, i) => `Sheet ${i + 1}: frames from ${s.from.toFixed(1)}s to ${s.to.toFixed(1)}s.`), '', clipText(job, data, lines, only)].filter((l, i) => l || i).join('\n');
            set('handoff', { tab, job: id, ts: Date.now(), text, sheets, clip: { name: job.name, size: job.size }, title: `Etch · ${job.name.slice(0, 80)} · sync ${job.n || 1}` });
            let t = null;
            try { t = GM_openInTab('https://claude.ai/new#etch-tab=' + tab, { active: false, insert: true, setParent: true }); } catch { t = null; }
            if (!t) { del('handoff'); return reject(new Error('Claude couldn\'t be opened, so nothing was sent. Try again.')); }
            set('waiting', { id, ts: Date.now(), name: job.name, size: job.size, only: only || [] });
            const end = (err, caps) => {
                const p = WORK.pending; if (!p || p.id !== id) return;
                clearInterval(p.timer); WORK.pending = null; del('waiting');
                const h = get('handoff', null); if (isObj(h) && h.job === id) del('handoff');
                if (err) reject(new Error(err)); else resolve(caps);
            };
            WORK.pending = { id, tab: t, end, started: Date.now() };
            WORK.pending.timer = setInterval(() => {
                const p = WORK.pending; if (!p || p.id !== id) return;
                if (WORK.stop) { try { t.close(); } catch {} end('stopped'); }
                else if (Date.now() - p.started > HAND.WAIT) end('Claude didn\'t answer within 12 minutes. The chat is in your recent chats on claude.ai.');
            }, 1000);
            // the tab was closed before the captions came back: end now, not when the wait runs out
            try { t.onclose = () => setTimeout(() => end('The Claude tab was closed before the captions came back. If Claude had started, the chat is in your recent chats.'), 1500); } catch {}
        });
    }
    // what the Claude tab sends back (it can arrive after this page reloaded; then it's kept for the clip it was for)
    function onResult(raw) {
        const r = cleanResult(raw); if (!r) return;
        const p = WORK.pending;
        if (p && p.id === r.job) {
            if (r.signin) { p.started = Date.now(); WORK.stage = 'Sign in to Claude in the tab Etch opened, and the sync carries on'; ui.tick(true); DOCK.state('warn'); DOCK.say('warn', 'Sign in to Claude', 'Sign in to Claude in the tab Etch opened, and the sync carries on from there.', [['Open', () => ui.show(0)]]); return; }
            del('result');
            if (r.ok) p.end('', { captions: r.captions, skipped: r.skipped });
            else p.end(r.limit ? 'Claude\'s usage limit was reached: ' + (r.error || 'try again later.') : r.error || 'Claude didn\'t send captions back. The chat is in your recent chats.');
            return;
        }
        const w = cleanWaiting(get('waiting', null)), job = WORK.job;
        if (!w || w.id !== r.job || r.signin || WORK.busy) return;
        del('result'); del('waiting');
        if (!r.ok || !job || job.name !== w.name || job.size !== w.size) return;
        try { const n = parseLines(job.lines).length; set('syncs', { day: today(), n: syncsToday() + 1 }); took(job, readCaptions(r.captions, n, job.duration), w.only, cleanSkipped(r.skipped, n)); ui.render(); } catch (e) { log('late captions skipped', e.message); }
    }

    // On claude.ai: the tab Etch opened takes the sync, sends it and brings the captions back. Any other claude.ai tab is left alone.
    const CLAUDE = {
        start() {
            const tagged = (location.hash.match(/(?:^#|&)etch-tab=([\w-]+)/) || [])[1];
            if (tagged) {
                try { sessionStorage.setItem(HAND.TAB, tagged); } catch {}
                try { history.replaceState(history.state, '', location.pathname + location.search); } catch {}
            }
            let mine = tagged || null;
            try { mine = mine || sessionStorage.getItem(HAND.TAB); } catch {}
            if (!mine) return;
            const data = get('handoff', null);
            if (data === null || data === undefined) return;
            const report = (job, r) => set('result', Object.assign({ job, ts: Date.now() }, r));
            if (!handoffOk(data)) {
                del('handoff'); try { sessionStorage.removeItem(HAND.TAB); } catch {}
                const msg = 'Etch couldn\'t read the sync it saved for this tab, so nothing was sent. Go back and press Sync again.';
                if (isObj(data) && isId(data.job) && data.tab === mine) report(data.job, { ok: false, error: msg });
                return this.note('error', 'Nothing sent', msg);
            }
            if (data.tab !== mine || Date.now() - data.ts > HAND.TTL) return;
            if (/^\/(login|logout|signin|sign-in|signup|sign-up|auth)(\/|$)/i.test(location.pathname)) {
                if (!data.told) { set('handoff', Object.assign({}, data, { ts: Date.now(), told: true })); report(data.job, { signin: true }); }
                return;
            }
            if (!location.pathname.startsWith('/new')) return;   // some other page: leave it waiting
            del('handoff'); try { sessionStorage.removeItem(HAND.TAB); } catch {}   // one use only, so a refresh doesn't send it again
            this.run(data, r => report(data.job, r));
        },
        note(kind, title, body) { DOCK.free = true; DOCK.say(kind, title, body); },
        composer: () => document.querySelector('div.ProseMirror[contenteditable="true"]') || document.querySelector('[contenteditable="true"][role="textbox"]') || document.querySelector('fieldset [contenteditable="true"]'),
        sendButton() {
            const b = document.querySelector('button[aria-label="Send message"]') || document.querySelector('button[aria-label*="Send" i]:not([aria-label*="feedback" i])');
            return b && !b.disabled ? b : null;
        },
        signedOut() { return !this.composer() && [...document.querySelectorAll('a,button')].some(e => /^(log ?in|sign ?in|continue with (google|email|apple))/i.test((e.textContent || '').trim())); },
        // Claude's "out of messages" notice, read only around the chat box (and alerts), so text in the chat can't trigger it
        limit() {
            const box = this.composer(), areas = [...document.querySelectorAll('[role="alert"],[role="status"]')].filter(a => !a.closest('etch-alert'));
            const near = box && (box.closest('fieldset') || box.closest('form'));
            if (near && near.parentElement) areas.push(near.parentElement.parentElement || near.parentElement);
            const texts = areas.map(a => a.innerText || '');
            if (!box && document.body) texts.push((document.body.innerText || '').slice(-1500));
            for (const tx of texts) for (const line of tx.split('\n'))
                if (/out of (free )?messages|usage limit|reached (your|the) (message |usage )?limit|message limit/i.test(line) && !/approach|remaining|left this/i.test(line)) return line.trim().slice(0, 160);
            return '';
        },
        // the frame sheets go in the way a person adds them: the upload button's file input, then a paste, then a drop
        async attach(box, files) {
            const area = () => { const n = box.closest('fieldset') || box.closest('form'); return (n && n.parentElement) || document.body; };
            const count = () => area().querySelectorAll('*').length, before = count();
            const took = () => waitFor(() => count() > before, 6000, 250);   // a preview showed up
            const dt = () => { const d = new DataTransfer(); files.forEach(f => d.items.add(f)); return d; };
            const input = [...document.querySelectorAll('input[type="file"]')].find(i => !i.disabled && (!i.accept || /image|\*/.test(i.accept)));
            if (input) { try { input.files = dt().files; input.dispatchEvent(new Event('change', { bubbles: true })); } catch {} if (await took()) return true; }
            try { box.focus(); box.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt(), bubbles: true, cancelable: true })); } catch {}
            if (await took()) return true;
            try { const d = dt(), at = box.closest('fieldset') || box; for (const ty of ['dragenter', 'dragover', 'drop']) at.dispatchEvent(new DragEvent(ty, { dataTransfer: d, bubbles: true, cancelable: true })); } catch {}
            return !!(await took());
        },
        type(el, text) {
            el.focus();
            try {
                const d = new DataTransfer(); d.setData('text/plain', text);
                const ev = new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true });
                if (ev.clipboardData) { el.dispatchEvent(ev); if (ev.defaultPrevented) return true; }
            } catch {}
            try { return document.execCommand('insertText', false, text); } catch { return false; }
        },
        async json(url) {
            const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 15000);
            try { const r = await fetch(url, { credentials: 'include', headers: { Accept: 'application/json' }, signal: ac.signal }); return r.ok ? await r.json() : null; }
            catch { return null; } finally { clearTimeout(tm); }
        },
        async org() {
            const m = document.cookie.match(/(?:^|;\s*)lastActiveOrg=([0-9a-f-]{36})/);
            if (m) return m[1];
            const list = await this.json('/api/organizations');
            const o = Array.isArray(list) ? list.find(x => x && Array.isArray(x.capabilities) && x.capabilities.includes('chat')) || list[0] : null;
            if (!o || typeof o.uuid !== 'string' || !/^[0-9a-f-]{36}$/.test(o.uuid)) throw new Error('Etch couldn\'t find your Claude account in this tab. Press Sync again.');
            return o.uuid;
        },
        async run(data, report) {
            const fail = (msg, extra) => { this.note('error', extra && extra.limit ? 'Usage limit' : 'Sync stopped', msg); report(Object.assign({ ok: false, error: msg }, extra)); };
            try {
                const box = await waitFor(() => this.composer(), 20000, 250);
                if (!box) {
                    if (this.signedOut()) { set('handoff', Object.assign({}, data, { ts: Date.now(), told: true })); try { sessionStorage.setItem(HAND.TAB, data.tab); } catch {} return report({ signin: true }); }
                    const lim = this.limit(); return lim ? fail(lim, { limit: true }) : fail('Etch couldn\'t find Claude\'s message box. Press Sync again.');
                }
                await sleep(500);   // let the page finish setting up the editor
                const lim0 = this.limit(); if (lim0) return fail(lim0, { limit: true });
                const files = data.sheets.map((b, i) => { const s = atob(b), u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); return new File([u], `sheet-${i + 1}.jpg`, { type: 'image/jpeg' }); });
                if (!await this.attach(box, files)) return fail('Claude didn\'t take the frame sheets. Press Sync again, or add an API key in Etch\'s Settings.');
                if (!this.type(box, data.text)) return fail('Etch couldn\'t write into Claude\'s message box. Press Sync again.');
                await sleep(1000);
                const send = await waitFor(() => this.sendButton(), 90000, 400);   // stays off until the sheets finish uploading
                if (!send) { const lim = this.limit(); return lim ? fail(lim, { limit: true }) : fail('Claude\'s send button never came on. The message is ready in this tab, so press Enter to send it.'); }
                await sleep(800); (this.sendButton() || send).click();
                this.note('working', 'Etch', 'Matching your lines to the clip. The captions go back to Etch on their own.');
                const ans = await this.answer();
                report({ ok: true, captions: ans.captions.slice(0, 40), skipped: ans.skipped.slice(0, 60) });
                await this.tidy(ans.org, ans.conv, data);   // a name you can spot in your recents, and Etch's older chats for this clip deleted
                this.note('done', 'Sent to Etch', 'The captions are back in Etch. This chat stays in your recents, and you can close this tab.');
            } catch (e) { fail(String(e && e.message || 'Something went wrong.').slice(0, 300), e && e.limit ? { limit: true } : undefined); }
        },
        async send(method, url, body) {
            const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 15000);
            try { const r = await fetch(url, { method, credentials: 'include', headers: { 'content-type': 'application/json', Accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: ac.signal }); return r.ok || r.status === 404; }
            catch { return false; } finally { clearTimeout(tm); }
        },
        // Names the chat ("Etch · clip · sync 2"), keeps a record of the chats Etch made, and (Delete older Etch chats, on by
        // default) deletes Etch's own older chats for the same clip, keeping this one. Chats Etch didn't make are never touched.
        async tidy(org, conv, data) {
            const at = id => '/api/organizations/' + org + '/chat_conversations/' + id;
            if (data.title) {
                await this.send('PUT', at(conv), { name: data.title });
                await sleep(6000);   // Claude names a new chat itself shortly after its first answer: name it again if that won
                const j = await this.json(at(conv));
                if (j && typeof j.name === 'string' && j.name !== data.title) await this.send('PUT', at(conv), { name: data.title });
            }
            if (!data.clip) return;
            const same = c => c.name === data.clip.name && c.size === data.clip.size, chats = readChats(), keep = [];
            for (const c of chats) {
                if (c.conv === conv) continue;
                if (same(c) && c.org === org && S.settings.tidy && await this.send('DELETE', at(c.conv))) { log('deleted an older Etch chat'); continue; }
                keep.push(c);
            }
            set('chats', keep.concat({ conv, org, name: data.clip.name, size: data.clip.size, ts: Date.now() }).slice(-50));
        },
        // waits for Claude's finished answer in the new chat and finds the captions in it
        async answer() {
            const conv = await waitFor(() => (location.pathname.match(/^\/chat\/([0-9a-f-]{36})/) || [])[1], 90000, 500);
            if (!conv) throw new Error('The chat never started. Press Sync again.');
            const org = await this.org(), url = '/api/organizations/' + org + '/chat_conversations/' + conv + '?tree=True&rendering_mode=messages&render_all_tools=true';
            let sig = '', same = 0;
            for (let i = HAND.WAIT / HAND.POLL; i > 0; i--) {
                await sleep(HAND.POLL);
                const j = await this.json(url), msgs = j && Array.isArray(j.chat_messages) ? j.chat_messages.filter(m => m && m.sender === 'assistant') : [];
                if (!msgs.length) { const lim = this.limit(); if (lim) throw Object.assign(new Error(lim), { limit: true }); continue; }
                const last = msgs[msgs.length - 1], s = JSON.stringify(last);
                if (s === sig) same++; else { sig = s; same = 0; }
                // only the answer's text, never its thinking (which can hold drafts)
                const text = Array.isArray(last.content) ? last.content.filter(b => b && b.type === 'text' && typeof b.text === 'string').map(b => b.text).join('\n') : typeof last.text === 'string' ? last.text : '';
                // ...or, when Claude put it in an artifact, in what it wrote there (still never the thinking)
                const strings = []; const walk = v => { if (typeof v === 'string') strings.push(v); else if (v && typeof v === 'object') for (const k in v) walk(v[k]); };
                if (Array.isArray(last.content)) last.content.filter(b => b && b.type !== 'text' && b.type !== 'thinking' && b.type !== 'redacted_thinking').forEach(walk);
                const ans = captionsIn(text) || strings.map(captionsIn).find(Boolean) || null;
                if (ans && same >= 1) return Object.assign(ans, { org, conv });
                if (!ans && same >= 10) throw new Error('Claude answered without captions. Its answer is in this chat.');
            }
            throw new Error('Claude didn\'t answer within 12 minutes. The chat is in your recents.');
        },
    };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    // the chats Etch made on claude.ai, read back through a checker: only real chat ids, each with the clip it was for
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    function readChats() {
        const v = get('chats', []);
        return Array.isArray(v) ? v.filter(c => isObj(c) && UUID.test(c.conv || '') && UUID.test(c.org || '') && typeof c.name === 'string' && typeof c.size === 'number')
            .map(c => ({ conv: c.conv, org: c.org, name: c.name.slice(0, 200), size: c.size, ts: +c.ts || 0 })).slice(-50) : [];
    }
    async function waitFor(fn, timeout = 10000, step = 200) {
        for (let i = Math.ceil(timeout / step); i >= 0; i--) { let v = null; try { v = fn(); } catch {} if (v) return v; if (i) await sleep(step); }
        return null;
    }
    const say = e => String(e && e.message || e || 'Something went wrong.').slice(0, 220);

    /* drawing captions */
    const FONT = 'Impact,Haettenschweiler,"Arial Narrow Bold","Anton","Arial Black",sans-serif';
    function wrap(g, text, max) {
        const out = []; let cur = '';
        for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t; }
        if (cur) out.push(cur); return out;
    }
    function drawCaptions(g, W, H, t, job, style) {
        const top = job.bars[0] * H, bot = H - job.bars[1] * H, pic = bot - top;
        const px = Math.round(pic * (SIZES[style.size] || SIZES.m)), lh = px * 1.08, pad = px * .35, used = { top: top + pad, bottom: bot - pad }, placed = [];
        g.save(); g.font = `${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.miterLimit = 2;
        for (const c of job.captions) {
            if (t < c.start || t > c.end || !c.text || c.status === 'ask') continue;   // a question isn't on screen until it's answered
            const fade = Math.min(1, (t - c.start) / .12, (c.end - t) / .12);
            const lines = wrap(g, c.text, W * .9), bh = lines.length * lh, wid = Math.max(...lines.map(l => g.measureText(l).width));
            let cx = W / 2, y0;
            if (c.box) {
                const [bx, by, bw, bhh] = c.box;
                cx = clamp((bx + bw / 2) * W, wid / 2 + W * .03, W - wid / 2 - W * .03);
                y0 = c.place === 'top' ? Math.max(used.top, by * H - pad - bh) : Math.min(used.bottom - bh, (by + bhh) * H + pad);
            } else if (c.place === 'top') y0 = used.top;
            else y0 = used.bottom - bh;
            // two captions on screen at once never draw over each other: the later one moves away from the earlier
            for (let k = 0; k < 8; k++) {
                const hit = placed.find(r => Math.abs(r.cx - cx) < (r.w + wid) / 2 && y0 < r.y + r.h + pad * .4 && y0 + bh > r.y - pad * .4);
                if (!hit) break;
                y0 = c.place === 'top' ? hit.y + hit.h + pad * .4 : hit.y - bh - pad * .4;
            }
            y0 = clamp(y0, top + pad * .5, bot - bh - pad * .5);
            placed.push({ cx, w: wid, y: y0, h: bh });
            if (!c.box) { if (c.place === 'top') used.top = Math.max(used.top, y0 + bh + pad * .5); else used.bottom = Math.min(used.bottom, y0 - pad * .5); }
            g.globalAlpha = clamp(fade, 0, 1);
            lines.forEach((l, i) => {
                const y = y0 + (i + 1) * lh - lh * .16;
                g.lineWidth = px * .16; g.strokeStyle = '#000'; g.shadowColor = 'transparent'; g.strokeText(l, cx, y);
                g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = px * .12; g.shadowOffsetY = px * .04; g.fillStyle = style.color; g.fillText(l, cx, y);
            });
        }
        g.restore();
    }

    /* rendering */
    async function render() {
        const job = WORK.job, M = MB();
        WORK.err = '';
        if (!job || !job.captions.length) { WORK.err = 'Sync the captions first.'; return ui.render(); }
        const asks = job.captions.filter(c => c.status === 'ask').length;
        if (asks) { WORK.err = asks === 1 ? 'Answer the question on the Captions tab first.' : `Answer the ${asks} questions on the Captions tab first.`; ui.show(1); return; }
        if (!WORK.file) { WORK.err = `Pick ${job.name} again to render it. Clips aren't kept between visits.`; ui.show(0); return; }
        if (!M) { WORK.err = 'The video tools did not load. Update Tampermonkey, then reinstall Etch.'; return ui.render(); }
        WORK.busy = 'render'; WORK.stop = false; WORK.progress = 0; WORK.stage = 'Rendering'; WORK.out = null; ui.render(); DOCK.state('working', 'Rendering.');
        const style = { color: COLORS[S.settings.color] || '#fff', size: S.settings.size }, target = S.settings.export;
        try {
            let audioBits = 128000;
            try { const at = await (await openInput(WORK.file)).getPrimaryAudioTrack(); if (at) { const st = await at.computePacketStats(200); if (st.averageBitrate > 0) audioBits = st.averageBitrate; } } catch {}
            let w = job.width, hgt = job.height, bits = null;
            if (target !== 'orig') {
                bits = clamp(LIMITS[target] * 8 * .93 / job.duration - audioBits, 250000, 16e6);
                for (const cand of [job.height, 1080, 720, 540, 480, 360].filter(v => v <= job.height)) {
                    hgt = cand; w = even(job.width * cand / job.height);
                    if (bits / (w * hgt * job.fps) >= .06) break;
                }
                hgt = even(hgt);
            }
            let out = await encode(job, w, hgt, bits, style);
            if (target !== 'orig' && out.size > LIMITS[target]) {   // over the limit: once more, smaller
                WORK.stage = 'Squeezing it under ' + mb(LIMITS[target]); ui.render();
                out = await encode(job, w, hgt, bits * LIMITS[target] * .94 / out.size, style);
                if (out.size > LIMITS[target]) throw new Error(`This clip can't fit in ${mb(LIMITS[target])}. Pick a bigger size or a shorter clip.`);
            }
            WORK.out = out; job.phase = 'done'; saveJob(); COUNTS.bump('clips');
            DOCK.say('done', 'Done', `${mb(out.size)}${out.note ? '. ' + out.note : ''}. Ready to send.`, [['Download', () => download()], ['Captions', () => ui.show(1)]]);
        } catch (e) { if (e.message !== 'stopped') { WORK.err = say(e); DOCK.say('error', 'Render stopped', WORK.err, [['Open', () => ui.show(1)]]); } else DOCK.state('idle'); }
        WORK.busy = ''; WORK.conv = null; ui.render();
    }
    async function encode(job, w, hgt, bits, style) {
        const M = MB(), input = await openInput(WORK.file);
        const codec = await M.getFirstEncodableVideoCodec(['avc', 'vp9'], { width: w, height: hgt });
        if (!codec) throw new Error('This browser can\'t encode video. Try Chrome or Edge.');
        const mp4 = codec === 'avc', output = new M.Output({ format: mp4 ? new M.Mp4OutputFormat({ fastStart: 'in-memory' }) : new M.WebMOutputFormat(), target: new M.BufferTarget() });
        const canvas = new OffscreenCanvas(w, hgt), g = canvas.getContext('2d');
        const conv = await M.Conversion.init({
            input, output,
            video: { width: w, height: hgt, fit: 'fill', codec, forceTranscode: true, quality: bits ? new M.Quality({ bitrate: Math.round(bits) }) : new M.Quality('high'), processedWidth: w, processedHeight: hgt,
                process: sample => { sample.draw(g, 0, 0, w, hgt); drawCaptions(g, w, hgt, sample.timestamp, job, style); return canvas; } },
            audio: {},
        });
        const lost = t => conv.discardedTracks.some(d => d.track && d.track.type === t);
        if (!conv.isValid || lost('video')) { log('discarded', conv.discardedTracks.map(d => d.track.type + ' ' + d.reason)); throw new Error('This browser couldn\'t encode the video at this size. Try another file size, or Chrome or Edge.'); }
        const lostSound = lost('audio');
        WORK.conv = conv; const t0 = performance.now();
        conv.onProgress = p => { WORK.progress = p; WORK.eta = p > .02 ? (performance.now() - t0) * (1 - p) / p : 0; ui.tick(); DOCK.progress(p); };
        await conv.execute();
        if (WORK.stop) throw new Error('stopped');
        const blob = new Blob([output.target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' });
        return { blob, size: blob.size, ext: mp4 ? 'mp4' : 'webm', w, h: hgt, note: lostSound ? 'The sound couldn\'t be kept' : '' };
    }
    function stop() { WORK.stop = true; try { WORK.conv && WORK.conv.cancel(); } catch {} try { WORK.req && WORK.req.abort(); } catch {} }
    function download() {
        if (!WORK.out) return;
        const a = document.createElement('a'), url = URL.createObjectURL(WORK.out.blob);
        a.href = url; a.download = (WORK.job ? WORK.job.name.replace(/\.[^.]+$/, '') : 'clip') + '-etched.' + WORK.out.ext;
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
        WORK.after = true; ui.render();
        if (!ui.host) DOCK.say('done', 'Downloaded', 'Start a new clip?', [['Keep editing', () => { WORK.after = false; }], ['New clip', () => newClip()]]);
    }
    // clears the clip, the message and the captions, ready for the next one (only after asking)
    function newClip() {
        WORK.job = null; WORK.file = null; WORK.out = null; WORK.preview = {}; WORK.sel = new Set(); WORK.after = WORK.fresh = false; WORK.err = '';
        saveJob(); set('draft', ''); ui.tab = 0; ui.render();
    }
    // The Captions tab's player: the clip with its captions drawn live over it, sound and all. One video element for the
    // session, moved into each redraw of the panel (a redraw takes it out of the page, which pauses it, so it's resumed);
    // the timeline is its scrubber. Its drawing loop runs only while it plays.
    const PLAYER = {
        el: null, video: null, canvas: null, url: '', file: null, raf: 0, head: null, time: null, btn: null,
        build() {
            if (this.file !== WORK.file) this.drop();
            if (!WORK.file || !WORK.job) return null;
            if (!this.el) {
                this.file = WORK.file; this.url = URL.createObjectURL(WORK.file);
                this.video = h('video', { class: 'pv', playsinline: '', preload: 'auto', 'aria-label': 'Your clip with its captions' }); this.video.src = this.url;
                this.canvas = h('canvas', { class: 'pc', 'aria-hidden': 'true' });
                this.el = h('div', { class: 'stage', style: `aspect-ratio:${WORK.job.width || 16}/${WORK.job.height || 9}` }, this.video, this.canvas);
                for (const ev of ['play', 'pause', 'seeked', 'loadeddata', 'ended']) this.video.addEventListener(ev, () => this.tick());
                // it opens on the first caption's moment, so there's something to see before pressing Play
                this.video.addEventListener('loadedmetadata', () => { const c = WORK.job && WORK.job.captions.find(x => x.status !== 'ask'); if (c && !this.video.currentTime) this.video.currentTime = Math.min(c.start + .4, c.end); }, { once: true });
                this.el.addEventListener('click', () => this.toggle());
            }
            return this.el;
        },
        drop() {
            this.stop();
            if (this.video) { this.video.pause(); this.video.removeAttribute('src'); this.video.load(); }
            if (this.url) URL.revokeObjectURL(this.url);
            this.el = this.video = this.canvas = null; this.url = ''; this.file = null;
        },
        playing() { return !!this.video && !this.video.paused && !this.video.ended; },
        toggle() { if (!this.video) return; if (this.playing()) this.video.pause(); else this.video.play().catch(() => {}); },
        seek(t, play) {
            if (!this.video || !WORK.job) return;
            this.video.currentTime = clamp(t, 0, WORK.job.duration); this.draw();
            if (play) this.video.play().catch(() => {});
        },
        stop() { cancelAnimationFrame(this.raf); this.raf = 0; },
        tick() {
            this.draw();
            if (this.btn) this.btn.textContent = this.playing() ? 'Pause' : 'Play';
            if (this.playing() && !this.raf) { const loop = () => { this.draw(); this.raf = this.playing() ? requestAnimationFrame(loop) : 0; }; this.raf = requestAnimationFrame(loop); }
        },
        draw() {
            const v = this.video, cv = this.canvas, job = WORK.job; if (!v || !cv || !job) return;
            const t = v.currentTime || 0, r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
            if (r.width) {
                const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
                if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
                const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
                drawCaptions(g, W, H, t, job, { color: COLORS[S.settings.color] || '#fff', size: S.settings.size });
            }
            if (this.head) this.head.style.left = (t / job.duration * 100).toFixed(2) + '%';
            if (this.time) this.time.textContent = clock(t) + ' of ' + clock(job.duration);
        },
    };
    function answer(i, show) {
        const job = WORK.job, c = job && job.captions[i]; if (!c) return;
        if (show) { c.status = 'ok'; c.note = ''; }
        else { job.captions.splice(i, 1); job.skipped = cleanSkipped((job.skipped || []).concat({ line: c.line, why: 'skipped by you' }), 60); WORK.preview = {}; }
        WORK.out = null; saveJob(); ui.render(); settled();
    }
    // the alert asking about it goes once nothing is left to answer
    function settled() { const j = WORK.job; if (j && !j.captions.some(c => c.status === 'ask' || c.status === 'ambiguous') && !missingLines(j).length) DOCK.state('idle'); }
    function pickChoice(i, k) {
        const c = WORK.job && WORK.job.captions[i], ch = c && c.choices[k];
        if (!ch) return;
        c.box = ch.box; c.status = 'ok'; c.note = ''; c.choices = []; WORK.out = null;
        saveJob(); ui.render(); settled(); PLAYER.seek(c.start, false);   // show the pick on the player
    }

    /* ───────────────────────── the Etch button and its alerts ───────────────────────── */

    // On Discord the button sits right after Molten for Discord's lava button when it's there, otherwise
    // before Inbox; on Reddit before the header's chat or inbox button; on other chat apps it floats in
    // the corner. Alerts drip out of it on the same glass as the panel.
    const TONE = { working: APP.accent, done: '#23a55a', warn: '#f0b232', error: '#f23f43' };
    const DOCK = {
        btn: null, mode: 'idle', host: null, root: null, hideT: 0, obs: null, pend: 0,
        start() {
            const css = document.createElement('style'); css.id = 'etch-style';
            css.textContent = `
#etch-btn{position:relative;flex:none;display:grid;place-items:center;width:32px;height:32px;margin:0 2px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--interactive-normal,currentColor);cursor:pointer;opacity:.85;transition:background .15s,color .15s,opacity .15s,transform .15s;--etch:${APP.accent}}
#etch-btn:hover,#etch-btn.open{background:rgba(128,128,128,.2);opacity:1;color:var(--interactive-hover,currentColor)}
#etch-btn svg{display:block;pointer-events:none}
#etch-btn .etch-bead{position:absolute;right:4px;bottom:4px;width:8px;height:8px;border-radius:50%;background:var(--etch);opacity:0;transition:opacity .2s,background .2s;box-shadow:0 0 6px var(--etch)}
#etch-btn.st-working .etch-bead{opacity:1;animation:etch-churn 1.1s ease-in-out infinite}
#etch-btn.st-done,#etch-btn.st-warn,#etch-btn.st-error{opacity:1;color:var(--etch)}
#etch-btn.st-done .etch-bead,#etch-btn.st-warn .etch-bead,#etch-btn.st-error .etch-bead{opacity:1}
#etch-btn.st-done{animation:etch-pulse .9s ease-out 2}
#etch-btn.st-warn{animation:etch-flash .5s ease 2}
#etch-btn.st-error{animation:etch-flash .4s ease,etch-shudder .45s ease .1s 2}
#etch-btn.on-reddit{width:40px;height:40px;margin:0 4px}   /* Reddit's top-bar buttons are 40px: the same size keeps it in line */
#etch-btn.float{position:fixed;right:16px;bottom:120px;z-index:2147483000;width:42px;height:42px;opacity:1;color:#fff;background:rgba(22,22,28,.72);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 0 0 1px rgba(255,255,255,.14),0 8px 24px rgba(0,0,0,.35)}
@keyframes etch-churn{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-2px,-3px) scale(1.35)}}
@keyframes etch-pulse{0%{box-shadow:0 0 0 0 var(--etch)}100%{box-shadow:0 0 0 12px transparent}}
@keyframes etch-flash{0%,100%{filter:none}35%{filter:brightness(1.8) saturate(1.5)}}
@keyframes etch-shudder{0%,100%{transform:translateX(0)}20%{transform:translateX(-3px)}40%{transform:translateX(3px)}60%{transform:translateX(-2px)}80%{transform:translateX(2px)}}`;
            (document.head || document.documentElement).append(css);
            // the site's app redraws its header on its own: put the button back when it goes missing (at most twice a second)
            this.obs = new MutationObserver(() => { if (this.pend || (this.btn && this.btn.isConnected && this.placed())) return; this.pend = setTimeout(() => { this.pend = 0; this.ensure(); }, 500); });
            this.obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
            this.ensure();
        },
        site() { return /(^|\.)discord\.com$/.test(HOST) ? 'discord' : /(^|\.)reddit\.com$/.test(HOST) ? 'reddit' : 'float'; },
        anchor() {
            const near = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top < 80; };
            const lift = (item) => {   // climb to the toolbar's direct child
                for (let i = 0; item && i < 4 && item.parentElement; i++) {
                    if (/flex|grid/.test(getComputedStyle(item.parentElement).display) && item.parentElement.children.length >= 2) break;
                    item = item.parentElement;
                }
                return item && item.parentElement ? item : null;
            };
            if (this.site() === 'discord') {
                const molten = document.getElementById('mfd-lava');
                if (molten && molten.parentElement && !molten.classList.contains('float')) return { after: molten };
                const inbox = ['[aria-label="Inbox"]', '[aria-label="Help"]', 'a[href*="support.discord.com"]'].map(s => [...document.querySelectorAll(s)].find(near)).find(Boolean);
                const item = inbox && lift(inbox); return item ? { before: item } : null;
            }
            if (this.site() === 'reddit') {
                // Molten for Reddit's button also sits just before the chat button: go just before it, as on Discord, or the
                // two keep moving in front of each other and a button that moves under the mouse never gets its click
                const molten = document.getElementById('ytt-toggle');
                if (molten && molten.parentElement && !molten.classList.contains('lava-float')) return { before: molten, slot: molten.getAttribute('slot') || '' };
                const el = ['#header-action-item-chat-button', 'header a[href*="/chat"]', 'header [aria-label*="chat" i]', '#notifications-inbox-button', 'header [aria-label*="inbox" i]']
                    .map(s => { try { return [...document.querySelectorAll(s)].find(near); } catch { return null; } }).find(Boolean);
                // Reddit's top bar places its items through named slots: climb to the one in a slot (or the bar's own child)
                // and take its slot, or the button lands outside the bar's layout where other parts of the bar cover it
                let item = el;
                for (let i = 0; item && i < 4 && !item.hasAttribute('slot') && item.parentElement; i++) {
                    if (/flex|grid/.test(getComputedStyle(item.parentElement).display)) break;
                    item = item.parentElement;
                }
                return item && item.parentElement ? { before: item, slot: item.getAttribute('slot') || '' } : null;
            }
            return null;
        },
        placed() { const b = this.btn; if (!b || !b.isConnected) return false; if (b.classList.contains('float')) return this.site() === 'float' || !this.anchor(); return true; },
        ensure() {
            if (!S.settings.button) { this.btn && this.btn.remove(); this.hide(); return; }
            let b = this.btn;
            if (!b) {
                b = this.btn = document.createElement('button'); b.id = 'etch-btn'; b.type = 'button'; b.title = APP.name; b.setAttribute('aria-label', APP.name);
                b.append(icon(['M12.9 9.1l5.1-5.1a2.33 2.33 0 0 1 3.3 3.3l-5.1 5.1z', 'M14.5 10.7 10.6 14.6', 'M8.6 12.6l4 4', 'M9.9 16.9a1.8 1.8 0 1 0-2.6 2.6a1.8 1.8 0 1 0 2.6-2.6', 'M11.4 20.6h9.6'], 20, 1.9), h('i', { class: 'etch-bead' }));
                b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); this.hide(); if (this.mode !== 'working') this.state('idle'); ui.toggle(); });
            }
            const a = this.site() === 'float' ? null : this.anchor();
            if (a && a.after) { b.removeAttribute('slot'); if (b.previousElementSibling !== a.after) a.after.after(b); }
            else if (a && a.before) { if (a.slot) b.setAttribute('slot', a.slot); else b.removeAttribute('slot'); if (b.nextElementSibling !== a.before) a.before.parentElement.insertBefore(b, a.before); }
            else if (document.body && b.parentElement !== document.body) document.body.append(b);
            b.classList.toggle('float', !a); b.classList.toggle('on-reddit', !!a && this.site() === 'reddit'); b.classList.toggle('open', !!ui.host);
            if (this.host) this.place();
        },
        state(mode, line) {
            this.mode = mode;
            const b = this.btn; if (!b) return;
            b.classList.remove('st-working', 'st-done', 'st-warn', 'st-error');
            void b.offsetWidth;   // restart the flash
            if (mode !== 'idle') b.classList.add('st-' + mode);
            b.style.setProperty('--etch', TONE[mode] || APP.accent);
            if (mode === 'working' && line && !ui.host) this.say('working', 'Working', line, [['Stop', () => stop()], ['Open', () => ui.show(WORK.busy === 'render' ? 1 : 0)]]);
            if (mode === 'idle') this.hide();
        },
        progress(p) { const i = this.root && this.root.querySelector('.bar i'); if (i) i.style.width = Math.round(p * 100) + '%'; },
        say(kind, title, body, actions) {
            if (kind !== 'working') this.state(kind);
            if (!this.btn && !this.free) { if (kind !== 'working' && !ui.host) ui.show(kind === 'done' ? 1 : ui.tab); return; }
            clearTimeout(this.hideT); this.hide();
            this.host = document.createElement('etch-alert');
            this.root = this.host.attachShadow({ mode: 'closed' });
            ADDON.root(this.root);
            const dark = isDark(), tone = TONE[kind] || APP.accent;
            const ink = { done: dark ? '#57d68d' : '#14713b', warn: dark ? '#f0b232' : '#8a5a00', error: dark ? '#ff8a80' : '#b42318', working: dark ? APP.inkDark : APP.ink }[kind];
            this.root.append(h('style', { text: `
:host{all:initial}
*{box-sizing:border-box;margin:0}
.t{position:fixed;z-index:2147483647;width:320px;padding:14px 14px 12px;border-radius:16px;overflow:hidden;
  font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI Variable Text","Segoe UI",Inter,system-ui,sans-serif;text-align:left;white-space:normal;
  color:${dark ? '#f2f2f5' : '#1d1d1f'};background:radial-gradient(120% 40% at 0% 0%,${tone}33,transparent 70%),${dark ? 'rgba(22,22,28,.8)' : 'rgba(255,255,255,.84)'};
  backdrop-filter:blur(28px) saturate(170%);-webkit-backdrop-filter:blur(28px) saturate(170%);
  border:1px solid ${dark ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.8)'};
  box-shadow:0 0 0 .5px ${tone}66,0 24px 56px -18px ${dark ? 'rgba(0,0,0,.6)' : 'rgba(0,0,0,.34)'},inset 0 1px 0 ${dark ? 'rgba(255,255,255,.1)' : '#fff'};
  transform-origin:92% 0;animation:drip .6s cubic-bezier(.3,1.4,.5,1) both}
.t.up{transform-origin:92% 100%;animation-name:rise}
.blob{position:absolute;inset:0;background:radial-gradient(110px 110px at calc(100% - 45px) 25px,${tone},transparent 70%) no-repeat;background-size:calc(100% + 40px) calc(100% + 40px);background-position:-20px -20px;opacity:.3;animation:float 5s ease-in-out infinite;pointer-events:none}
.hd{position:relative;display:flex;align-items:center;gap:8px}
.dot{width:9px;height:9px;border-radius:50%;background:${tone};box-shadow:0 0 8px ${tone}}
.ti{flex:1;font:600 10.5px/1 "SF Mono",ui-monospace,"Cascadia Code",Consolas,monospace;letter-spacing:.14em;text-transform:uppercase;color:${ink}}
.cl{display:grid;place-items:center;width:24px;height:24px;border:0;border-radius:50%;background:${dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.055)'};color:inherit;cursor:pointer}
.bd{position:relative;margin-top:8px;font-size:13px}
.bar{position:relative;height:5px;margin-top:10px;border-radius:3px;background:${dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.055)'};overflow:hidden}
.bar i{display:block;height:100%;width:0;background:${tone};border-radius:3px;transition:width .3s}
.ac{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;margin-top:12px}
.ac button{height:32px;border:0;border-radius:8px;font:inherit;font-size:12.5px;font-weight:500;cursor:pointer;background:${dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.055)'};color:inherit}
.ac button.go{background:${tone};color:${kind === 'warn' ? '#1d1d1f' : '#fff'};font-weight:600}
@keyframes drip{0%{opacity:0;transform:translateY(-28px) scale(.2);border-radius:50%}40%{opacity:1;transform:translateY(-8px) scale(.5);border-radius:40%}100%{transform:none}}
@keyframes rise{0%{opacity:0;transform:translateY(28px) scale(.2);border-radius:50%}40%{opacity:1;transform:translateY(8px) scale(.5);border-radius:40%}100%{transform:none}}
@keyframes float{0%,100%{background-position:-20px -20px}50%{background-position:-32px -11px}}` }));
            const card = h('div', { class: 't', role: kind === 'error' || kind === 'warn' ? 'alert' : 'status' },
                h('div', { class: 'blob' }),
                h('div', { class: 'hd' }, h('span', { class: 'dot' }), h('span', { class: 'ti', text: title }), h('button', { class: 'cl', 'aria-label': 'Dismiss', onclick: () => this.hide() }, icon(['M6 6l12 12', 'M18 6 6 18'], 12, 2.2))),
                h('div', { class: 'bd', text: body }),
                kind === 'working' && !this.free ? h('div', { class: 'bar' }, h('i')) : null,
                actions && actions.length ? h('div', { class: 'ac' }, actions.map(([label, fn], i) => h('button', { class: i === actions.length - 1 ? 'go' : null, text: label, onclick: () => { this.hide(); fn(); } }))) : null);
            for (const t of ['click', 'mousedown', 'pointerdown', 'keydown', 'wheel']) this.host.addEventListener(t, e => e.stopPropagation());
            card.addEventListener('mouseenter', () => clearTimeout(this.hideT));
            this.root.append(card); document.documentElement.append(this.host); this.place();
            if (kind === 'done') this.hideT = setTimeout(() => this.hide(), 12000);
        },
        place() {
            const card = this.root && this.root.querySelector('.t'), b = this.btn; if (!card) return;
            // on claude.ai there's no button: the alert sits in the bottom-right corner
            if (!b) { if (this.free) { card.classList.add('up'); card.style.right = '20px'; card.style.bottom = '20px'; card.style.top = 'auto'; } return; }
            const r = b.getBoundingClientRect(), up = b.classList.contains('float');
            card.classList.toggle('up', up);
            card.style.right = Math.max(8, Math.round(innerWidth - r.right - 4)) + 'px';
            if (up) { card.style.bottom = Math.round(innerHeight - r.top + 10) + 'px'; card.style.top = 'auto'; }
            else { card.style.top = Math.round(r.bottom + 10) + 'px'; card.style.bottom = 'auto'; }
        },
        hide() { clearTimeout(this.hideT); if (this.host) { this.host.remove(); this.host = this.root = null; } },
    };

    /* ───────────────────────── Etch's own panel areas ───────────────────────── */

    const ago = t => { const d = Math.round((Date.now() - t) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago'; };
    let draftT = 0;
    function draft(text) {   // typing is saved shortly after it stops; this tab doesn't redraw while you type
        clearTimeout(draftT);
        draftT = setTimeout(() => { if (WORK.job) { WORK.job.lines = text.slice(0, 4000); saveJob(); } else set('draft', text.slice(0, 4000)); ui.tick(true); }, 400);
    }
    const LABEL = { ok: 'Synced', ambiguous: 'Matches', not_found: 'Not found', shortened: 'Shortened', unsure: 'Check', ask: 'Question' };
    const KEYED = ['model', 'warn'];   // only used when a sync goes to the API
    const NOKEY = ['tidy'];   // only used when a sync goes through a Claude tab
    const PAGES = {
        create() {
            const j = WORK.job, f = WORK.file;
            const input = h('input', { type: 'file', accept: 'video/*,.mp4,.mov,.m4v,.webm,.mkv', hidden: true, onchange: e => pickFile(e.target.files && e.target.files[0]) });
            const pick = () => input.click();
            const clip = f && j
                ? h('div', { class: 'clip' }, h('div', { class: 'tx' }, h('div', { class: 't nm1', text: j.name }),
                    h('div', { class: 'ro', text: `${clock(j.duration)} · ${j.width}×${j.height} · ${Math.round(j.fps)} fps · ${mb(j.size)}` })),
                    h('button', { class: 'btn', text: 'Replace', onclick: pick, disabled: !!WORK.busy }))
                : h('div', { class: 'clip drop', ondragover: e => e.preventDefault(), ondrop: e => { e.preventDefault(); pickFile(e.dataTransfer.files[0]); } },
                    h('div', { class: 'tx' }, h('div', { class: 't nm1', text: j ? 'Pick ' + j.name + ' again' : 'Drop a clip here' }),
                        h('div', { class: 'd', text: j && j.captions.length ? `Its captions from ${ago(j.savedAt)} are kept. Clips aren't, so pick the same file to finish it.` : 'MP4, MOV, WebM or MKV, up to 3 minutes' })),
                    h('button', { class: 'btn', text: 'Pick a clip', onclick: pick, disabled: !!WORK.busy }));
            const ta = h('textarea', { class: 'who', 'aria-label': 'Who\'s who', spellcheck: 'false', placeholder: 'The girl in the brown shirt watching says US WATCHING IN HORROR\nThe girl dancing in green is USER2\nWhen it cuts to everyone: ALL OF US CRYING', oninput: e => draft(e.target.value) });
            ta.value = j ? j.lines : readDraft();
            // the box grows with what's written (up to 320px, then it scrolls), so a whole message shows at once
            const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.min(320, Math.max(96, ta.scrollHeight + 2)) + 'px'; };
            ta.addEventListener('input', fit); requestAnimationFrame(fit);
            return [
                h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Clip' }), clip, input),
                h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Who\'s who' }), ta,
                    h('div', { class: 'hint', text: 'Explain it the way you would to a friend: what each caption says and who or when it goes with. Add the song, show or a link if it helps. Only the captions end up on the video.' })),
            ];
        },
        // the sync controls close the Create tab, after Text and Export
        actions() {
            const j = WORK.job, limit = +S.settings.daily, used = syncsToday(), tok = estimate(j, j ? j.lines : readDraft());
            const chips = h('div', { class: 'chips' },
                h('span', { class: 'chip', text: j ? kTok(tok) + ' tokens' : 'No clip yet' }),
                h('span', { class: 'chip', text: limit ? `${used} of ${limit} today` : `${used} today` }),
                j && j.captions.length ? h('span', { class: 'chip', text: j.captions.length + (j.captions.length === 1 ? ' caption' : ' captions') }) : null);
            return h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Sync' }), chips, this.doing(), WORK.err ? h('div', { class: 'err', role: 'alert', text: WORK.err }) : null);
        },
        // progress, the cost question, or the buttons
        doing(where) {
            const j = WORK.job;
            if (WORK.busy) return h('div', { class: 'prog' }, h('div', { class: 'ro stage', text: this.stage() }),
                h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(WORK.progress * 100) + '%' })),
                WORK.busy === 'read' ? null : h('div', { class: 'acts' }, h('button', { class: 'btn', text: 'Stop', onclick: () => stop() })));
            if (WORK.ask) return h('div', { class: 'ask' },
                h('div', { class: 'd', text: `This sync may use about ${kTok(WORK.ask.tokens)} tokens, more than your ${S.settings.warn}k setting.` }),
                h('div', { class: 'acts' }, h('button', { class: 'btn', text: 'Cancel', onclick: () => { WORK.ask = null; ui.render(); } }),
                    h('button', { class: 'btn go', text: 'Sync anyway', onclick: () => { WORK.ask.ok = true; sync(WORK.ask.only); } })));
            const keep = () => { WORK.after = WORK.fresh = false; ui.render(); };
            if (WORK.after || WORK.fresh) return h('div', { class: 'ask' },
                h('div', { class: 'd', text: WORK.after ? 'Downloaded. Start a new clip?' : j ? `Start a new clip? Your message and the captions for ${j.name} are cleared.` : 'Start a new clip? Your message is cleared.' }),
                h('div', { class: 'acts' }, h('button', { class: 'btn', text: 'Keep editing', onclick: keep }), h('button', { class: 'btn go', text: 'New clip', onclick: () => newClip() })));
            const synced = !!(j && j.captions.length), open = synced ? j.captions.filter(c => c.status === 'ask').length + missingLines(j).length : 0;
            const out = WORK.out ? h('div', { class: 'acts' }, h('button', { class: 'btn', text: 'Render again', onclick: () => render() }),
                h('button', { class: 'btn go', text: 'Download ' + mb(WORK.out.size), onclick: () => download() })) : null;
            if (where === 'captions') return out || h('div', { class: 'acts' }, h('button', { class: 'btn go', text: 'Render', onclick: () => render() }));
            // 1 Sync, 2 Check captions, 3 Render: the next one is the bright one
            const next = !synced ? 1 : open ? 2 : 3;
            return h('div', {},
                out || h('div', { class: 'steps' },
                    h('button', { class: 'btn' + (next === 1 ? ' go' : ''), text: synced ? '1. Synced' : '1. Sync', disabled: synced, onclick: () => sync() }),
                    h('button', { class: 'btn' + (next === 2 ? ' go' : ''), text: '2. Check captions', disabled: !synced, onclick: () => ui.show(1) }),
                    h('button', { class: 'btn' + (next === 3 ? ' go' : ''), text: '3. Render', disabled: !synced, onclick: () => render() })),
                j ? h('div', { class: 'acts' }, synced ? h('button', { class: 'btn', text: 'Sync everything again', onclick: () => sync() }) : null,
                    h('button', { class: 'btn', text: 'New clip', onclick: () => { WORK.fresh = true; ui.render(); } })) : null);
        },
        stage() {
            const p = Math.round(WORK.progress * 100), eta = WORK.busy === 'render' && WORK.eta > 1500 ? ' · about ' + Math.ceil(WORK.eta / 1000) + ' s left' : '';
            return WORK.stage + (WORK.busy === 'read' ? '' : ' · ' + p + '%') + eta;
        },
        captions() {
            const j = WORK.job;
            if (!j || !j.captions.length) return [h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Timeline' }),
                h('div', { class: 'empty', text: j ? 'Nothing synced yet. Write who\'s who on the Create tab, then sync.' : 'No captions yet. Pick a clip on the Create tab and sync it.' }))];
            const stage = PLAYER.build();
            const tl = h('div', { class: 'tl' + (stage ? ' scrub' : ''), role: stage ? 'slider' : 'img', 'aria-label': stage ? 'Where the clip is' : `${j.captions.length} captions across ${clock(j.duration)}`,
                'aria-valuemin': '0', 'aria-valuemax': String(j.duration) },
                j.captions.map(c => h('i', { class: 'k-' + c.status, style: `left:${c.start / j.duration * 100}%;width:${Math.max(1, (c.end - c.start) / j.duration * 100)}%` })),
                stage ? (PLAYER.head = h('b', { class: 'ph' })) : null);
            if (stage) {
                const at = e => { const r = tl.getBoundingClientRect(); PLAYER.seek((e.clientX - r.left) / r.width * j.duration); };
                tl.addEventListener('pointerdown', e => { tl.setPointerCapture(e.pointerId); at(e); });
                tl.addEventListener('pointermove', e => { if (e.buttons) at(e); });
            }
            const player = stage ? h('div', { class: 'player' }, stage, h('div', { class: 'pbar' },
                PLAYER.btn = h('button', { class: 'btn go', text: PLAYER.playing() ? 'Pause' : 'Play', onclick: () => PLAYER.toggle() }),
                PLAYER.time = h('span', { class: 'ro', text: clock(PLAYER.video.currentTime || 0) + ' of ' + clock(j.duration) }))) : null;
            const cards = j.captions.map((c, i) => {
                const who = c.who || 'Placed where it fits';
                const fix = c.status === 'not_found' || c.status === 'unsure' || c.status === 'shortened';
                return h('div', { class: 'cap k-' + c.status },
                    h('div', { class: 'row1' }, h('span', { class: 'lt' },
                        h('button', { class: 'selb' + (WORK.sel.has(c.line) ? ' on' : ''), role: 'checkbox', 'aria-checked': String(WORK.sel.has(c.line)), 'aria-label': 'Pick line ' + c.line + ' to sync again',
                            onclick: () => { WORK.sel.has(c.line) ? WORK.sel.delete(c.line) : WORK.sel.add(c.line); ui.render(); } }, WORK.sel.has(c.line) ? icon(['M5.5 12.5l4 4L18.5 7.5'], 12, 2.6) : null),
                        h('span', { class: 'ro', text: `${clock(c.start)} to ${clock(c.end)}` })),
                        h('span', { class: 'st k-' + c.status, text: c.status === 'ambiguous' ? (c.choices.length || 2) + ' matches' : LABEL[c.status] })),
                    h('div', { class: 't', text: c.text }), h('div', { class: 'd', text: who }),
                    c.note ? h('div', { class: 'note', text: c.note }) : null,
                    c.status === 'ask' ? h('div', { class: 'acts' }, h('button', { class: 'btn', text: 'Skip it', onclick: () => answer(i, false) }),
                        h('button', { class: 'btn go', text: 'Show it', onclick: () => answer(i, true) })) : null,
                    c.status === 'ambiguous' && c.choices.length ? h('div', { class: 'acts' }, c.choices.map((ch, k) => h('button', { class: 'btn', text: (ch.label || 'Choice ' + (k + 1)) + ' · ' + clock(ch.time), onclick: () => pickChoice(i, k) }))) : null,
                    h('div', { class: 'acts' },
                        h('button', { class: 'btn', text: 'Play from here', disabled: !WORK.file, onclick: () => PLAYER.seek(Math.max(0, c.start - .3), true) }),
                        fix ? h('button', { class: 'btn', text: 'Sync this line', disabled: !WORK.file || !!WORK.busy, onclick: () => sync([c.line]) }) : null));
            });
            const n = WORK.sel.size, picked = n && !WORK.busy ? h('div', { class: 'acts' }, h('button', { class: 'btn', text: 'Clear the picks', onclick: () => { WORK.sel = new Set(); ui.render(); } }),
                h('button', { class: 'btn go', text: n === 1 ? 'Sync the picked line' : `Sync ${n} picked lines`, disabled: !WORK.file, onclick: () => sync([...WORK.sel]) })) : null;
            const foot = h('div', { class: 'sec' }, picked || this.doing('captions'),
                !WORK.file ? h('div', { class: 'hint', text: `Pick ${j.name} on the Create tab to play it with the captions or render it.` }) : null,
                WORK.err ? h('div', { class: 'err', role: 'alert', text: WORK.err }) : null);
            requestAnimationFrame(() => PLAYER.draw());
            return [h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Timeline · ' + clock(j.duration) }), player, tl,
                h('div', { class: 'axis' }, h('span', { text: '0:00.0' }), h('span', { text: clock(j.duration) })),
                j.skipped && j.skipped.length ? h('div', { class: 'hint skipped', text: (j.skipped.length === 1 ? 'Line ' : 'Lines ') + 'used as context only: '
                    + j.skipped.map(s => s.line + (s.why ? ` (${s.why})` : '')).join(', ') + '.' }) : null, this.gone(j), cards), foot];
        },
        // caption lines that came back as neither a caption nor context
        gone(j) {
            const gone = missingLines(j), all = parseLines(j.lines);
            if (!gone.length) return null;
            const quote = l => '"' + ((all[l - 1] || {}).text || '').replace(/\\+$/, '').slice(0, 60) + '"';
            return h('div', { class: 'ask' }, h('div', { class: 'd', text: (gone.length === 1 ? `Line ${gone[0]} came back with nothing: ${quote(gone[0])}.`
                : `Lines ${gone.join(', ')} came back with nothing, starting with ${quote(gone[0])}.`) }),
                h('div', { class: 'acts' }, h('button', { class: 'btn go', text: gone.length === 1 ? `Sync line ${gone[0]}` : `Sync these ${gone.length} lines`, disabled: !WORK.file || !!WORK.busy, onclick: () => sync(gone) })));
        },
        key() {
            const has = !!readKey();
            const field = h('input', { class: 'key', type: 'password', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'API key', placeholder: has ? 'Paste a new key' : 'sk-ant-…' });
            const saveKey = () => {
                const v = field.value.trim();
                if (!/^sk-ant-[\w-]{20,200}$/.test(v)) { WORK.keyMsg = 'That doesn\'t look like an API key. It starts with sk-ant-.'; return ui.render(); }
                checkKey(v, ok => { if (ok) set('apikey', v); });   // kept only once the API says it works
            };
            return h('div', { class: 'sec' }, h('div', { class: 'label', text: 'API key' }),
                h('div', { class: 'row' }, h('div', { class: 'tx' }, h('div', { class: 't', text: has ? 'Syncs use your API key' : 'Syncs use a Claude tab' }),
                    h('div', { class: 'd', text: has
                        ? 'Kept in Tampermonkey on this device and sent only to api.anthropic.com. Forget it to sync through a Claude tab again.'
                        : 'Sync opens Claude in a background tab and uses your Claude account. An API key syncs here instead, billed to your API account. Make one at platform.claude.com.' }))),
                h('div', { class: 'keyrow' }, field, h('button', { class: 'btn', text: 'Save', onclick: saveKey }), h('button', { class: 'btn', text: 'Test', disabled: !has, onclick: () => testKey() })),
                WORK.keyMsg ? h('div', { class: 'hint', role: 'status', text: WORK.keyMsg }) : null);
        },
        data() {
            const ask = WORK.confirm;
            return h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Your data' }),
                h('div', { class: 'd', text: 'Your API key and your last clip\'s captions stay in Tampermonkey on this device. Clips are never saved. A sync sends still frames and your lines to Claude, in a chat of yours or through your key.' }),
                ask ? h('div', { class: 'ask' }, h('div', { class: 'd', text: ask === 'key' ? 'Forget your API key? Syncs go through a Claude tab until you add one again.' : 'Clear your last clip\'s captions? They can\'t be brought back.' }),
                    h('div', { class: 'acts' }, h('button', { class: 'btn', text: 'Keep', onclick: () => { WORK.confirm = null; ui.render(); } }),
                        h('button', { class: 'btn bad', text: ask === 'key' ? 'Forget key' : 'Clear captions', onclick: () => {
                            if (ask === 'key') set('apikey', ''); else { WORK.job = null; WORK.out = null; WORK.preview = {}; saveJob(); set('draft', ''); }
                            WORK.confirm = null; WORK.keyMsg = ''; ui.render(); } })))
                    : h('div', { class: 'acts' },
                        h('button', { class: 'btn', disabled: !readKey(), onclick: () => { WORK.confirm = 'key'; ui.render(); } }, icon(['M11.5 9a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0', 'M12.4 11.6 5 19', 'M7 17l2 2', 'M9.3 14.7l1.6 1.6'], 13), ' Forget key'),
                        h('button', { class: 'btn', disabled: !WORK.job, onclick: () => { WORK.confirm = 'job'; ui.render(); } }, icon(['M4 7h16', 'M9 7V4.5h6V7', 'M6.5 7l1 12.5h9l1-12.5'], 13), ' Clear captions')));
        },
    };
    // asks the API whether a key works; Save keeps a key only after this says yes
    function checkKey(key, then) {
        WORK.keyMsg = 'Checking…'; ui.render();
        const done = (m, ok) => { WORK.keyMsg = m; if (then) then(ok); ui.render(); };
        const kept = then ? ' Saved.' : '', no = then ? ' It wasn\'t saved.' : '';
        if (typeof GM_xmlhttpRequest !== 'function') return done('Etch can\'t reach the API from here. Update Tampermonkey and try again.' + no, false);
        GM_xmlhttpRequest({ method: 'GET', url: 'https://api.anthropic.com/v1/models?limit=1', timeout: 15000, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
            onload: r => r.status === 200 ? done('The key works.' + kept, true)
                : done((r.status === 401 || r.status === 403 ? 'That key was turned down. Check it and try again.' : 'The API answered with an error. Try again in a moment.') + no, false),
            onerror: () => done('Couldn\'t reach the API. Check your connection.' + no, false), ontimeout: () => done('The API took too long to answer. Try again in a moment.' + no, false) });
    }
    function testKey() { const key = readKey(); if (key) checkKey(key); }

    /* ───────────────────────── features ───────────────────────── */

    // The script's own work. start() runs once on page load; apply() runs on load and whenever a
    // setting changes (in this tab or any other). status() is the chip on the context line.
    const FEATURES = {
        start() {
            // the button first, then captions that came back while no chat page was open (their alert sits by the button)
            const go = () => { DOCK.start(); onResult(get('result', null)); };
            if (document.body) go(); else addEventListener('DOMContentLoaded', go, { once: true });
            // the saved clip, key and draft changed in another tab: show it, unless someone is typing here
            const typing = () => { const a = ui.root && ui.root.activeElement; return !!a && /^(TEXTAREA|INPUT)$/.test(a.tagName); };
            GM_addValueChangeListener('result', (k, o, n) => onResult(n));
            for (const k of ['job', 'apikey', 'draft']) GM_addValueChangeListener(k, (key, o, n, remote) => {
                if (!remote) return;
                if (key === 'job' && !WORK.busy) { const j = readJob(); if (!j || !WORK.job || j.name !== WORK.job.name || j.size !== WORK.job.size) { WORK.out = null; WORK.preview = {}; if (WORK.file && j && (j.name !== WORK.file.name || j.size !== WORK.file.size)) WORK.file = null; } WORK.job = j; }
                if (!typing()) ui.render();
            });
            addEventListener('resize', () => DOCK.place(), { passive: true });
        },
        apply(s) {
            if (DOCK.obs) DOCK.ensure();
        },
        status(s) {
            return WORK.busy ? 'Working' : WORK.out ? 'Ready' : WORK.job && WORK.job.captions.length ? 'Synced' : WORK.job ? 'New clip' : 'No clip';
        },
    };

    /* ───────────────────────── panel ───────────────────────── */

    const SVGNS = 'http://www.w3.org/2000/svg';
    function icon(paths, size = 14, sw = 2) {
        const s = document.createElementNS(SVGNS, 'svg');
        for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
        for (const d of [].concat(paths)) { const p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', d); s.append(p); }
        return s;
    }
    const ICONS = {
        close: ['M6 6l12 12', 'M18 6 6 18'],
        chev: ['m6 9 6 6 6-6'],
        sun: ['M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7', 'M12 2.5v2', 'M12 19.5v2', 'M2.5 12h2', 'M19.5 12h2', 'M5.3 5.3l1.4 1.4', 'M17.3 17.3l1.4 1.4', 'M5.3 18.7l1.4-1.4', 'M17.3 6.7l1.4-1.4'],
        moon: ['M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6Z'],
    };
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
    function h(tag, attrs, ...kids) {
        const el = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs || {})) {
            if (v == null || v === false) continue;
            if (k === 'class') el.className = v;
            else if (k === 'text') el.textContent = v;
            else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
            else el.setAttribute(k, v === true ? '' : v);
        }
        for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
        return el;
    }
    const toggle = (on, onclick, label) => h('button', { class: 'sw', role: 'switch', 'aria-checked': String(!!on), 'aria-label': label, onclick });

    const isDark = () => S.settings.appearance === 'dark' || (S.settings.appearance === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);

    // The glass recipe (tools/lib/tokens.json, filled in by tools/new_script.py): only neutrals swap between
    // light and dark; accents stay.
    const CSS = `
:host{all:initial}
*{box-sizing:border-box;margin:0}
[hidden]{display:none!important}
.panel{
  --a:${APP.accent};--a-rgb:${APP.rgb};--on:${APP.on};--ink:${APP.ink};
  --glass:rgba(255,255,255,.84);--solid:rgb(250,250,252);--text:#1d1d1f;--sub:rgba(29,29,31,.64);--line:rgba(0,0,0,.07);
  --edge:rgba(255,255,255,.8);--hl:#fff;--drop:rgba(0,0,0,.34);--ctl:rgba(0,0,0,.055);--ctl-hi:rgba(0,0,0,.1);--sw-off:rgba(0,0,0,.13);
  --field:rgba(255,255,255,.6);--field-hi:#fff;--knob:#fff;
  --mono:"SF Mono",ui-monospace,"Cascadia Code","JetBrains Mono",Consolas,monospace;
  position:fixed;top:16px;right:16px;z-index:2147483647;width:400px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);
  display:flex;flex-direction:column;overflow:hidden;border-radius:22px;
  font:13px/1.35 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Inter,system-ui,sans-serif;
  color:var(--text);text-align:left;white-space:normal;letter-spacing:normal;
  background:radial-gradient(120% 40% at 0% 0%,rgba(var(--a-rgb),.18),transparent 70%),var(--glass);
  backdrop-filter:blur(28px) saturate(170%);-webkit-backdrop-filter:blur(28px) saturate(170%);
  border:1px solid var(--edge);
  box-shadow:0 0 0 .5px rgba(var(--a-rgb),.4),0 28px 64px -18px var(--drop),inset 0 1px 0 var(--hl);
  animation:in .18s cubic-bezier(.2,.8,.2,1)}
.panel[data-theme=dark]{--glass:rgba(22,22,28,.8);--solid:rgb(28,28,34);--text:#f2f2f5;--sub:rgba(235,235,245,.62);--line:rgba(255,255,255,.09);
  --edge:rgba(255,255,255,.12);--hl:rgba(255,255,255,.1);--drop:rgba(0,0,0,.6);--ctl:rgba(255,255,255,.08);--ctl-hi:rgba(255,255,255,.14);
  --sw-off:rgba(255,255,255,.2);--field:rgba(255,255,255,.06);--field-hi:rgba(255,255,255,.12);--knob:#55555f;--ink:${APP.inkDark};color-scheme:dark}
@keyframes in{from{opacity:0;transform:translateY(-6px) scale(.98)}}
button,input{font:inherit;color:inherit}
button{cursor:pointer}
.top{flex:none}
.body{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:none}
.body::-webkit-scrollbar{display:none}
.grab{display:none}
.head{display:flex;align-items:center;gap:11px;padding:18px 18px 4px}
.logo{position:relative;flex:none;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:#fff;overflow:hidden;
  background:linear-gradient(145deg,color-mix(in srgb,var(--a) 72%,#0b0b16),color-mix(in srgb,var(--a) 40%,#0b0b16));
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.3),0 4px 16px -4px rgba(var(--a-rgb),.95)}
.logo-img{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;display:block}
.nm{min-width:0}
.title{font-weight:650;font-size:16px;letter-spacing:-.015em}
.tag{font-size:12px;color:var(--sub)}
/* glassware:frame start: shared controls, stamped by tools/frame.py; edit them there */
.panel .mode{position:relative;flex:none;display:flex;align-items:center;justify-content:space-between;width:50px;height:28px;margin:0 0 0 auto;padding:0 7px;border:0;border-radius:14px;background:var(--ctl);color:var(--sub);cursor:pointer;box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal}
.panel .mode svg{position:relative;z-index:1;flex:none;display:block;width:13px;height:13px;transition:color .18s}
.panel .mode .knob{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:var(--knob);box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s cubic-bezier(.3,.7,.3,1)}
.panel[data-theme=dark] .mode .knob{transform:translateX(22px)}
.panel .mode .sun,.panel[data-theme=dark] .mode .moon{color:var(--text)}
.panel[data-theme=dark] .mode .sun{color:var(--sub)}
.panel .x{flex:none;display:grid;place-items:center;width:28px;height:28px;margin:0 0 0 -3px;padding:0;border:0;border-radius:50%;background:var(--ctl);color:var(--sub);cursor:pointer;box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal}
.panel .x:hover{background:var(--ctl-hi);color:var(--text)}
.panel .sw{flex:none;position:relative;width:40px;height:24px;margin:0;padding:0;border:0;border-radius:12px;background:var(--sw-off);cursor:pointer;transition:background .18s;box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal}
.panel .sw::after{content:"";position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .18s cubic-bezier(.3,.7,.3,1)}
.panel .sw[aria-checked=true]{background:var(--a);box-shadow:0 0 12px -2px color-mix(in srgb,var(--a) 70%,transparent)}
.panel .sw[aria-checked=true]::after{transform:translateX(16px)}
.panel .mode:focus-visible,.panel .x:focus-visible,.panel .sw:focus-visible{outline:2px solid var(--a);outline-offset:2px}
@media (max-width:600px){.panel .x{flex:none;display:grid;place-items:center;width:36px;height:36px;margin:0 0 0 -3px;padding:0;border:0;border-radius:50%;background:var(--ctl);color:var(--sub);cursor:pointer;box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal}.panel .x:hover{background:var(--ctl-hi);color:var(--text)}.panel .sw{flex:none;position:relative;width:46px;height:28px;margin:0;padding:0;border:0;border-radius:14px;background:var(--sw-off);cursor:pointer;transition:background .18s;box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal}.panel .sw::after{content:"";position:absolute;top:2px;left:2px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .18s cubic-bezier(.3,.7,.3,1)}.panel .sw[aria-checked=true]{background:var(--a);box-shadow:0 0 12px -2px color-mix(in srgb,var(--a) 70%,transparent)}.panel .sw[aria-checked=true]::after{transform:translateX(18px)}.panel .mode:focus-visible,.panel .x:focus-visible,.panel .sw:focus-visible{outline:2px solid var(--a);outline-offset:2px}}
/* glassware:frame end */
.ctx{display:flex;align-items:center;gap:8px;padding:6px 16px 12px;font:12px var(--mono);color:var(--sub)}
.ctx b{color:var(--text);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pill{font:600 9.5px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;padding:4px 7px;border-radius:6px;background:var(--ctl);color:var(--sub);white-space:nowrap}
.pill.on{background:rgba(var(--a-rgb),.16);color:var(--ink)}
.tabs{display:flex;gap:2px;margin:0 14px 10px;padding:3px;border-radius:12px;background:var(--ctl)}
.tabs button{flex:1;min-width:0;border:0;background:none;padding:7px 4px;border-radius:9px;font-size:12.5px;font-weight:500;color:var(--sub)}
.tabs button.on{background:var(--field-hi);color:var(--text);box-shadow:0 1px 4px rgba(0,0,0,.12)}
.card{margin:0 14px 8px;padding:12px 14px;border-radius:16px;background:rgba(var(--a-rgb),.09);border:1px solid rgba(var(--a-rgb),.22)}
.sec{padding:13px 16px;border-top:1px solid var(--line)}
.card+.sec{border-top:0}
.label{display:flex;align-items:center;gap:7px;font:600 10.5px/1 var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--ink);margin-bottom:10px}
.label::before{content:"";width:5px;height:5px;transform:rotate(45deg);background:var(--ink);box-shadow:0 0 6px rgba(var(--a-rgb),.9)}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:30px}
.row+.row,.row+.fold,.fold+.row{margin-top:10px}
.tx{min-width:0}
.t{font-weight:500}
.d,.cnt{font-size:11.5px;color:var(--sub);margin-top:1px}
.cnt{color:var(--ink)}
.off .t,.off .d{opacity:.5}
.seg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:2px;border-radius:10px;background:var(--ctl);flex:none}
.seg.wide{grid-auto-flow:row;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));margin-top:8px}
.seg button{border:0;background:none;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:500;color:var(--sub);transition:background .15s,color .15s}
.seg button.on{background:var(--a);color:var(--on);box-shadow:0 1px 4px rgba(0,0,0,.14),0 0 14px -4px rgba(var(--a-rgb),.8)}
.pick{flex:none;display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 8px 0 10px;border:0;border-radius:13px;background:var(--ctl);font-size:12px;font-weight:500}
.pick[aria-expanded=true] svg{transform:rotate(180deg)}
.slide{display:flex;align-items:center;gap:8px;margin-top:8px}
.slide input[type=range]{flex:1;accent-color:var(--a)}
.num{width:58px;height:28px;padding:0 6px;border-radius:8px;border:1px solid var(--line);background:var(--field);font:12px var(--mono);text-align:right;color:var(--text)}
.sw:focus-visible,.seg button:focus-visible,.pick:focus-visible,.tabs button:focus-visible{outline:2px solid var(--a);outline-offset:2px}
.foot{flex:none;padding:10px 16px 12px;border-top:1px solid var(--line);font-size:11px;color:var(--sub);text-align:center}
.panel{--good:#14713b;--warn:#8a5a00;--bad:#b42318}
.panel[data-theme=dark]{--good:#57d68d;--warn:#f0b232;--bad:#ff8a80}
.clip{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:12px;background:var(--field);border:1px solid var(--line)}
.clip.drop{border-style:dashed;border-color:rgba(var(--a-rgb),.45)}
.clip .tx{flex:1}
.nm1{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ro{font:11.5px/1.4 var(--mono);color:var(--sub);margin-top:2px}
.btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:30px;padding:0 12px;border:0;border-radius:8px;background:var(--ctl);font-size:12px;font-weight:500;color:var(--text);line-height:1;white-space:nowrap}
.btn:hover{background:var(--ctl-hi)}
.btn:disabled{opacity:.45;cursor:default}
.btn.go{background:var(--a);color:var(--on);font-weight:600;box-shadow:0 0 14px -4px rgba(var(--a-rgb),.8)}
.btn.bad{background:var(--bad);color:#fff}
.btn:focus-visible,.who:focus-visible,.key:focus-visible{outline:2px solid var(--a);outline-offset:2px}
.acts{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;margin-top:10px}
.acts .btn{height:34px;padding:0 8px;overflow:hidden;text-overflow:ellipsis}
.who{display:block;width:100%;min-height:96px;resize:none;overflow-y:auto;padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:var(--field);color:var(--text);font-family:inherit;font-size:12.5px;line-height:1.5;white-space:pre-wrap}
.who::placeholder,.key::placeholder{color:var(--sub);opacity:1}
.hint{font-size:11.5px;color:var(--sub);margin-top:6px}
.chips{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px}
.chip{padding:6px 8px;border-radius:6px;background:var(--ctl);font:11px/1.2 var(--mono);color:var(--sub);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.prog{margin-top:10px}
.bar{height:6px;margin-top:8px;border-radius:3px;background:var(--ctl);overflow:hidden}
.bar i{display:block;height:100%;border-radius:3px;background:var(--a);transition:width .2s}
.ask{margin-top:10px;padding:11px 12px;border-radius:12px;background:rgba(var(--a-rgb),.09);border:1px solid rgba(var(--a-rgb),.22)}
.err{margin-top:10px;font-size:12px;color:var(--bad)}
.empty{font-size:12.5px;color:var(--sub)}
.tl{position:relative;height:22px;border-radius:6px;background:var(--ctl)}
.tl i{position:absolute;top:4px;bottom:4px;border-radius:4px;background:var(--a)}
.tl i.k-ambiguous,.tl i.k-shortened,.tl i.k-unsure{background:#f0b232}
.tl i.k-not_found{background:#f23f43}
.tl i.k-ask{background:transparent;border:1.5px dashed var(--a)}
.axis{display:flex;justify-content:space-between;margin-top:4px;font:10.5px var(--mono);color:var(--sub)}
.cap{margin-top:10px;padding:11px 12px;border-radius:12px;background:var(--field);border:1px solid var(--line)}
.cap.k-ambiguous,.cap.k-shortened,.cap.k-unsure{border-color:rgba(240,178,50,.55)}
.cap.k-not_found{border-color:rgba(242,63,67,.55)}
.cap.k-ask{border-color:rgba(var(--a-rgb),.55)}
.row1{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px}
.row1 .ro{margin:0}
.row1 .lt{display:inline-flex;align-items:center;gap:8px;min-width:0}
.selb{flex:none;display:grid;place-items:center;width:20px;height:20px;padding:0;border-radius:50%;border:1.5px solid var(--sub);background:transparent;color:#fff;cursor:pointer}
.selb.on{background:var(--a);border-color:var(--a)}
.steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}
.steps+.acts{margin-top:8px}
.st{font:600 9.5px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;padding:4px 7px;border-radius:6px;background:rgba(var(--a-rgb),.16);color:var(--ink);white-space:nowrap}
.st.k-ambiguous,.st.k-shortened,.st.k-unsure{background:rgba(240,178,50,.18);color:var(--warn)}
.st.k-not_found{background:rgba(242,63,67,.16);color:var(--bad)}
.note{margin-top:6px;font-size:12px;color:var(--text)}
.player{margin:2px 0 10px}
.stage{position:relative;width:100%;border-radius:10px;overflow:hidden;background:#000;cursor:pointer}
.stage .pv,.stage .pc{position:absolute;inset:0;width:100%;height:100%;display:block}
.stage .pc{pointer-events:none}
.pbar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px}
.pbar .btn{flex:0 0 auto;min-width:86px}
.pbar .ro{margin:0}
.tl.scrub{cursor:ew-resize;touch-action:none}
.tl .ph{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;border-radius:2px;background:var(--text);pointer-events:none}
.keyrow{display:flex;gap:8px;margin-top:10px}
.key{flex:1;min-width:0;height:30px;padding:0 10px;border-radius:10px;border:1px solid var(--line);background:var(--field);font:12px var(--mono);color:var(--text)}
.sec>.d{margin-top:0}
@media (max-width:600px){
  .panel{top:auto;right:0;left:0;bottom:0;width:100%;max-width:none;max-height:86vh;max-height:86dvh;border-radius:24px 24px 0 0;border-bottom:0;
    padding-bottom:env(safe-area-inset-bottom);animation:up .22s cubic-bezier(.2,.8,.2,1)}
  .grab{display:block;width:38px;height:5px;border-radius:3px;background:var(--sw-off);margin:8px auto 0}
  .head{padding-top:10px}
  .row{min-height:36px}
  @keyframes up{from{transform:translateY(30px);opacity:0}}
}
`;

    const ui = {
        host: null, root: null, panel: null, tab: 0, open_: new Set(),

        toggle() { this.host ? this.close() : this.open(); },
        open() {
            if (this.host) return;
            this.host = document.createElement(APP.slug + '-panel');
            this.root = this.host.attachShadow({ mode: 'closed' });
            ADDON.root(this.root);
            this.root.append(h('style', { text: CSS }));
            this.panel = h('div', { class: 'panel', role: 'dialog', 'aria-label': APP.name });
            this.root.append(this.panel);
            // clicks and keys inside the panel never reach the site
            for (const t of ['click', 'mousedown', 'pointerdown', 'keydown', 'keyup', 'keypress', 'wheel', 'touchstart'])
                this.host.addEventListener(t, e => { e.stopPropagation(); if (t === 'keydown' && e.key === 'Escape') this.close(); });
            // on a phone (a bottom sheet): touches stay inside, and pulling the handle or the header down closes it
            if (matchMedia('(pointer: coarse)').matches) gwSheetGestures(this.panel, '.grab, .head', () => this.close(), this.host);
            this.esc = e => { if (e.key === 'Escape') this.close(); };
            document.addEventListener('keydown', this.esc, true);
            (document.body || document.documentElement).append(this.host);   // in the body, where Molten for Reddit's working panel goes (on Reddit, a panel added to <html> didn't open)
            this.render();
            DOCK.ensure();
        },
        close() {
            if (!this.host) return;
            document.removeEventListener('keydown', this.esc, true);
            this.host.remove(); this.host = this.root = this.panel = null;
            DOCK.ensure();
        },
        render() {
            if (!this.panel) return;
            const s = S.settings, scroll = this.panel.querySelector('.body')?.scrollTop || 0;
            // someone typing in a field keeps it through a redraw: the new copy gets the focus, the text, the caret and the selection
            const was = this.root && this.root.activeElement, key = e => e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.className;
            const keep = was && (was.tagName === 'TEXTAREA' || (was.tagName === 'INPUT' && !/^(range|checkbox|radio|button|file)$/.test(was.type)))
                ? { key: key(was), value: was.value, start: was.selectionStart, end: was.selectionEnd, dir: was.selectionDirection, top: was.scrollTop } : null;
            this.panel.dataset.theme = isDark() ? 'dark' : 'light';
            const tile = h('div', { class: 'logo' }, h('span', { text: APP.name[0] }), h('img', { class: 'logo-img', src: ICON_SRC, alt: '', onerror: e => e.target.remove() }));
            const mode = h('button', { class: 'mode', role: 'switch', 'aria-checked': String(isDark()), 'aria-label': 'Dark mode', title: 'Light or dark',
                onclick: () => save({ appearance: isDark() ? 'light' : 'dark' }) },
                h('span', { class: 'mi sun' }, icon(ICONS.sun, 13)), h('span', { class: 'mi moon' }, icon(ICONS.moon, 12)), h('span', { class: 'knob' }));
            const top = h('div', { class: 'top' },
                h('div', { class: 'grab' }),
                h('div', { class: 'head' }, tile, h('div', { class: 'nm' }, h('div', { class: 'title', text: APP.name }), h('div', { class: 'tag', text: APP.tagline })),
                    mode, h('button', { class: 'x', 'aria-label': 'Close', onclick: () => this.close() }, gwCloseIcon())),
                h('div', { class: 'ctx' }, h('b', { text: HOST || 'this page' }), h('span', { class: 'pill' + (s.enabled ? ' on' : ''), text: FEATURES.status(s) })),
                APP.tabs.length ? h('div', { class: 'tabs', role: 'tablist' }, APP.tabs.map((t, i) =>
                    h('button', { class: i === this.tab ? 'on' : null, role: 'tab', 'aria-selected': String(i === this.tab), text: t, onclick: () => { this.tab = i; this.render(); } }))) : null);
            const body = h('div', { class: 'body' }, this.page());
            const foot = h('div', { class: 'foot', text: `Etch button or Tampermonkey menu · v${VERSION} · live in every tab` });
            const resume = PLAYER.playing();
            this.panel.replaceChildren(top, body, foot);
            body.scrollTop = scroll;
            if (resume && PLAYER.el && PLAYER.el.isConnected) PLAYER.video.play().catch(() => {});
            const again = keep && [...body.querySelectorAll('textarea,input')].find(e => e.tagName === was.tagName && key(e) === keep.key);
            if (again) {
                if (again.value !== keep.value) again.value = keep.value;
                again.focus({ preventScroll: true });
                try { again.setSelectionRange(keep.start, keep.end, keep.dir); } catch {}   // number boxes have no caret to restore
                again.scrollTop = keep.top;
            }
        },
        // The tab holding the script's own settings: the last tab, or the only page.
        own() { return APP.tabs.length ? this.tab === APP.tabs.length - 1 : true; },
        show(i) { this.tab = i; if (this.host) this.render(); else this.open(); DOCK.ensure(); },
        // progress readouts move without redrawing the panel (so typing and scrolling aren't disturbed)
        tick(full) {
            if (!this.panel || this.tickF) return;
            this.tickF = requestAnimationFrame(() => {
                this.tickF = 0; if (!this.panel) return;
                const st = this.panel.querySelector('.stage'), bar = this.panel.querySelector('.prog .bar i');
                if (full || !st || !bar) return this.render();
                st.textContent = PAGES.stage(); bar.style.width = Math.round(WORK.progress * 100) + '%';
            });
        },
        page() {
            const s = S.settings, out = [], tabName = APP.tabs[this.tab];
            if (tabName === 'Create') out.push(...PAGES.create());
            if (tabName === 'Captions') out.push(...PAGES.captions());
            if (tabName === 'Settings') out.push(PAGES.key());
            if (APP.master && this.tab === 0) out.push(h('div', { class: 'card' }, h('div', { class: 'row' },
                h('div', { class: 'tx' }, h('div', { class: 't', text: APP.name }),
                    h('div', { class: 'd', text: s.enabled ? 'Everything is on. Turn off to stop every feature at once.' : 'Everything is off. Your settings are kept.' })),
                toggle(s.enabled, () => save({ enabled: !s.enabled }), 'Turn ' + APP.name + ' on or off'))));
            for (const sec of APP.sections) {
                if (APP.tabs.length && sec.tab !== tabName) continue;
                out.push(h('div', { class: 'sec' }, h('div', { class: 'label', text: sec.title }), sec.rows.map(r => {
                    const c = this.control(r);
                    if (c && KEYED.includes(r.key)) { c.dataset.fold = 'far'; c.hidden = !readKey(); }
                    if (c && NOKEY.includes(r.key)) { c.dataset.fold = 'far'; c.hidden = !!readKey(); }   // on the row itself, so the rows around it keep their spacing
                    return c;
                })));
            }
            if (tabName === 'Create') out.push(PAGES.actions());
            if (this.own()) {
                out.push(PAGES.data());
                out.push(h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Appearance' }),
                    this.row('Match my device', 'Light or dark, following your device. The switch at the top picks one instead.',
                        toggle(s.appearance === 'auto', () => save({ appearance: s.appearance === 'auto' ? (isDark() ? 'dark' : 'light') : 'auto' }), 'Match my device'))));
                out.push(h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Troubleshooting' }),
                    this.row('Log to the console', 'Lines start with [' + APP.slug + ']', toggle(s.log, () => save({ log: !s.log }), 'Log to the console'))));
            }
            return out;
        },
        row(title, desc, control, off) {
            return h('div', { class: 'row' + (off ? ' off' : '') }, h('div', { class: 'tx' }, h('div', { class: 't', text: title }), desc ? h('div', { class: 'd', text: desc }) : null), control);
        },
        control(r) {
            const s = S.settings, off = APP.master && !s.enabled;
            if (r.type === 'toggle') {
                const row = this.row(r.title, r.desc, toggle(s[r.key], () => save({ [r.key]: !s[r.key] }), r.title), off);
                for (const c of APP.counters) if (c.row === r.key) COUNTS.line(row, c.key);
                return row;
            }
            if (r.type === 'choice') {
                const seg = (wide) => h('div', { class: 'seg' + (wide ? ' wide' : ''), role: 'radiogroup', 'aria-label': r.title, style: wide ? '--cols:' + Math.min(r.options.length, r.options.some(o => o[1].length > 9) ? 3 : 4) : null },
                    r.options.map(([v, label]) => h('button', { class: v === s[r.key] ? 'on' : null, role: 'radio', 'aria-checked': String(v === s[r.key]), text: label,
                        onclick: () => { this.open_.delete(r.key); save({ [r.key]: v }); } })));
                // 2–3 short options sit inline; longer sets fold into a pill that opens the buttons underneath
                if (r.options.length <= 3 && r.options.every(o => o[1].length <= 8)) return this.row(r.title, r.desc, seg(false), off);
                const open = this.open_.has(r.key), cur = r.options.find(o => o[0] === s[r.key]);
                const pick = h('button', { class: 'pick', 'aria-expanded': String(open), onclick: () => { open ? this.open_.delete(r.key) : this.open_.add(r.key); this.render(); } },
                    cur ? cur[1] : '', icon(ICONS.chev, 12));
                return h('div', { class: 'fold' }, this.row(r.title, r.desc, pick, off), open ? seg(true) : null);
            }
            if (r.type === 'slider') {
                const fmt = v => String(v);
                const num = h('input', { class: 'num', type: 'number', min: r.min, max: r.max, step: r.step, value: s[r.key], 'aria-label': r.title,
                    onchange: e => { const v = +e.target.value; if (isFinite(v)) save({ [r.key]: Math.min(r.max, Math.max(r.min, v)) }); } });
                const range = h('input', { type: 'range', min: r.min, max: r.max, step: r.step, value: s[r.key], 'aria-label': r.title,
                    oninput: e => { num.value = fmt(e.target.value); }, onchange: e => save({ [r.key]: +e.target.value }) });
                return h('div', { class: 'fold' }, this.row(r.title, (r.desc || '') + (r.unit ? ` (${r.unit})` : ''), null, off), h('div', { class: 'slide' }, range, num));
            }
            return null;
        },
    };

    /* ───────────────────────── start ───────────────────────── */

    if (/^claude\.ai$/.test(HOST)) {   // only the hand-off runs on claude.ai: no button, panel or menu there
        if (document.body) CLAUDE.start(); else addEventListener('DOMContentLoaded', () => CLAUDE.start(), { once: true });
        return;
    }
    GM_registerMenuCommand('Open Etch', () => ui.toggle());
    // settings changed in another tab
    GM_addValueChangeListener('settings', (k, o, n, remote) => { if (!remote) return; S.settings = loadSettings(); FEATURES.apply(S.settings); ui.render(); });
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => ui.render()); } catch {}
    log('v' + VERSION + ' on ' + HOST);
    FEATURES.start();
    FEATURES.apply(S.settings);
})();
