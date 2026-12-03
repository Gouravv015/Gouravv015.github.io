"""Minimal line-art illustrations for the Work cards (assets/work/*.webp).

  python tools/project_art.py

Dark panel tinted toward the card's colour, faint dot grid, a soft glow, and one simple diagram per project
in cream + that card's colour (matching drum.js: blue, orange, green, purple, pink, gold).
Drawn at 2x and downsampled so the lines stay smooth. Needs Pillow + numpy.
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, S = 600, 800, 2                       # output size; supersampling
CREAM, MUTE = (242, 239, 233), (242, 239, 233, 70)
RED = (240, 45, 58)  # the accent of the image being drawn: set per project to its card colour (below)
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
OUT = "assets/work/"


def font(px):
    for name in ("consola.ttf", "DejaVuSansMono.ttf"):
        try:
            return ImageFont.truetype(name, px * S)
        except OSError:
            pass
    return ImageFont.load_default()


def canvas(glow_at=(0.5, 0.45)):
    t = np.linspace(0, 1, H * S)[:, None, None]                     # vertical gradient
    base = np.concatenate([23 - 9 * t, 23 - 9 * t, 26 - 10 * t], axis=2)
    grad = np.concatenate([base * 0.9 + np.array(RED) * 0.06, np.full_like(t, 255)], axis=2)  # dark, tinted toward the accent
    im = Image.fromarray(np.repeat(grad, W * S, axis=1).astype(np.uint8), "RGBA")
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    gx, gy = glow_at[0] * W * S, glow_at[1] * H * S
    ImageDraw.Draw(glow).ellipse([gx - 260 * S, gy - 260 * S, gx + 260 * S, gy + 260 * S], fill=RED + (70,))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(120 * S)))
    d = ImageDraw.Draw(im)
    for y in range(24, H, 24):              # dot grid
        for x in range(24, W, 24):
            d.ellipse([(x - 1) * S, (y - 1) * S, (x + 1) * S, (y + 1) * S], fill=(242, 239, 233, 22))
    return im, ImageDraw.Draw(im)


def s(*v):
    return [a * S for a in v]


def rrect(d, box, r=14, outline=CREAM, fill=None, w=2):
    d.rounded_rectangle(s(*box), radius=r * S, outline=outline, fill=fill, width=w * S)


def lines(d, x, y, widths, gap=16, col=(242, 239, 233, 90), w=3):
    for i, lw in enumerate(widths):
        d.line(s(x, y + i * gap, x + lw, y + i * gap), fill=col, width=w * S)


def save(im, name):
    im.resize((W, H), Image.LANCZOS).convert("RGB").save(OUT + name, "WEBP", quality=86)


# 01 Hybrid RAG: a fan of documents, dense + sparse signals merging, ranked results
RED = hexrgb("#1f4bff")
im, d = canvas((0.45, 0.4))
for i, ang in enumerate((-14, -7, 0)):
    doc = Image.new("RGBA", (230 * S, 290 * S), (0, 0, 0, 0))
    dd = ImageDraw.Draw(doc)
    dd.rounded_rectangle([2 * S, 2 * S, 228 * S, 288 * S], radius=16 * S, fill=(28, 28, 32, 255), outline=CREAM if i == 2 else (242, 239, 233, 120), width=2 * S)
    lines(dd, 26, 40, [150, 170, 120, 160, 90, 140, 170, 110], gap=26)
    if i == 2:
        dd.rounded_rectangle(s(26, 128, 176, 148), radius=6 * S, fill=RED + (200,))
    doc = doc.rotate(ang, resample=Image.BICUBIC, expand=True)
    im.alpha_composite(doc, (int((150 + i * 26) * S), int((120 + i * 8) * S)))
d = ImageDraw.Draw(im)
for i, (lbl, w) in enumerate((("DENSE", 300), ("BM25", 230), ("RERANK", 170))):
    y = 560 + i * 54
    d.text(s(70, y - 6), lbl, font=font(14), fill=(242, 239, 233, 150))
    rrect(d, (190, y - 8, 190 + w, y + 18), r=8, outline=None, fill=RED + (255,) if i == 0 else (242, 239, 233, 60), w=0)
d.text(s(70, 730), "56% -> 87%", font=font(20), fill=CREAM)
save(im, "rag.webp")

# 02 Grounded Agents: an answer bubble whose claims point to the sources they cite
RED = hexrgb("#ff4a1c")
im, d = canvas((0.5, 0.35))
rrect(d, (70, 110, 530, 360), r=26, fill=(28, 28, 32, 255))
d.polygon(s(120, 358, 160, 358, 118, 400), fill=(28, 28, 32, 255), outline=None)
d.line(s(120, 358, 118, 400, 160, 359), fill=CREAM, width=2 * S)
lines(d, 106, 160, [300, 260, 330, 200], gap=40, col=(242, 239, 233, 110), w=5)
for (x, y, n) in ((420, 150, "1"), (318, 230, "2")):
    rrect(d, (x, y, x + 52, y + 30), r=10, outline=None, fill=RED + (255,), w=0)
    d.text(s(x + 15, y + 5), f"[{n}]", font=font(15), fill=CREAM)
for i, (x, y) in enumerate(((150, 520), (350, 560))):
    rrect(d, (x, y, x + 140, y + 170), r=12, outline=(242, 239, 233, 160), fill=(24, 24, 28, 255))
    lines(d, x + 20, y + 30, [90, 100, 70, 95, 60], gap=22)
    d.text(s(x + 18, y + 135), f"SRC {i + 1}", font=font(13), fill=(242, 239, 233, 150))
d.line(s(446, 180, 446, 330, 230, 330, 220, 520), fill=RED + (230,), width=2 * S, joint="curve")
d.line(s(344, 260, 344, 300, 420, 300, 420, 560), fill=RED + (230,), width=2 * S, joint="curve")
d.text(s(70, 740), "45% -> 90% GROUNDED", font=font(18), fill=CREAM)
save(im, "agents.webp")

# 03 MCP Host: agents on one side, the host in the middle, remote tools around it
RED = hexrgb("#0f9d6b")
im, d = canvas((0.5, 0.5))
cx, cy = 300, 400
tools = [(300, 140), (510, 290), (510, 510), (300, 660), (90, 510), (90, 290)]
for (x, y) in tools:
    d.line(s(cx, cy, x, y), fill=(242, 239, 233, 80), width=2 * S)
    mx, my = (cx + x) / 2, (cy + y) / 2
    d.ellipse(s(mx - 5, my - 5, mx + 5, my + 5), fill=RED + (255,))
for i, (x, y) in enumerate(tools):
    rrect(d, (x - 52, y - 30, x + 52, y + 30), r=12, outline=(242, 239, 233, 170), fill=(26, 26, 30, 255))
    d.text(s(x - 34, y - 9), f"tool_{i + 1}", font=font(15), fill=(242, 239, 233, 190))
rrect(d, (cx - 86, cy - 56, cx + 86, cy + 56), r=20, outline=None, fill=RED + (255,), w=0)
d.text(s(cx - 30, cy - 16), "MCP", font=font(26), fill=CREAM)
save(im, "mcp.webp")

# 04 Aegis: a shield that inspects tool calls; one is let through, one is stopped
RED = hexrgb("#7a2cff")
im, d = canvas((0.5, 0.42))
shield = [(300, 120), (470, 180), (460, 380), (300, 520), (140, 380), (130, 180)]
d.polygon([v * S for p in shield for v in p], fill=(28, 28, 32, 255))
d.line([v * S for p in shield + shield[:1] for v in p], fill=CREAM, width=3 * S, joint="curve")
for y in range(190, 420, 26):
    d.line(s(170, y, 430, y), fill=(242, 239, 233, 28), width=2 * S)
d.line(s(240, 320, 285, 365, 370, 260), fill=RED + (255,), width=10 * S, joint="curve")
for i, (lbl, ok) in enumerate((("read_file   ok", True), ("delete_all  BLOCKED", False))):
    y = 600 + i * 62
    rrect(d, (90, y, 510, y + 44), r=10, outline=(242, 239, 233, 120) if ok else RED + (255,), fill=(24, 24, 28, 255))
    d.ellipse(s(108, y + 15, 122, y + 29), fill=(242, 239, 233, 160) if ok else RED + (255,))
    d.text(s(136, y + 12), lbl, font=font(16), fill=CREAM if ok else RED)
save(im, "aegis.webp")

# 05 BUDDY: interview chat, a score, and a week-by-week plan
RED = hexrgb("#c2185b")
im, d = canvas((0.5, 0.4))
rrect(d, (70, 110, 400, 200), r=20, fill=(28, 28, 32, 255))
lines(d, 98, 140, [240, 180], gap=30, w=5)
rrect(d, (200, 230, 530, 320), r=20, outline=None, fill=RED + (255,), w=0)
lines(d, 228, 260, [250, 170], gap=30, col=(242, 239, 233, 200), w=5)
d.arc(s(200, 360, 400, 560), 135, 405, fill=(242, 239, 233, 60), width=12 * S)
d.arc(s(200, 360, 400, 560), 135, 345, fill=RED + (255,), width=12 * S)
d.text(s(262, 436), "82", font=font(40), fill=CREAM)
for i in range(4):
    x = 110 + i * 125
    d.ellipse(s(x - 10, 640, x + 10, 660), fill=RED + (255,) if i < 2 else (242, 239, 233, 90))
    d.text(s(x - 22, 676), f"WK {i + 1}", font=font(14), fill=(242, 239, 233, 150))
d.line(s(110, 650, 485, 650), fill=(242, 239, 233, 60), width=2 * S)
d.line(s(110, 650, 235, 650), fill=RED + (255,), width=3 * S)
save(im, "buddy.webp")

# 06 AI Scorecard: a readiness gauge over the quiz that feeds it
RED = hexrgb("#a86f00")
im, d = canvas((0.5, 0.32))
d.arc(s(120, 120, 480, 480), 180, 360, fill=(242, 239, 233, 60), width=18 * S)
d.arc(s(120, 120, 480, 480), 180, 300, fill=RED + (255,), width=18 * S)
a = math.radians(300)
d.line(s(300, 300, 300 + 150 * math.cos(a), 300 + 150 * math.sin(a)), fill=CREAM, width=5 * S)
d.ellipse(s(288, 288, 312, 312), fill=CREAM)
d.text(s(232, 330), "READY 67%", font=font(18), fill=CREAM)
for i, on in enumerate((True, False, True, False)):
    y = 440 + i * 70
    rrect(d, (100, y, 500, y + 50), r=12, outline=(242, 239, 233, 110), fill=(24, 24, 28, 255))
    box = (122, y + 14, 144, y + 36)
    rrect(d, box, r=5, outline=RED + (255,) if on else (242, 239, 233, 140), fill=RED + (255,) if on else None)
    lines(d, 166, y + 25, [220 - i * 30], col=(242, 239, 233, 110), w=5)
save(im, "scorecard.webp")
print("done")

# 07 More on GitHub: a stack of repos, the newest one lit, and a big arrow out
RED = hexrgb("#F02D3A")
im, d = canvas((0.6, 0.35))
repos = ["BUDDY", "HealthSphere", "RetailSense", "StudyMate-AI", "CropAI", "STOCKLENSE"]
for i, name in enumerate(repos):
    y = 330 + i * 66
    on = i == 0
    rrect(d, (70, y, 470, y + 50), r=12, outline=RED + (255,) if on else (242, 239, 233, 110), fill=(24, 24, 28, 255))
    d.ellipse(s(90, y + 18, 104, y + 32), fill=RED + (255,) if on else (242, 239, 233, 120))
    d.text(s(120, y + 14), name, font=font(17), fill=CREAM)
d.line(s(330, 250, 500, 80), fill=RED + (255,), width=14 * S)
d.line(s(390, 80, 500, 80, 500, 190), fill=RED + (255,), width=14 * S, joint="curve")
d.text(s(70, 120), "github.com/", font=font(22), fill=(242, 239, 233, 170))
d.text(s(70, 152), "AKHIL-SAURABH", font=font(26), fill=CREAM)
save(im, "github.webp")
print("done 7")
