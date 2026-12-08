#!/usr/bin/env python3
"""After key.py: recolor Max's shirt red (art/body.png) and make art/glass-empty.png from art/glass.png."""
from pathlib import Path
from PIL import Image
import numpy as np
B = Path(__file__).resolve().parent

a = np.asarray(Image.open(B / 'art/body.png').convert('RGBA')).astype(float) / 255
rgb = a[..., :3]; lum = rgb @ [.3, .59, .11]; cloth = (lum > .42) & (a[..., 3] > 0)
L = .55 + .45 * np.clip((lum - .42) / .58, 0, 1) ** .6  # keep shading, flatten the stripes
red = np.stack([.86 * L + .08, .16 * L + .02, .17 * L + .03], -1)
k = np.clip((lum - .38) / .08, 0, 1)[..., None] * cloth[..., None]  # dark ink outline stays
out = a.copy(); out[..., :3] = rgb * (1 - k) + red * k
Image.fromarray((out * 255).astype(np.uint8), 'RGBA').save(B / 'art/body.png')

g = np.asarray(Image.open(B / 'art/glass.png').convert('RGBA')).astype(float)
r, b, al = g[..., 0], g[..., 2], g[..., 3]; yy = np.arange(g.shape[0])[:, None] * np.ones((1, g.shape[1]))
water = (b > r + 12) & (yy > g.shape[0] * .33) & (al > 0)
e = g.copy(); e[water, :3] = [236, 228, 246]; e[water, 3] = al[water] * .45
Image.fromarray(e.astype(np.uint8), 'RGBA').save(B / 'art/glass-empty.png')
print('ok')
