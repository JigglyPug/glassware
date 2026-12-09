"""A script's room shot, made from another script's room footage in the base trailer.

Every room in the trailer is the same render from the same camera: the panel sits on the right, the name card
bottom left, the script's icon on a poster on the wall. So a room for a new script is an existing room with its
panel and name card cleared, the light turned to the new script's colour (starting in the colour of the scene
before, the way every room opens), the new icon on the poster, the new script's real panel recorded frame by frame
(see etch/drive.js), the click rings, and its name card. Writes <work>/<script>/room/r_###.png.

The panel recording is the panel alone on a transparent page, 400 css px wide; it's laid on here at 1.08x, over the
room blurred and saturated the way the panel's own backdrop-filter does it."""
import json
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from footage import REPO, SCENE, TOKENS, read, hex_rgb, lab_dir, scene_dir, recolor, turn, smooth

SHAPE, GLASS = TOKENS['shape'], TOKENS['glass']
PX, PY, PS = 805, 33, 1.08                      # where every room's panel sits, and its scale
PW = round(SHAPE['panel']['width'] * PS)        # 432
PR = round(SHAPE['panel']['radius'] * PS)
OLD_PANEL = (790, 18, 1252, 704)                # the room's own panel and its glow, to clear
OLD_CARD = (38, 612, 342, 692)                  # the room's own name card, to clear
CARD_AT = (45, 620)                             # the name card's top-left corner
WALL = np.float32([(351.7, 207.5), (384.2, 193.7), (384.2, 230.0), (351.7, 246.3)])   # the poster's tile, corners
SETTLE = 10                                     # frames the light takes to settle from the last scene's colour
PANEL_IN = (1, 6)                               # the panel fades in over these frames
CARD_IN, CARD_OUT = 6, 7                        # the card fades in over the first 6 frames and out over the last 7
INTER = '/usr/share/fonts/opentype/inter'

def plate(img, box, ring=16, feather=14):
    """Fill a box with a smooth surface fitted to the pixels around it: what's behind a panel or card."""
    x0, y0, x1, y1 = box; Hh, Ww = img.shape[:2]
    X0, Y0, X1, Y1 = max(0, x0 - ring), max(0, y0 - ring), min(Ww, x1 + ring), min(Hh, y1 + ring)
    yy, xx = np.mgrid[Y0:Y1, X0:X1]
    around = ~((xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1))
    def basis(x, y):
        x = (x - x0) / max(1, x1 - x0); y = (y - y0) / max(1, y1 - y0)
        return np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], -1)
    A = basis(xx[around].astype(float), yy[around].astype(float))
    out = img.astype(np.float32).copy(); sub = out[Y0:Y1, X0:X1]
    fy, fx = np.mgrid[y0:y1, x0:x1]
    w = np.clip(np.minimum(np.minimum(fx - x0, x1 - 1 - fx), np.minimum(fy - y0, y1 - 1 - fy)) / feather, 0, 1)
    for ch in range(3):
        v = sub[..., ch][around]; k = np.ones(len(v), bool)
        for _ in range(2):                  # twice, dropping what doesn't fit (a blob passing through the ring)
            coef = np.linalg.lstsq(A[k], v[k], rcond=None)[0]; r = np.abs(v - A @ coef)
            k = r < np.percentile(r[k], 70) + 1
        fill = basis(fx.astype(float), fy.astype(float)) @ coef
        out[y0:y1, x0:x1, ch] = out[y0:y1, x0:x1, ch] * (1 - w) + fill * w
    return np.clip(out, 0, 255).astype(np.uint8)

def rrect(w, h, r, ss=4):
    m = Image.new('L', (w * ss, h * ss), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w * ss - 1, h * ss - 1], radius=r * ss, fill=255)
    return np.asarray(m.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255

def name_card(icon, name, tagline):
    """The dark rounded card every script's first scene carries: icon, name, a short line."""
    ss = 4
    fn = ImageFont.truetype(f'{INTER}/Inter-Bold.otf', 21 * ss); ft = ImageFont.truetype(f'{INTER}/Inter-Regular.otf', 14 * ss)
    W = int(64 + max(fn.getlength(name), ft.getlength(tagline)) / ss + 17); Hc = 63
    im = Image.new('RGBA', (W * ss, Hc * ss), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, W * ss - 1, Hc * ss - 1], radius=14 * ss, fill=(9, 10, 18, 222))
    im.alpha_composite(Image.open(icon).convert('RGBA').resize((37 * ss, 37 * ss), Image.LANCZOS), (13 * ss, 13 * ss))
    d.text((64 * ss, 31.7 * ss), name, font=fn, fill=(255, 255, 255, 255), anchor='ls')
    d.text((64 * ss, 49 * ss), tagline, font=ft, fill=(226, 228, 238, 235), anchor='ls')
    return np.asarray(im.resize((W, Hc), Image.LANCZOS)).astype(np.float32)

