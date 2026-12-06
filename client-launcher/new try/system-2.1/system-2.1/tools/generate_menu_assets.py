"""Generates the VYLO title-screen art that ships in the mod.

The title screen loads the four backdrops from
`assets/system/textures/gui/menu/bg_1.png` .. `bg_4.png` and blurs them at
runtime. Drop replacements with the same names to use your own art.

Run from the project root:  python tools/generate_menu_assets.py
"""

from __future__ import annotations

import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.join("src", "main", "resources", "assets", "system", "textures")
MENU = os.path.join(ROOT, "gui", "menu")
os.makedirs(MENU, exist_ok=True)

random.seed(7)


# --------------------------------------------------------------------------- helpers
def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))


def vertical_gradient(size, stops):
    """stops = [(position 0..1, (r,g,b)), ...]"""
    w, h = size
    img = Image.new("RGB", (1, h))
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        for i in range(len(stops) - 1):
            p0, c0 = stops[i]
            p1, c1 = stops[i + 1]
            if p0 <= t <= p1:
                px[0, y] = lerp(c0, c1, (t - p0) / max(1e-6, p1 - p0))
                break
        else:
            px[0, y] = stops[-1][1]
    return img.resize(size)


def glow_layer(size, spots):
    """Smooth radial glows with alpha reaching exactly zero at the radius."""
    import numpy as np

    w, h = size
    canvas = np.zeros((h, w, 3), dtype=np.float32)
    alpha = np.zeros((h, w), dtype=np.float32)

    for x, y, radius, color, strength in spots:
        x0, x1 = max(0, int(x - radius)), min(w, int(x + radius) + 1)
        y0, y1 = max(0, int(y - radius)), min(h, int(y + radius) + 1)
        if x0 >= x1 or y0 >= y1:
            continue

        yy, xx = np.mgrid[y0:y1, x0:x1]
        d = np.sqrt((xx - x) ** 2 + (yy - y) ** 2) / max(1.0, radius)
        a = np.clip(1.0 - d, 0.0, 1.0) ** 2.4 * (strength / 255.0)

        rgb = np.array(color, dtype=np.float32)
        canvas[y0:y1, x0:x1] += rgb * a[..., None]
        alpha[y0:y1, x0:x1] = np.clip(alpha[y0:y1, x0:x1] + a, 0.0, 1.0)

    # Resolve accumulated colour against the accumulated alpha, then premultiply.
    safe = np.maximum(alpha, 1e-5)[..., None]
    rgb = np.clip(canvas / safe, 0, 255).astype(np.uint8)
    a8 = (alpha * 255).astype(np.uint8)
    out = np.dstack([rgb, a8])
    return Image.fromarray(out, "RGBA")


def bokeh_layer(size, discs):
    """Soft-edged out-of-focus light discs: (x, y, radius, color, alpha)."""
    import numpy as np

    w, h = size
    canvas = np.zeros((h, w, 3), dtype=np.float32)
    alpha = np.zeros((h, w), dtype=np.float32)

    for x, y, radius, color, strength in discs:
        x0, x1 = max(0, int(x - radius)), min(w, int(x + radius) + 1)
        y0, y1 = max(0, int(y - radius)), min(h, int(y + radius) + 1)
        if x0 >= x1 or y0 >= y1:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1]
        d = np.sqrt((xx - x) ** 2 + (yy - y) ** 2) / max(1.0, radius)
        # flat-ish centre with a soft rim, like a defocused point light
        a = np.clip((1.0 - d) / 0.32, 0.0, 1.0) ** 1.4 * (strength / 255.0)
        rgb = np.array(color, dtype=np.float32)
        canvas[y0:y1, x0:x1] += rgb * a[..., None]
        alpha[y0:y1, x0:x1] = np.clip(alpha[y0:y1, x0:x1] + a * 0.85, 0.0, 1.0)

    safe = np.maximum(alpha, 1e-5)[..., None]
    rgb = np.clip(canvas / safe, 0, 255).astype(np.uint8)
    a8 = (alpha * 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, a8]), "RGBA")


def stars(draw, size, count, color=(210, 200, 255)):
    w, h = size
    for _ in range(count):
        x = random.uniform(0, w)
        y = random.uniform(0, h * 0.62)
        a = random.randint(50, 190) * (1 - (y / (h * 0.75)) * 0.55)
        r = random.choice([1, 1, 1, 1, 2])
        draw.ellipse((x, y, x + r, y + r), fill=color + (int(a),))


def conifer(draw, x, base_y, height, width, color):
    """Layered spruce silhouette."""
    tiers = 5
    for i in range(tiers):
        t = i / tiers
        y0 = base_y - height * (0.18 + t * 0.82)
        y1 = base_y - height * (0.0 + t * 0.72)
        half = width * (0.15 + t * 0.85) / 2
        draw.polygon([(x, y0), (x - half, y1), (x + half, y1)], fill=color)


