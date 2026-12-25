# The metal plate that holds the 81 switches: hardware/key-plate.dxf for a laser shop, and .svg to look at (HARDWARE.md, chapter 17).
# Run with KiCad's own Python: python make-plate.py      It checks every hole against the keyboard board as well.
# Switch: a square of 14.00 +0.05 mm, corners of at most 0.3 mm, in 1.5 mm steel (Cherry; read through Deskthority and the wiki of ai03).
# Wide keys: the opening for Cherry's plate-mounted stabiliser as github.com/swill/kad draws it; not from a drawing by Cherry.
import json, os, subprocess, sys, pcbnew
from pcbnew import SHAPE_POLY_SET, VECTOR2I, FromMM
HERE = os.path.dirname(os.path.abspath(__file__)); HW = os.path.join(HERE, '..', 'hardware'); OUT = os.path.join(HW, 'key-plate')
k = json.loads(subprocess.run(['node', '-e', "const k=require('./keyboard.js');console.log(JSON.stringify({o:k.OUTLINE,p:k.parts.filter(p=>p.at).map(p=>({ref:p.ref,at:p.at,w:p.w||1,name:p.name||''}))}))"], cwd=os.path.join(HW, 'kicad'), capture_output=True, encoding='utf8', check=True).stdout)
keys = [p for p in k['p'] if p['ref'][0] == 'S']; holes = [p['at'] for p in k['p'] if p['ref'][0] == 'H']
STEM = {2: 11.9, 2.5: 11.9, 8: 66.675}; HOLE = 3.2

def poly(pts):
    s = SHAPE_POLY_SET(); s.NewOutline(); [s.Append(FromMM(x), FromMM(y)) for x, y in pts]; return s
def pieces(s): return [[(s.Outline(i).CPoint(j).x / 1e6, s.Outline(i).CPoint(j).y / 1e6) for j in range(s.Outline(i).PointCount())] for i in range(s.OutlineCount())]
def stabiliser(s):        # the right housing from the channel round, then the left one: one opening, the wire goes through the channel
    r = [(s - 3.375, -2.3), (s - 3.375, -5.53), (s + 3.375, -5.53), (s + 3.375, -2.3), (s + 4.2, -2.3), (s + 4.2, 0.5), (s + 3.375, 0.5), (s + 3.375, 6.77), (s + 1.65, 6.77), (s + 1.65, 7.97), (s - 1.65, 7.97), (s - 1.65, 6.77), (s - 3.375, 6.77), (s - 3.375, 2.3)]
    return r + [(-x, y) for x, y in reversed(r)]
cuts = SHAPE_POLY_SET(); wide = 0
for p in keys:
    x, y = p['at']; cuts.BooleanAdd(poly([(x - 7, y - 7), (x + 7, y - 7), (x + 7, y + 7), (x - 7, y + 7)]))
    if p['w'] in STEM: wide += 1; cuts.BooleanAdd(poly([(x + a, y + b) for a, b in stabiliser(STEM[p['w']])]))
    elif p['w'] >= 2: raise SystemExit('no stabiliser known for %s' % p['name'])
shapes = pieces(cuts); bad = 0
# a plain rectangle. The step in the board is for the front joystick socket, 1.5 mm too high for it; the underside of the plate is 5.1 mm higher
X, Y = [q[0] for q in k['o']], [q[1] for q in k['o']]; edge = [(min(X), min(Y)), (max(X), min(Y)), (max(X), max(Y)), (min(X), max(Y))]

def say(ok, t):
    global bad; bad += not ok; print(('ok   ' if ok else 'FAIL ') + t)
def ps(p, a, c):
    dx, dy = c[0] - a[0], c[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1))); return ((p[0] - a[0] - t * dx) ** 2 + (p[1] - a[1] - t * dy) ** 2) ** .5
segs = lambda l: list(zip(l, l[1:] + l[:1]))
gap = lambda A, B: min(min(ps(a, *s) for a in A for s in segs(B)), min(ps(b, *s) for b in B for s in segs(A)))
area = lambda s: abs(sum(a[0] * c[1] - c[0] * a[1] for a, c in segs(s))) / 2
plain = sum(abs(area(s) - 196) < 0.001 for s in shapes); say(len(shapes) == 81 and plain == 81 - wide and wide == 4, '%d openings: %d of 14 x 14 mm, %d with a stabiliser' % (len(shapes), plain, wide))
near = min((gap(a, b), i) for i, a in enumerate(shapes) for b in shapes[i + 1:]); say(near[0] >= 3, 'narrowest bridge between two openings: %.2f mm, at least 3' % near[0])
rim = min(gap(s, edge) for s in shapes); say(rim >= 3, 'openings to the edge: %.2f mm, at least 3' % rim)
screw = min(min(ps(h, *q) for q in segs(s)) for h in holes for s in shapes) - 3; say(screw >= 0, 'round an M3 screw head of 6 mm is still %.2f mm of plate' % screw)
b = pcbnew.LoadBoard(os.path.join(HW, 'kicad', 'keyboard', 'keyboard.kicad_pcb')); off = 0        # the real board, not keyboard.js again
for f in b.GetFootprints():
    for p in f.Pads():
        d = p.GetDrillSizeX() / 1e6; q = p.GetPosition(); x, y = q.x / 1e6, q.y / 1e6
        if d > 3.5: off = max(off, min(max(abs(min(c[0] for c in [(a[0], a[1])]) - x), abs(a[1] - y)) for a in [s['at'] for s in keys]))
        elif abs(d - HOLE) < 0.01: off = max(off, min(max(abs(h[0] - x), abs(h[1] - y)) for h in holes))
say(off < 0.01, 'switch stems and screw holes of the board are under the openings, within %.3f mm' % off)

# DXF, R12, millimetres, seen from above (y up): closed lines and circles only
d = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES']
def closed(pts):
    d.extend(['0', 'POLYLINE', '8', 'CUT', '66', '1', '70', '1']); [d.extend(['0', 'VERTEX', '8', 'CUT', '10', '%.4f' % x, '20', '%.4f' % -y]) for x, y in pts]; d.extend(['0', 'SEQEND', '8', 'CUT'])
closed(edge); [closed(s) for s in shapes]; [d.extend(['0', 'CIRCLE', '8', 'CUT', '10', '%.4f' % x, '20', '%.4f' % -y, '40', '%.3f' % (HOLE / 2)]) for x, y in holes]
open(OUT + '.dxf', 'w', newline='\r\n').write('\n'.join(d + ['0', 'ENDSEC', '0', 'EOF']) + '\n')
x0, y0 = min(x for x, y in edge), min(y for x, y in edge); w, h = max(x for x, y in edge) - x0, max(y for x, y in edge) - y0
path = ''.join('M' + 'L'.join('%.3f %.3f' % q for q in s) + 'Z' for s in [edge] + shapes)
open(OUT + '.svg', 'w', newline='\n').write('<svg xmlns="http://www.w3.org/2000/svg" width="%gmm" height="%gmm" viewBox="%g %g %g %g"><path d="%s" fill="#dde2e4" fill-rule="evenodd" stroke="#000" stroke-width=".15"/>%s</svg>\n' % (w, h, x0, y0, w, h, path, ''.join('<circle cx="%g" cy="%g" r="1.6" fill="#fff" stroke="#000" stroke-width=".15"/>' % tuple(q) for q in holes)))
print('%.1f x %.1f mm, %d switches, %d screw holes: hardware/key-plate.dxf and .svg' % (w, h, len(keys), len(holes))); sys.exit(1 if bad else 0)
