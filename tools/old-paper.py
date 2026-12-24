"""Forty years in a box: the layers that make manual/magazine.html look old.
  manual/photos/paper-age.jpg   multiplied over a page: yellow edges, fibres, foxing
  manual/photos/paper-wear.jpg  screened over a page: folds and rubbed ink
  manual/photos/tea.png         the ring of a mug
Everything is computed; there is no photograph in it. Run: python tools/old-paper.py"""
import math, os, random
from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'manual', 'photos')
W, H = 1050, 1485
random.seed(1984)

def clouds(size, cells, lo, hi):
    """Soft random patches between two values."""
    g = Image.new('L', (cells, max(2, cells * size[1] // size[0])))
    g.putdata([random.randint(lo, hi) for _ in range(g.size[0] * g.size[1])])
    return g.resize(size, Image.BICUBIC)

def edges(size, reach, power):
    """255 in the middle, darker towards the edges, not quite evenly."""
    w, h = size[0] // 6, size[1] // 6
    m = Image.new('L', (w, h)); r = reach / 6.0
    m.putdata([int(255 * min(1, min(x + 1, y + 1, w - x, h - y) / r) ** power) for y in range(h) for x in range(w)])
    return m.resize(size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(10))

def tint(mask, dark, light):
    """A grey picture between two colours."""
    ch = [mask.point([int(d + (l - d) * i / 255.0) for i in range(256)]) for d, l in zip(dark, light)]
    return Image.merge('RGB', ch)

def age():
    rim = ImageChops.multiply(edges((W, H), 120, 0.5), clouds((W, H), 5, 222, 255))
    im = tint(rim, (206, 172, 118), (253, 246, 228))
    im = ImageChops.multiply(im, tint(clouds((W, H), 14, 90, 255), (247, 240, 226), (255, 255, 255)))
    fibre = Image.effect_noise((W, H), 34).filter(ImageFilter.GaussianBlur(0.8))
    im = ImageChops.multiply(im, tint(fibre, (232, 226, 214), (255, 255, 255)))
    spots = Image.new('L', (W, H), 0); d = ImageDraw.Draw(spots)
    for _ in range(38):
        r = random.choice((1, 1, 2, 2, 3, 5)); x = random.gauss(W * .5, W * .4); y = random.gauss(H * .5, H * .4)
        d.ellipse((x - r, y - r, x + r, y + r), fill=random.randint(35, 95))
    im.paste((150, 92, 40), (0, 0), spots.filter(ImageFilter.GaussianBlur(1.6)))
    # the shadow side of the fold across the middle
    fold = Image.new('L', (W, H), 0); ImageDraw.Draw(fold).line(crease(H * .5), fill=60, width=8)
    im.paste((120, 88, 52), (0, 0), fold.filter(ImageFilter.GaussianBlur(5)))
    im.save(os.path.join(OUT, 'paper-age.jpg'), quality=78)

def crease(y):
    r = random.Random(7); return [(x, y + r.uniform(-1.4, 1.4)) for x in range(-10, W + 20, 30)]

def wear():
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    d.line(crease(H * .5), fill=130, width=2)
    d.line([(W - 150, -5), (W - 92, 60), (W + 5, 152)], fill=170, width=3)            # a dog-ear
    d.line([(-5, H - 210), (70, H - 120), (118, H + 5)], fill=70, width=2)
    rough = Image.effect_noise((W, H), 90).filter(ImageFilter.GaussianBlur(0.9)).point(lambda v: 255 if v > 128 else 60)
    lines = ImageChops.multiply(m.filter(ImageFilter.GaussianBlur(0.9)), rough)
    # ink rubbed away along the edges and at the corners
    rim = ImageChops.invert(edges((W, H), 16, 0.8)); far = clouds((W, H), 34, 0, 255).point(lambda v: max(0, v - 130) * 1.3)
    rub = ImageChops.multiply(ImageChops.multiply(rim, far), Image.effect_noise((W, H), 120).point(lambda v: 255 if v > 118 else 30))
    scuff = Image.new('L', (W, H), 0); d = ImageDraw.Draw(scuff)
    for _ in range(60):
        x, y, a, n = random.uniform(0, W), random.uniform(0, H), random.uniform(-.5, .5), random.uniform(12, 90)
        d.line((x, y, x + n * math.cos(a), y + n * math.sin(a)), fill=random.randint(20, 62), width=1)
    haze = clouds((W, H), 12, 4, 14)
    allm = ImageChops.lighter(ImageChops.lighter(lines, rub.filter(ImageFilter.GaussianBlur(0.6))), ImageChops.add(scuff.filter(ImageFilter.GaussianBlur(0.5)), haze))
    tint(allm, (0, 0, 0), (232, 214, 178)).save(os.path.join(OUT, 'paper-wear.jpg'), quality=78)

def tea():
    n = 460; a = Image.new('L', (n, n), 0); p = a.load(); c = n / 2.0
    k = [(random.uniform(0, 6.28), random.uniform(.4, 1)) for _ in range(4)]
    for y in range(n):
        for x in range(n):
            r, t = math.hypot(x - c, y - c), math.atan2(y - c, x - c)
            much = sum(b * math.sin((i + 1) * t + q) for i, (q, b) in enumerate(k)) / 4.0 * .5 + .55
            ring = max(math.exp(-((r - 200) / 2.6) ** 2), .55 * math.exp(-((r - 190) / 7.0) ** 2))
            p[x, y] = int(min(255, 175 * max(0, much) * ring + (13 if r < 198 else 0)))
    im = Image.new('RGBA', (n, n), (128, 78, 30, 0)); im.putalpha(a); im.save(os.path.join(OUT, 'tea.png'), optimize=True)

age(); wear(); tea()
for f in ('paper-age.jpg', 'paper-wear.jpg', 'tea.png'): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
