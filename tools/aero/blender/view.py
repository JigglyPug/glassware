"""Turns a linear EXR from the Blender scenes into a JPEG to look at, through build.py's own curve."""
import sys, os, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy
from PIL import Image, ImageFilter
import build as B

def box(a, r, axis):
    """A running mean of width 2r+1 along one axis, edges held."""
    r = int(max(1, round(r))); pad = [(0, 0)] * a.ndim; pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode='edge'), axis=axis, dtype=np.float64)
    n = a.shape[axis]
    return ((np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis=axis) - np.take(c, range(0, n), axis=axis)) / (2 * r + 1)).astype(np.float32)

def blur(a, sigma):
    """About a Gaussian of this sigma: three box passes each way."""
    r = sigma * 0.87
    for _ in range(3): a = box(box(a, r, 0), r, 1)
    return a

def glow(a, strength=0.28, radii=(6, 24, 70)):
    """The era's glow: the picture blurred at three sizes and added back. A blur is linear, so it can go on the black
    and white wax renders alike and the recolour still holds. Radii are for a 1080-line picture, scaled to this one."""
    h = a.shape[0]; out = a.copy()
    for r in radii:
        rr = max(1, r * h / 1080)
        b = blur(a, rr)
        out += b * strength / len(radii)
    return out

def read_exr(p):
    img = bpy.data.images.load(p); w, h = img.size
    a = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1, :, :3]
    bpy.data.images.remove(img); return a

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    Image.fromarray(B.tonemap(glow(np.maximum(read_exr(src), 0)))).save(out, quality=90); print(out)
