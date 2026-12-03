"""Cut generated mood frames out of their white background.

Put the raw images in assets/moods/raw/ named like the frames (1-neutral.png, 2-bored.png, ...),
then run:  python tools/cutout.py
Writes assets/moods/<name>.webp with a transparent background. Every frame gets the same crop, so frames
generated with the head in the same place stay aligned when they swap.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, out = Path("assets/moods/raw"), Path("assets/moods")
# Same crop for every frame (head box + margin, for the 896x1200 frames) so they stay aligned.
CROP = (175, 160, 730, 1055)
files = sorted(p for p in src.glob("*") if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"})
if not files:
    raise SystemExit(f"No images in {src}/ - add e.g. 1-neutral.png and run again.")

for p in files:
    im = Image.open(p).convert("RGBA")  # inputs that already have transparency: put them on white first
    img = np.asarray(Image.alpha_composite(Image.new("RGBA", im.size, "white"), im).convert("RGB"))
    m = nd.binary_closing(img.min(2) < 232, iterations=2)  # anything that isn't near-white background
    lab, n = nd.label(m)
    if not n:
        print(f"skip {p.name}: no subject found")
        continue
    m = nd.binary_fill_holes(lab == np.argmax(nd.sum(m, lab, range(1, n + 1))) + 1)  # biggest blob = the head
    alpha = (nd.gaussian_filter(m.astype(float), 0.7) * 255).astype(np.uint8)  # 1px soft edge
    Image.fromarray(np.dstack([img, alpha])).crop(CROP).save(out / f"{p.stem}.webp", quality=90)
    print(f"{p.name} -> {out / (p.stem + '.webp')}  ({m.mean():.0%} of frame)")
