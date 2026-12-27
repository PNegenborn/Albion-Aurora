# The supply board in KiCad: the parts where supply.js says, the mains tracks drawn here, the others by Freerouting.
# Run with KiCad's own Python:
#   python make-supply.py dsn out.dsn       the board without tracks: hardware/kicad/supply/supply.kicad_pcb, and a file for Freerouting
#   python make-supply.py ses in.ses        puts the tracks and the copper areas on the board
#   python make-supply.py check drc.json    the distances of the mains, and KiCad's design rules
import importlib.util, json, os, subprocess, sys, pcbnew
from pcbnew import VECTOR2I, FromMM, ToMM
HERE = os.path.dirname(os.path.abspath(__file__)); HW = os.path.join(HERE, '..', 'hardware', 'kicad'); OUT = os.path.join(HW, 'supply')
sp = importlib.util.spec_from_file_location('mb', os.path.join(HERE, 'make-board.py')); mb = importlib.util.module_from_spec(sp); sp.loader.exec_module(mb)
PCB = mb.PCB = os.environ.get('SUPPLY') or os.path.join(OUT, 'supply.kicad_pcb'); P, get, all_ = mb.P, mb.get, mb.all_
net = mb.sexp(open(os.path.join(OUT, 'supply.net'), encoding='utf8').read())
comps = all_(all_(net, 'components')[0], 'comp'); nets = all_(all_(net, 'nets')[0], 'net')
src = json.loads(subprocess.run(['node', '-e', "const k=require('./supply.js');console.log(JSON.stringify({outline:k.OUTLINE,at:Object.fromEntries(k.parts.filter(p=>p.at).map(p=>[p.ref,p.at]))}))"], cwd=HW, capture_output=True, encoding='utf8', check=True).stdout)
short = lambda n: n.split('/')[-1]
MAINS = {'N': [(48.88, 156.84), (46.04, 154), (33.5, 154), (32, 152.5)], 'L': [(48.88, 177.16), (48.88, 166.9), (44, 162.02), (32, 162.02)]}
KEEP = [(22, 146), (82, 146), (82, 183.5), (60, 183.5), (60, 187), (44.2, 187), (44.2, 171), (22, 171)]        # nothing but mains in here
LOW = [(90.5, 146.6), (126.3, 146.6), (126.3, 194), (52.8, 194), (52.8, 187.6), (90.5, 187.6)]
FIVE = [(91, 147), (126, 147), (126, 156), (114.8, 156), (103.4, 162.2), (91, 162.2)]

def line(b, a, z, layer, w):
    s = pcbnew.PCB_SHAPE(b); s.SetShape(pcbnew.SHAPE_T_SEGMENT); s.SetStart(P(*a)); s.SetEnd(P(*z)); s.SetLayer(layer); s.SetWidth(FromMM(w)); b.Add(s)
def text(b, t, x, y, size=1.0):
    s = pcbnew.PCB_TEXT(b); s.SetText(t); s.SetPosition(P(x, y)); s.SetLayer(pcbnew.F_SilkS); s.SetTextSize(VECTOR2I(FromMM(size), FromMM(size))); s.SetTextThickness(FromMM(size * 0.15)); b.Add(s)

