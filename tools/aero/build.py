#!/usr/bin/env python3
"""Renders Aero Bubble's scenes and sprites and writes them into assets/aero/.

    python3 tools/aero/build.py                  # everything
    python3 tools/aero/build.py lava-day-desk    # one scene (or sprite), by name
    python3 tools/aero/build.py --preview NAME   # a quick small render of one, to look at (not written to assets/)

A scene is recoloured from the page's art in the browser, so it's stored as two pictures: E, the scene with
black wax, and D, how much each pixel brightens per unit of wax colour. Both are linear HDR: the shaders are
affine in the wax colour W channel by channel, so scene = E + W * D exactly. Each is encoded as
(value / scale) ** (1 / 2.2) in a WebP, with its scale in assets/aero/scenes.json; the script decodes them,
adds the art colour and tone-maps (tonemap() below is the same curve, so the previews here match).

Sprites (bubbles, fish, gadgets) are rendered over black and over white; the two give each pixel's coverage,
so they keep soft, see-through edges as PNG-free WebPs with alpha.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(HERE))
OUT = f'{R}/assets/aero'
# Desktop scenes are 1920x1080 and phone scenes 1080x1920; the camera is framed for each.
DESK = dict(w=1920, h=1080, K=0.466, YAW=0.0, PITCH=0.149, CAMY=1.6)
PHONE = dict(w=1080, h=1920, K=0.88, YAW=0.1, PITCH=0.17, CAMY=1.7)
CAMS = {('lava', 'desk'): DESK, ('lava', 'phone'): PHONE,      # underwater tilts up toward the surface
        ('aqua', 'desk'): {**DESK, 'K': 0.55, 'PITCH': 0.14, 'CAMY': 2.4}, ('aqua', 'phone'): {**PHONE, 'K': 0.9, 'YAW': 0.0, 'PITCH': 0.16, 'CAMY': 2.4},
}
SCENES = {}
for style in ('lava', 'aqua'):
    for tod, night in (('day', 0), ('night', 1)):
        for dev in ('desk', 'phone'):
            SCENES[f'{style}-{tod}-{dev}'] = dict(shader=f'{style}.glsl', NIGHT=night, **CAMS[style, dev])
# The scenes that ship are rendered in Blender (tools/aero/blender/: Cycles path tracing, the same layouts and cameras),
# at 1440x810 (810x1440 on phones: the script scales them to the window), each at black and at white wax like the
# shader scenes, with the era's glow added after. The shader versions above stay for previews and comparison.
BLENDER = {'lava': 'lava.py', 'aqua': 'reef.py'}
BL_SPP = 64
BL_SIZE = {'desk': (1440, 810), 'phone': (810, 1440)}

def blender_pass(style, dev, night, wax, w, h, spp):
    f = tempfile.mktemp(suffix='.exr')
    args = [sys.executable, f'{HERE}/blender/{BLENDER[style]}', '--out', f, '--w', str(w), '--h', str(h), '--samples', str(spp),
            '--night', str(night), '--wax', ','.join(map(str, wax)), '--phone', '1' if dev == 'phone' else '0']
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode or not os.path.exists(f): sys.exit(f'{style}: Blender render failed: {(r.stderr or r.stdout)[-2000:]}')
    sys.path.insert(0, f'{HERE}/blender'); import view
    a = view.glow(np.maximum(view.read_exr(f), 0)); os.remove(f)
    return a

def blender_scene(name, small=False):
    style, tod, dev = name.split('-'); night = 1 if tod == 'night' else 0
    w, h = BL_SIZE[dev]
    if small: w, h = w // 3, h // 3
    spp = 16 if small else BL_SPP
    E = blender_pass(style, dev, night, (0, 0, 0), w, h, spp)
    F = blender_pass(style, dev, night, (1, 1, 1), w, h, spp)
    return E, np.maximum(F - E, 0)
SPP = 4
# Sprites: (number in sprite.glsl, turn, tilt, stored size in px). Rendered at twice the size, then scaled down.
SPRITES = {'bubble': (0, 0.0, 0.0, 256), 'globe': (1, 0.5, 0.25, 320), 'fish-yellow': (2, 0.35, 0.0, 256),
           'fish-clown': (3, 0.35, 0.0, 256), 'fish-tang': (4, 0.35, 0.0, 256), 'jelly': (5, 0.0, 0.3, 256),
           'leaf': (6, 0.2, 0.35, 256), 'drop': (7, 0.0, 0.2, 192), 'player': (8, 0.35, 0.2, 256),
           'phone': (9, 0.45, 0.2, 256), 'controller': (10, 0.3, 0.45, 256),
           'goldfish': (11, 0.35, 0.0, 256), 'fish-trigger': (12, 0.35, 0.0, 256), 'fish-angel': (13, 0.35, 0.0, 256),
           'cd': (14, 0.5, 0.55, 224), 'minidisc': (15, 0.4, 0.3, 224), 'butterfly': (16, 0.5, 0.6, 224), 'drop-globe': (17, 0.0, 0.15, 224),
           'heart-tank': (18, 0.3, 0.1, 256), 'city-sphere': (19, 0.4, 0.2, 288), 'star': (20, 0.35, 0.2, 160), 'note': (21, 0.3, 0.1, 160),
           'jelly-lamp': (22, 0.0, 0.2, 256)}

def render(shader, w, h, spp, **u):
    f = tempfile.mktemp(suffix='.f32')
    args = ['node', f'{HERE}/render.js', f'{HERE}/{shader}', str(w), str(h), str(spp), f]
    for k, v in u.items(): args.append(f'{k}=' + (','.join(map(str, v)) if isinstance(v, (list, tuple)) else str(v)))
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode: sys.exit(f'{shader}: render failed: {r.stderr[-2000:]}')
    a = np.fromfile(f, dtype=np.float32).reshape(h, w, 3); os.remove(f)
    return a

def aces(x): return np.clip((x*(2.51*x + 0.03))/(x*(2.43*x + 0.59) + 0.14), 0, 1)

def tonemap(lin, vignette=True):
    """The script's curve: a little extra saturation, ACES at 0.72 exposure, gamma, a soft vignette."""
    lum = lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    c = np.maximum(lum[..., None] + (lin - lum[..., None])*1.18, 0)
    c = aces(c*0.72) ** (1/2.2)
    if vignette:
        h, w = c.shape[:2]; y, x = np.mgrid[0:h, 0:w]
        d = np.hypot(x/w - .5, y/h - .5); c *= (0.92 + 0.08*np.clip((1.2 - d)/0.9, 0, 1))[..., None]
    return (np.clip(c, 0, 1)*255 + 0.5).astype(np.uint8)

