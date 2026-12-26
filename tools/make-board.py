# The main board in KiCad, from the netlist, placement.json and the tracks of Freerouting.
# Run with KiCad's own Python:
#   python make-board.py geometry g.json      sizes of the footprints, for tools/place-board.js
#   python make-board.py dsn out.dsn          the board without tracks: hardware/kicad/aurora.kicad_pcb, and a file for Freerouting
#   python make-board.py ses in.ses           puts the tracks on the board and fills the planes
#   python make-board.py check drc.json       KiCad's design rules, everything connected, the same as the schematic
import json, os, re, sys, pcbnew
from pcbnew import VECTOR2I, FromMM, ToMM
HERE = os.path.dirname(os.path.abspath(__file__)); HW = os.path.join(HERE, '..', 'hardware', 'kicad')
KICAD = os.environ.get('KICAD') or os.path.dirname(os.path.dirname(sys.executable)); PCB = os.environ.get('BOARD') or os.path.join(HW, 'aurora.kicad_pcb'); PLACE = os.environ.get('PLACEMENT') or os.path.join(HW, 'placement.json')

def sexp(text):
    out = [[]]
    for m in re.finditer(r'"((?:[^"\\]|\\.)*)"|([()])|([^\s()"]+)', text):
        if m[2] == '(': out.append([])
        elif m[2]: x = out.pop(); out[-1].append(x)
        else: out[-1].append(m[3] if m[3] is not None else m[1].replace('\\"', '"').replace('\\\\', '\\'))
    return out[0][0]
def all_(x, k): return [y for y in x if isinstance(y, list) and y and y[0] == k]
def get(x, k): r = all_(x, k); return r[0][1] if r else ''
net = sexp(open(os.path.join(HW, 'aurora.net'), encoding='utf8').read())
comps = all_(all_(net, 'components')[0], 'comp'); nets = all_(all_(net, 'nets')[0], 'net')
CACHE = {}
def load(fp):
    if fp not in CACHE: CACHE[fp] = load1(fp)
    return pcbnew.Cast_to_FOOTPRINT(CACHE[fp].Duplicate(False))       # a copy with numbers of its own inside; a plain copy shares them, and KiCad then names the wrong part
def load1(fp):
    lib, name = fp.split(':'); d = os.path.join(HW, 'albion.pretty') if lib == 'albion' else os.path.join(KICAD, 'share', 'kicad', 'footprints', lib + '.pretty')
    f = pcbnew.FootprintLoad(d, name)
    if not f: raise SystemExit('no footprint ' + fp)
    f.SetFPIDAsString(fp); f.SetExcludedFromBOM(False); return f
P = lambda x, y: VECTOR2I(FromMM(x), FromMM(y))

def geometry(out):
    o = {}
    for fp in sorted({get(c, 'footprint') for c in comps}):
        f = load(fp); b = f.GetCourtyard(pcbnew.F_CrtYd).BBox(); pads = [[p.GetNumber(), ToMM(p.GetPosition().x), ToMM(p.GetPosition().y)] for p in f.Pads() if p.GetNumber()]
        o[fp] = dict(box=[ToMM(b.GetLeft()), ToMM(b.GetTop()), ToMM(b.GetRight()), ToMM(b.GetBottom())], pads=pads, right=max(p[1] for p in pads))
    json.dump(o, open(out, 'w'))

def track(b, net, pts, layer, w):
    for a, c in zip(pts, pts[1:]):
        t = pcbnew.PCB_TRACK(b); t.SetStart(P(*a)); t.SetEnd(P(*c)); t.SetLayer(layer); t.SetWidth(FromMM(w)); t.SetNet(net); t.SetLocked(True); b.Add(t)
def via(b, net, x, y):
    v = pcbnew.PCB_VIA(b); v.SetPosition(P(x, y)); v.SetDrill(FromMM(0.4)); v.SetWidth(FromMM(0.8)); v.SetNet(net); v.SetLocked(True); b.Add(v)

