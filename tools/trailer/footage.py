"""Frames in and out of the trailer, and the colour and timing facts every scene shares.

The trailer is 1280x720 at 30 fps. Every script scene (a room shot or a close-up) is exactly 277 frames,
16 beats of the 104 BPM soundtrack, and every cut falls on the same beat."""
import json, subprocess
from pathlib import Path
import numpy as np, cv2

REPO = Path(__file__).resolve().parents[2]
W, H, FPS = 1280, 720, 30
SCENE = 277                      # frames per scene: 16 beats at 104 BPM
BPM = 104
TOKENS = json.loads((REPO / 'tools/lib/tokens.json').read_text())

def read(src, start, count=1):
    """Exact frames by index, as BGR arrays. (OpenCV's own seeking lands on the wrong frame: use this.)"""
    p = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{start / FPS:.6f}', '-i', str(src), '-frames:v', str(count),
                        '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.uint8).reshape(-1, H, W, 3)

def stream(src, start=0, count=10 ** 7):
    """Frames one at a time, for a pass over a long stretch without holding it all in memory."""
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{start / FPS:.6f}', '-i', str(src), '-frames:v', str(count),
                          '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    n = W * H * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)
    p.wait()

def cuts(src, start=0, count=10 ** 7, threshold=18):
    """Frames where the picture jumps (a cut), with how far it jumped. Tab switches and colour changes inside a
    scene show up from about 9; the scene cuts are well above 18."""
    prev, out = None, []
    for i, f in enumerate(stream(src, start, count)):
        g = f[::4, ::4].astype(np.int16)
        if prev is not None:
            d = float(np.abs(g - prev).mean())
            if d > threshold: out.append((start + i, round(d, 1)))
        prev = g
    return out

# ---- colour: every room and close-up is white objects lit by one coloured light, so a scene can be moved to
# another script's colour by keeping each pixel's lightness and colourfulness and turning only its hue (in Lab).
def hex_rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def lab_dir(rgb):
    """The direction of a colour in Lab's a/b plane."""
    v = cv2.cvtColor(np.uint8([[rgb[::-1]]]), cv2.COLOR_BGR2LAB)[0, 0].astype(np.float32)[1:] - 128
    return v / np.linalg.norm(v)

def scene_dir(bgr, box=(60, 60, 760, 640)):
    """The colour a frame is lit in, as a Lab direction (the colourful pixels, weighted by how colourful)."""
    x0, y0, x1, y1 = box
    lab = cv2.cvtColor(bgr[y0:y1, x0:x1], cv2.COLOR_BGR2LAB).astype(np.float32)
    a, b = lab[..., 1] - 128, lab[..., 2] - 128; c = np.sqrt(a * a + b * b); m = c > 20
    v = np.array([(a * c)[m].sum(), (b * c)[m].sum()]); return v / np.linalg.norm(v)

def recolor(bgr, d, spread=0.0):
    """Turn every pixel's colour toward Lab direction d. spread keeps a share of the original hue differences."""
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    a, b = lab[..., 1] - 128, lab[..., 2] - 128; C = np.sqrt(a * a + b * b)
    ang = np.full(C.shape, np.arctan2(d[1], d[0]), np.float32)
    if spread:
        own = np.arctan2(b, a); ref = np.arctan2(*np.median(np.stack([b, a]).reshape(2, -1), axis=1))
        ang = ang + np.angle(np.exp(1j * (own - ref))) * spread
    lab[..., 1] = np.clip(C * np.cos(ang) + 128, 0, 255); lab[..., 2] = np.clip(C * np.sin(ang) + 128, 0, 255)
    return cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2BGR)

def turn(d0, d1, k):
    """A Lab direction k of the way from d0 to d1."""
    v = np.asarray(d0) * (1 - k) + np.asarray(d1) * k; return v / np.linalg.norm(v)

def smooth(x):
    x = min(1.0, max(0.0, x)); return x * x * (3 - 2 * x)
