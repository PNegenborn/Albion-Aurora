# What a board factory and a parts shop want: hardware/order/<board>.zip (Gerbers and drill files) and parts.csv (HARDWARE.md, chapter 18).
# Run with KiCad's own Python: python order-files.py      Every zip is read back and compared with the board.
import collections, csv, glob, json, os, re, shutil, subprocess, sys, tempfile, zipfile, pcbnew
HERE = os.path.dirname(os.path.abspath(__file__)); HW = os.path.join(HERE, '..', 'hardware'); OUT = os.path.join(HW, 'order'); CLI = os.path.join(os.path.dirname(sys.executable), 'kicad-cli.exe'); bad = 0
BOARDS = {'main': ('aurora', 'parts.js'), 'keyboard': ('keyboard/keyboard', 'keyboard.js'), 'supply': ('supply/supply', 'supply.js')}
def say(ok, t):
    global bad; bad += not ok; print(('ok   ' if ok else 'FAIL ') + t)
def run(*a):
    r = subprocess.run([CLI, *a], capture_output=True, encoding='utf8')
    if r.returncode: raise SystemExit(' '.join(a) + '\n' + r.stdout + r.stderr)
os.makedirs(OUT, exist_ok=True)
for name, (file, js) in BOARDS.items():
    pcb = os.path.join(HW, 'kicad', file + '.kicad_pcb'); tmp = tempfile.mkdtemp(); b = pcbnew.LoadBoard(pcb); inner = ['In%d.Cu' % i for i in range(1, b.GetCopperLayerCount() - 1)]
    layers = ['F.Cu', *inner, 'B.Cu', 'F.Mask', 'B.Mask', 'F.Silkscreen', 'B.Silkscreen', 'Edge.Cuts']
    run('pcb', 'export', 'gerbers', '--layers', ','.join(layers), '--subtract-soldermask', '-o', tmp + os.sep, pcb)
    run('pcb', 'export', 'drill', '--excellon-separate-th', '-o', tmp + os.sep, pcb)
    z = os.path.join(OUT, name + '.zip'); files = sorted(f for f in os.listdir(tmp) if not f.endswith('.gbrjob'))
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as q: [q.write(os.path.join(tmp, f), f.replace('+', '')) for f in files]
    shutil.rmtree(tmp); [os.remove(f) for f in glob.glob(os.path.splitext(pcb)[0] + '.kicad_prl')]
    # read back: layers, size of the outline, and every hole
    files = [f.replace('+', '') for f in files]; q = zipfile.ZipFile(z); say(len(files) == len(layers) + 2, '%s: %d files, %d copper layers' % (name, len(files), b.GetCopperLayerCount()))
    edge = q.read(next(f for f in files if re.search(r'Edge_Cuts', f))).decode(); xy = [(int(x) / 1e6, int(y) / 1e6) for x, y in re.findall(r'X(-?\d+)Y(-?\d+)D0[12]', edge)]
    bb = b.GetBoardEdgesBoundingBox(); w, h = max(x for x, y in xy) - min(x for x, y in xy), max(y for x, y in xy) - min(y for x, y in xy)
    say('%FSLAX46Y46*%' in edge and '%MOMM*%' in edge and abs(w - bb.GetWidth() / 1e6) < 0.2 and abs(h - bb.GetHeight() / 1e6) < 0.2, '     outline %.1f x %.1f mm' % (w, h))
    got = {}
    for kind in ('PTH', 'NPTH'):
        t = q.read(next(f for f in files if f.endswith('-' + kind + '.drl'))).decode().replace('\r', ''); body = t.split('\n%\n', 1)[1]; got[kind] = len(re.findall(r'^X[-\d.]+Y[-\d.]+', body, re.M)); say('METRIC' in t, '     %s: %d holes, smallest %.2f mm' % (kind, got[kind], min([float(x) for x in re.findall(r'^T\d+C([\d.]+)', t, re.M)] or [0])))
    pads = [p for p in b.GetPads() if p.GetDrillSizeX()]; vias = sum(t.Type() == pcbnew.PCB_VIA_T for t in b.GetTracks()); np = sum(p.GetAttribute() == pcbnew.PAD_ATTRIB_NPTH for p in pads)
    say(got == {'PTH': len(pads) - np + vias, 'NPTH': np}, '     the board has the same: %d and %d' % (len(pads) - np + vias, np))

# ---- the parts, the same ones together ----
rows = collections.OrderedDict(); sockets = collections.Counter(); total = 0
for name, (file, js) in BOARDS.items():
    src = subprocess.run(['node', '-e', "const m=require('./%s');console.log(JSON.stringify((m.parts||m).filter(p=>p.ref[0]!='#').map(p=>[p.ref,p.value,p.footprint.split(':')[1]])))" % js], cwd=os.path.join(HW, 'kicad'), capture_output=True, encoding='utf8', check=True).stdout
    for ref, value, fp in json.loads(src):
        if re.match(r'TP\d', ref) or ref == 'J11' or ref[0] == 'H': continue
        total += 1; m = re.match(r'DIP-(\d+)_W([\d.]+)mm_Socket', fp)
        if m: sockets[int(m[1]), m[2]] += 1
        if ref[0] == 'S' and name == 'keyboard': value, fp = 'switch, Cherry MX or the same, plate mount', 'key switch'
        rows.setdefault((ref.rstrip('0123456789'), value, fp), {}).setdefault(name, []).append(ref)
with open(os.path.join(OUT, 'parts.csv'), 'w', newline='', encoding='utf-8-sig') as f:
    c = csv.writer(f, delimiter=';'); c.writerow(['Number', 'Part', 'Footprint', 'Main board', 'Keyboard board', 'Supply board']); n = 0
    for (kind, value, fp), where in sorted(rows.items(), key=lambda r: (r[0][0], r[0][1])):
        k = sum(map(len, where.values())); n += k; c.writerow([k, value, fp] + [' '.join(where.get(b, [])) for b in BOARDS])
    for (pins, w), k in sorted(sockets.items()): c.writerow([k, 'IC socket, %d pins, %s mm' % (pins, w), '', '', '', ''])
say(n == total, 'parts.csv: %d parts, %d different ones, and %d IC sockets' % (n, len(rows), sum(sockets.values())))
sys.exit(1 if bad else 0)
