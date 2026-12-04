"""Bake the paper-cutout outline and drop shadow into the sticker and preloader images.

The site used to draw these with a chain of five CSS drop-shadow() filters per image, which the browser re-renders
whenever the element moves inside the 3D book (a big cause of lag on weaker devices). Baked once, they're free.

  python tools/bake_cutouts.py

Reads the un-outlined originals from the git commit below (so running it twice doesn't outline twice) and writes the
baked webps over assets/. Every image gets the same transparent margin, PAD x its width on each side; the CSS
widens the <img> by that much (style.css: --bake-pad) so the subject stays the same size on the page.
"""
import io
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SOURCE = "33c415d"  # last commit with the original (un-baked) images
PAD = 0.12          # margin on each side, as a fraction of the original image width (keep in sync with style.css)

# name: (css px the image is drawn at (width) at 1280x800, outline css px, shadow y, shadow blur css px, shadow rgba)
STICKER = (3, 4, 4, (40, 20, 0, 0.35))
JOBS = {
    **{f"assets/stickers/{n}.webp": (w, *STICKER) for n, w in {
        "ronaldo": 193, "bruce": 174, "curry": 77, "shelby": 155, "jin": 145, "bmw": 319,
        "stark": 251, "spidey": 155, "porsche": 261, "build": 145}.items()},  # tesla and kobe are polaroids: no outline
}
for n in ["1-neutral", "2-bored", "3-impatient", "4-excited", "5-wink"]:
    JOBS[f"assets/moods/{n}.webp"] = (None, 4, 10, 14, (0, 0, 0, 0.22))  # drawn 448px tall: width worked out below


def original(path):
    data = subprocess.run(["git", "show", f"{SOURCE}:{path}"], cwd=ROOT, capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(data)).convert("RGBA")


def disc(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r


for path, (css_w, outline, sy, blur, (sr, sg, sb, sa)) in JOBS.items():
    im = original(path)
    w, h = im.size
    if css_w is None:
        css_w = 448 * w / h
    s = w / css_w  # image px per css px
    p = round(PAD * w)
    canvas = Image.new("RGBA", (w + 2 * p, h + 2 * p))
    canvas.paste(im, (p, p))
    a = np.asarray(canvas)[..., 3].astype(np.float32) / 255
    r = max(1, round(outline * s))
    cut = nd.maximum_filter(a, footprint=disc(r))  # the paper edge around the subject
    shadow = nd.shift(nd.gaussian_filter(cut, blur / 2 * s), (sy * s, 0), order=1) * sa
    # paint: shadow, then the cream paper, then the picture
    out = np.zeros((*a.shape, 4), np.float32)
    def over(rgb, alpha):
        da = out[..., 3]
        na = alpha + da * (1 - alpha)
        for c in range(3):
            out[..., c] = np.where(na > 0, (rgb[c] * alpha + out[..., c] * da * (1 - alpha)) / np.maximum(na, 1e-6), 0)
        out[..., 3] = na
    over((sr, sg, sb), shadow)
    paper = (0xfb, 0xf8, 0xf1) if "stickers" in path else (255, 255, 255)
    over(paper, cut)
    src = np.asarray(canvas).astype(np.float32)
    over([src[..., c] for c in range(3)], a)
    rgba = np.dstack([np.clip(out[..., :3], 0, 255), np.clip(out[..., 3] * 255, 0, 255)]).astype(np.uint8)
    Image.fromarray(rgba).save(ROOT / path, "WEBP", quality=86, method=6)
    print(path, im.size, "->", (w + 2 * p, h + 2 * p), f"outline {r}px")
