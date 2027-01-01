#!/usr/bin/env python3
"""Keeps Aero Bubble in step with what tools/aero/build.py rendered.

    python3 tools/aero/stamp.py          # write them in
    python3 tools/aero/stamp.py --check  # exit 1 if the script is out of step (tools/check.py runs this)

It writes three things into desktop/aero-bubble/aero-bubble.user.js:
  - one `// @resource` header line per picture in assets/aero/ (Tampermonkey downloads them once, at install and
    on update; ?v= is a fingerprint of the file, so a re-rendered picture is fetched again)
  - the scenes' scales and sizes from assets/aero/scenes.json, between `aero:scenes start` / `end`
  - the compositor from tools/aero/compose.js, between `aero:compose start` / `end`
"""
import hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(HERE))
SCRIPT = f'{R}/desktop/aero-bubble/aero-bubble.user.js'
RAW = 'https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero'

def wanted(src):
    meta = json.load(open(f'{R}/assets/aero/scenes.json'))
    files = [f'scenes/{n}-{k}.webp' for n in sorted(meta) for k in ('e', 'd')]
    files += [f'sprites/{f}' for f in sorted(os.listdir(f'{R}/assets/aero/sprites')) if f.endswith('.webp')]
    width = max(len(f.split('/')[-1][:-5]) for f in files) + 1
    lines = []
    for f in files:
        fp = hashlib.sha1(open(f'{R}/assets/aero/{f}', 'rb').read()).hexdigest()[:8]
        name = f.split('/')[-1][:-5]
        lines.append(f'// @resource     {name.ljust(width)}{RAW}/{f}?v={fp}')
    header = '\n'.join(lines)
    # the header: every @resource line goes right after the last @grant, in one block
    body = re.sub(r'\n// @resource[^\n]*', '', src)
    grants = list(re.finditer(r'\n// @grant[^\n]*', body))
    if not grants: sys.exit('aero-bubble: no @grant lines to put the pictures after')
    at = grants[-1].end()
    out = body[:at] + '\n' + header + body[at:]
    scenes = {n: {'e': m['e'], 'd': m['d'], 'w': m['w'], 'h': m['h']} for n, m in sorted(meta.items())}
    block = '    const SCENES = ' + json.dumps(scenes, separators=(',', ':')) + ';'
    out = swap(out, 'aero:scenes', block)
    comp = open(f'{HERE}/compose.js').read()
    m = re.search(r'// aero:compose start\n(.*?)// aero:compose end', comp, re.S)
    code = '\n'.join(('    ' + l) if l.strip() else l for l in m.group(1).rstrip('\n').split('\n'))
    out = swap(out, 'aero:compose', code)
    return out

def swap(src, mark, body):
    a, b = f'// {mark} start', f'// {mark} end'
    i, j = src.find(a), src.find(b)
    if i < 0 or j < 0: sys.exit(f'aero-bubble: no {mark} markers')
    i = src.index('\n', i) + 1; j = src.rindex('\n', 0, j) + 1
    return src[:i] + body + '\n' + src[j:]

if __name__ == '__main__':
    src = open(SCRIPT).read(); new = wanted(src)
    if '--check' in sys.argv:
        if new != src: print('aero-bubble is out of step with assets/aero or tools/aero/compose.js: run python3 tools/aero/stamp.py'); sys.exit(1)
        print('aero-bubble matches assets/aero')
    elif new != src: open(SCRIPT, 'w').write(new); print('stamped', SCRIPT)
    else: print('already in step')
