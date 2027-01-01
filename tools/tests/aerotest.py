#!/usr/bin/env python3
"""Aero Bubble does what it says and leaves nothing behind (CLAUDE.md: Add-ons).

    python3 tools/tests/aerotest.py

Each case is a browser run on a stand-in page (tools/tests/aerotest.js does the looking):
  cycle      on a restyled site (music.youtube.com): the sheet, the site sheet, the scene drawn, the veil and the live
             layers all come; the main switch takes every one of them away (attributes and <html> variables too) and
             brings them back; a new art colour reaches the sheet's variables and recolours the scene, and going back
             to no art returns the style's own colour
  elsewhere  on a site it doesn't restyle: the sheet only, no scene, no site sheet, no sprites behind the page
  offsite    switched off for this site: nothing at all
  night      Time of day set to Night: the site is restyled but keeps dark glass (by day, in cycle, YouTube Music turns light),
             and the panels get their green night glow
  aqua       Aqua underwater: its own scene is drawn, the caustic light runs over it and over the panels
  nocaustic  Caustic light off (Aqua): no caustic layer, nothing for the panels
  skip       a script on the skip list: <html data-gw-skip> names it, and Aero Bubble itself (its panel keeps the house glass)
  prism      Prism beside it: Prism's closed panel is tagged and carries Aero's sheet, font and caustic light; switched off,
             nothing stays
Any page error fails the case. Prints "== aero bubble: clean" or what wasn't; exits 1 then.
"""
import json, os, subprocess, sys, tempfile
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent; R = HERE.parent
sys.path.insert(0, str(HERE / 'lib'))
from par import pmap

AERO = R / 'desktop/aero-bubble/aero-bubble.user.js'
# the desktop scenes' size, as the script has them (stamped from assets/aero/scenes.json)
_sc = json.loads(__import__('re').search(r'const SCENES = (\{.*?\});', AERO.read_text()).group(1))
DESK = (_sc['lava-day-desk']['w'], _sc['lava-day-desk']['h'])
DRIVE = (HERE / 'tests/aerotest.js').read_text()

def combo(*paths):
    # several scripts on one page, the way Tampermonkey runs them: the first header, then each script's code
    a = AERO.read_text(); head = a[:a.index('// ==/UserScript==') + len('// ==/UserScript==')]
    body = ''.join(Path(p).read_text().split('// ==/UserScript==', 1)[1] for p in paths)
    f = tempfile.mktemp(suffix='.user.js'); open(f, 'w').write(head + body); return f

def seed(settings):
    f = tempfile.mktemp(suffix='.json'); json.dump({'settings': settings}, open(f, 'w')); return f

CASES = {
    'cycle': (AERO, 'https://music.youtube.com/', {}),
    'elsewhere': (AERO, 'https://example.com/', {}),
    'offsite': (AERO, 'https://music.youtube.com/', {'offSites': ['music.youtube.com']}),
    'skip': (AERO, 'https://music.youtube.com/', {'skip': ['prism']}),
    'night': (AERO, 'https://music.youtube.com/', {'time': 'night'}),
    'aqua': (AERO, 'https://music.youtube.com/', {'style': 'aqua'}),
    'nocaustic': (AERO, 'https://music.youtube.com/', {'style': 'aqua', 'caustics': False}),
    'prism': ('prism', 'https://example.com/', {}),
}

def run(name):
    script, url, st = CASES[name]
    src = combo(AERO, R / 'desktop/prism/prism.user.js') if script == 'prism' else str(script)
    args = ['node', str(HERE / 'lib/shot.js'), src, url, '/dev/null', '--eval', f'window.__aeroCase = {json.dumps(name)};\n' + DRIVE, '--print']
    if script == 'prism': args += ['--cmd', 'Open Prism']
    if st: args += ['--seed', seed(dict({'enabled': True}, **st))]
    r = subprocess.run(args, capture_output=True, text=True, timeout=300)
    line = next((l for l in r.stdout.splitlines() if l.startswith('EVAL ')), None)
    if line is None: return name, None, ((r.stderr or r.stdout).strip().splitlines() or ['no output'])[-1]
    return name, json.loads(line[5:]), ''

def gone(t):
    return not (t['sheet'] or t['site'] or t['addon'] or t['aeroSite'] or t['light'] or t['vars'] or t['layers'] or t['copies'] or t['tags'])

