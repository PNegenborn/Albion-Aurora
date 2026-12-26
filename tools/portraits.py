"""The staff, drawn as an Aurora would show them: 24 x 28 dots, colours from the
palette of 64 (two bits each for red, green and blue). Nobody here is a real
person, and nobody was drawn after one.
  python tools/portraits.py     writes manual/people/<name>.png
"""
import os
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', 'manual', 'people')
W, H = 24, 28
def c(s): return tuple(int(x) * 85 for x in s)          # '321' -> red 3, green 2, blue 1
SKIN = [('322', '321'), ('321', '210'), ('332', '322'), ('210', '100')]

def draw(back, skin, hair, style, coat, shirt, glasses=None, beard=None, tie=None, hat=None, lines=False, extra=None):
    im = Image.new('RGB', (W, H), c(back)); p = im.load()
    def dot(x, y, k):
        if 0 <= x < W and 0 <= y < H: p[x, y] = c(k)
    def row(y, a, b, k):
        for x in range(a, b + 1): dot(x, y, k)
    s, shade = SKIN[skin]
    if style in ('long', 'bob'):                         # hair behind the head
        for y in range(6, 22 if style == 'long' else 18): row(y, 4, 19, hair)
    if style == 'curly':
        for y in range(3, 16): row(y, 4 + (y % 2), 19 - (y % 2), hair)
    for y, a in ((22, 5), (23, 3), (24, 2), (25, 1), (26, 1), (27, 1)): row(y, a, 23 - a, coat)      # shoulders
    for y in range(18, 23): row(y, 9, 14, shade if y < 20 else s)                                     # neck
    for y, a in ((22, 9), (23, 9), (24, 10), (25, 10), (26, 11), (27, 11)): row(y, a, 23 - a, shirt)
    for y, a in ((5, 8), (6, 7), (7, 6)): row(y, a, 23 - a, s)                                        # face
    for y in range(8, 16): row(y, 6, 17, s)
    for y, a in ((16, 7), (17, 7), (18, 8), (19, 9)): row(y, a, 23 - a, s)
    for y in range(8, 17): dot(17, y, shade)
    row(19, 9, 14, shade)
    for y in (11, 12, 13): dot(5, y, s); dot(18, y, shade)                                            # ears
    for x in (9, 14): dot(x, 11, '000'); dot(x, 12, '000')
    row(9, 8, 10, hair if style != 'bald' else shade); row(9, 13, 15, hair if style != 'bald' else shade)
    dot(12, 13, shade); dot(12, 14, shade); dot(11, 14, shade)
    row(16, 10, 13, '200'); dot(9, 15, shade); dot(14, 15, shade)
    if lines: row(13, 7, 8, shade); row(13, 15, 16, shade); row(7, 9, 14, shade)
    # hair in front
    if style in ('short', 'side', 'long', 'bob', 'mop', 'bun', 'curly'):
        for y, a in ((2, 8), (3, 6), (4, 6), (5, 5)): row(y, a, 23 - a, hair)
        for y in range(6, 10): row(y, 5, 6, hair); row(y, 17, 18, hair)
    if style == 'side': row(6, 7, 13, hair); row(7, 7, 9, hair)
    if style == 'mop':
        row(1, 9, 15, hair); row(6, 6, 17, hair); row(7, 6, 17, hair)
        for x in range(7, 17, 2): dot(x, 8, hair)
        for y in range(10, 14): dot(5, y, hair); dot(18, y, hair)
    if style in ('long', 'bob'):
        row(6, 6, 17, hair); row(7, 6, 10, hair)
        for y in range(8, 16): row(y, 4, 5, hair); row(y, 18, 19, hair)
    if style == 'curly':
        for x in range(6, 18, 2): dot(x, 1, hair); dot(x, 7, hair)
        row(6, 6, 17, hair)
    if style == 'bun': row(0, 10, 13, hair); row(1, 9, 14, hair); row(6, 6, 9, hair); row(6, 14, 17, hair)
    if style == 'bald':
        for y in range(9, 14): row(y, 5, 5, hair); row(y, 18, 18, hair)
        row(3, 9, 14, s); row(4, 8, 15, s); dot(10, 4, '333')
    if style == 'thin':
        row(3, 8, 15, hair); row(4, 7, 16, hair); row(5, 6, 8, hair)
        for y in range(6, 12): dot(5, y, hair); dot(6, y, hair) if y < 9 else None; dot(18, y, hair)
    if beard:
        for y, a in ((15, 6), (16, 6), (17, 7), (18, 7), (19, 8), (20, 9)): row(y, a, 23 - a, beard)
        row(16, 10, 13, '200'); row(14, 10, 13, beard)
    if glasses:
        for a in (7, 13):
            row(10, a, a + 4, glasses); row(13, a, a + 4, glasses)
            for y in (11, 12): dot(a, y, glasses); dot(a + 4, y, glasses)
        dot(12, 11, glasses)
    if tie:
        for y in range(22, 28): dot(11, y, tie); dot(12, y, tie)
        dot(10, 22, tie); dot(13, 22, tie)
    if hat == 'top':
        for y in range(0, 5): row(y, 7, 16, '000')
        row(4, 7, 16, '300'); row(5, 4, 19, '000')
    if hat == 'scarf':
        for y, a in ((1, 9), (2, 7), (3, 6), (4, 5), (5, 5)): row(y, a, 23 - a, '301')
        for x in range(7, 17, 3): dot(x, 3, '333')
        row(0, 10, 13, '301')
    if extra: extra(dot, row)
    return im

