"""Makes the snapshots for manual/history.html: colour prints of about 1983.
The photographs in photos/ are by others, under Creative Commons licences; what
is made of them here stays under the same licence. See photos/README.md.
Run: python tools/history-photos.py   -> manual/photos/*.jpg"""
import math, os, random
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC, OUT = os.path.join(ROOT, 'photos'), os.path.join(ROOT, 'manual', 'photos')
FONTS = 'C:/Windows/Fonts/'
PEN = (38, 52, 120)
random.seed(1983)

def pen(size, bold=False):
    return ImageFont.truetype(FONTS + ('segoeprb.ttf' if bold else 'segoepr.ttf'), size)

def faded(im):
    """The colours of a print that has been in an album for forty years."""
    im = ImageEnhance.Color(im.convert('RGB').filter(ImageFilter.GaussianBlur(0.9))).enhance(0.82)
    lo, hi = (44, 30, 34), (252, 240, 212)
    curve = lambda a, b, g: [int(a + (b - a) * (i / 255.0) ** g) for i in range(256)]
    im = im.point(curve(lo[0], hi[0], 0.92) + curve(lo[1], hi[1], 1.0) + curve(lo[2], hi[2], 1.06))
    grain = Image.effect_noise(im.size, 26).filter(ImageFilter.GaussianBlur(0.7))
    im = Image.blend(im, ImageChops.overlay(im, Image.merge('RGB', (grain,) * 3)) if hasattr(ImageChops, 'overlay') else ImageChops.soft_light(im, Image.merge('RGB', (grain,) * 3)), 0.55)
    # darker corners: a cheap lens and a flash
    w, h = im.size
    mask = Image.new('L', (64, 48))
    mask.putdata([int(255 * max(0, 1 - 0.13 * (((x - 31.5) / 32) ** 2 + ((y - 23.5) / 24) ** 2) ** 1.3)) for y in range(48) for x in range(64)])
    return ImageChops.multiply(im, Image.merge('RGB', (mask.resize((w, h), Image.BICUBIC),) * 3))

def printed(im, words):
    """A white border, and something in ballpoint on it."""
    w, h = im.size; b = w // 26; foot = w // 11
    p = Image.new('RGB', (w + 2 * b, h + b + foot), (246, 240, 224)); p.paste(im, (b, b))
    ink = Image.new('L', p.size, 0)
    ImageDraw.Draw(ink).text((b + w // 50, h + b + foot // 9), words, font=pen(w // 27), fill=225)
    ink = ink.rotate(0.7, Image.BICUBIC, center=(b, h + b))
    p.paste(PEN, (0, 0), ink)
    return p

def note(lines, w, h, size, turn):
    """A sheet torn off a pad, with its shadow."""
    n = Image.new('RGB', (w, h), (250, 240, 170)); d = ImageDraw.Draw(n)
    for y in range(int(size * 1.9), h, int(size * 1.45)): d.line((0, y, w, y), fill=(222, 208, 140), width=2)
    for i, t in enumerate(lines): d.text((size * 0.6, size * 0.45 + i * size * 1.45), t, font=pen(size, True), fill=PEN)
    m = Image.new('L', (w, h), 255)
    return n.rotate(turn, Image.BICUBIC, expand=True), m.rotate(turn, Image.BICUBIC, expand=True)

def stick(im, n, at):
    paper, mask = n
    sh = Image.new('L', im.size, 0); sh.paste(mask.point(lambda v: v * 0.55), (at[0] + 9, at[1] + 13))
    im.paste((25, 18, 14), (0, 0), sh.filter(ImageFilter.GaussianBlur(9)))
    im.paste(paper, at, mask)

def quad(corners, u, v):
    (ax, ay), (bx, by), (cx, cy), (dx, dy) = corners
    return ((1 - v) * ((1 - u) * ax + u * bx) + v * ((1 - u) * dx + u * cx), (1 - v) * ((1 - u) * ay + u * by) + v * ((1 - u) * dy + u * cy))

def board():
    im = Image.open(os.path.join(SRC, 'wirewrap.jpg')).convert('RGB').crop((0, 0, 1960, 1470))
    stick(im, note(['counter was wired', 'backwards.', 'T. says LEAVE IT.', '                       R.'], 640, 330, 50, 5), (150, 1080))
    printed(faded(im).resize((1500, 1125), Image.LANCZOS), 'IRIS, 2.40 in the morning.  March 1983').save(os.path.join(OUT, 'prototype.jpg'), quality=86)

def scope():
    k = 2448 / 1659.0
    im = Image.open(os.path.join(SRC, 'scope.jpg')).convert('RGB')
    corners = [(k * x, k * y) for x, y in ((330, 95), (770, 112), (766, 460), (330, 457))]
    # a line of the picture: sync, colour burst and eight steps, twice over
    def level(t):
        t = t % 1
        if t < 0.08: return 0.0
        if t < 0.18: return 0.3 + (0.09 * math.sin(t * 900) if 0.10 < t < 0.155 else 0)
        if t > 0.97: return 0.3
        return 0.38 + int((t - 0.18) / 0.79 * 8) / 8.0 * 0.6
    pts = [quad(corners, 0.03 + 0.94 * i / 1400.0, 0.84 - 0.66 * level(i / 1400.0 * 1.9 + 0.93)) for i in range(1401)]
    for width, blur, colour, much in ((26, 14, (120, 255, 200), 110), (8, 2, (190, 255, 220), 255), (3, 0.6, (248, 255, 246), 255)):
        glow = Image.new('L', im.size, 0); ImageDraw.Draw(glow).line(pts, fill=much, width=width)
        im.paste(colour, (0, 0), glow.filter(ImageFilter.GaussianBlur(blur)))
    im = im.crop((int(150 * k), 0, int(1450 * k), int(975 * k)))
    printed(faded(im).resize((1500, 1125), Image.LANCZOS), "Neil's chair is just out of the picture").save(os.path.join(OUT, 'scope.jpg'), quality=86)

os.makedirs(OUT, exist_ok=True)
board(); scope()
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