def problems(name, g, err):
    if g is None: return [f'{name}: the test page gave nothing back: {err}']
    bad = [f'{name}: page error: {e}' for e in g['errs']]
    if name == 'cycle':
        on = g['on']
        if not (on['sheet'] and on['site'] and on['addon'] and on['aeroSite'] == 'ytm'): bad.append(f'cycle: not everything came on: {on}')
        if not on['light']: bad.append('cycle: by day YouTube Music didn\'t turn light')
        for v in ('--aero-cursor', '--aero-liquid'):
            if v not in on['vars']: bad.append(f'cycle: no {v} on a restyled site (the pointer, the liquid glass)')
        for L in ('aero-scene', 'aero-veil', 'aero-live', 'aero-front'):
            if L not in on['layers']: bad.append(f'cycle: no {L} layer')
        if not g['scene']: bad.append('cycle: the scene was never drawn')
        elif (g['scene']['w'], g['scene']['h']) != DESK: bad.append(f'cycle: the desktop scene is {g["scene"]["w"]}x{g["scene"]["h"]}, not {DESK[0]}x{DESK[1]}')
        if not gone(g['off']): bad.append(f'cycle: switched off, something stayed: {g["off"]}')
        if not (g['again']['sheet'] and g['sceneAgain']): bad.append('cycle: switched back on, it didn\'t come back')
        if g['gel'] != 'rgb(20,210,90)': bad.append(f'cycle: the art colour didn\'t reach the sheet ({g["gel"]})')
        if not g['recoloured']: bad.append('cycle: the scene wasn\'t recoloured for the new art')
        if g['gelBack'] == 'rgb(20,210,90)': bad.append('cycle: with the art gone the colour stayed')
    elif name == 'elsewhere':
        on = g['on']
        if not on['sheet']: bad.append('elsewhere: the sheet for the script panels is missing')
        if on['site'] or on['aeroSite'] or any(L in on['layers'] for L in ('aero-scene', 'aero-veil', 'aero-live')): bad.append(f'elsewhere: restyled a site it shouldn\'t: {on}')
    elif name == 'offsite':
        if not gone(g['on']): bad.append(f'offsite: switched off for the site, yet: {g["on"]}')
    elif name == 'night':
        if g['on']['aeroSite'] != 'ytm' or g['on']['light']: bad.append(f'night: at night YouTube Music should keep dark glass: {g["on"]}')
        if not g.get('glow') or g['glow'] == 'transparent': bad.append(f'night: the panels have no night glow ({g.get("glow")})')
    elif name == 'aqua':
        if not g['scene'] or (g['scene']['w'], g['scene']['h']) != DESK: bad.append(f'aqua: the Aqua scene wasn\'t drawn ({g["scene"]})')
        if not g['caustic'].startswith('url(') or g['play'] != 'running': bad.append(f'aqua: the panels got no caustic light ({g["caustic"]!r}, {g["play"]!r})')
        if not g['wrap'] or g['wrap']['style'] != 'aqua': bad.append(f'aqua: no caustic light over the scene ({g["wrap"]})')
        elif any(w < 100 or h < 100 or cw < 1280 for w, h, cw in g['wrap']['canvases']): bad.append(f'aqua: the caustic layers don\'t cover the window ({g["wrap"]["canvases"]})')
    elif name == 'nocaustic':
        if g['wrap'] or g['caustic'] or g['play']: bad.append(f'nocaustic: Caustic light is off, yet it shows ({g["wrap"]}, {g["caustic"]!r})')
        if not g['scene']: bad.append('nocaustic: the Aqua scene wasn\'t drawn')
    elif name == 'skip':
        if 'prism' not in (g['on']['skip'] or '').split() or 'aero-bubble' not in (g['on']['skip'] or '').split(): bad.append(f'skip: <html data-gw-skip> doesn\'t name prism and aero-bubble ({g["on"]["skip"]})')
    elif name == 'prism':
        if not g['panel']: bad.append('prism: Prism\'s panel wasn\'t tagged')
        if not g['hasSheet']: bad.append('prism: Aero\'s sheet didn\'t reach Prism\'s closed panel')
        if not g['font'] or 'Frutiger' not in g['font']: bad.append(f'prism: the panel kept its font ({g["font"]})')
        if g.get('caustic') != 'fixed': bad.append(f'prism: the caustic light didn\'t reach Prism\'s panel ({g.get("caustic")})')
        if not gone(g['off']): bad.append(f'prism: switched off, something stayed: {g["off"]}')
    return bad

if __name__ == '__main__':
    res = pmap(run, list(CASES))
    probs = [x for r in res for x in problems(*r)]
    for p in probs: print('  ✗ ' + p)
    print('== aero bubble: ' + ('clean' if not probs else f'{len(probs)} problem(s)'))
    sys.exit(1 if probs else 0)