def pens(dot, row):
    for x, k in ((17, '300'), (19, '003')): dot(x, 23, k); dot(x, 24, k)
def phones(dot, row):
    row(1, 7, 16, '000'); [dot(x, y, '000') for y in range(2, 10) for x in (4, 19)]
    for y in range(10, 14): row(y, 3, 5, '300'); row(y, 18, 20, '300')
def flower(dot, row):
    for x, y in ((17, 23), (19, 23), (18, 22), (18, 24)): dot(x, y, '330')
    dot(18, 23, '310')
def pearls(dot, row):
    for x, y in ((9, 21), (10, 22), (11, 23), (12, 23), (13, 22), (14, 21)): dot(x, y, '333')

PEOPLE = {
    'tom':      dict(back='012', skin=0, hair='222', style='side', coat='111', shirt='333', tie='023', glasses='100', lines=True),
    'ray':      dict(back='120', skin=1, hair='111', style='thin', coat='113', shirt='332', beard='222', extra=pens),
    'harold':   dict(back='100', skin=2, hair='333', style='bald', coat='001', shirt='333', tie='300', lines=True, extra=flower),
    'mark':     dict(back='021', skin=0, hair='210', style='curly', coat='320', shirt='333', glasses='000'),
    'jude':     dict(back='102', skin=1, hair='000', style='bob', coat='033', shirt='333', glasses='300'),
    'neil':     dict(back='210', skin=0, hair='310', style='mop', coat='000', shirt='300'),
    'kevin':    dict(back='013', skin=2, hair='320', style='mop', coat='010', shirt='330'),
    'denise':   dict(back='200', skin=0, hair='300', style='long', coat='202', shirt='330'),
    'stanley':  dict(back='111', skin=2, hair='222', style='short', coat='000', shirt='333', tie='300', hat='top', lines=True),
    'winifred': dict(back='011', skin=2, hair='233', style='bun', coat='103', shirt='323', glasses='210', lines=True, extra=pearls),
    'martin':   dict(back='320', skin=3, hair='000', style='curly', coat='021', shirt='333'),
    'maureen':  dict(back='012', skin=0, hair='210', style='short', coat='023', shirt='333', hat='scarf', lines=True),
    'colin':    dict(back='210', skin=1, hair='100', style='mop', coat='000', shirt='222', extra=phones),
    'ruth':     dict(back='110', skin=2, hair='310', style='long', coat='010', shirt='332', extra=flower),
    'edwin':    dict(back='221', skin=0, hair='333', style='thin', coat='210', shirt='332', beard='333', tie='020'),
    'alice':    dict(back='101', skin=2, hair='222', style='bun', coat='001', shirt='333', glasses='000', lines=True, extra=pearls),
    'keith':    dict(back='020', skin=0, hair='210', style='side', coat='003', shirt='333', tie='330'),
    'pauline':  dict(back='310', skin=3, hair='000', style='bob', coat='332', shirt='200', extra=pens),
    'brenda':   dict(back='002', skin=0, hair='320', style='curly', coat='301', shirt='333', glasses='003'),
}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n, k in PEOPLE.items(): draw(**k).save(os.path.join(OUT, n + '.png'))
    print(len(PEOPLE), 'portraits')
