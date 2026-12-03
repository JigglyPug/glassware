"""Check that typing in a panel's text fields is never interrupted.

    python3 tools/tests/typetest.py [script ...]

Opens every panel (or the ones named) with its demo data, goes through its tabs, clicks into every
text field it shows, types, pauses the way a person does mid-sentence, then presses Shift and a letter
(tools/tests/typetest_drive.js). A panel that redraws itself while someone types (a save after the pause,
a count that updates) throws the field away: the focus goes, and the Shift+letter lands nowhere.
Fields that only show after a click (a new folder's name) aren't reached. Prints "clean" or the problems.
"""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = os.path.dirname(HERE)
sys.path[:0] = [HERE] + [os.path.join(HERE, d) for d in ('lib', 'build', 'tests')]
from screens import JOBS, CLOCK

def check(p):
    url, cmd, extra, tabs = JOBS[p]; slug = p.split('/')[1]
    args = ['node', f'{HERE}/lib/shot.js', f'{R}/{p}/{slug}.user.js', url, '/dev/null', '--cmd', cmd, '--clock', CLOCK,
            '--drive', f'{HERE}/tests/typetest_drive.js'] + [a for a in extra if a != '--tabs']
    r = subprocess.run(args, capture_output=True, text=True, timeout=600, env=dict(os.environ, TYPING_TABS=json.dumps(tabs)))
    line = next((l for l in r.stdout.splitlines() if l.startswith('EVAL ')), None)
    if not line: raise RuntimeError((r.stderr or r.stdout).strip()[-300:])
    return json.loads(line[5:])

if __name__ == '__main__':
    names = sys.argv[1:]
    targets = [p for p in JOBS if not names or p.split('/')[1] in names]
    from par import ptry
    bad = 0
    for p, v in zip(targets, ptry([lambda p=p: check(p) for p in targets])):
        if isinstance(v, Exception): print(f'== {p}: could not run: {v}'); bad += 1; continue
        n = len(v['fields'])
        print(f'== {p}: ' + (f'clean ({n} text field{"s" * (n != 1)})' if not v['problems'] else f'{len(v["problems"])} problem(s) in {n} text fields'))
        for x in v['problems']: print('   ' + x)
        bad += bool(v['problems'])
    sys.exit(1 if bad else 0)
