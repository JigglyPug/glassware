#!/usr/bin/env python3
"""Draws the caustic light tile Aero Bubble ripples over its scenes and panels.

    python3 tools/aero/caustic.py      # writes assets/aero/sprites/caustic.webp

A seamless 512px tile: white, with the light's brightness in its alpha. It is the well-known tileable water
caustic (an iterated warp of a 2pi-periodic field, so the tile wraps on both edges), drawn once at a fixed moment.
Aero Bubble moves two copies of it across each other, which is what makes the light look alive.
"""
import os
import numpy as np
from PIL import Image

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
N, TAU, T = 512, 6.283185307, 13.0


def tile():
    u = (np.arange(N) + 0.5)/N
    x, y = np.meshgrid(u*TAU, u*TAU)
    px, py = x - 250.0, y - 250.0
    ix, iy = px.copy(), py.copy()
    c, inten = np.ones_like(px), 0.005
    for n in range(5):
        t = T*(1.0 - 3.5/(n + 1))
        ix, iy = px + np.cos(t - ix) + np.sin(t + iy), py + np.sin(t - iy) + np.cos(t + ix)
        c += 1.0/np.hypot(px/(np.sin(ix + t)/inten), py/(np.cos(iy + t)/inten))
    c /= 5.0
    c = 1.17 - c**1.4
    v = np.abs(c)**8
    return np.clip(v/np.percentile(v, 99.7), 0, 1)


if __name__ == '__main__':
    v = tile()
    a = (np.clip((v - 0.05)/0.95, 0, 1)**1.15*255).astype(np.uint8)   # the faint haze between the lines pulled back
    img = np.dstack([np.full_like(a, 255)]*3 + [a])
    out = f'{R}/assets/aero/sprites/caustic.webp'
    Image.fromarray(img, 'RGBA').save(out, 'WEBP', quality=82, method=6)
    # the wrap must be seamless: the last column and row continue into the first
    e = max(abs(int(a[:, 0].mean()) - int(a[:, -1].mean())), abs(int(a[0].mean()) - int(a[-1].mean())))
    print(out, os.path.getsize(out), 'bytes; edge difference', e)