def board(router):
    b = pcbnew.NewBoard(PCB); b.SetCopperLayerCount(2); ds = b.GetDesignSettings(); ds.SetBoardThickness(FromMM(1.6))
    ds.m_TrackMinWidth = FromMM(0.4); ds.m_MinClearance = FromMM(0.25); ds.m_ViasMinSize = FromMM(0.8); ds.m_CopperEdgeClearance = FromMM(0.5); ds.m_HoleClearance = FromMM(0.25); ds.m_MinResolvedSpokes = 1       # every ground pad has a track of its own too
    nc = ds.m_NetSettings.GetDefaultNetclass(); nc.SetClearance(FromMM(0.45 if router else 0.3)); nc.SetTrackWidth(FromMM(0.6)); nc.SetViaDiameter(FromMM(1.2)); nc.SetViaDrill(FromMM(0.6))
    of = {}
    for n in nets:
        if router and short(get(n, 'name')) in MAINS: continue        # drawn here
        i = pcbnew.NETINFO_ITEM(b, get(n, 'name')); b.Add(i)
        for q in all_(n, 'node'):
            if router and short(get(n, 'name')) == 'GND' and get(q, 'ref') not in ('R2', 'R6', 'C5', 'C6', 'U2'): continue       # the copper areas reach the others
            of[get(q, 'ref'), get(q, 'pin')] = i
    for c in comps:
        ref = get(c, 'ref'); f = mb.load(get(c, 'footprint')); f.SetReference(ref); f.SetValue(get(c, 'value')); x, y, a = src['at'][ref]
        q = all_(c, 'sheetpath'); f.SetPath(pcbnew.KIID_PATH((get(q[0], 'tstamps') if q else '/') + get(c, 'tstamps'))); b.Add(f); f.Value().SetVisible(False)
        for t in (f.Reference(), f.Value()): t.SetTextSize(VECTOR2I(FromMM(0.9), FromMM(0.9))); t.SetTextThickness(FromMM(0.14))
        f.SetPosition(P(x, y)); f.SetOrientationDegrees(a)
        if ref[0] == 'H': f.Reference().SetVisible(False)
        elif ref[0] in 'RCLQU': f.Reference().SetPosition(f.GetCourtyard(pcbnew.F_CrtYd).BBox().Centre())       # under the part: there is no room beside it
        elif ref == 'J4': f.Reference().SetPosition(P(100.7, 192.6))
        elif ref == 'J2': f.Reference().SetPosition(P(118.6, 173.4))
        if ref[0] in 'QU' and ref != 'U1' or ref[0] == 'C' or ref in ('R4', 'R7'): f.Reference().SetLayer(pcbnew.F_Fab)       # silk would lie on the outline or the pads; the names are in the plan
        for p in f.Pads():
            if (ref, p.GetNumber()) in of: p.SetNet(of[ref, p.GetNumber()])
    o = src['outline']; i = 0.5 if router else 0       # the router goes too near the edge, so it gets a slightly smaller board
    o = [(x + (i if x < 100 else -i), y + (i if y < 150 else -i)) for x, y in o]; [line(b, o[i], o[(i + 1) % len(o)], pcbnew.Edge_Cuts, 0.1) for i in range(len(o))]
    if router:
        z = pcbnew.ZONE(b); z.SetIsRuleArea(True); z.SetDoNotAllowTracks(True); z.SetDoNotAllowVias(True); z.SetDoNotAllowPads(False); z.SetDoNotAllowFootprints(False); z.SetLayerSet(pcbnew.LSET.AllCuMask(2))
        c = z.Outline(); c.NewOutline(); [c.Append(FromMM(x), FromMM(y)) for x, y in KEEP]; b.Add(z)
    line(b, (46, 187.9), (51.4, 187.9), pcbnew.F_SilkS, 0.3)
    text(b, 'DANGER 230 V', 30, 169.2, 1.2); text(b, 'N', 38.6, 151); text(b, 'L', 38.6, 162); text(b, 'AURORA supply 0.1', 72, 150, 1.2); text(b, 'must be checked by a qualified person', 72, 185, 1.0)
    return b

def dsn(out):
    pcbnew.SaveBoard(PCB, board(True))
    if not pcbnew.ExportSpecctraDSN(pcbnew.LoadBoard(PCB), out): raise SystemExit('no DSN')
    s = open(out, encoding='utf8').read().replace('(clearance 300)', '(clearance 450)').replace('(width 800)', '(width 600)'); open(out, 'w', encoding='utf8', newline='\n').write(s)
    print('%d parts; %s written' % (len(comps), os.path.basename(out)))

