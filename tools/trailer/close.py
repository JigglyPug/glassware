"""A script's close-up, made from another script's close-up footage in the base trailer.

Every close-up flies in to the same monitor from the same place: the camera moves for the first 24 frames, then
holds still. So a close-up for a new script is an existing one turned to the new script's colour, with a page
recorded frame by frame (see etch/drive.js) warped onto the screen. Through the fly-in the screen is tracked
(SIFT features, one frame at a time back from the settled frame); after it, it doesn't move. The screen's own
reflection is lifted from the footage and laid back over the page, and the mushroom lamp that stands in front of
the screen's bottom-left corner stays in front. Writes <work>/<script>/close/c_###.png."""
from pathlib import Path
import numpy as np, cv2
from footage import SCENE, read, hex_rgb, lab_dir, recolor

SETTLE = 24                                     # the camera holds still from this frame on
QUAD = np.float32([(112, 17), (829, 27), (825, 447), (138, 553)])   # the screen's corners once settled
PAGE = (952, 560)                               # the page is warped from this size (1.7 wide per 1 high, like the screen)
# the page recording should be 1190 x 700 css px: the screen works out to 1.70:1 from its perspective

def gray(f):
    return cv2.createCLAHE(2.0, (8, 8)).apply(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY))

def box_mask(q, shape=(720, 1280)):
    m = np.zeros(shape, np.uint8); x0, y0 = q[:, 0].min() - 40, q[:, 1].min() - 30
    cv2.rectangle(m, (int(max(0, x0)), int(max(0, y0))), (int(min(shape[1] - 1, q[:, 0].max() + 40)), int(min(shape[0] - 1, q[:, 1].max() + 120))), 255, -1)
    return m

def track(base, start):
    """A homography per frame, from the settled frame to that frame (the identity once settled)."""
    fr = read(base, start, SETTLE + 1)
    sift, bf = cv2.SIFT_create(4000), cv2.BFMatcher()
    Hs = [np.eye(3) for _ in range(SCENE)]
    prev_g, prev_m = gray(fr[SETTLE]), box_mask(QUAD)
    for i in range(SETTLE - 1, -1, -1):
        g = gray(fr[i])
        k1, d1 = sift.detectAndCompute(prev_g, prev_m); k2, d2 = sift.detectAndCompute(g, None)
        ms = [m for m, n in bf.knnMatch(d1, d2, k=2) if m.distance < .75 * n.distance]
        Hp, _ = cv2.findHomography(np.float32([k1[m.queryIdx].pt for m in ms]), np.float32([k2[m.trainIdx].pt for m in ms]), cv2.RANSAC, 3.0)
        Hs[i] = Hp @ Hs[i + 1]
        prev_g, prev_m = g, box_mask(cv2.perspectiveTransform(QUAD[None], Hs[i])[0])
    return np.array(Hs)

def glare(base, start):
    """The screen's reflection: the settled screen's light, minus its text and its darkest level."""
    f = read(base, start + SETTLE)[0].astype(np.float32)
    m = np.zeros(f.shape[:2], np.uint8); cv2.fillConvexPoly(m, QUAD.astype(np.int32), 1); m = cv2.erode(m, np.ones((9, 9), np.uint8))
    sm = cv2.GaussianBlur(cv2.morphologyEx(f.mean(-1), cv2.MORPH_OPEN, np.ones((15, 15), np.uint8)), (0, 0), 6)
    return np.clip(sm - np.percentile(sm[m > 0], 35), 0, 255) * m

class Close:
    def __init__(self, cfg, work):
        self.cfg, self.work = cfg, Path(work)
        self.base = self.work / 'base.mp4'; self.start = cfg['close_from']
        self.pages = self.work / cfg['script'] / 'close_page'
        self.out = self.work / cfg['script'] / 'close'; self.out.mkdir(parents=True, exist_ok=True)
        tf = self.work / cfg['script'] / 'track.npy'
        if not tf.exists(): np.save(tf, track(self.base, self.start))
        self.Hs = np.load(tf)
        self.glare = glare(self.base, self.start)
        self.d = lab_dir(hex_rgb(cfg['accent']))
        self.M0 = cv2.getPerspectiveTransform(np.float32([(0, 0), (PAGE[0], 0), PAGE, (0, PAGE[1])]), QUAD)
        self.white = np.full(PAGE[::-1], 255, np.uint8)
        yy, xx = np.mgrid[0:720, 0:1280]; self.xx, self.yy = xx.astype(np.float32), yy.astype(np.float32)

    def frame(self, f):
        img = recolor(read(self.base, self.start + f)[0], self.d, .25).astype(np.float32)
        H = self.Hs[f]; M = H @ self.M0
        page = cv2.resize(cv2.imread(str(self.pages / f'f_{f:03d}.png')), PAGE, interpolation=cv2.INTER_AREA)
        c = cv2.GaussianBlur(cv2.warpPerspective(page, M, (1280, 720)).astype(np.float32), (0, 0), .55) * .95
        a = cv2.warpPerspective(self.white, M, (1280, 720)).astype(np.float32)[..., None] / 255
        g = cv2.warpPerspective(self.glare, H, (1280, 720))[..., None]
        c = 255 - (255 - c) * (1 - g / 255 * .55)          # screen blend: the reflection lies on top
        # the mushroom lamp: where the screen's bottom-left quarter is bright in the footage, it's the lamp
        Mi = np.linalg.inv(M); den = Mi[2, 0] * self.xx + Mi[2, 1] * self.yy + Mi[2, 2]
        u = (Mi[0, 0] * self.xx + Mi[0, 1] * self.yy + Mi[0, 2]) / den / PAGE[0]
        v = (Mi[1, 0] * self.xx + Mi[1, 1] * self.yy + Mi[1, 2]) / den / PAGE[1]
        lum = cv2.cvtColor(img.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
        occ = np.clip((lum - 105) / 30, 0, 1) * ((u < .25) & (v > .72))
        occ = cv2.GaussianBlur(cv2.dilate(occ, np.ones((3, 3), np.uint8)), (0, 0), 1.0)[..., None]
        a = a * (1 - occ)
        cv2.imwrite(str(self.out / f'c_{f:03d}.png'), np.clip(img * (1 - a) + c * a, 0, 255).astype(np.uint8))

def render(cfg, work, frames=None):
    c = Close(cfg, work)
    for f in (frames if frames is not None else range(SCENE)): c.frame(f)
