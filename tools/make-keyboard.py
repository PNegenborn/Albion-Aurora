# The keyboard board in KiCad: the switches where keyboard.js says, and the tracks of Freerouting.
# Run with KiCad's own Python:
#   python make-keyboard.py dsn out.dsn       the board without tracks: hardware/kicad/keyboard/keyboard.kicad_pcb, and a file for Freerouting
#   python make-keyboard.py ses in.ses        puts the tracks on the board
#   python make-keyboard.py check drc.json    KiCad's design rules, everything connected, the same as the schematic, and the switches in place
import importlib.util, json, os, subprocess, sys, pcbnew
from pcbnew import VECTOR2I, FromMM, ToMM
HERE = os.path.dirname(os.path.abspath(__file__)); HW = os.path.join(HERE, '..', 'hardware', 'kicad'); OUT = os.path.join(HW, 'keyboard')
sp = importlib.util.spec_from_file_location('mb', os.path.join(HERE, 'make-board.py')); mb = importlib.util.module_from_spec(sp); sp.loader.exec_module(mb)
PCB = mb.PCB = os.environ.get('KEYBOARD') or os.path.join(OUT, 'keyboard.kicad_pcb'); P, get, all_ = mb.P, mb.get, mb.all_
net = mb.sexp(open(os.path.join(OUT, 'keyboard.net'), encoding='utf8').read())
comps = all_(all_(net, 'components')[0], 'comp'); nets = all_(all_(net, 'nets')[0], 'net')
src = json.loads(subprocess.run(['node', '-e', "const k=require('./keyboard.js');console.log(JSON.stringify({outline:k.OUTLINE,at:Object.fromEntries(k.parts.filter(p=>p.at).map(p=>[p.ref,{at:p.at,w:p.w,name:p.name||''}]))}))"], cwd=HW, capture_output=True, encoding='utf8', check=True).stdout)
ARROW = {'↑': 'UP', '↓': 'DOWN', '←': 'LEFT', '→': 'RIGHT'}

def board(inset):
    b = pcbnew.NewBoard(PCB); b.SetCopperLayerCount(2); ds = b.GetDesignSettings(); ds.SetBoardThickness(FromMM(1.6))
    ds.m_TrackMinWidth = FromMM(0.2); ds.m_MinClearance = FromMM(0.2); ds.m_ViasMinSize = FromMM(0.6); ds.m_CopperEdgeClearance = FromMM(0.4); ds.m_HoleClearance = FromMM(0.25)
    nc = ds.m_NetSettings.GetDefaultNetclass(); nc.SetClearance(FromMM(0.25)); nc.SetTrackWidth(FromMM(0.4)); nc.SetViaDiameter(FromMM(0.8)); nc.SetViaDrill(FromMM(0.4))
    of = {}
    for n in nets:
        i = pcbnew.NETINFO_ITEM(b, get(n, 'name')); b.Add(i)
        for q in all_(n, 'node'): of[get(q, 'ref'), get(q, 'pin')] = i
    for c in comps:
        ref = get(c, 'ref'); f = mb.load(get(c, 'footprint')); f.SetReference(ref); f.SetValue(get(c, 'value')); s = src['at'][ref]; x, y = s['at']
        q = all_(c, 'sheetpath'); f.SetPath(pcbnew.KIID_PATH((get(q[0], 'tstamps') if q else '/') + get(c, 'tstamps'))); b.Add(f); f.Value().SetVisible(False); r = f.Reference()
        for t in (r, f.Value()): t.SetTextSize(VECTOR2I(FromMM(1), FromMM(1))); t.SetTextThickness(FromMM(0.15))
        if ref[0] == 'S':               # `at` is the middle of the key; pin 1 is 2.54 right of it and 5.08 up
            f.SetPosition(P(x + 2.54, y - 5.08)); r.SetPosition(P(x - 4.4, y + 5.6))
            t = pcbnew.PCB_TEXT(b); t.SetText(ARROW.get(s['name'], s['name'])); t.SetPosition(P(x, y - 7.9)); t.SetLayer(pcbnew.F_SilkS); t.SetTextSize(VECTOR2I(FromMM(1), FromMM(1))); t.SetTextThickness(FromMM(0.15)); b.Add(t)
        elif ref == 'J1': f.SetPosition(P(x, y)); f.Flip(P(x, y), pcbnew.FLIP_DIRECTION_LEFT_RIGHT); f.SetOrientationDegrees(90)
        elif ref == 'D1': f.SetPosition(P(x - 1.27, y))
        else: f.SetPosition(P(x, y)); r.SetVisible(False)
        for p in f.Pads():
            if (ref, p.GetNumber()) in of: p.SetNet(of[ref, p.GetNumber()])
    o = src['outline']; cx, cy = 220, 60; e = lambda i: (o[i][0] - inset * (1 if o[i][0] > cx else -1), o[i][1] + (inset if o[i][1] < cy and o[i][1] != 38 else -inset if o[i][1] != 84 else inset))
    for i in range(len(o)):
        s = pcbnew.PCB_SHAPE(b); s.SetShape(pcbnew.SHAPE_T_SEGMENT); s.SetStart(P(*e(i))); s.SetEnd(P(*e((i + 1) % len(o)))); s.SetLayer(pcbnew.Edge_Cuts); s.SetWidth(FromMM(0.1)); b.Add(s)
    t = pcbnew.PCB_TEXT(b); t.SetText('ALBION AURORA  keyboard  rev 0.1'); t.SetPosition(P(330, 10)); t.SetLayer(pcbnew.F_SilkS); t.SetTextSize(VECTOR2I(FromMM(1.6), FromMM(1.6))); t.SetTextThickness(FromMM(0.25)); b.Add(t)
    return b

def dsn(out):       # the router keeps less from the edge than the board wants, so it gets a slightly smaller one
    pcbnew.SaveBoard(PCB, board(0.3))
    if not pcbnew.ExportSpecctraDSN(pcbnew.LoadBoard(PCB), out): raise SystemExit('no DSN')
    pcbnew.SaveBoard(PCB, board(0)); print('board with %d parts; %s written' % (len(comps), os.path.basename(out)))

def check(out):
    b = pcbnew.LoadBoard(PCB); bad = 0; f = b.FindFootprintByReference('J1'); bb = f.GetBoundingBox(False)
    for ref, s in src['at'].items():        # the hole for the stem of every switch, against keyboard.js
        if ref[0] == 'S': c = [p for p in b.FindFootprintByReference(ref).Pads() if ToMM(p.GetDrillSizeX()) > 3.5][0].GetPosition(); bad += abs(ToMM(c.x) - s['at'][0]) > 0.01 or abs(ToMM(c.y) - s['at'][1]) > 0.01
    print('switches out of place: %d; J1 on %s, x %.1f to %.1f, y %.1f to %.1f' % (bad, b.GetLayerName(f.GetLayer()), ToMM(bb.GetLeft()), ToMM(bb.GetRight()), ToMM(bb.GetTop()), ToMM(bb.GetBottom())))
    if bad: raise SystemExit(1)
    # the light sits inside the CAPS switch, with its legs through the switch: KiCad calls that an overlap
    caps = next(k for k, s in src['at'].items() if s['name'] == 'CAPS'); names = lambda v: ' '.join(i['description'] for i in v['items']).split()
    mb.check(out, lambda v: v['type'] in ('courtyards_overlap', 'pth_inside_courtyard') and 'D1' in names(v) and caps in names(v))
{'dsn': dsn, 'ses': mb.ses, 'check': check}[sys.argv[1]](sys.argv[2])