def butterfly(layer, x, y, size, color, alpha):
    """Four-lobed glowing butterfly, like the client logo silhouette."""
    w = int(size * 2)
    sprite = Image.new("RGBA", (w, w), (0, 0, 0, 0))
    d = ImageDraw.Draw(sprite)
    c = w / 2
    for sx in (-1, 1):
        for sy, scale in ((-1, 1.0), (1, 0.72)):
            bx = c + sx * size * 0.48
            by = c + sy * size * 0.34
            rw = size * 0.55 * scale
            rh = size * 0.62 * scale
            d.ellipse((bx - rw, by - rh, bx + rw, by + rh), fill=color + (alpha,))
    sprite = sprite.filter(ImageFilter.GaussianBlur(size * 0.035))
    layer.alpha_composite(sprite, (int(x - c), int(y - c)))
    halo = sprite.filter(ImageFilter.GaussianBlur(size * 0.28))
    layer.alpha_composite(halo, (int(x - c), int(y - c)))


def lantern(layer, x, base_y, post_h, scale=1.0):
    d = ImageDraw.Draw(layer)
    wood = (18, 12, 26, 255)
    warm = (255, 186, 96, 255)
    # post
    d.rectangle((x - 3 * scale, base_y - post_h, x + 3 * scale, base_y), fill=wood)
    # crossbar
    d.rectangle((x - 17 * scale, base_y - post_h, x + 17 * scale, base_y - post_h + 3 * scale), fill=wood)
    # lantern box
    bw, bh = 20 * scale, 26 * scale
    bx = x - bw / 2
    by = base_y - post_h + 3 * scale
    d.rectangle((bx, by, bx + bw, by + bh), fill=wood)
    d.rectangle((bx + 3, by + 4, bx + bw - 3, by + bh - 4), fill=warm)
    # cap
    d.polygon([(x, by - 6 * scale), (bx - 3, by + 1), (bx + bw + 3, by + 1)], fill=wood)


