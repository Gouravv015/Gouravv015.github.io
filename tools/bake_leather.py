"""Pre-render the book's pebbled-leather grain (was a live SVG feTurbulence + feDiffuseLighting filter in style.css,
re-rendered by the browser whenever the cover was re-rasterised). A seamless 260px greyscale tile, lit the same way:
fractal noise as a height map, light from azimuth 235, elevation 55, surface scale 1.8.

  python tools/bake_leather.py
"""
from pathlib import Path
import numpy as np
from PIL import Image

N, rng = 260, np.random.default_rng(7)
f = np.fft.fftfreq(N)
fr = np.hypot(*np.meshgrid(f, f))
h = np.zeros((N, N))
for o in range(3):  # 3 octaves of band-limited noise around base frequency .6 cycles/px (FFT noise tiles seamlessly)
    band = np.exp(-((fr - 0.6 / 2 ** (o + 1)) ** 2) / (2 * (0.05 / 2 ** o) ** 2))
    h += np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * band)) / 2 ** o
h = (h - h.min()) / (h.max() - h.min())
hs = h * 1.8 * 4  # periodic differences, so the tile has no seam
gx, gy = (np.roll(hs, -1, 1) - np.roll(hs, 1, 1)) / 2, (np.roll(hs, -1, 0) - np.roll(hs, 1, 0)) / 2
az, el = np.radians(235), np.radians(55)
L = np.array([np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el)])
n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
lit = np.clip(n @ L, 0, 1)
Image.fromarray((lit * 255).astype(np.uint8), "L").save(Path(__file__).resolve().parent.parent / "assets/leather-grain.webp", "WEBP", quality=80)
print("ok", lit.mean().round(3), lit.std().round(3))
