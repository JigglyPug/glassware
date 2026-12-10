"""The lava, written once and stamped into every script that draws it: the motion (tools/lava/core.js: the random
keyframes, rerolls and the paths Enhanced lava's wax follows) and Enhanced lava's renderer (tools/lava/lava.js).

    python3 tools/lava.py           # stamp tools/lava/core.js and tools/lava/lava.js into every script in LAVA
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
# (marker, source, what it is): each goes between "// <marker> start" and "// <marker> end"
STAMPS = [('glassware:lavacore', 'tools/lava/core.js', "The lava's motion"), ('glassware:lava', 'tools/lava/lava.js', 'Enhanced lava')]

def block(indent, mark, src, what):
    lines = [l[2:] if l.startswith('  ') else l for l in (R / src).read_text(encoding='utf-8').rstrip('\n').split('\n')]   # the source is indented 2
    body = '\n'.join((indent + l) if l.strip() else '' for l in lines)
    return (f'{indent}// {mark} start: {what}, stamped by tools/lava.py from {src}; edit it there\n'
            + body + f'\n{indent}// {mark} end')

def stamp(src, p):
    for mark, file, what in STAMPS:
        m = re.search(r'([ \t]*)// ' + re.escape(mark) + r' start.*?// ' + re.escape(mark) + r' end', src, re.S)
        if not m: raise SystemExit(f'{p}: no "{mark} start" marker; put one where {file} belongs')
        src = src[:m.start()] + block(LAVA[p], mark, file, what) + src[m.end():]
    return src

def path(p): return R / p / (p.split('/')[1] + '.user.js')

if __name__ == '__main__':
    bad = 0
    for p in LAVA:
        src = path(p).read_text(encoding='utf-8'); new = stamp(src, p)
        if '--check' in sys.argv:
            if new != src: print(f'✗ {p}: a stamped copy of tools/lava/core.js or lava.js was edited by hand (run python3 tools/lava.py)'); bad += 1
        elif new != src: path(p).write_text(new, encoding='utf-8'); print('stamped', p)
        else: print('unchanged', p)
    sys.exit(1 if bad else 0)