def board():
    place = json.load(open(PLACE)); b = pcbnew.NewBoard(PCB); b.SetCopperLayerCount(4)
    ds = b.GetDesignSettings(); ds.SetBoardThickness(FromMM(1.6)); ds.m_TrackMinWidth = FromMM(0.2); ds.m_MinClearance = FromMM(0.2); ds.m_ViasMinSize = FromMM(0.6); ds.m_CopperEdgeClearance = FromMM(0.4); ds.m_HoleClearance = FromMM(0.25)
    for l, n in ((pcbnew.In1_Cu, 'GND'), (pcbnew.In2_Cu, '+5V')): b.SetLayerType(l, pcbnew.LT_POWER); b.SetLayerName(l, n + '.Cu')
    nc = ds.m_NetSettings.GetDefaultNetclass(); nc.SetClearance(FromMM(0.2)); nc.SetTrackWidth(FromMM(0.25)); nc.SetViaDiameter(FromMM(0.7)); nc.SetViaDrill(FromMM(0.3))
    pw = pcbnew.NETCLASS('Power'); pw.SetClearance(FromMM(0.2)); pw.SetTrackWidth(FromMM(0.6)); pw.SetViaDiameter(FromMM(0.8)); pw.SetViaDrill(FromMM(0.4)); ds.m_NetSettings.SetNetclass('Power', pw)
    N, of = {}, {}
    for n in nets:
        name = get(n, 'name'); i = pcbnew.NETINFO_ITEM(b, name); b.Add(i); N[name.lstrip('/') if name[:1] == '/' and name[1:2] == '/' else name] = i
        for q in all_(n, 'node'): of[get(q, 'ref'), get(q, 'pin')] = i
    short = {k.split('/')[-1]: v for k, v in N.items()}
    for n in ('+12V', '+3V3', 'V5A', 'V5S', 'SPK', 'SPKO', 'REM1', 'REM2', 'COIL', 'V12S'):
        full = next(k.GetNetname() for k in N.values() if k.GetNetname().split('/')[-1] == n); ds.m_NetSettings.SetNetclassPatternAssignment(full, 'Power')
    for c in comps:
        ref = get(c, 'ref'); f = load(get(c, 'footprint')); f.SetReference(ref); f.SetValue(get(c, 'value')); x, y, r = place['parts'][ref]
        sp = all_(c, 'sheetpath'); f.SetPath(pcbnew.KIID_PATH((get(sp[0], 'tstamps') if sp else '/') + get(c, 'tstamps')))
        b.Add(f); f.SetPosition(P(x, y)); f.SetOrientationDegrees(r)
        for p in f.Pads():
            if (ref, p.GetNumber()) in of: p.SetNet(of[ref, p.GetNumber()])
        f.Value().SetVisible(False); t = f.Reference(); t.SetTextSize(VECTOR2I(FromMM(0.8), FromMM(0.8))); t.SetTextThickness(FromMM(0.12))
        if ref[0] in 'RCDLQ' or ref[:2] in ('TP', 'CT', 'RV'):      # the number under the part, between its legs
            t.SetPosition(f.GetCourtyard(pcbnew.F_CrtYd).BBox().Centre()); t.SetTextAngleDegrees(90 if r % 180 and ref[0] in 'RDL' else 0)
            if ref[:2] == 'TP': t.SetPosition(P(x, y - 1.9))
        elif ref[0] == 'U': t.SetPosition(f.GetCourtyard(pcbnew.F_CrtYd).BBox().Centre()); t.SetTextAngleDegrees(90)
    def seg(a, c):
        s = pcbnew.PCB_SHAPE(b); s.SetShape(pcbnew.SHAPE_T_SEGMENT); s.SetStart(P(*a)); s.SetEnd(P(*c)); s.SetLayer(pcbnew.Edge_Cuts); s.SetWidth(FromMM(0.1)); b.Add(s)
    o = place['outline']
    for a, c in zip(o, o[1:]):
        if a and c: seg(a, c)
    for i, (x, y) in enumerate(place['holes']):
        f = pcbnew.FootprintLoad(os.path.join(KICAD, 'share', 'kicad', 'footprints', 'MountingHole.pretty'), 'MountingHole_3.2mm_M3'); f.SetReference('H%d' % (i + 1)); f.SetValue('M3'); f.Reference().SetVisible(False)
        f.SetAttributes(pcbnew.FP_EXCLUDE_FROM_BOM | pcbnew.FP_EXCLUDE_FROM_POS_FILES | pcbnew.FP_BOARD_ONLY); b.Add(f); f.SetPosition(P(x, y))
    # the ground and +5 V fingers of the slot go to the planes through holes of their own
    f = b.FindFootprintByReference('J11'); cx, cy, _ = place['parts']['J11']
    for p in f.Pads():
        s = p.GetNetname().split('/')[-1]
        if s in ('GND', '+5V'):
            x = ToMM(p.GetPosition().x); lay = pcbnew.F_Cu if p.GetNumber()[0] == 'a' else pcbnew.B_Cu; y = 183.9 if p.GetNumber()[0] == 'a' else 182.4
            track(b, p.GetNet(), [(x, cy - 7), (x, y)], lay, 1); via(b, p.GetNet(), x, y)
    # the planes: a little inside the edge, and not under the fingers
    i = 0.6; poly = [(3.5 + i, 46 + i), (472.5 - i, 46 + i), (472.5 - i, 194.5 - i), (438.3 + i, 194.5 - i), (438.3 + i, 185.61 - i), (349.3 - i, 185.61 - i), (349.3 - i, 194.5 - i), (128 + i, 194.5 - i), (128 + i, 141 - i), (3.5 + i, 141 - i)]
    for lay, n in ((pcbnew.In1_Cu, 'GND'), (pcbnew.In2_Cu, '+5V')):
        z = pcbnew.ZONE(b); z.SetLayer(lay); z.SetNet(short[n]); z.SetLocalClearance(FromMM(0.25)); z.SetMinThickness(FromMM(0.25)); z.SetThermalReliefGap(FromMM(0.3)); z.SetThermalReliefSpokeWidth(FromMM(0.5)); z.SetPadConnection(pcbnew.ZONE_CONNECTION_THERMAL)
        z.SetIslandRemovalMode(pcbnew.ISLAND_REMOVAL_MODE_ALWAYS); c = z.Outline(); c.NewOutline(); [c.Append(FromMM(x), FromMM(y)) for x, y in poly]; b.Add(z)
    t = pcbnew.PCB_TEXT(b); t.SetText('ALBION AURORA  main board  rev 0.1'); t.SetPosition(P(300, 48.6)); t.SetLayer(pcbnew.F_SilkS); t.SetTextSize(VECTOR2I(FromMM(1.6), FromMM(1.6))); t.SetTextThickness(FromMM(0.25)); b.Add(t)
    return b

