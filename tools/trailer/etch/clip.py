"""Etch's clip for the trailer: the end of a dance show (0-12 s), then a group shot (12-18.4 s).
People stand where the demo job's caption boxes say (tools/seeds/etch.json): the girl in the brown shirt watching
on the left, the girl in green dancing next to her, another girl in green on the right, so Etch's captions land on
people. The dancers sway on every other beat of the trailer's 104 BPM. Made-up people, drawn flat.
    python3 clip.py out.mp4         the clip (960x540, 30 fps, 18.4 s, with a silent sound track)
    python3 clip.py x --stills      clip_2.png, clip_8.png, clip_14.png to look at"""
import math, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H, SS = 960, 540, 2
FPS, DUR = 30, 18.4
CW, CH = W * SS, H * SS

def grad(top, bot, h=CH, w=CW):
    a = np.linspace(0, 1, h)[:, None, None]
    g = np.array(top, float) * (1 - a) + np.array(bot, float) * a
    return np.repeat(g, w, axis=1)

def glow(img, cx, cy, r, col, a):
    yy, xx = np.mgrid[0:CH, 0:CW]
    d = np.exp(-(((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * r * r)))[..., None] * a
    return img * (1 - d) + np.array(col, float) * d

def beam(img, x_top, x_bot, w_top, w_bot, col, a):
    yy, xx = np.mgrid[0:CH, 0:CW]
    f = yy / CH
    cx = x_top + (x_bot - x_top) * f; hw = w_top + (w_bot - w_top) * f
    m = np.clip(1 - np.abs(xx - cx) / hw, 0, 1) ** 1.6 * (0.35 + 0.65 * (1 - f))
    m = m[..., None] * a
    return img * (1 - m) + np.array(col, float) * m

# the stage: purple to magenta, two soft beams, a glossy floor
stage = grad((34, 14, 58), (92, 26, 96))
stage = beam(stage, CW * .30, CW * .22, CW * .02, CW * .16, (255, 214, 236), .30)
stage = beam(stage, CW * .70, CW * .76, CW * .02, CW * .16, (214, 226, 255), .26)
stage = glow(stage, CW * .5, CH * .35, CW * .28, (255, 120, 190), .22)
fl = int(CH * .74)
floor = grad((70, 24, 74), (26, 10, 32), CH - fl)
stage[fl:] = stage[fl:] * .25 + floor * .75
stage[fl - 2:fl + 2] = stage[fl - 2:fl + 2] * .5 + np.array((255, 150, 210)) * .5
STAGE = Image.fromarray(np.clip(stage, 0, 255).astype(np.uint8))

group = grad((52, 20, 70), (120, 40, 104))
group = glow(group, CW * .5, CH * .28, CW * .35, (255, 170, 210), .35)
group = glow(group, CW * .15, CH * .2, CW * .12, (255, 230, 200), .25)
group = glow(group, CW * .85, CH * .2, CW * .12, (200, 220, 255), .25)
GROUP = Image.fromarray(np.clip(group, 0, 255).astype(np.uint8))

SKIN = [(241, 194, 160), (198, 140, 104), (141, 92, 64), (255, 214, 186), (224, 172, 128)]
HAIR = [(60, 36, 24), (20, 16, 18), (120, 72, 40), (200, 150, 80), (40, 24, 30)]

def person(d, cx, feet, ht, shirt, skin, hair, pants=(40, 36, 58), arms=((.04, .02), (.04, .02)), lean=0.0,
           face='smile', long_hair=True, bob=0.0, legs=(0.0, 0.0), tears=0.0):
    """A flat figure. ht is the full height in px; arms are (angle in turns from straight down, bend 0..1)."""
    u = ht / 7.2                       # head units
    feet = feet - bob
    hip_y = feet - u * 3.2; sh_y = feet - u * 5.4; head_c = (cx + lean * u * 1.0, feet - u * 6.3); hr = u * .62
    hip_x = cx; sh_x = cx + lean * u * .7
    lw = u * .5
    # legs
    for s, kick in ((-1, legs[0]), (1, legs[1])):
        hx = hip_x + s * u * .35
        kx = hx + s * u * .1 + kick * u * .8; ky = hip_y + u * 1.6 - abs(kick) * u * .3
        fx = hx + s * u * .15 + kick * u * 1.2; fy = feet - abs(kick) * u * .5
        d.line([(hx, hip_y), (kx, ky), (fx, fy)], fill=pants, width=int(lw * 1.15), joint='curve')
        for p in ((hx, hip_y), (kx, ky)): d.ellipse([p[0] - lw * .57, p[1] - lw * .57, p[0] + lw * .57, p[1] + lw * .57], fill=pants)
        d.ellipse([fx - u * .42 + s * u * .12, fy - u * .2, fx + u * .42 + s * u * .12, fy + u * .2], fill=(28, 24, 36))
    # hair behind
    if long_hair:
        d.rounded_rectangle([head_c[0] - hr * 1.12, head_c[1] - hr * .2, head_c[0] + hr * 1.12, sh_y + u * 1.1], radius=hr, fill=hair)
    # torso
    d.polygon([(sh_x - u * .95, sh_y), (sh_x + u * .95, sh_y), (hip_x + u * .78, hip_y + u * .15), (hip_x - u * .78, hip_y + u * .15)], fill=shirt)
    d.rounded_rectangle([sh_x - u * 1.0, sh_y - u * .15, sh_x + u * 1.0, sh_y + u * .7], radius=u * .35, fill=shirt)
    # arms
    for s, (up, fore) in zip((-1, 1), arms):
        # angles in turns from hanging straight down; positive swings out to that side, .5 is straight up
        ax, ay = sh_x + s * u * .82, sh_y + u * .25
        a1, a2 = up * 2 * math.pi, fore * 2 * math.pi
        ex, ey = ax + s * math.sin(a1) * u * 1.25, ay + math.cos(a1) * u * 1.25
        hx, hy = ex + s * math.sin(a2) * u * 1.1, ey + math.cos(a2) * u * 1.1
        d.line([(ax, ay), (ex, ey)], fill=shirt, width=int(lw * 1.05))
        d.line([(ex, ey), (hx, hy)], fill=skin, width=int(lw * .95))
        for p, c in (((ax, ay), shirt), ((ex, ey), shirt)): d.ellipse([p[0] - lw * .52, p[1] - lw * .52, p[0] + lw * .52, p[1] + lw * .52], fill=c)
        d.ellipse([hx - lw * .62, hy - lw * .62, hx + lw * .62, hy + lw * .62], fill=skin)
    # neck and head
    d.rectangle([head_c[0] - u * .22, head_c[1] + hr * .6, head_c[0] + u * .22, sh_y + u * .1], fill=skin)
    d.ellipse([head_c[0] - hr, head_c[1] - hr * 1.08, head_c[0] + hr, head_c[1] + hr], fill=skin)
    d.chord([head_c[0] - hr * 1.06, head_c[1] - hr * 1.2, head_c[0] + hr * 1.06, head_c[1] + hr * .5], 180, 360, fill=hair)
    ex1, ex2, ey = head_c[0] - hr * .38, head_c[0] + hr * .38, head_c[1] + hr * .05
    ink = (40, 26, 36)
    if face == 'horror':
        for x in (ex1, ex2):
            d.ellipse([x - hr * .2, ey - hr * .24, x + hr * .2, ey + hr * .24], fill=(255, 255, 255))
            d.ellipse([x - hr * .09, ey - hr * .09, x + hr * .09, ey + hr * .09], fill=ink)
        d.ellipse([head_c[0] - hr * .17, head_c[1] + hr * .38, head_c[0] + hr * .17, head_c[1] + hr * .78], fill=(110, 30, 50))
    elif face == 'cry':
        for x in (ex1, ex2): d.arc([x - hr * .18, ey - hr * .14, x + hr * .18, ey + hr * .14], 200, 340, fill=ink, width=max(2, int(hr * .09)))
        d.arc([head_c[0] - hr * .3, head_c[1] + hr * .42, head_c[0] + hr * .3, head_c[1] + hr * .8], 200, 340, fill=(110, 30, 50), width=max(2, int(hr * .1)))
        if tears > 0:
            for x in (ex1, ex2):
                ty = ey + hr * .2 + tears * hr * .8
                d.ellipse([x - hr * .09, ty - hr * .14, x + hr * .09, ty + hr * .14], fill=(150, 215, 255))
    else:
        for x in (ex1, ex2): d.ellipse([x - hr * .09, ey - hr * .11, x + hr * .09, ey + hr * .11], fill=ink)
        d.arc([head_c[0] - hr * .32, head_c[1] + hr * .1, head_c[0] + hr * .32, head_c[1] + hr * .62], 20, 160, fill=(110, 30, 50), width=max(2, int(hr * .1)))

BROWN, GREEN, PINK, BLUE, GREEN2 = (150, 96, 60), (60, 190, 110), (255, 120, 170), (90, 140, 255), (72, 200, 120)

def dancer_pose(t, ph):
    s = math.sin(2 * math.pi * (t * 104 / 60 / 2) + ph)          # sways on every other beat (the trailer's tempo)
    c = math.cos(2 * math.pi * (t * 104 / 60 / 2) + ph)
    arms = ((.30 + .06 * s, .44 + .08 * c), (.30 - .06 * s, .44 - .08 * c))
    return dict(arms=arms, lean=.18 * s, bob=abs(s) * 6 * SS, legs=(.15 * max(0, s), .15 * max(0, -s)))

def frame(t):
    if t < 12.0:
        im = STAGE.copy(); d = ImageDraw.Draw(im)
        z = 1 + .03 * (t / 12)                     # a slow push in
        def X(x): return (CW / 2 + (x * CW - CW / 2) * z)
        def Y(y): return (CH * .6 + (y * CH - CH * .6) * z)
        person(d, X(.50), Y(.86), .56 * CH * z, PINK, SKIN[3], HAIR[3], face='smile', **dancer_pose(t, 1.3))
        person(d, X(.88), Y(.86), .56 * CH * z, BLUE, SKIN[2], HAIR[1], long_hair=False, face='smile', **dancer_pose(t, 2.1))
        person(d, X(.72), Y(.90), .66 * CH * z, GREEN2, SKIN[4], HAIR[4], face='smile', **dancer_pose(t, .4))
        person(d, X(.335), Y(.90), .66 * CH * z, GREEN, SKIN[0], HAIR[0], face='smile', **dancer_pose(t, 0.0))
        tr = math.sin(t * 31) * 1.5 * SS
        person(d, X(.20) + tr, Y(.98), .78 * CH * z, BROWN, SKIN[1], HAIR[2], face='horror', lean=.15,
               arms=((-.03, -.41), (-.03, -.41)), pants=(52, 44, 70))
    else:
        im = GROUP.copy(); d = ImageDraw.Draw(im)
        k = t - 12.0
        sw = math.sin(2 * math.pi * k * 104 / 60 / 4)
        cols = [(BROWN, SKIN[1], HAIR[2], True), (GREEN, SKIN[0], HAIR[0], True), (PINK, SKIN[3], HAIR[3], True),
                (GREEN2, SKIN[4], HAIR[4], True), (BLUE, SKIN[2], HAIR[1], False)]
        xs = [.17, .335, .5, .665, .83]
        for i, (sh, sk, hr, lh) in enumerate(cols):
            person(d, xs[i] * CW + sw * 10 * SS, CH * 1.12, CH * .98, sh, sk, hr, long_hair=lh, face='cry',
                   lean=.12 * sw, arms=((.03, .01), (.03, .01)), tears=((k * .9 + i * .23) % 1.0))
    return im.resize((W, H), Image.LANCZOS)

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'clip.mp4'
    if '--stills' in sys.argv:
        for t in (2.0, 8.0, 14.0): frame(t).save(f'clip_{t:.0f}.png')
        sys.exit()
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-f', 'lavfi', '-t', str(DUR), '-i', 'anullsrc=r=48000:cl=stereo',
                          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    n = round(DUR * FPS)
    for i in range(n): p.stdin.write(frame(i / FPS).tobytes())
    p.stdin.close(); p.wait()
    print('wrote', out, n, 'frames')