def encode(lin, pct=99.9):
    """Linear HDR to 8 bits: the scale is the pct-th percentile, so a few sun glints clip (the curve
    flattens them anyway) and everything else keeps its steps."""
    s = float(max(np.percentile(lin, pct), 1e-4))
    q = (np.clip(lin/s, 0, 1) ** (1/2.2))*255 + 0.5
    return Image.fromarray(q.astype(np.uint8)), s

def decode(img, s): return (np.asarray(img, np.float32)/255) ** 2.2 * s

def srgb2lin(c): return (np.array(c, np.float32)/255) ** 2.2

def scene(name, small=False):
    if name.split('-')[0] in BLENDER and '--shader' not in sys.argv: return blender_scene(name, small)
    sc = dict(SCENES[name]); shader = sc.pop('shader'); w, h = sc.pop('w'), sc.pop('h')
    if small: w, h = w//3, h//3
    spp = 1 if small else SPP
    E = render(shader, w, h, spp, W=[0, 0, 0], **sc)
    F = render(shader, w, h, spp, W=[1, 1, 1], **sc)
    for n, a in (('black', E), ('white', F)):   # a shader bug shows up as NaN or negative light; never ship it
        bad = ~np.isfinite(a).all(-1) | (a < -1e-3).any(-1)
        if bad.any():
            y, x = np.argwhere(bad)[0]; sys.exit(f'{name}: {bad.sum()} broken pixels with {n} wax, the first at x={x} y={y}: {a[y, x]}')
    return E, np.maximum(F - E, 0)

SAMPLES = {'orange': (255, 140, 60), 'pink': (240, 90, 170), 'teal': (40, 200, 190)}

def preview(name):
    E, D = scene(name, small=True)
    tiles = [tonemap(E + srgb2lin(c)*D) for c in SAMPLES.values()]
    img = Image.fromarray(np.concatenate(tiles, axis=1 if E.shape[0] > E.shape[1] else 0))
    p = f'/tmp/aero-{name}.png'; img.save(p); print(p)