def dsn(out):
    b = board(); pcbnew.SaveBoard(PCB, b); b = pcbnew.LoadBoard(PCB)
    if not pcbnew.ExportSpecctraDSN(b, out): raise SystemExit('no DSN')
    s = open(out, encoding='utf8').read()
    # ground and +5 V are done by the planes: the router need not know them
    planes = {n.GetNetname() for n in b.GetNetsByName().values() if n.GetNetname().split('/')[-1] in ('GND', '+5V')}
    def cut(s, start):
        d, i, q = 0, start, False
        while True:
            ch = s[i]
            if ch == '"': q = not q
            elif not q: d += (ch == '(') - (ch == ')')
            i += 1
            if d == 0 and not q: return s[:start] + s[i:]
    for n in planes:
        for form in ('(net "%s"' % n, '(net %s' % n):
            for m in reversed([m.start() for m in re.finditer(re.escape(form) + r'\s*\n', s)]): s = cut(s, m)
    # the router keeps 0.2 mm from the edge, the board wants 0.4: give it a smaller board, except at the fingers
    e = 0.25; ring = [(472.5 - e, 194.5 - e), (438.3 + e, 194.5 - e), (438.3 + e, 185.61 - e), (426.633, 185.61 - e), (426.633, 194.5), (361.033, 194.5), (361.033, 185.61 - e), (349.3 - e, 185.61 - e), (349.3 - e, 194.5 - e), (128 + e, 194.5 - e), (128 + e, 141 - e), (3.5 + e, 141 - e), (3.5 + e, 46 + e), (472.5 - e, 46 + e), (472.5 - e, 194.5 - e)]
    s, k = re.subn(r'\(boundary\s*\(path pcb 0[^)]*\)', lambda m: '(boundary (path pcb 0 ' + ' '.join('%d %d' % (round(x * 1000), -round(y * 1000)) for x, y in ring) + ')', s)
    if k != 1: raise SystemExit('no boundary')
    j = s.index('(class'); head, tail = s[:j], s[j:]
    for n in planes: tail = re.sub(r'(?<=[\s])"?%s"?(?=[\s)])' % re.escape(n), '', tail, count=1) if n not in ('GND',) else re.sub(r'(?<=[\s])"?GND"?(?=[\s)])', '', tail, count=1)
    open(out, 'w', encoding='utf8').write(head + tail); print('board with %d parts; %s written' % (len(comps), os.path.basename(out)))

