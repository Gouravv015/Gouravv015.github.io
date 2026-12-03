"""Make assets/hero-face.webp from a portrait: crop, cut out of the black backdrop, boost local contrast.

  python tools/hero_face.py <portrait.jpg> assets/hero-face.webp"""

import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
src, dst = sys.argv[1:3]
im = Image.open(src).convert("RGB").crop((430, 10, 1170, 1000))
soft = np.asarray(im.convert("L").filter(ImageFilter.GaussianBlur(7))).astype(np.int16)
m = Image.fromarray(((soft < 6) * 255).astype(np.uint8), "L").copy()
W, H = m.size
for s in [(x, 0) for x in range(0, W, 4)] + [(x, y) for y in range(0, H, 4) for x in (0, W - 1)]:
    if m.getpixel(s) == 255: ImageDraw.floodfill(m, s, 128)
fg = np.asarray(m) != 128
def hull(pts):
    pts = sorted(set(pts)); cross = lambda o, a, b: (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]); lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]
mask = Image.fromarray((fg * 255).astype(np.uint8), "L"); d = ImageDraw.Draw(mask)
ys, xs = np.nonzero(fg[:int(H * 0.33)]); d.polygon(hull(list(zip(xs.tolist(), ys.tolist()))), fill=255)  # hair
for y in range(int(H * 0.78), H):  # neck shadow
    row = np.nonzero(fg[y])[0]
    if len(row): d.line([(int(row.min()), y), (int(row.max()), y)], fill=255)
alpha = mask.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
# local contrast: push each pixel away from its neighbourhood average, so brows, eyes, nose and mouth
# separate from the evenly lit skin once it's reduced to ~90 characters across
rgb = np.asarray(im).astype(float)
L = rgb.mean(axis=2)
Lb = np.asarray(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.GaussianBlur(28))).astype(float)
L2 = np.clip(Lb * 0.55 + (L - Lb) * 2.2 + L * 0.45, 0, 255)
rgb = np.clip(rgb * (L2 / np.maximum(L, 1))[..., None], 0, 255).astype(np.uint8)
out = Image.fromarray(rgb); out.putalpha(alpha)
out.resize((270, 362), Image.LANCZOS).save(dst, "WEBP", quality=88)
