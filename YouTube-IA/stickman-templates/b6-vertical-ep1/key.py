#!/usr/bin/env python3
"""Green-screen cut-out for the user's painted character/prop PNGs -> art/<name>.png (RGBA, untrimmed)."""
import glob, os, numpy as np, cv2
from PIL import Image
for f in sorted(glob.glob('src/[CP]*.png')):
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    green = g - np.maximum(r, b)                       # >0 where green dominates
    alpha = np.clip(1 - (green - 40) / 120, 0, 1)      # soft edge
    m = (alpha > .5).astype(np.uint8)                  # keep the largest blobs only (drop specks)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 2000])
    alpha = alpha * cv2.dilate(keep.astype(np.uint8), np.ones((5, 5), np.uint8))
    a[..., 1] = np.minimum(g, np.maximum(r, b) + 10)  # despill green fringe
    out = np.dstack([a, alpha * 255]).astype(np.uint8)
    name = os.path.basename(f)[3:]
    Image.fromarray(out, 'RGBA').save(f'art/{name}')
    print(name, Image.fromarray(out).getbbox())