def ses(f):
    b = pcbnew.LoadBoard(PCB)
    if not pcbnew.ImportSpecctraSES(b, f): raise SystemExit('no SES')
    for x in [x for x in b.GetTracks() if x.Type() != pcbnew.PCB_VIA_T and x.GetLength() < 100]: b.Delete(x)       # crumbs
    # the router narrows a track to 0.15 mm where it leaves a tight pad; the board wants 0.2, and there is room for it
    thin = [x for x in b.GetTracks() if x.Type() != pcbnew.PCB_VIA_T and x.GetWidth() < FromMM(0.2)]
    for x in thin: x.SetWidth(FromMM(0.2))
    # the router does not know the key slot between the fingers: D1 passed its end too closely, and goes 0.22 mm higher
    D = pcbnew.B_Cu; near = lambda p, x, y: abs(ToMM(p.x) - x) < 0.01 and abs(ToMM(p.y) - y) < 0.01; moved = 0
    for x in list(b.GetTracks()):
        if x.Type() == pcbnew.PCB_VIA_T or x.GetLayer() != D or x.GetNetname().split('/')[-1] != 'D1': continue
        for this, other, put in ((x.GetStart(), x.GetEnd(), x.SetStart), (x.GetEnd(), x.GetStart(), x.SetEnd)):
            if not near(this, 371.44, 185.283): continue
            put(P(371.663, 185.060)); moved += 1
            if near(other, 370.798, 185.283): (x.SetEnd if put == x.SetStart else x.SetStart)(P(371.021, 185.060))
            break
    print('%d thin pieces widened, %d ends moved at the key slot' % (len(thin), moved))
    pcbnew.ZONE_FILLER(b).Fill(b.Zones()); pcbnew.SaveBoard(PCB, b)
    t = [x for x in b.GetTracks()]; print('%d tracks, %d vias, %.1f m' % (sum(x.Type() != pcbnew.PCB_VIA_T for x in t), sum(x.Type() == pcbnew.PCB_VIA_T for x in t), sum(ToMM(x.GetLength()) for x in t if x.Type() != pcbnew.PCB_VIA_T) / 1000))

def check(out, known=lambda v: False):       # known: what is meant to be so
    import shutil, subprocess, tempfile
    cfg = tempfile.mkdtemp(); os.makedirs(os.path.join(cfg, '10.0'))      # KiCad's own list of libraries, whatever is set on this computer
    for d in (cfg, os.path.join(cfg, '10.0')):
        for t in ('sym-lib-table', 'fp-lib-table'): shutil.copy(os.path.join(KICAD, 'share', 'kicad', 'template', t), d)
    subprocess.run([os.path.join(os.path.dirname(sys.executable), 'kicad-cli'), 'pcb', 'drc', '--schematic-parity', '--severity-all', '--format', 'json', '-o', out, PCB], stdout=subprocess.DEVNULL, env=dict(os.environ, KICAD_CONFIG_HOME=cfg)); shutil.rmtree(cfg)
    r = json.load(open(out, encoding='utf8')); n = {}
    for k in ('violations', 'unconnected_items', 'schematic_parity'):
        for v in [v for v in r[k] if not known(v)]: n.setdefault((v['severity'], k, v['type']), []).append(v)
    for (sev, k, t), l in sorted(n.items()):
        print('%4d %s %s: %s' % (len(l), sev, t, l[0]['description'][:110])); [print('        ' + i['description'][:100], i['pos']) for v in l[:2] for i in v['items'][:2]]
    bad = sum(len(l) for (sev, k, t), l in n.items() if sev == 'error')
    print('design rules: %d errors, %d connections missing' % (bad, len(r['unconnected_items'])))
    # the longest way on the critical nets: all the track there is on one net, in mm, and its holes
    b = pcbnew.LoadBoard(PCB); t = {}
    for x in b.GetTracks():
        a = t.setdefault(x.GetNetname().split('/')[-1], [0, 0])
        if x.Type() == pcbnew.PCB_VIA_T: a[1] += 1
        else: a[0] += ToMM(x.GetLength())
    print('mm of track: ' + ', '.join('%s %d (%d holes)' % (k, *t[k]) for k in t if re.sub(r'[~{}]', '', k) in ('RAS', 'CAS', 'RASD', 'CASD', 'DWE', 'MUXS', 'ZCLK', 'CLK14', 'FCLK14', 'SLOTCLK', 'FPCLK', 'PCLK', 'MREQ', 'D0', 'A0', 'MA0')))
    raise SystemExit(1 if bad or r['unconnected_items'] else 0)

if __name__ == '__main__': {'geometry': geometry, 'dsn': dsn, 'ses': ses, 'check': check}[sys.argv[1]](sys.argv[2])      # make-keyboard.py uses the rest
