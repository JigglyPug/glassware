"""Check every panel for small visual glitches at common screen sizes.

    python3 tools/tests/audit.py            # every script
    python3 tools/tests/audit.py prism      # just one (folder name)

Opens each panel the same way tools/screens.py does, then on every tab and every fold-out
picker looks for text that spills out of its box or is cut short, things clipped by their
container or pushed off screen, sideways scrolling and overlapping controls. Desktop scripts
are checked at laptop and desktop sizes; scripts that run on phones (RUNS in readmes.py) are
also checked at small and large phone sizes. Prints one line per problem; no output under a
script means it's clean. It also checks the glass recipe (blur 28px, saturate 170%, light glass
at 84%, dark at 80%), flags text fainter than 3:1 (SVG chart text too) and marks, dashed lines and
outlines under 1.8:1 against what's behind them ("hard to see"), and taps a chart bar to check the
selected state, flags groups that don't fill their row ("bunched group": three or more like items leaving
18% or more of the row empty on one side) and grids whose last column hugs its left edge ("lopsided columns"),
flags settings rows stacked with no space between them ("rows touching"),
proving all three on tools/tests/fixtures/rows.user.js first, and flags button text that isn't centered (the site CSS gives buttons a fixed
height with bottom-aligned content, as Reddit does). What a script draws outside its panel (SURFACES below: Hourglass's block screen
and late-night nudge, Looking-Glass's badge menu, Etch's alerts) gets the same checks. Every size runs in dark
on a plain page and with the global CSS big sites ship ("with site CSS"), which panels outside a
shadow root inherit, in both themes. The site CSS also colors labels, paragraphs and headings in the
opposite theme's colors (a dark site under a light panel), and switches are checked for a centered knob. "text cut with …" is usually on purpose (long names), so check those
by eye. Phone scripts are also read for bottom sheets sized in plain vh: on phones vh ignores the
address and tool bars, so the sheet's top slides under them; they need a dvh size as well.
Phone sizes render in Roboto, Android's font (install it into ~/.fonts first), because
text that fits in the desktop fonts can still spill out on a phone.
"""
import json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = os.path.dirname(HERE)   # HERE is the tools folder
sys.path[:0] = [HERE] + [os.path.join(HERE, d) for d in ('lib', 'build', 'tests')]
from screens import JOBS, CLOCK
src = open(f'{HERE}/build/readmes.py', encoding='utf-8').read(); ns = {'__file__': f'{HERE}/build/readmes.py'}
exec(src[:src.index('\nACCENT = {')], ns); RUNS = ns['RUNS']

DESKTOP = [(1280, 720), (1366, 768), (1920, 1080)]
PHONE = [(360, 640), (390, 700), (412, 839)]   # short heights stand in for the address and tool bars

# Phones render system fonts as Roboto; point the test browser's fonts at it for phone sizes.
FONTS = os.path.join(tempfile.gettempdir(), 'glassware-phone-fonts.conf')
open(FONTS, 'w').write('<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig>'
    '<include ignore_missing="yes">/etc/fonts/fonts.conf</include><dir>~/.fonts</dir>'
    + ''.join(f'<alias binding="strong"><family>{f}</family><prefer><family>Roboto</family></prefer></alias>'
              for f in ['sans-serif', 'system-ui', 'Segoe UI', 'Segoe UI Variable', 'Inter', '-apple-system', 'Helvetica Neue', 'Arial'])
    + '</fontconfig>')
if 'Roboto' not in subprocess.run(['fc-list'], capture_output=True, text=True).stdout:
    print('note: Roboto is not installed, so phone sizes use the desktop font')

# Things a script draws outside its panel, checked the same way: (label, url, menu command, flags).
from screens import NUDGE
LG_MENU = ("(async()=>{const b=__all().find(e=>e.classList&&e.classList.contains('b')&&e.tagName==='BUTTON');"
           "b.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,composed:true}));await new Promise(r=>setTimeout(r,200));"
           "if(!__all().some(e=>e.classList&&e.classList.contains('menu')))b.click();await new Promise(r=>setTimeout(r,500));})()")