class Room:
    def __init__(self, cfg, work):
        self.cfg, self.work = cfg, Path(work)
        self.base = self.work / 'base.mp4'
        self.panels = self.work / cfg['script'] / 'room_panel'
        self.out = self.work / cfg['script'] / 'room'; self.out.mkdir(parents=True, exist_ok=True)
        ev = json.loads((self.panels / 'events.json').read_text())
        self.events, self.PH = ev['events'], round(ev['height'] * PS)
        self.mask = rrect(PW, self.PH, PR)
        self.accent = np.array(hex_rgb(cfg['accent']), np.float32)
        self.d_from = scene_dir(read(self.base, cfg['prev_frame'])[0])     # the colour the scene before ends in
        self.d_to = lab_dir(hex_rgb(cfg['accent']))
        self.card = name_card(REPO / cfg['icon'], cfg['name'], cfg['card'])
        icon = cv2.imread(str(REPO / cfg['icon']), cv2.IMREAD_UNCHANGED)
        self.icon = cv2.resize(icon, (64, 64), interpolation=cv2.INTER_AREA)
        g = np.zeros((720, 1280), np.float32); g[PY:PY + self.PH, PX:PX + PW] = self.mask
        self.glow = (np.clip(cv2.GaussianBlur(g, (0, 0), 9) * .75 + cv2.GaussianBlur(g, (0, 0), 3) * .5, 0, 1) * (1 - g))[..., None]
        self.edge = np.clip(self.mask - np.pad(rrect(PW - 2, self.PH - 2, PR - 1), 1), 0, 1)[..., None]

    def wall_icon(self, img):
        light = min(1.15, max(.7, float(img[200:240, 330:345].mean()) / 200))
        M = cv2.getPerspectiveTransform(np.float32([(0, 0), (64, 0), (64, 64), (0, 64)]), WALL)
        war = cv2.GaussianBlur(cv2.warpPerspective(self.icon, M, (1280, 720), borderValue=(0, 0, 0, 0)).astype(np.float32), (0, 0), .5)
        a = war[..., 3:4] / 255
        return (img * (1 - a) + np.clip(war[..., :3] * light, 0, 255) * a).astype(np.uint8)

    def panel(self, img, f, alpha):
        if alpha <= 0: return img
        out = img.astype(np.float32)
        gl = self.glow * alpha * .62
        out = out * (1 - gl) + self.accent[::-1] * gl
        reg = out[PY:PY + self.PH, PX:PX + PW]
        big = cv2.GaussianBlur(out, (0, 0), GLASS['blur'] * PS)[PY:PY + self.PH, PX:PX + PW]
        gray = big.mean(-1, keepdims=True); big = np.clip(gray + (big - gray) * GLASS['saturate'] / 100, 0, 255)
        p = np.asarray(Image.open(self.panels / f'f_{f:03d}.png').convert('RGBA').resize((PW, self.PH), Image.LANCZOS)).astype(np.float32)
        pa = p[..., 3:4] / 255
        glass = big * (1 - pa) + p[..., 2::-1] * pa + self.edge * 255 * .14
        m = (self.mask * alpha)[..., None]
        out[PY:PY + self.PH, PX:PX + PW] = reg * (1 - m) + glass * m
        return np.clip(out, 0, 255).astype(np.uint8)

    def rings(self, img, f):
        """A click: a white ring that grows and fades over 9 frames, where the recording clicked."""
        for e in self.events:
            k = f - e['f']
            if not (0 <= k < 10): continue
            x, y = PX + e['x'] * PS, PY + e['y'] * PS
            r = 10 + 13 * smooth(k / 9); a = .85 * (1 - smooth(k / 9))
            ov = img.copy(); cv2.circle(ov, (int(x * 4), int(y * 4)), int(r * 4), (255, 255, 255), 7, cv2.LINE_AA, shift=2)
            img = cv2.addWeighted(ov, a, img, 1 - a, 0)
        return img

    def put_card(self, img, alpha):
        if alpha <= 0: return img
        h, w = self.card.shape[:2]; x, y = CARD_AT
        out = img.astype(np.float32); a = self.card[..., 3:4] / 255 * alpha
        out[y:y + h, x:x + w] = out[y:y + h, x:x + w] * (1 - a) + self.card[..., 2::-1] * a
        return np.clip(out, 0, 255).astype(np.uint8)

    def frame(self, f):
        img = read(self.base, self.cfg['room_from'] + f)[0]
        img = plate(plate(img, OLD_PANEL), OLD_CARD, feather=8)
        img = recolor(img, turn(self.d_from, self.d_to, smooth(f / SETTLE)))
        img = self.wall_icon(img)
        img = self.panel(img, f, smooth((f - PANEL_IN[0]) / (PANEL_IN[1] - PANEL_IN[0])))
        img = self.rings(img, f)
        img = self.put_card(img, smooth(f / CARD_IN) * (1 - smooth((f - (SCENE - 1 - CARD_OUT)) / (CARD_OUT - 1))))
        cv2.imwrite(str(self.out / f'r_{f:03d}.png'), img)

def render(cfg, work, frames=None):
    r = Room(cfg, work)
    for f in (frames if frames is not None else range(SCENE)): r.frame(f)
