"""Enhanced lava: one renderer (tools/lava/lava.js), stamped into every script that draws lava.

    python3 tools/lava.py           # stamp tools/lava/lava.js into every script in LAVA
    python3 tools/lava.py --check   # exit 1 if any script's stamped copy differs (tools/check.py runs this)

The renderer draws the wax on the GPU (WebGL2, ported from Glass Arcade's lamp) in place of a script's CSS
blobs, over its media. It's written once, in tools/lava/lava.js, and stamped into each script between the
markers `glassware:lava start` and `glassware:lava end`, indented to fit. Change it there, run this, and ship
every script it touched; never edit a stamped copy by hand (the check fails).
"""
import re, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent

# Every script that draws lava, and how far its code is indented where the renderer goes.
LAVA = {
    'desktop/molten-for-reddit': '  ',
    'mobile/molten-for-reddit-mobile': '  ',
    'desktop/molten-tools': '  ',
    'desktop/molten-for-discord': '    ',
}
START, END = 'glassware:lava start', 'glassware:lava end'
SRC = (R / 'tools/lava/lava.js').read_text(encoding='utf-8')

def block(indent):
    lines = [l[2:] if l.startswith('  ') else l for l in SRC.rstrip('\n').split('\n')]   # the source is indented 2
    body = '\n'.join((indent + l) if l.strip() else '' for l in lines)
    return (f'{indent}// {START}: Enhanced lava, stamped by tools/lava.py from tools/lava/lava.js; edit it there\n'
            + body + f'\n{indent}// {END}')

def stamp(src, p):
    m = re.search(r'([ \t]*)// ' + re.escape(START) + r'.*?// ' + re.escape(END), src, re.S)
    if not m: raise SystemExit(f'{p}: no "{START}" marker; put one where the renderer belongs')
    return src[:m.start()] + block(LAVA[p]) + src[m.end():]

def path(p): return R / p / (p.split('/')[1] + '.user.js')

if __name__ == '__main__':
    bad = 0
    for p in LAVA:
        src = path(p).read_text(encoding='utf-8'); new = stamp(src, p)
        if '--check' in sys.argv:
            if new != src: print(f'✗ {p}: the stamped lava renderer differs from tools/lava/lava.js (run python3 tools/lava.py)'); bad += 1
        elif new != src: path(p).write_text(new, encoding='utf-8'); print('stamped', p)
        else: print('unchanged', p)
    sys.exit(1 if bad else 0)