MFD_FLY = "(async()=>{const b=document.getElementById('mfd-lava');b.dispatchEvent(new MouseEvent('mouseenter'));await new Promise(r=>setTimeout(r,1500));})()"
SURFACES = {
    'desktop/hourglass': [('block screen', 'https://www.youtube.com/', 'none', ['--seed', f'{HERE}/seeds/hourglass.json', '--clock', '2026-11-03T11:48:00-05:00']),
                          ('late-night nudge', 'https://www.youtube.com/', 'Open', ['--seed', f'{HERE}/seeds/hourglass.json', '--clock', '2026-11-03T23:40:00-05:00', '--eval', NUDGE])],
    # Etch's alert by its button (captions that came back while the chat page was reloading) and in the corner of the Claude tab
    'desktop/etch': [('alert by the button', 'https://discord.com/channels/@me', 'none', ['--seed', f'{HERE}/seeds/etch-late.json', '--wait', '1500']),
                     ('alert in the Claude tab', 'https://claude.ai/new#etch-tab=abc123', 'none', ['--seed', f'{HERE}/seeds/etch-claude-alert.json', '--wait', '1500'])],
    'desktop/looking-glass': [('badge menu', 'https://example.com/', 'none', ['--video', '--wait', '2500', '--eval', LG_MENU])],
    # the favorites that drip out of the lava button, and the popup for reminders that came due while Discord was closed
    'desktop/molten-for-discord': [('favorites flyout', 'https://discord.com/channels/@me', 'none', ['--seed', f'{HERE}/seeds/molten-for-discord.json', '--eval', MFD_FLY]),
                                   ('missed reminders', 'https://discord.com/channels/@me', 'none', ['--seed', f'{HERE}/seeds/molten-for-discord-reminders.json', '--wait', '6500'])],
}

# --aero: every panel with Aero Bubble running beside it (CLAUDE.md: Add-ons). Every rule still holds except the glass
# recipe, the one thing the look exception lets an add-on change, so only "glass off recipe" is left out then.
AERO = '--aero' in sys.argv
def script_for(p):
    slug = p.split('/')[1]; path = f'{R}/{p}/{slug}.user.js'
    if not AERO or slug == 'aero-bubble': return path
    a = open(f'{R}/desktop/aero-bubble/aero-bubble.user.js', encoding='utf-8').read()
    head = a[:a.index('// ==/UserScript==') + len('// ==/UserScript==')]
    # the audited script first, so its menu commands come first ("Open" would otherwise find "Open Aero Bubble")
    body = ''.join(open(q, encoding='utf-8').read().split('// ==/UserScript==', 1)[1] for q in (path, f'{R}/desktop/aero-bubble/aero-bubble.user.js'))
    import tempfile; f = tempfile.mktemp(suffix='.user.js'); open(f, 'w', encoding='utf-8').write(head + body); return f

def surface(p, label, url, cmd, flags, w, h, phone, theme):
    slug = p.split('/')[1]
    args = ['node', f'{HERE}/lib/shot.js', script_for(p), url, '/dev/null', '--cmd', cmd, '--audit', '--vw', str(w), '--vh', str(h), '--theme', theme] + (['--mobile'] if phone else []) + flags
    if '--clock' not in flags: args += ['--clock', CLOCK]
    r = subprocess.run(args, capture_output=True, text=True, timeout=180, env=dict(os.environ, FONTCONFIG_FILE=FONTS) if phone else None)
    line = next((l for l in r.stdout.splitlines() if l.startswith('AUDIT ')), None)
    if line is None: return [f'{label} | could not run: {(r.stderr or r.stdout)[-300:]}']
    return [i.replace('main |', label + ' |', 1) for i in json.loads(line[6:])]

def audit(p, w, h, phone, hostile=False, theme='dark'):
    url, cmd, extra, tabs = JOBS[p]; slug = p.split('/')[1]
    extra = [x for x in extra if x != '--mobile']
    args = ['node', f'{HERE}/lib/shot.js', script_for(p), url, '/dev/null', '--cmd', cmd, '--audit', '--clock', CLOCK,
            '--vw', str(w), '--vh', str(h), '--theme', theme] + (['--mobile'] if phone else []) + (['--hostile'] if hostile else []) + extra + (['--tabs', ','.join(tabs)] if tabs else [])
    r = subprocess.run(args, capture_output=True, text=True, timeout=180, env=dict(os.environ, FONTCONFIG_FILE=FONTS) if phone else None)
    line = next((l for l in r.stdout.splitlines() if l.startswith('AUDIT ')), None)
    if line is None: return [f'could not run: {(r.stderr or r.stdout)[-300:]}']
    return json.loads(line[6:])