def blender_sprite(name, bg, px, spp, yaw, tilt):
    f = tempfile.mktemp(suffix='.exr')
    r = subprocess.run([sys.executable, f'{HERE}/blender/sprites.py', '--name', name, '--bg', str(bg), '--out', f, '--px', str(px),
                        '--samples', str(spp), '--yaw', str(yaw), '--tilt', str(tilt)], capture_output=True, text=True)
    if r.returncode or not os.path.exists(f): sys.exit(f'{name}: Blender render failed: {(r.stderr or r.stdout)[-2000:]}')
    sys.path.insert(0, f'{HERE}/blender'); import view
    a = view.read_exr(f); os.remove(f); return a

def sprite(name, small=False):
    n, yaw, tilt, size = SPRITES[name]
    px = size if small else size*2
    if '--shader' in sys.argv:
        B = render('sprite.glsl', px, px, 1 if small else SPP, SPR=n, BG=0, YAW=yaw, TILT=tilt)
        Wt = render('sprite.glsl', px, px, 1 if small else SPP, SPR=n, BG=1, YAW=yaw, TILT=tilt)
    else:   # the sprites that ship come from Blender (tools/aero/blender/sprites.py), matted the same way
        B = blender_sprite(name, 0, px, 16 if small else 64, yaw, tilt)
        Wt = blender_sprite(name, 1, px, 16 if small else 64, yaw, tilt)
    for k, a in (('black', B), ('white', Wt)):
        if not np.isfinite(a).all() or (a < -1e-3).any(): sys.exit(f'{name}: broken pixels over {k}')
    # what shows through is the difference between the two backgrounds; the rest is the object's own light
    a = np.clip(1 - (Wt - B).mean(-1), 0, 1)
    straight = B/np.maximum(a, 1e-3)[..., None]
    rgb = tonemap(straight, vignette=False)
    img = Image.fromarray(np.dstack([rgb, (a*255 + 0.5).astype(np.uint8)]), 'RGBA')
    if not small: img = img.convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA')
    return img

def sprite_sheet(imgs, path):
    # every sprite on a Frutiger blue and on white, to look at
    W = sum(i.width for i in imgs) + 20*(len(imgs) + 1); H = max(i.height for i in imgs)*2 + 60
    sheet = Image.new('RGB', (W, H), (255, 255, 255))
    grad = Image.linear_gradient('L').resize((W, H//2)); blue = Image.merge('RGB', [grad.point(lambda v: 20 + v*0.3), grad.point(lambda v: 110 + v*0.4), grad.point(lambda v: 200 + v*0.2)])
    sheet.paste(blue, (0, 0)); x = 20
    for i in imgs:
        sheet.paste(i, (x, 20), i); sheet.paste(i, (x, H//2 + 20), i); x += i.width + 20
    sheet.save(path); print(path)

def build_sprites(names):
    os.makedirs(f'{OUT}/sprites', exist_ok=True); imgs = []
    for name in names:
        print(name); img = sprite(name); img.save(f'{OUT}/sprites/{name}.webp', quality=90, method=6); imgs.append(img)
    sprite_sheet(imgs, '/tmp/aero-sprites.png')

def build(names):
    os.makedirs(f'{OUT}/scenes', exist_ok=True)
    meta_p = f'{OUT}/scenes.json'
    meta = json.load(open(meta_p)) if os.path.exists(meta_p) else {}
    for name in names:
        print(name)
        E, D = scene(name)
        ie, se = encode(E); id_, sd = encode(D)
        ie.save(f'{OUT}/scenes/{name}-e.webp', quality=92, method=6)
        id_.save(f'{OUT}/scenes/{name}-d.webp', quality=92, method=6)
        meta[name] = {'e': round(se, 5), 'd': round(sd, 5), 'w': E.shape[1], 'h': E.shape[0]}
        # what the script will draw, from the stored pictures (so encoding losses show too)
        E2 = decode(Image.open(f'{OUT}/scenes/{name}-e.webp'), se); D2 = decode(Image.open(f'{OUT}/scenes/{name}-d.webp'), sd)
        Image.fromarray(tonemap(E2 + srgb2lin(SAMPLES['orange'])*D2)).save(f'/tmp/aero-{name}-check.jpg', quality=90)
        # saved after every scene: a run stopped part way must never leave new pictures with old scales
        json.dump(dict(sorted(meta.items())), open(meta_p, 'w'), indent=1)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['--preview']:
        if a[1] in SPRITES: sprite_sheet([sprite(n, small=True) for n in a[1:]], '/tmp/aero-sprites-preview.png')
        else: preview(a[1])
    else:
        scenes = [n for n in SCENES if not a or n in a]; sprites = [n for n in SPRITES if not a or n in a]
        if scenes: build(scenes)
        if sprites: build_sprites(sprites)
