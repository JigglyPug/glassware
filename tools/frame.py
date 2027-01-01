"""The shared panel frame: one definition of the controls every panel has, stamped into all scripts.

    python3 tools/frame.py           # stamp the current frame into every script
    python3 tools/frame.py --check   # exit 1 if any script's stamped copy differs (tools/check.py runs this)

Every panel's sun/moon switch, close button and on/off toggles are written here once, with the
sizes from CLAUDE.md (control sizes), and stamped into each script between the markers
`glassware:frame start` and `glassware:frame end`, adapted to that script's class names, color
variables and CSS style. Change the frame here, run this, recapture and ship; never edit a stamped
block by hand (the check fails), and never style these controls outside it (the check fails too).

The close button's icon is stamped the same way (`gwCloseIcon()`, between `glassware:icon` markers),
so every panel draws the same ×, and so is a phone sheet's touch handling (`gwSheetGestures()`,
between `glassware:sheet` markers): every sheet swipes down to close and keeps touches to itself.

Every script also carries the add-on hook (`gwAddon()`, between `glassware:addon` markers): it lets an add-on
such as Aero Bubble restyle the script through the page, and does nothing until one is installed.
"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(HERE)

# Each script: how its panel names things. root: the element holding the theme variables;
# dark: the selector when dark glass is on; vars: its color variables for the frame's roles
# (ctl: control background, hi: hover, text, sub, knob: the sun/moon knob, off: toggle off,
# on: toggle on, the accent); mode/knob/sun/moon/x: class names; toggle: (kind, selector) where
# kind is 'button' (role=switch, aria-checked) or 'checkbox' (input, :checked);
# gap: the header's own flex gap (the close button sits 8px after the switch either way);
# phone: when phone sizes apply ('always', a selector prefix for an ancestor class, an @media
# query, or None for desktop-only scripts); css: 'template' (a `...` stylesheet) or 'concat'
# ('rule' + lines); page: True when the panel lives in the page (not a shadow root), so every
# declaration gets !important against the site's own CSS.
SHADOW = dict(gap=11, mode='.mode', knob='.knob', sun='.sun', moon='.moon', x='.x', toggle=('button', '.sw'), css='template', page=False)
MOLTEN = dict(gap=0, root='#ytt-panel', dark='#ytt-panel[data-theme=dark]', mode='.ytt-mode', knob='.ytt-knob', sun='.ytt-sun', moon='.ytt-moon',
              x='.ytt-x', toggle=('checkbox', 'input.ytt-switch'), css='concat', page=True,
              vars=dict(ctl='var(--mt-ctl-hi)', hi='var(--mt-btn-hi)', text='var(--mt-text)', sub='var(--mt-sub)', knob='var(--mt-knob)',
                        off='var(--mt-sw-off)', on="' + ACCENT + '"))
KALEIDO = dict(gap=0, root='#kaleidoscope-panel', dark='#kaleidoscope-panel[data-theme=dark]', mode='.kld-mode-sw', knob='.kld-knob', sun='.kld-sun', moon='.kld-moon',
               x='.kld-x', toggle=('checkbox', 'input.kld-switch'), css='concat', page=True,
               vars=dict(ctl='var(--k-well)', hi='var(--k-well-hi)', text='var(--k-strong)', sub='var(--k-muted)', knob='var(--k-knob)',
                         off='var(--k-sw-off)', on="' + ACCENT + '"))
SHADOW_VARS = dict(ctl='var(--ctl)', hi='var(--ctl-hi)', text='var(--text)', sub='var(--sub)', knob='var(--knob)', off='var(--sw-off)', on='var(--fill)')
# The kit's template (tools/kit/template.js) and every script made from it
KIT = dict(SHADOW, root='.panel', dark='.panel[data-theme=dark]', phone='@media (max-width:600px)',
           vars=dict(SHADOW_VARS, on='var(--a)'))
FRAMES = {
    'tools/kit/template': KIT,
    'desktop/aero-bubble': KIT,
    'desktop/etch': KIT,
    'desktop/molten-for-discord': KIT,
    'desktop/prism':          dict(SHADOW, root='.panel', dark='.panel[data-theme=dark]', vars=SHADOW_VARS, phone=None),
    'desktop/hourglass':      dict(SHADOW, root='.vars', dark='.vars[data-theme=dark]', vars=SHADOW_VARS, phone='.m'),
    'desktop/looking-glass':  dict(SHADOW, root='.vars', dark='.vars[data-theme=dark]', vars=SHADOW_VARS, phone='@media (max-width:620px)'),
    'desktop/molten-tools':   dict(MOLTEN, phone=None),
    'desktop/molten-for-reddit': dict(MOLTEN, phone=None),
    'mobile/molten-for-reddit-mobile': dict(MOLTEN, phone='always'),
    'desktop/kaleidoscope':   dict(KALEIDO, phone=None),
    'mobile/kaleidoscope-mobile': dict(KALEIDO, phone='always'),
}

# ---------------------------------------------------------------- the frame (CLAUDE.md: control sizes)
import json
TOK = json.load(open(f'{HERE}/lib/tokens.json', encoding='utf-8'))['controls']   # tools/lib/tokens.json
_t = TOK['toggle']
SIZES = dict(desktop=dict(x=TOK['close']['desktop'], sw=(_t['desktop']['w'], _t['desktop']['h']), swk=_t['desktop']['knob']),
             phone=dict(x=TOK['close']['phone'], sw=(_t['phone']['w'], _t['phone']['h']), swk=_t['phone']['knob']))
MODE = (TOK['mode']['w'], TOK['mode']['h']); MODE_KNOB = TOK['mode']['knob']; GAP = TOK['close']['gap']

def rules(f, size):
    v = f['vars']; s = SIZES[size]; R0 = f['root']; D = f['dark']
    kind, T = f['toggle']; on = '[aria-checked=true]' if kind == 'button' else ':checked'
    sw_w, sw_h = s['sw']; k = s['swk']; pad = (sw_h - k) // 2; travel = sw_w - k - 2 * pad
    m_pad = (MODE[1] - MODE_KNOB) // 2
    reset = 'box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal'
    out = []
    if size == 'desktop' or f['phone'] == 'always':
        out += [
            (f"{R0} {f['mode']}", f"position:relative;flex:none;display:flex;align-items:center;justify-content:space-between;width:{MODE[0]}px;height:{MODE[1]}px;"
                                  f"margin:0 0 0 auto;padding:0 7px;border:0;border-radius:{MODE[1] // 2}px;background:{v['ctl']};color:{v['sub']};cursor:pointer;{reset}"),
            (f"{R0} {f['mode']} svg", "position:relative;z-index:1;flex:none;display:block;width:13px;height:13px;transition:color .18s"),
            (f"{R0} {f['mode']} {f['knob']}", f"position:absolute;top:{m_pad}px;left:{m_pad}px;width:{MODE_KNOB}px;height:{MODE_KNOB}px;border-radius:50%;"
                                              f"background:{v['knob']};box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s cubic-bezier(.3,.7,.3,1)"),
            (f"{D} {f['mode']} {f['knob']}", f"transform:translateX({MODE[0] - MODE_KNOB - 2 * m_pad}px)"),
            (f"{R0} {f['mode']} {f['sun']},{D} {f['mode']} {f['moon']}", f"color:{v['text']}"),
            (f"{D} {f['mode']} {f['sun']}", f"color:{v['sub']}"),
        ]
    out += [
        (f"{R0} {f['x']}", f"flex:none;display:grid;place-items:center;width:{s['x']}px;height:{s['x']}px;margin:0 0 0 {GAP - f['gap']}px;padding:0;border:0;"
                           f"border-radius:50%;background:{v['ctl']};color:{v['sub']};cursor:pointer;{reset}"),
        (f"{R0} {f['x']}:hover", f"background:{v['hi']};color:{v['text']}"),
        (f"{R0} {T}", f"flex:none;position:relative;width:{sw_w}px;height:{sw_h}px;margin:0;padding:0;border:0;border-radius:{sw_h // 2}px;"
                      f"background:{v['off']};cursor:pointer;transition:background .18s;{reset}" + (';appearance:none;-webkit-appearance:none' if kind == 'checkbox' else '')),
        (f"{R0} {T}::after", f"content:\"\";position:absolute;top:{pad}px;left:{pad}px;width:{k}px;height:{k}px;border-radius:50%;background:#fff;"
                             f"box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .18s cubic-bezier(.3,.7,.3,1)"),
        (f"{R0} {T}{on}", f"background:{v['on']};box-shadow:0 0 12px -2px color-mix(in srgb,{v['on']} 70%,transparent)"),
        (f"{R0} {T}{on}::after", f"transform:translateX({travel}px)"),
        (f"{R0} {f['mode']}:focus-visible,{R0} {f['x']}:focus-visible,{R0} {T}:focus-visible", f"outline:2px solid {v['on']};outline-offset:2px"),
    ]
    return out

# Panels in the page meet the site's own button rules (Reddit gives buttons a fixed height and
# bottom-aligned content). One reset for every button in the panel, at #id specificity so it beats a
# site's tag and class rules but not the panel's own class rules (which keep their sizes).
def page_reset(f):
    return [(f"{f['root']} button", "display:inline-block;height:auto;min-height:0;align-items:center;line-height:inherit;vertical-align:middle")] if f['page'] else []

def css(f):
    imp = lambda decl: ';'.join(d + ('!important' if f['page'] and d and not d.endswith('!important') else '') for d in decl.split(';'))
    fmt = lambda sel, decl: f'{sel}{{{imp(decl)}}}'
    lines = [f'{sel}{{{decl}}}' for sel, decl in page_reset(f)] + [fmt(*r) for r in rules(f, 'phone' if f['phone'] == 'always' else 'desktop')]
    ph = f['phone']
    if ph and ph != 'always':
        phone = [r for r in rules(f, 'phone') if f['x'] in r[0].split(':')[0].split(',')[0] or f['toggle'][1] in r[0]]
        if ph.startswith('@media'): lines.append(ph + '{' + ''.join(fmt(*r) for r in phone) + '}')
        else: lines += [fmt(', '.join(ph + ' ' + part.strip() for part in sel.split(',')), decl) for sel, decl in phone]
    return lines

START, END = 'glassware:frame start', 'glassware:frame end'
def block(p, f, indent):
    lines = css(f)
    if f['css'] == 'template':
        return f'/* {START}: shared controls, stamped by tools/frame.py; edit them there */\n' + '\n'.join(lines) + f'\n/* {END} */'
    body = '\n'.join(f"{indent}'{l}' +" for l in lines)
    return f'{indent}// {START}: shared controls, stamped by tools/frame.py; edit them there\n{body}\n{indent}// {END}'

ICON = """function gwCloseIcon() {   // glassware:icon (the close button's ×, stamped by tools/frame.py)
{i}    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
{i}    for (const [k, v] of [['viewBox', '0 0 24 24'], ['width', '13'], ['height', '13'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2.2'], ['stroke-linecap', 'round'], ['aria-hidden', 'true']]) s.setAttribute(k, v);
{i}    for (const d of ['M6 6l12 12', 'M18 6 6 18']) { const q = document.createElementNS(NS, 'path'); q.setAttribute('d', d); s.append(q); }
{i}    return s;
{i}}   // glassware:icon end"""

SHEET = """function gwSheetGestures(sheet, grip, close, wall) {   // glassware:sheet (a phone sheet's touch handling, stamped by tools/frame.py)
{i}    // Touches inside the sheet stay inside: none reach the page behind (wall: where they stop, the shadow
{i}    // host when there is one, so the panel's own listeners still hear them). Pull the handle or the
{i}    // header (grip: a selector, or a test of the touched element) down and the sheet follows the finger; let go past 90px, or flick, and
{i}    // it closes; any shorter and it springs back. Buttons and switches in the header still just tap.
{i}    for (const t of ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'click']) (wall || sheet).addEventListener(t, e => e.stopPropagation());
{i}    let y0 = null, t0 = 0, dy = 0;
{i}    const isGrip = typeof grip === 'function' ? grip : t => !!t.closest(grip);
{i}    sheet.addEventListener('touchstart', e => {
{i}        const t = e.target;
{i}        if (e.touches.length !== 1 || !t.closest || !isGrip(t) || t.closest('button,input,select,textarea,a,label,[role="tab"],[role="switch"]')) return;
{i}        y0 = e.touches[0].clientY; t0 = Date.now(); dy = 0; sheet.style.transition = 'none';
{i}    }, { passive: true });
{i}    sheet.addEventListener('touchmove', e => {
{i}        if (y0 === null) return;
{i}        dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = dy ? 'translateY(' + dy + 'px)' : '';
{i}        if (dy > 4 && e.cancelable) e.preventDefault();   // the page mustn't scroll or pull-to-refresh underneath
{i}    }, { passive: false });
{i}    const end = () => {
{i}        if (y0 === null) return;
{i}        const flick = dy > 30 && dy / Math.max(1, Date.now() - t0) > 0.6; y0 = null;
{i}        sheet.style.transition = 'transform .2s ease';
{i}        if (dy > 90 || flick) { sheet.style.transform = 'translateY(100%)'; setTimeout(() => { close(); sheet.style.transform = ''; sheet.style.transition = ''; }, 180); }
{i}        else sheet.style.transform = '';
{i}    };
{i}    sheet.addEventListener('touchend', end); sheet.addEventListener('touchcancel', end);
{i}}   // glassware:sheet end"""

ADDON = """function gwAddon(name, parts, pageParts) {   // glassware:addon (lets an add-on such as Aero Bubble restyle this script, stamped by tools/frame.py)
{i}    // Nothing happens until an add-on is installed: the script lists itself on <html data-gw-scripts> and watches one
{i}    // attribute. While an add-on is on (<html data-gw-addon>, and this script not in data-gw-skip), its sheet
{i}    // (<style id="gw-addon-sheet">) is copied into every root this script registers (its shadow roots), and the parts it
{i}    // names are tagged data-gw="<part>": `parts` inside those roots, `pageParts` in the page (checked once a second).
{i}    // Turned off, the copies and the tags go at once. Colours the script reports go on <html data-gw-art-<name>>.
{i}    const roots = [], tagged = new Set(), FILTER = ['class', 'aria-checked', 'aria-selected', 'aria-pressed', 'hidden'];
{i}    let de = null, mo = null, queued = false, tick = 0;
{i}    const on = () => !!de && de.hasAttribute('data-gw-addon') && !(de.getAttribute('data-gw-skip') || '').split(' ').includes(name);
{i}    const tag = () => {
{i}        queued = false;
{i}        const want = new Map(), add = (e, k) => want.set(e, (want.get(e) || []).concat(k));
{i}        if (on()) {
{i}            for (const r of roots) for (const k in parts || {}) { if (r.matches && r.matches(parts[k])) add(r, k); for (const e of r.querySelectorAll(parts[k])) add(e, k); }
{i}            for (const k in pageParts || {}) for (const e of document.querySelectorAll(pageParts[k])) add(e, k);
{i}        }
{i}        for (const e of tagged) if (!want.has(e)) { e.removeAttribute('data-gw'); tagged.delete(e); }
{i}        for (const [e, ks] of want) { const v = ks.join(' '); if (e.getAttribute('data-gw') !== v) e.setAttribute('data-gw', v); tagged.add(e); }
{i}    };
{i}    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(tag); } };
{i}    const sync = () => {
{i}        for (let i = roots.length - 1; i >= 0; i--) if (roots[i].nodeType === 1 && !roots[i].isConnected) roots.splice(i, 1);
{i}        const sheet = on() ? document.getElementById('gw-addon-sheet') : null, css = sheet ? sheet.textContent : '';
{i}        for (const r of roots) {
{i}            if (r.nodeType !== 11) continue;
{i}            let s = r.querySelector('style[data-gw-addon]');
{i}            if (!sheet) { if (s) s.remove(); continue; }
{i}            if (!s) { s = document.createElement('style'); s.setAttribute('data-gw-addon', ''); }
{i}            if (s.textContent !== css) s.textContent = css;
{i}            if (s !== r.lastElementChild) r.append(s);
{i}        }
{i}        if (sheet && !mo) { mo = new MutationObserver(queue); for (const r of roots) mo.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: FILTER }); if (pageParts) tick = setInterval(queue, 1000); }
{i}        if (!sheet && mo) { mo.disconnect(); mo = null; clearInterval(tick); }
{i}        tag();
{i}    };
{i}    // at document-start there may be no <html> yet: list the script and start watching once there is
{i}    const start = () => {
{i}        de = document.documentElement;
{i}        const listed = (de.getAttribute('data-gw-scripts') || '').split(' ').filter(Boolean);
{i}        if (!listed.includes(name)) de.setAttribute('data-gw-scripts', listed.concat(name).join(' '));
{i}        new MutationObserver(sync).observe(de, { attributes: true, attributeFilter: ['data-gw-addon', 'data-gw-skip'] });
{i}        sync();
{i}    };
{i}    if (document.documentElement) start();
{i}    else { const wait = new MutationObserver(() => { if (document.documentElement) { wait.disconnect(); start(); } }); wait.observe(document, { childList: true }); }
{i}    return {
{i}        root(r) { if (!r || roots.includes(r)) return; roots.push(r); if (mo) mo.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: FILTER }); if (de) sync(); },
{i}        art(cols) {
{i}            const v = (cols || []).filter(c => c && c.length >= 3).map(c => c.slice(0, 3).map(n => Math.round(n)).join(',')).join(' '), k = 'data-gw-art-' + name;
{i}            if (!de) return;
{i}            if (!v) de.removeAttribute(k); else if (de.getAttribute(k) !== v) de.setAttribute(k, v);
{i}        },
{i}    };
{i}}   // glassware:addon end"""

def stamp(src, p):
    f = FRAMES[p]
    m = re.search(r'([ \t]*)(?:/\*|//) ' + re.escape(START) + r'.*?' + re.escape(END) + r'(?: \*/)?', src, re.S)
    if not m: raise SystemExit(f'{p}: no "{START}" marker; put one where the shared controls belong')
    src = src[:m.start()] + (m.group(1) if f['css'] == 'template' else '') + block(p, f, m.group(1)) + src[m.end():]
    m = re.search(r'([ \t]*)function gwCloseIcon\(\) \{   // glassware:icon.*?// glassware:icon end', src, re.S)
    if not m: raise SystemExit(f'{p}: no gwCloseIcon() block')
    src = src[:m.start()] + m.group(1) + ICON.replace('{i}', m.group(1)) + src[m.end():]
    # phone sheets (scripts that run on phones, and the kit) carry the shared touch handling too
    m = re.search(r'([ \t]*)function gwSheetGestures\(sheet, grip, close, wall\) \{   // glassware:sheet.*?// glassware:sheet end', src, re.S)
    if m: src = src[:m.start()] + m.group(1) + SHEET.replace('{i}', m.group(1)) + src[m.end():]
    # every script lets add-ons in (CLAUDE.md: Add-ons): the hook is required, and stamped like the rest
    m = re.search(r'([ \t]*)function gwAddon\(name, parts, pageParts\) \{   // glassware:addon.*?// glassware:addon end', src, re.S)
    if not m: raise SystemExit(f'{p}: no gwAddon() block; every script carries the add-on hook')
    src = src[:m.start()] + m.group(1) + ADDON.replace('{i}', m.group(1)) + src[m.end():]
    return src

# Selectors only the stamped block may style (so a copy can't drift outside it).
def owned(f):
    return [f['mode'], f['knob'], f['x'] + '{', f['x'] + ':hover', f['toggle'][1] + '{', f['toggle'][1] + '::after', f['toggle'][1] + ':checked', f['toggle'][1] + '[aria-checked']

def outside(src, f):
    """Rules outside the stamped block that style the shared controls."""
    body = re.sub(r'(?:/\*|//) ' + re.escape(START) + r'.*?' + re.escape(END), '', src, flags=re.S)
    css_bits = re.findall(r'`[^`]*`', body, re.S) + re.findall(r"'[^'\n]*\{[^'\n]*'", body)
    hits = []
    for bit in css_bits:
        for sel in owned(f):
            for m in re.finditer(re.escape(sel), bit):
                ctx = bit[max(0, m.start() - 60): m.end() + 40]
                if '{' in bit[m.start():m.start() + 80]: hits.append(ctx.replace('\n', ' ')[:110])
    return hits

if __name__ == '__main__':
    bad = 0
    for p in FRAMES:
        path = f'{R}/tools/kit/template.js' if p == 'tools/kit/template' else f"{R}/{p}/{p.split('/')[1]}.user.js"
        src = open(path, encoding='utf-8').read(); new = stamp(src, p)
        if '--check' in sys.argv:
            if new != src: print(f'✗ {p}: the stamped frame differs from tools/frame.py (run python3 tools/frame.py)'); bad += 1
            for h in outside(src, FRAMES[p]): print(f'✗ {p}: styles a shared control outside the frame: …{h}…'); bad += 1
        elif new != src: open(path, 'w', encoding='utf-8').write(new); print('stamped', p)
        else: print('unchanged', p)
    sys.exit(1 if bad else 0)