def selftest():
    """The fill-the-row checks prove themselves on tools/tests/fixtures/rows.user.js: its bunched day picker and
    lopsided stat columns and its touching settings rows must be flagged, and the same rows done right must not be."""
    out = []
    def run(q):
        r = subprocess.run(['node', f'{HERE}/lib/shot.js', f'{HERE}/tests/fixtures/rows.user.js', 'https://example.com/' + q, '/dev/null', '--cmd', 'none', '--audit', '--vw', '390', '--vh', '700', '--mobile'], capture_output=True, text=True, timeout=180)
        line = next((l for l in r.stdout.splitlines() if l.startswith('AUDIT ')), None)
        return json.loads(line[6:]) if line else None
    bad, good = run(''), run('?good')
    if bad is None or good is None: return ['self-test could not run']
    for kind in ('bunched group', 'lopsided columns', 'rows touching'):
        if not any(f'| {kind} |' in i for i in bad): out.append(f'self-test: the bunched sample was not flagged for "{kind}"')
        if any(f'| {kind} |' in i for i in good): out.append(f'self-test: the good sample was flagged for "{kind}"')
    return out

if __name__ == '__main__':
    only = [x for x in sys.argv[1:] if not x.startswith('--')]
    st = selftest()
    print('== selftest: ' + ('the row checks catch the bad samples' if not st else '; '.join(st)))
    if st: sys.exit(1)
    for p in JOBS:
        if only and p.split('/')[1] not in only: continue
        sizes = ([] if RUNS[p] == 'phone' else [(w, h, False) for w, h in DESKTOP]) + ([(w, h, True) for w, h in PHONE] if RUNS[p] != 'desktop' else [])
        found = {}
        from concurrent.futures import ThreadPoolExecutor
        # both themes, each on a plain page and with site CSS (whose text colors come from the opposite
        # theme, like Reddit in dark mode on a phone set to light)
        runs = [(w, h, phone, hostile, 'dark') for w, h, phone in sizes for hostile in (False, True)] + [(w, h, phone, hostile, 'light') for w, h, phone in sizes for hostile in (False, True)]
        with ThreadPoolExecutor(4) as ex:
            for (w, h, phone, hostile, theme), res in zip(runs, ex.map(lambda a: audit(p, *a), runs)):
                for issue in res:
                    if AERO and '| glass off recipe |' in issue: continue
                    found.setdefault(issue, []).append(f'{w}x{h}' + (' with site CSS' if hostile else '') + (' light' if theme == 'light' else ''))
            # the block screen, nudge, badge menu...: one desktop and one phone size, both themes
            sruns = [(sf, w, h, phone, theme) for sf in SURFACES.get(p, []) for w, h, phone in sizes[:1] + sizes[-1:] for theme in ('dark', 'light')]
            for (sf, w, h, phone, theme), res in zip(sruns, ex.map(lambda a: surface(p, *a[0], *a[1:]), sruns)):
                for issue in res:
                    if AERO and '| glass off recipe |' in issue: continue
                    found.setdefault(issue, []).append(f'{w}x{h}' + (' light' if theme == 'light' else ''))
        if RUNS[p] != 'desktop':
            import re
            code = open(f'{R}/{p}/{p.split("/")[1]}.user.js', encoding='utf-8').read()
            for m in re.finditer(r'max-height:\s*(\d+)vh', code):
                if 'dvh' not in code[m.end():m.end() + 40]: found.setdefault(f'phone | sheet sized in vh without dvh | {m.group(0)}', []).append('code')
        print(f'== {p}{" with Aero Bubble" if AERO else ""}: {"clean" if not found else str(len(found)) + " issue(s)"}')
        for issue, at in found.items(): print(f'   {issue}   [{", ".join(at)}]')
