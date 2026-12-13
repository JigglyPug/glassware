"""The lava lines up with the media it comes from (CLAUDE.md: Enhanced lava, One motion).

    python3 tools/tests/edgetest.py [script...]

Opens each Molten script on a made-up page of its site with a picture or video left of the window's centre: a post's
picture and video on Reddit (desktop and phone), a picture and a video in a Discord chat, a playing video on a YouTube
watch page, and the album art on YouTube Music's open player page (fixed inside a box that's moved down, like the real
one). The source has a colour on each edge (red left, blue right, orange top, teal bottom, yellow inside), and
tools/tests/edgetest.js reads the lava's canvas back: yellow must sit right behind the media, each edge's colour must
be pulled out on its own side (from inside the 2px white frame the picture has, like some album covers), pulse and
tilt must pivot on the media's centre, and the drift is left out, so the copy's centre stays on the media's while it
plays. Reddit also scrolls, and
the frame has to follow. Video sources have black bars baked in, which the lava leaves out.

Prints "== lava lined up: clean" or what didn't line up; exits 1 then.
"""
import json, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent
R = HERE.parent
sys.path.insert(0, str(HERE / 'lib'))
from par import pmap

DRIVE = (HERE / 'tests/edgetest.js').read_text()
POST = 'https://www.reddit.com/r/example/comments/abc123/a_made_up_post/'
CASES = [
    ('desktop/molten-for-reddit', POST, []),
    ('mobile/molten-for-reddit-mobile', POST, ['--mobile']),
    ('desktop/molten-for-discord', 'https://discord.com/channels/1/2', ['--seed', str(HERE / 'seeds/molten-for-discord.json')]),
    ('desktop/molten-tools', 'https://www.youtube.com/watch?v=x', []),
    ('desktop/molten-tools', 'https://music.youtube.com/', []),
]
WANT = {'centre': 'yellow', 'above': 'orange', 'below': 'teal', 'left': 'red', 'right': 'blue'}

def run(case):
    p, url, extra = case
    src = R / p / (p.split('/')[1] + '.user.js')
    r = subprocess.run(['node', str(HERE / 'lib/shot.js'), str(src), url, '/dev/null', '--cmd', 'none', *extra, '--eval', DRIVE, '--print'],
                       capture_output=True, text=True, timeout=600)
    line = next((l for l in r.stdout.splitlines() if l.startswith('EVAL ')), None)
    if line is None: return case, None, ((r.stderr or r.stdout).strip().splitlines() or ['no output'])[-1]
    return case, json.loads(line[5:]), ''

def problems(case, got, err):
    p, url, _ = case
    where = f'{p.split("/")[1]} ({url.split("/")[2]})'
    if got is None: return [f'{where}: the test page gave nothing back: {err}']
    bad = []
    for part, v in got.items():
        if v is None: continue
        if isinstance(v, str): bad.append(f'{where}, {part}: {v}'); continue
        wrong = [f'{k} showed {v[k]}' for k, c in WANT.items() if v.get(k) != c]
        if wrong: bad.append(f'{where}, {part}: ' + '; '.join(wrong) + ' (the lava isn\'t lined up with the media)')
        if any(abs(d) > 2 for d in v.get('pivotOff', [0, 0])): bad.append(f'{where}, {part}: the motion pivots {v["pivotOff"]} px off the media\'s centre')
        mo = v.get('motion')
        if mo is None and part != 'scrolled': bad.append(f'{where}, {part}: the motion wasn\'t measured')
        elif mo and (mo['drift'] or mo['px'] > 3): bad.append(f'{where}, {part}: the motion carries the copy {mo["px"]} px off the media (drift {"on" if mo["drift"] else "off"}); it should stay centred on it')
    return bad

if __name__ == '__main__':
    only = sys.argv[1:]
    cases = [c for c in CASES if not only or c[0].split('/')[1] in only]
    bad = [b for c, got, err in pmap(run, cases) for b in problems(c, got, err)]
    for b in bad: print('lava lined up: ' + b)
    print('== lava lined up: ' + ('clean' if not bad else f'{len(bad)} problem(s)'))
    sys.exit(1 if bad else 0)
