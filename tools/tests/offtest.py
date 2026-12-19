"""Switching a Molten script off leaves nothing behind (CLAUDE.md: Enhanced lava, Never breaks the page).

    python3 tools/tests/offtest.py [script...]

Opens each Molten script on a made-up page of its site with Enhanced lava on and its picture or video centred: a song on
YouTube Music's open player page, a video on a YouTube watch page, a post's picture on Reddit (desktop and phone) and a
picture in a Discord chat. Then tools/tests/offtest.js flips the switches the way people do: the script's master switch
off and back on, and the lava's own switch off where the script has one. It fails if, with the script off, any lava
layer or the wax still shows, if a layer is left in the page's flow (without its styles it takes up room and pushes the
page down) or the media moved, if turning the script back on doesn't bring the lava back, or if, with the lava off, the
wax or the blobs keep drawing. YouTube Music's lava switch keeps its art, still and blurred, on purpose.

Prints "== switching off: clean" or what wasn't; exits 1 then.
"""
import json, subprocess, sys, tempfile
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent
R = HERE.parent
sys.path.insert(0, str(HERE / 'lib'))
from par import pmap

DRIVE = (HERE / 'tests/offtest.js').read_text()
POST = 'https://www.reddit.com/r/example/comments/abc123/a_made_up_post/'
TMP = Path(tempfile.mkdtemp())
# Enhanced lava on, in each script's own storage (Molten for Discord's demo data too, which its stand-in page needs)
(TMP / 'reddit.json').write_text(json.dumps({'lava': {'v': 2, 'profile': 'user', 'shared': {'enhancedLava': True}}}))
_d = json.loads((HERE / 'seeds/molten-for-discord.json').read_text()); _d['settings'] = dict(_d.get('settings') or {}, enhancedLava=True)
(TMP / 'discord.json').write_text(json.dumps(_d))
WAX = str(HERE / 'seeds/molten-wax.json')
CASES = [
    ('desktop/molten-tools', 'https://music.youtube.com/watch?v=x', ['--seed', WAX]),
    ('desktop/molten-tools', 'https://www.youtube.com/watch?v=x', ['--seed', WAX]),
    ('desktop/molten-for-reddit', POST, ['--seed', str(TMP / 'reddit.json')]),
    ('mobile/molten-for-reddit-mobile', POST, ['--mobile', '--seed', str(TMP / 'reddit.json')]),
    ('desktop/molten-for-discord', 'https://discord.com/channels/1/2', ['--seed', str(TMP / 'discord.json')]),
]

def run(case):
    p, url, extra = case
    src = R / p / (p.split('/')[1] + '.user.js')
    r = subprocess.run(['node', str(HERE / 'lib/shot.js'), str(src), url, '/dev/null', '--cmd', 'none', '--init', str(HERE / 'tests/fixtures/offpage.js'), *extra, '--eval', DRIVE, '--print'],
                       capture_output=True, text=True, timeout=600)
    line = next((l for l in r.stdout.splitlines() if l.startswith('EVAL ')), None)
    if line is None: return case, None, ((r.stderr or r.stdout).strip().splitlines() or ['no output'])[-1]
    return case, json.loads(line[5:]), ''

moved = lambda a, b: max(abs(a[0] - b[0]), abs(a[1] - b[1])) > 1

def problems(case, g, err):
    p, url, _ = case
    where = f'{p.split("/")[1]} ({url.split("/")[2]})'
    if g is None: return [f'{where}: the test page gave nothing back: {err}']
    if g.get('error'): return [f'{where}: {g["error"]}']
    bad = []
    if not g.get('ready'): bad.append(f'{where}: the lava never centred on the media, so there was nothing to switch off')
    if not g['on']['wax']: bad.append(f'{where}: Enhanced lava never started (the test needs it on to see that it stops)')
    off = g['off']
    if off['layers']: bad.append(f'{where}, script off: still showing: ' + ', '.join(off['layers']))
    if off['wax']: bad.append(f'{where}, script off: the wax is still drawing')
    if moved(off['at'], g['on']['at']): bad.append(f'{where}, script off: the media moved from {g["on"]["at"]} to {off["at"]}')
    if not g.get('backOn'): bad.append(f'{where}, script back on: the lava didn\'t come back')
    elif not g['on2']['wax']: bad.append(f'{where}, script back on: Enhanced lava didn\'t come back')
    for k, v in (('script on', g['on']), ('script back on', g['on2'])):
        flow = [x for x in v['layers'] if '(in the page' in x]
        if flow: bad.append(f'{where}, {k}: a lava layer sits in the page\'s flow: ' + ', '.join(flow))
    lo = g.get('lavaOff')
    if lo:
        if lo['wax']: bad.append(f'{where}, lava off: the wax is still drawing')
        blobs = [x for x in lo['layers'] if 'blobs' in x]
        keep = ('lava-centre',) if 'music.youtube' in url else ()
        art = [x for x in lo['layers'] if 'blobs' not in x and not any(k in x for k in keep)]
        if blobs or art: bad.append(f'{where}, lava off: still showing: ' + ', '.join(blobs + art))
        if moved(lo['at'], g['on']['at']): bad.append(f'{where}, lava off: the media moved from {g["on"]["at"]} to {lo["at"]}')
    return bad

if __name__ == '__main__':
    only = sys.argv[1:]
    cases = [c for c in CASES if not only or c[0].split('/')[1] in only]
    # two at a time: every case draws the wax in software (no GPU here), and five at once starve each other for seconds
    bad = [b for c, got, err in pmap(run, cases, jobs=2) for b in problems(c, got, err)]
    for b in bad: print('switching off: ' + b)
    print('== switching off: ' + ('clean' if not bad else f'{len(bad)} problem(s)'))
    sys.exit(1 if bad else 0)