def ses(f):
    b = pcbnew.LoadBoard(PCB)
    if not pcbnew.ImportSpecctraSES(b, f): raise SystemExit('no SES')
    got = [(x.Type() == pcbnew.PCB_VIA_T, x.GetNetname(), x.GetStart(), x.GetEnd(), x.GetLayer(), 0 if x.Type() == pcbnew.PCB_VIA_T else x.GetWidth()) for x in b.GetTracks()]
    b = board(False); names = {n.GetNetname(): n for n in b.GetNetsByName().values()}; by = {short(k): n for k, n in names.items()}
    for via, n, a, z, lay, w in got:
        t = pcbnew.PCB_VIA(b) if via else pcbnew.PCB_TRACK(b); t.SetPosition(a) if via else (t.SetStart(a), t.SetEnd(z), t.SetLayer(lay), t.SetWidth(max(w, FromMM(0.4)))); t.SetNet(names[n])
        if via: t.SetWidth(FromMM(1.2)); t.SetDrill(FromMM(0.6))
        b.Add(t)
    for n, pts in MAINS.items():
        for a, z in zip(pts, pts[1:]):
            for lay in (pcbnew.F_Cu, pcbnew.B_Cu): t = pcbnew.PCB_TRACK(b); t.SetStart(P(*a)); t.SetEnd(P(*z)); t.SetLayer(lay); t.SetWidth(FromMM(2.5)); t.SetNet(by[n]); b.Add(t)
    for n, lay, poly, prio in (('GND', pcbnew.B_Cu, LOW, 0), ('GND', pcbnew.F_Cu, LOW, 0), ('+5V', pcbnew.F_Cu, FIVE, 1)):
        z = pcbnew.ZONE(b); z.SetLayer(lay); z.SetNet(by[n]); z.SetAssignedPriority(prio); z.SetLocalClearance(FromMM(0.4)); z.SetMinThickness(FromMM(0.4)); z.SetThermalReliefGap(FromMM(0.4)); z.SetThermalReliefSpokeWidth(FromMM(1.6))
        z.SetPadConnection(pcbnew.ZONE_CONNECTION_THERMAL); z.SetIslandRemovalMode(pcbnew.ISLAND_REMOVAL_MODE_ALWAYS); c = z.Outline(); c.NewOutline(); [c.Append(FromMM(x), FromMM(y)) for x, y in poly]; b.Add(z)
    pcbnew.SaveBoard(PCB, b); b = pcbnew.LoadBoard(PCB); b.BuildConnectivity(); pcbnew.ZONE_FILLER(b).Fill(b.Zones()); pcbnew.SaveBoard(PCB, b)       # filled after loading: only then KiCad knows which pieces are connected
    print('%d tracks and holes from the router' % len(got))

def check(out):
    # all copper of the mains against everything else, as shapes: least distance in mm
    b = pcbnew.LoadBoard(PCB); things = []
    for lay in (pcbnew.F_Cu, pcbnew.B_Cu):
        for x in list(b.GetTracks()) + list(b.GetPads()) + list(b.Zones()):
            if not x.IsOnLayer(lay) or not x.GetNetname() and x.Type() != pcbnew.PCB_PAD_T: continue
            s = pcbnew.SHAPE_POLY_SET()
            if x.Type() == pcbnew.PCB_ZONE_T: s = pcbnew.SHAPE_POLY_SET(x.GetFilledPolysList(lay))
            else: x.TransformShapeToPolygon(s, lay, 0, FromMM(0.005), pcbnew.ERROR_OUTSIDE)
            things.append((short(x.GetNetname()) or 'hole', s))
    edge = pcbnew.SHAPE_POLY_SET(); b.GetBoardPolygonOutlines(edge, False); o = edge.Outline(0); bad = 0
    def gap(one, other):
        best = 99
        for n, s in things:
            if n not in one: continue
            for m, t in things:
                if m not in other: continue
                best = min(best, dist(s, t))
        return best
    def pts(s): return [(q.x / 1e6, q.y / 1e6) for i in range(s.OutlineCount()) for q in [s.Outline(i).CPoint(j) for j in range(s.Outline(i).PointCount())]]
    def segs(s):
        r = []
        for i in range(s.OutlineCount()):
            l = [(s.Outline(i).CPoint(j).x / 1e6, s.Outline(i).CPoint(j).y / 1e6) for j in range(s.Outline(i).PointCount())]; r += list(zip(l, l[1:] + l[:1]))
        return r
    def ps(p, a, c):
        dx, dy = c[0] - a[0], c[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1))); return ((p[0] - a[0] - t * dx) ** 2 + (p[1] - a[1] - t * dy) ** 2) ** .5
    def dist(s, t):
        A, B = segs(s), segs(t); return min(min(ps(p[0], *q) for p in A for q in B), min(ps(q[0], *p) for p in A for q in B))
    low = {n for n, s in things} - {'N', 'L', 'hole'}; e = [((o.CPoint(j).x / 1e6, o.CPoint(j).y / 1e6), (o.CPoint((j + 1) % o.PointCount()).x / 1e6, o.CPoint((j + 1) % o.PointCount()).y / 1e6)) for j in range(o.PointCount())]
    rim = min(ps(p, *q) for n, s in things if n in ('N', 'L') for p in pts(s) for q in e)
    for what, v, least in (('mains to low voltage', gap({'N', 'L'}, low), 8), ('N to L', gap({'N'}, {'L'}), 4), ('mains to the screw holes', gap({'N', 'L'}, {'hole'}), 0.5), ('mains to the edge of the board', rim, 3)):
        bad += v < least; print('%s %s: %.1f mm, at least %s' % ('ok  ' if v >= least else 'FAIL', what, v, least))
    if bad: raise SystemExit(1)
    mb.check(out)
{'dsn': dsn, 'ses': ses, 'check': check}[sys.argv[1]](sys.argv[2])