# --------------------------------------------------------------------------- backdrops
def backdrop_lantern_garden():
    size = (1280, 720)
    w, h = size
    img = vertical_gradient(size, [
        (0.00, (7, 5, 18)),
        (0.36, (20, 13, 44)),
        (0.62, (43, 27, 83)),
        (0.72, (69, 42, 112)),
        (0.75, (47, 27, 78)),
        (1.00, (8, 5, 18)),
    ]).convert("RGBA")

    img.alpha_composite(glow_layer(size, [
        (980, 120, 150, (170, 140, 255), 55),
        (640, 430, 520, (120, 70, 210), 30),
        (140, 300, 260, (170, 80, 255), 34),
        (1120, 480, 250, (255, 150, 60), 22),
    ]))

    d = ImageDraw.Draw(img)
    stars(d, size, 220)
    # moon
    mx, my, mr = 1000, 118, 52
    d.ellipse((mx - mr, my - mr, mx + mr, my + mr), fill=(238, 233, 255, 255))
    d.ellipse((mx - mr + 14, my - mr + 10, mx - mr + 34, my - mr + 30), fill=(222, 214, 244, 130))
    d.ellipse((mx + 6, my + 2, mx + 24, my + 20), fill=(221, 213, 245, 100))
    d.ellipse((mx - 20, my + 16, mx - 4, my + 30), fill=(224, 217, 246, 90))

    # cloud bands
    clouds = Image.new("RGBA", size, (0, 0, 0, 0))
    cd = ImageDraw.Draw(clouds)
    for i in range(26):
        cx = random.uniform(-50, w + 50)
        cy = random.uniform(150, 430)
        cw = random.uniform(90, 280)
        ch = random.uniform(10, 26)
        cd.ellipse((cx, cy, cx + cw, cy + ch), fill=(86, 62, 140, random.randint(12, 34)))
    img.alpha_composite(clouds.filter(ImageFilter.GaussianBlur(16)))

    # distant tree line
    tree_layer = Image.new("RGBA", size, (0, 0, 0, 0))
    td = ImageDraw.Draw(tree_layer)
    for x in range(-20, w + 40, random.randint(24, 44)):
        hh = random.uniform(120, 260)
        conifer(td, x, 470 - random.uniform(0, 24), hh, random.uniform(50, 100), (16, 11, 30, 255))
    img.alpha_composite(tree_layer.filter(ImageFilter.GaussianBlur(1.4)))

    # mid trees
    tree_layer = Image.new("RGBA", size, (0, 0, 0, 0))
    td = ImageDraw.Draw(tree_layer)
    for x in range(-40, w + 60, random.randint(60, 110)):
        conifer(td, x, 520, random.uniform(200, 340), random.uniform(80, 150), (9, 6, 19, 255))
    img.alpha_composite(tree_layer.filter(ImageFilter.GaussianBlur(2.5)))

    # ground + water
    ground = vertical_gradient(size, [
        (0.00, (0, 0, 0)),
        (0.68, (0, 0, 0)),
        (0.69, (20, 13, 36)),
        (0.76, (13, 8, 26)),
        (1.00, (5, 3, 12)),
    ]).convert("RGBA")
    mask = Image.new("L", size, 0)
    md = ImageDraw.Draw(mask)
    md.rectangle((0, int(h * 0.69), w, h), fill=255)
    img.paste(ground, (0, 0), mask)

    # reflections
    reflections = Image.new("RGBA", size, (0, 0, 0, 0))
    rd = ImageDraw.Draw(reflections)
    for x, color in [(180, (255, 170, 80)), (400, (255, 160, 70)), (640, (255, 175, 90)),
                     (900, (255, 165, 80)), (1140, (255, 150, 60))]:
        for i in range(26):
            rx = x + random.uniform(-26, 26)
            ry = random.uniform(500, 710)
            rw = random.uniform(2, 9) * (1 - (ry - 500) / 260)
            rd.rectangle((rx, ry, rx + max(1, rw), ry + random.uniform(2, 6)),
                         fill=color + (random.randint(20, 75),))
    img.alpha_composite(reflections.filter(ImageFilter.GaussianBlur(1.6)))

    # lanterns (foreground)
    glow = Image.new("RGBA", size, (0, 0, 0, 0))
    for x, by, ph, sc in [(180, 560, 190, 1.0), (400, 540, 150, 0.8),
                          (900, 545, 160, 0.85), (1140, 565, 210, 1.05)]:
        lantern(glow, x, by, ph, sc)
    img.alpha_composite(glow)

    img.alpha_composite(glow_layer(size, [
        (180, 560 - 190 + 18, 90, (255, 175, 80), 110),
        (400, 540 - 150 + 14, 64, (255, 170, 75), 80),
        (900, 545 - 160 + 15, 70, (255, 175, 80), 85),
        (1140, 565 - 210 + 20, 100, (255, 165, 70), 110),
    ]))

    # foreground foliage
    fg = Image.new("RGBA", size, (0, 0, 0, 0))
    fd = ImageDraw.Draw(fg)
    for x in range(0, w, 14):
        fh = random.uniform(30, 90)
        fd.ellipse((x, h - fh, x + random.uniform(20, 60), h + 12), fill=(7, 4, 14, 255))
    img.alpha_composite(fg.filter(ImageFilter.GaussianBlur(3)))

    # butterflies + spores
    bf = Image.new("RGBA", size, (0, 0, 0, 0))
    butterfly(bf, 120, 250, 34, (196, 128, 255), 210)
    butterfly(bf, 700, 300, 14, (186, 110, 255), 150)
    butterfly(bf, 1180, 330, 20, (180, 110, 255), 120)
    img.alpha_composite(bf)

    sp = Image.new("RGBA", size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sp)
    for _ in range(90):
        x = random.uniform(0, w)
        y = random.uniform(240, 690)
        r = random.choice([1, 1, 2, 2, 3])
        c = random.choice([(190, 140, 255), (255, 190, 120), (150, 220, 255)])
        sd.ellipse((x, y, x + r, y + r), fill=c + (random.randint(60, 180),))
    img.alpha_composite(sp.filter(ImageFilter.GaussianBlur(0.6)))

    return img


