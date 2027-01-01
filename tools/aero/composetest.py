#!/usr/bin/env python3
"""Checks that the script's compositor (aeroCompose in tools/aero/compose.js) draws what tools/aero/build.py
previews: every stored scene, recoloured with three art colours, within 3 steps of 255 on every pixel."""
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B

JS = """
const { aeroCompose } = require(process.argv[2]); const fs = require('fs');
const [w, h, se, sd] = process.argv.slice(5, 9).map(Number); const rgb = process.argv[9].split(',').map(Number);
const e = fs.readFileSync(process.argv[3]), d = fs.readFileSync(process.argv[4]);
const out = new Uint8ClampedArray(w * h * 4); const t0 = Date.now();
aeroCompose(e, d, se, sd, rgb, w, h, out);
process.stderr.write(String(Date.now() - t0));
fs.writeFileSync(process.argv[10], out);
"""

def main():
    meta = json.load(open(f'{B.OUT}/scenes.json')); worst = 0; probs = []
    tmp = tempfile.mkdtemp(); js = f'{tmp}/run.js'; open(js, 'w').write(JS)
    for name, m in meta.items():
        ie = Image.open(f'{B.OUT}/scenes/{name}-e.webp').convert('RGBA'); idd = Image.open(f'{B.OUT}/scenes/{name}-d.webp').convert('RGBA')
        ie.tobytes(); open(f'{tmp}/e', 'wb').write(ie.tobytes()); open(f'{tmp}/d', 'wb').write(idd.tobytes())
        E = B.decode(ie.convert('RGB'), m['e']); D = B.decode(idd.convert('RGB'), m['d'])
        for col in B.SAMPLES.values():
            r = subprocess.run(['node', js, f'{B.HERE}/compose.js', f'{tmp}/e', f'{tmp}/d', str(m['w']), str(m['h']), str(m['e']), str(m['d']),
                                ','.join(map(str, col)), f'{tmp}/out'], capture_output=True, text=True)
            if r.returncode: probs.append(f'{name}: the compositor crashed: {r.stderr[-300:]}'); continue
            got = np.frombuffer(open(f'{tmp}/out', 'rb').read(), np.uint8).reshape(m['h'], m['w'], 4)[..., :3].astype(int)
            want = B.tonemap(E + B.srgb2lin(col)*D).astype(int)
            diff = int(np.abs(got - want).max()); worst = max(worst, diff)
            if diff > 3: probs.append(f'{name} with {col}: off by up to {diff} of 255')
            ms = int(r.stderr)
        print(f'  {name}: {ms} ms a recolour')
    for p in probs: print('  ✗ ' + p)
    print(f'== aero compositor: {"clean" if not probs else f"{len(probs)} problem(s)"} (worst difference {worst} of 255)')
    sys.exit(1 if probs else 0)

if __name__ == '__main__': main()
