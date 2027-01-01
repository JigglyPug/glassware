"""Every script lets add-ons in, and an add-on leaves nothing behind (CLAUDE.md: Add-ons).

    python3 tools/tests/hooktest.py [script...]

Opens each script's panel on its stand-in page (the screenshot jobs in tools/screens.py) and plays a made-up add-on
against it with tools/tests/hooktest.js. It fails if the script doesn't list itself on <html data-gw-scripts>, if
anything is tagged or copied before an add-on turns on, if the add-on's sheet doesn't reach the panel (closed shadow
roots included), if the panel or its switches and close button aren't tagged, if a change to the sheet doesn't reach
it, if skipping the script doesn't undo it, or if anything is left once the add-on turns off.

Prints "== add-on hook: clean" or what wasn't; exits 1 then.
"""
import json, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent
R = HERE.parent
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE / 'lib'))
from screens import JOBS
from par import pmap

DRIVE = (HERE / 'tests/hooktest.js').read_text()
# the parts every panel has (a script whose panel has tabs has those too: checked when it lists any)
MUST = ('panel', 'close', 'mode')

def run(p):
    url, cmd, extra, tabs = JOBS[p]
    slug = p.split('/')[1]; src = R / p / f'{slug}.user.js'
    drive = f"window.__hookSlug = {json.dumps(slug)};\n" + DRIVE
    # Aero Bubble is an add-on itself: its own panel is tested with it switched off, like any other script's
    if slug == 'aero-bubble':
        import tempfile; f = tempfile.mktemp(suffix='.json'); json.dump({'settings': {'enabled': False}}, open(f, 'w')); extra = [*extra, '--seed', f]
    r = subprocess.run(['node', str(HERE / 'lib/shot.js'), str(src), url, '/dev/null', '--cmd', cmd, *extra, '--eval', drive, '--print'],
                       capture_output=True, text=True, timeout=300)
    line = next((l for l in r.stdout.splitlines() if l.startswith('EVAL ')), None)
    if line is None: return p, None, ((r.stderr or r.stdout).strip().splitlines() or ['no output'])[-1]
    return p, json.loads(line[5:]), ''

def problems(p, g, err):
    slug = p.split('/')[1]
    if g is None: return [f'{slug}: the test page gave nothing back: {err}']
    bad = []
    if slug not in g['listed']: bad.append(f'{slug}: not listed on <html data-gw-scripts> ({" ".join(g["listed"])})')
    if g['before']['tags'] or g['before']['copies']: bad.append(f'{slug}: tagged or copied something with no add-on installed: {g["before"]}')
    on = g['on']
    if not on['panel']: bad.append(f'{slug}: the add-on never got the panel tagged (parts found: {on["kinds"]})')
    elif on['styled'] != 'rgb(1, 2, 3)': bad.append(f'{slug}: the add-on\'s sheet didn\'t reach the panel (its outline is {on["styled"]})')
    miss = [k for k in MUST if k not in on['kinds']]
    # the tab each panel opens on: Kaleidoscope's Recommend, Etch's Captions and Hourglass's Dashboard have no switches
    if 'switch' not in on['kinds'] and slug not in ('kaleidoscope', 'kaleidoscope-mobile', 'etch', 'hourglass'): miss.append('switch')
    if miss: bad.append(f'{slug}: these parts were never tagged: {", ".join(miss)} (found {sorted(on["kinds"])})')
    if on['panel'] and g['updated'] != 'rgb(4, 5, 6)': bad.append(f'{slug}: a change to the add-on\'s sheet didn\'t reach the panel ({g["updated"]})')
    if g['skipped']['tags'] or g['skipped']['copies']: bad.append(f'{slug}: skipping the script left tags or copies: {g["skipped"]}')
    a = g['after']
    if a['tags'] or a['copies'] or a['styled'] == 'rgb(1, 2, 3)' or a['styled'] == 'rgb(4, 5, 6)': bad.append(f'{slug}: the add-on turned off but left {a}')
    return bad

if __name__ == '__main__':
    only = sys.argv[1:]
    jobs = [p for p in JOBS if not only or p.split('/')[1] in only]
    bad = [b for p, g, err in pmap(run, jobs) for b in problems(p, g, err)]
    for b in bad: print('add-on hook: ' + b)
    print('== add-on hook: ' + ('clean' if not bad else f'{len(bad)} problem(s)'))
    sys.exit(1 if bad else 0)