def backdrop_aurora():
    size = (1280, 720)
    w, h = size
    img = vertical_gradient(size, [
        (0.0, (4, 6, 20)),
        (0.35, (8, 20, 46)),
        (0.58, (18, 42, 72)),
        (0.66, (12, 24, 48)),
        (1.0, (4, 5, 14)),
    ]).convert("RGBA")
    d = ImageDraw.Draw(img)
    stars(d, size, 300)

    aurora = Image.new("RGBA", size, (0, 0, 0, 0))
    ad = ImageDraw.Draw(aurora)
    for band, (color, base) in enumerate([
        ((80, 255, 200), 250), ((140, 110, 255), 300), ((40, 200, 220), 200)
    ]):
        pts_top = []
        pts_bottom = []
        for x in range(-40, w + 60, 20):
            t = x / w
            y = base + math.sin(t * 5.2 + band * 1.7) * 60 + math.sin(t * 11 + band) * 18
            pts_top.append((x, y - 130))
            pts_bottom.append((x, y + 120))
        ad.polygon(pts_top + pts_bottom[::-1], fill=color + (26,))
    img.alpha_composite(aurora.filter(ImageFilter.GaussianBlur(26)))

    # mountains
    m = Image.new("RGBA", size, (0, 0, 0, 0))
    md = ImageDraw.Draw(m)
    for depth, (color, base_y, scale) in enumerate([
        ((22, 28, 54, 255), 470, 1.0),
        ((14, 18, 36, 255), 540, 1.25),
        ((8, 10, 22, 255), 620, 1.6),
    ]):
        pts = [(-60, h)]
        x = -60
        while x < w + 100:
            peak = base_y - random.uniform(90, 230) * scale
            pts += [(x + random.uniform(60, 140) * scale, peak), (x + random.uniform(140, 260) * scale, base_y)]
            x += random.uniform(140, 260) * scale
        pts += [(w + 100, h)]
        md.polygon(pts, fill=color)
    img.alpha_composite(m)

    # snow cap haze
    img.alpha_composite(glow_layer(size, [(640, 470, 420, (150, 190, 255), 20)]))

    # moon
    mx, my, mr = 300, 140, 62
    d.ellipse((mx - mr, my - mr, mx + mr, my + mr), fill=(235, 238, 255, 255))
    img.alpha_composite(glow_layer(size, [(mx, my, 170, (170, 200, 255), 50)]))

    # frozen lake
    lake = Image.new("RGBA", size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(lake)
    for i in range(70):
        y = random.uniform(640, 715)
        x0 = random.uniform(0, w)
        ld.line((x0, y, x0 + random.uniform(40, 200), y), fill=(150, 190, 255, random.randint(10, 30)), width=1)
    img.alpha_composite(lake)

    # pines foreground
    fg = Image.new("RGBA", size, (0, 0, 0, 0))
    fd = ImageDraw.Draw(fg)
    for x in range(-20, w + 40, 34):
        conifer(fd, x, 730, random.uniform(140, 260), random.uniform(50, 90), (3, 5, 12, 255))
    img.alpha_composite(fg.filter(ImageFilter.GaussianBlur(2)))

    sp = Image.new("RGBA", size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sp)
    for _ in range(120):
        x = random.uniform(0, w)
        y = random.uniform(0, h)
        r = random.choice([1, 1, 2])
        sd.ellipse((x, y, x + r, y + r), fill=(180, 240, 255, random.randint(40, 130)))
    img.alpha_composite(sp.filter(ImageFilter.GaussianBlur(0.5)))
    return img


def backdrop_crystal_cave():
    size = (1280, 720)
    w, h = size
    img = vertical_gradient(size, [
        (0.0, (4, 3, 12)),
        (0.45, (11, 8, 28)),
        (0.7, (24, 13, 46)),
        (1.0, (6, 4, 14)),
    ]).convert("RGBA")
    img.alpha_composite(glow_layer(size, [
        (400, 330, 380, (120, 60, 240), 40),
        (900, 380, 420, (40, 210, 220), 34),
        (640, 570, 300, (170, 90, 255), 32),
    ]))

    # ceiling silhouette
    ceil = Image.new("RGBA", size, (0, 0, 0, 0))
    cd = ImageDraw.Draw(ceil)
    pts = [(0, 0), (w, 0)]
    x = w
    while x > 0:
        pts.append((x, random.uniform(80, 220)))
        x -= random.uniform(40, 110)
    cd.polygon(pts, fill=(5, 3, 12, 255))
    img.alpha_composite(ceil.filter(ImageFilter.GaussianBlur(3)))

    # crystal clusters
    crystals = Image.new("RGBA", size, (0, 0, 0, 0))
    cd = ImageDraw.Draw(crystals)

    def cluster(cx, cy, scale, color):
        for i in range(7):
            x = cx + random.uniform(-40, 40) * scale
            hgt = random.uniform(40, 130) * scale
            wd = random.uniform(8, 20) * scale
            tilt = random.uniform(-18, 18) * scale
            cd.polygon([(x - wd / 2, cy), (x + tilt, cy - hgt), (x + wd / 2, cy)],
                       fill=color + (220,))

    cluster(300, 560, 1.2, (150, 95, 255))
    cluster(910, 585, 1.5, (70, 220, 230))
    cluster(1070, 520, 0.9, (150, 95, 255))
    cluster(170, 600, 0.8, (80, 210, 235))
    img.alpha_composite(crystals.filter(ImageFilter.GaussianBlur(0.8)))
    img.alpha_composite(glow_layer(size, [
        (300, 500, 150, (160, 100, 255), 90),
        (910, 520, 190, (70, 230, 240), 90),
        (1070, 470, 100, (160, 100, 255), 70),
    ]))

    # pool
    pool = Image.new("RGBA", size, (0, 0, 0, 0))
    pd = ImageDraw.Draw(pool)
    pd.rectangle((0, 600, w, h), fill=(8, 6, 20, 255))
    for i in range(60):
        y = random.uniform(610, 715)
        x0 = random.uniform(0, w)
        color = random.choice([(120, 220, 240), (160, 110, 255)])
        pd.line((x0, y, x0 + random.uniform(20, 160), y), fill=color + (random.randint(10, 45),), width=1)
    img.alpha_composite(pool.filter(ImageFilter.GaussianBlur(1.4)))

    sp = Image.new("RGBA", size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sp)
    for _ in range(100):
        x = random.uniform(0, w)
        y = random.uniform(100, 680)
        r = random.choice([1, 2, 2, 3])
        sd.ellipse((x, y, x + r, y + r), fill=(160, 220, 255, random.randint(30, 120)))
    img.alpha_composite(sp.filter(ImageFilter.GaussianBlur(0.7)))
    return img


def backdrop_shrine():
    size = (1280, 720)
    w, h = size
    img = vertical_gradient(size, [
        (0.0, (10, 6, 24)),
        (0.4, (34, 18, 62)),
        (0.62, (76, 38, 104)),
        (0.7, (45, 24, 70)),
        (1.0, (8, 5, 16)),
    ]).convert("RGBA")
    d = ImageDraw.Draw(img)
    stars(d, size, 240)
    # moon
    mx, my, mr = 320, 130, 58
    d.ellipse((mx - mr, my - mr, mx + mr, my + mr), fill=(245, 232, 255, 255))
    img.alpha_composite(glow_layer(size, [(mx, my, 200, (255, 180, 230), 45)]))

    # distant hills
    hills = Image.new("RGBA", size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(hills)
    hd.ellipse((-200, 380, 900, 760), fill=(24, 14, 44, 255))
    hd.ellipse((600, 420, 1500, 820), fill=(18, 11, 36, 255))
    img.alpha_composite(hills.filter(ImageFilter.GaussianBlur(8)))

    # torii gate silhouette
    gate = Image.new("RGBA", size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(gate)
    dark = (12, 7, 20, 255)
    gx, gy = 860, 560
    gd.rectangle((gx - 130, gy - 300, gx + 130, gy - 284), fill=dark)
    gd.rectangle((gx - 150, gy - 330, gx + 150, gy - 312), fill=dark)
    gd.rectangle((gx - 108, gy - 300, gx - 88, gy), fill=dark)
    gd.rectangle((gx + 88, gy - 300, gx + 108, gy), fill=dark)
    gd.rectangle((gx - 120, gy - 236, gx + 120, gy - 220), fill=dark)
    img.alpha_composite(gate.filter(ImageFilter.GaussianBlur(1.2)))

    # stone path
    path = Image.new("RGBA", size, (0, 0, 0, 0))
    pd = ImageDraw.Draw(path)
    for i in range(40):
        y = 600 + i * 4
        t = i / 40
        half = 40 + t * 240
        pd.rectangle((gx - half, y, gx + half, y + 10), fill=(30, 22, 42, 255))
    img.alpha_composite(path.filter(ImageFilter.GaussianBlur(4)))

    # blossom trees
    trees = Image.new("RGBA", size, (0, 0, 0, 0))
    td = ImageDraw.Draw(trees)

    def blossom(cx, cy, spread, n=90):
        for _ in range(n):
            a = random.uniform(0, math.tau)
            r = abs(random.gauss(0, 0.45)) * spread
            x = cx + math.cos(a) * r
            y = cy + math.sin(a) * r * 0.62
            rr = random.uniform(9, 30)
            c = random.choice([(255, 160, 210), (230, 120, 190), (255, 190, 225)])
            td.ellipse((x - rr, y - rr, x + rr, y + rr), fill=c + (random.randint(50, 110),))

    td.rectangle((150, 420, 172, 730), fill=(18, 9, 26, 255))
    td.rectangle((1110, 380, 1134, 730), fill=(18, 9, 26, 255))
    img.alpha_composite(trees)
    blossoms = Image.new("RGBA", size, (0, 0, 0, 0))
    blossom(160, 360, 230)
    blossom(1120, 320, 260)
    img.alpha_composite(blossoms.filter(ImageFilter.GaussianBlur(2.2)))

    # hanging lanterns
    lights = Image.new("RGBA", size, (0, 0, 0, 0))
    for x, y in [(430, 260), (470, 340), (1010, 250), (1050, 330)]:
        d2 = ImageDraw.Draw(lights)
        d2.line((x, y - 26, x, y), fill=(20, 12, 30, 255), width=2)
        d2.ellipse((x - 9, y, x + 9, y + 22), fill=(255, 185, 105, 255))
    img.alpha_composite(lights)
    img.alpha_composite(glow_layer(size, [
        (430, 274, 46, (255, 180, 100), 90), (470, 354, 40, (255, 180, 100), 80),
        (1010, 264, 46, (255, 180, 100), 90), (1050, 344, 40, (255, 180, 100), 80),
    ]))

    # petals
    petals = Image.new("RGBA", size, (0, 0, 0, 0))
    pd2 = ImageDraw.Draw(petals)
    for _ in range(60):
        x = random.uniform(0, w)
        y = random.uniform(0, h)
        rr = random.choice([2, 3, 4])
        pd2.ellipse((x, y, x + rr * 2, y + rr), fill=(255, 170, 215, random.randint(50, 140)))
    img.alpha_composite(petals.filter(ImageFilter.GaussianBlur(0.7)))
    return img


# --------------------------------------------------------------------------- panel
def shield_panel():
    W, H = 494, 540
    scale = 4
    w, h = W * scale, H * scale

    def P(x, y):
        return (x * scale, y * scale)

    def cubic(p0, p1, p2, p3, steps=64):
        out = []
        for i in range(steps + 1):
            t = i / steps
            mt = 1 - t
            x = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
            y = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
            out.append(P(x, y))
        return out

    # Clockwise from the bottom-left corner, with scooped shoulders that rise
    # into a rounded central arch.
    r, arch_r = 36, 46
    pts = []
    pts += cubic((0, H - r), (0, H), (0, H), (r, H))
    pts.append(P(W - r, H))
    pts += cubic((W - r, H), (W, H), (W, H), (W, H - r))
    pts.append(P(W, 100))
    pts += cubic((W, 100), (W - 52, 100), (W - 96, 84), (W - 96, 50))
    pts += cubic((W - 96, 50), (W - 96, 16), (W - 96 - arch_r * 0.45, 0), (W - 96 - arch_r, 0), 28)
    pts.append(P(96 + arch_r, 0))
    pts += cubic((96 + arch_r, 0), (96 + arch_r * 0.45, 0), (96, 16), (96, 50), 28)
    pts += cubic((96, 50), (96, 84), (52, 100), (0, 100))
    pts.append(P(0, H - r))
    pts += cubic((0, H - r), (0, H), (0, H), (r, H))

    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)

    # glass fill
    fill = vertical_gradient((w, h), [
        (0.0, (26, 18, 47)),
        (0.3, (19, 13, 36)),
        (1.0, (9, 7, 18)),
    ]).convert("RGBA")
    fill.putalpha(Image.new("L", (w, h), 236))
    panel = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    panel.paste(fill, (0, 0), mask)

    # violet wash under the arch
    wash = glow_layer((w, h), [(w * 0.5, h * 0.08, w * 0.6, (140, 82, 255), 52)])
    wash.putalpha(ImageChops.multiply(wash.getchannel("A"), mask))
    panel.alpha_composite(wash)

    # hairline border + its own soft outer glow
    border_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    bd = ImageDraw.Draw(border_layer)
    bd.line(pts + [pts[0]], fill=(188, 152, 255, 165), width=scale * 2, joint="curve")
    panel.alpha_composite(border_layer.filter(ImageFilter.GaussianBlur(scale * 6)))
    panel.alpha_composite(border_layer.filter(ImageFilter.GaussianBlur(scale * 2)))
    panel.alpha_composite(border_layer)

    # inner top highlight
    hi = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hi)
    hd.arc((96 * scale, 0, (W - 96) * scale, 96 * scale), 196, 344,
           fill=(255, 255, 255, 54), width=scale * 2)
    hi.putalpha(ImageChops.multiply(hi.getchannel("A"), mask))
    panel.alpha_composite(hi.filter(ImageFilter.GaussianBlur(scale * 0.8)))

    panel = panel.resize((W, H), Image.LANCZOS)
    panel.save(os.path.join(MENU, "panel_shield.png"))
    print("panel_shield.png", panel.size)


def vignette():
    w, h = 1280, 720
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    cx, cy = w / 2, h / 2
    maxd = math.hypot(cx, cy)
    for y in range(h):
        for x in range(w):
            dx = (x - cx) / cx
            dy = (y - cy) / cy
            d = min(1.0, math.hypot(dx * 1.05, dy * 0.92))
            a = int(max(0.0, (d - 0.32) / 0.68) ** 2 * 185)
            px[x, y] = (3, 2, 8, a)
    img = img.filter(ImageFilter.GaussianBlur(18))
    img.save(os.path.join(MENU, "vignette.png"))
    print("vignette.png", img.size)


# --------------------------------------------------------------------------- icons
ICON = 128


def new_icon():
    return Image.new("RGBA", (ICON, ICON), (0, 0, 0, 0))


def stroke(d, pts, width=10, fill=(255, 255, 255, 255), joint="curve"):
    d.line(pts, fill=fill, width=width, joint=joint)
    r = width / 2
    for x, y in (pts[0], pts[-1]):
        d.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def icon_person():
    img = new_icon()
    d = ImageDraw.Draw(img)
    d.ellipse((44, 20, 84, 60), outline=(255, 255, 255, 255), width=9)
    d.arc((30, 60, 98, 128), 180, 360, fill=(255, 255, 255, 255), width=9)
    return img


def icon_people():
    img = new_icon()
    d = ImageDraw.Draw(img)
    d.ellipse((20, 22, 52, 54), outline=(255, 255, 255, 255), width=8)
    d.arc((8, 58, 64, 114), 180, 360, fill=(255, 255, 255, 255), width=8)
    d.ellipse((74, 34, 100, 60), outline=(255, 255, 255, 220), width=7)
    d.arc((64, 62, 110, 108), 180, 360, fill=(255, 255, 255, 220), width=7)
    return img


def icon_compass():
    img = new_icon()
    d = ImageDraw.Draw(img)
    d.ellipse((16, 16, 112, 112), outline=(255, 255, 255, 255), width=9)
    d.polygon([(64, 32), (78, 64), (64, 78), (50, 64)], fill=(255, 255, 255, 255))
    d.polygon([(64, 96), (50, 64), (64, 50), (78, 64)], fill=(255, 255, 255, 105))
    return img


def icon_link():
    img = new_icon()
    d = ImageDraw.Draw(img)
    for ox, oy in ((0, 0), (0, 0)):
        pass
    a = Image.new("RGBA", (ICON, ICON), (0, 0, 0, 0))
    ad = ImageDraw.Draw(a)
    ad.rounded_rectangle((64, 34, 108, 64), radius=15, outline=(255, 255, 255, 255), width=9)
    a = a.rotate(45, resample=Image.BICUBIC, center=(64, 64))
    img.alpha_composite(a)
    b = Image.new("RGBA", (ICON, ICON), (0, 0, 0, 0))
    bd = ImageDraw.Draw(b)
    bd.rounded_rectangle((20, 64, 64, 94), radius=15, outline=(255, 255, 255, 255), width=9)
    b = b.rotate(45, resample=Image.BICUBIC, center=(64, 64))
    img.alpha_composite(b)
    return img


def icon_sliders():
    img = new_icon()
    d = ImageDraw.Draw(img)
    rows = [(30, 40), (54, 82), (78, 58)]
    for y, knob in rows:
        d.line((22, y, 106, y), fill=(255, 255, 255, 255), width=9)
        d.ellipse((knob - 12, y - 12, knob + 12, y + 12), fill=(255, 255, 255, 255))
    return img


def icon_home():
    img = new_icon()
    d = ImageDraw.Draw(img)
    stroke(d, [(20, 62), (64, 22), (108, 62)], 10)
    stroke(d, [(32, 56), (32, 108), (96, 108), (96, 56)], 10)
    stroke(d, [(54, 108), (54, 76), (74, 76), (74, 108)], 9)
    return img


def icon_cape():
    img = new_icon()
    d = ImageDraw.Draw(img)
    pts = [(40, 26), (56, 26), (61, 36), (67, 36), (72, 26), (88, 26),
           (108, 44), (96, 60), (86, 52), (86, 106), (42, 106), (42, 52),
           (32, 60), (20, 44), (40, 26)]
    stroke(d, pts, 9)
    return img


def icon_gear():
    img = new_icon()
    d = ImageDraw.Draw(img)
    d.ellipse((40, 40, 88, 88), outline=(255, 255, 255, 255), width=9)
    for i in range(8):
        tooth = Image.new("RGBA", (ICON, ICON), (0, 0, 0, 0))
        td = ImageDraw.Draw(tooth)
        td.rounded_rectangle((57, 10, 71, 36), radius=6, fill=(255, 255, 255, 255))
        tooth = tooth.rotate(i * 45, resample=Image.BICUBIC, center=(64, 64))
        img.alpha_composite(tooth)
    return img


def icon_sound():
    img = new_icon()
    d = ImageDraw.Draw(img)
    d.polygon([(22, 50), (42, 50), (66, 30), (66, 98), (42, 78), (22, 78)],
              fill=(255, 255, 255, 255))
    d.arc((60, 36, 120, 92), -55, 55, fill=(255, 255, 255, 255), width=9)
    d.arc((52, 22, 128, 106), -52, 52, fill=(255, 255, 255, 200), width=8)
    return img


def icon_list():
    img = new_icon()
    d = ImageDraw.Draw(img)
    for i, y in enumerate((32, 64, 96)):
        d.ellipse((18, y - 7, 32, y + 7), fill=(255, 255, 255, 255))
        d.line((44, y, 110, y), fill=(255, 255, 255, 255), width=9)
    return img


def icon_coin():
    img = new_icon()
    d = ImageDraw.Draw(img)
    d.ellipse((14, 14, 114, 114), outline=(255, 255, 255, 255), width=10)
    d.ellipse((50, 50, 78, 78), fill=(255, 255, 255, 255))
    return img


def icon_moon():
    img = new_icon()
    d = ImageDraw.Draw(img)
    d.ellipse((24, 16, 108, 100), fill=(255, 255, 255, 255))
    d.ellipse((52, 6, 132, 86), fill=(0, 0, 0, 0))
    # cut with a transparent ellipse
    mask = Image.new("L", (ICON, ICON), 255)
    md = ImageDraw.Draw(mask)
    md.ellipse((52, 4, 136, 88), fill=0)
    mask = mask.filter(ImageFilter.GaussianBlur(2))
    img.putalpha(ImageChops.multiply(img.getchannel("A"), mask))
    return img


def icon_sparkle():
    img = new_icon()
    d = ImageDraw.Draw(img)
    d.polygon([(64, 10), (74, 54), (118, 64), (74, 74), (64, 118),
               (54, 74), (10, 64), (54, 54)], fill=(255, 255, 255, 255))
    return img


def icons():
    for name, fn in [
        ("icon_person.png", icon_person),
        ("icon_people.png", icon_people),
        ("icon_compass.png", icon_compass),
        ("icon_link.png", icon_link),
        ("icon_sliders.png", icon_sliders),
        ("icon_home.png", icon_home),
        ("icon_cape.png", icon_cape),
        ("icon_gear.png", icon_gear),
        ("icon_sound.png", icon_sound),
        ("icon_list.png", icon_list),
        ("icon_coin.png", icon_coin),
        ("icon_moon.png", icon_moon),
        ("icon_sparkle.png", icon_sparkle),
    ]:
        img = fn().filter(ImageFilter.GaussianBlur(0.4))
        img.save(os.path.join(MENU, name))
        print(name, img.size)


def backdrops():
    size = (1280, 720)
    bokeh_sets = [
        [(180, 535, 54, (255, 176, 92), 130), (250, 505, 26, (255, 196, 120), 90),
         (400, 520, 38, (255, 170, 84), 100), (640, 470, 46, (190, 120, 255), 70),
         (900, 520, 42, (255, 175, 92), 110), (1140, 540, 60, (255, 164, 76), 140),
         (120, 250, 40, (196, 128, 255), 75), (760, 300, 26, (186, 120, 255), 55)],
        [(300, 140, 70, (220, 232, 255), 90), (180, 360, 30, (90, 255, 210), 55),
         (520, 300, 44, (120, 140, 255), 45), (880, 380, 56, (90, 220, 255), 40),
         (1120, 320, 30, (140, 160, 255), 45), (640, 250, 60, (90, 255, 200), 28)],
        [(300, 500, 70, (160, 100, 255), 100), (910, 520, 80, (70, 230, 240), 100),
         (1070, 470, 46, (160, 100, 255), 70), (170, 560, 40, (80, 210, 235), 60),
         (620, 360, 34, (170, 120, 255), 40), (1300 - 100, 650, 30, (80, 220, 240), 40)],
        [(430, 275, 48, (255, 185, 105), 120), (470, 355, 40, (255, 180, 100), 100),
         (1010, 265, 48, (255, 185, 105), 120), (1050, 345, 40, (255, 180, 100), 100),
         (320, 140, 80, (245, 220, 255), 60), (160, 390, 50, (255, 160, 210), 60),
         (1120, 350, 60, (255, 160, 210), 60), (860, 580, 40, (160, 120, 255), 35)],
    ]

    for index, maker in enumerate([backdrop_lantern_garden, backdrop_aurora,
                                   backdrop_crystal_cave, backdrop_shrine]):
        img = maker()
        img.alpha_composite(bokeh_layer(size, bokeh_sets[index]))
        img = img.filter(ImageFilter.GaussianBlur(1.8))
        img = img.convert("RGB")
        # subtle grain so the runtime blur does not band
        noise = Image.effect_noise(img.size, 7).convert("L")
        noise = Image.merge("RGB", (noise, noise, noise))
        img = ImageChops.blend(img, noise, 0.03)
        path = os.path.join(MENU, f"bg_{index + 1}.png")
        img.save(path)
        print(path, img.size)


if __name__ == "__main__":
    icons()
    shield_panel()
    vignette()
    backdrops()
