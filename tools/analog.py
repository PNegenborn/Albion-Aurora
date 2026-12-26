"""The analogue part of the main board in ngspice, straight from the netlist KiCad makes of the schematic
(hardware/kicad/aurora.net, made by make-schematic.js --check). Run by tools/test-analog.js with the Python and
the ngspice that come with KiCad.
  analog.py levels                 picture and sound: levels, bandwidth, delays, with worst parts
  analog.py ear in.f32 rate out    a recording (floats, volts) through the EAR circuit; writes the edges in seconds
What is modelled: every R, C, L, D and Q as drawn. The chips only by what their data sheets say of their pins."""
import ctypes as C, math, os, re, sys, random
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); NET = os.environ.get('AURORA_NET') or os.path.join(HERE, '..', 'hardware', 'kicad', 'aurora.net')
BIN = os.path.dirname(sys.executable); os.add_dll_directory(BIN)

# ---- ngspice ----
class Cplx(C.Structure): _fields_ = [('re', C.c_double), ('im', C.c_double)]
class Vec(C.Structure): _fields_ = [('name', C.c_char_p), ('type', C.c_int), ('flags', C.c_short), ('real', C.POINTER(C.c_double)), ('comp', C.POINTER(Cplx)), ('length', C.c_int)]
P, I = C.c_void_p, C.c_int; log = []
SC = C.CFUNCTYPE(I, C.c_char_p, I, P); EX = C.CFUNCTYPE(I, I, C.c_bool, C.c_bool, I, P); SD = C.CFUNCTYPE(I, P, I, I, P); BG = C.CFUNCTYPE(I, C.c_bool, I, P)
VS = C.CFUNCTYPE(I, C.POINTER(C.c_double), C.c_double, C.c_char_p, I, P)
ng = C.CDLL(os.path.join(BIN, 'ngspice.dll')); ng.ngGet_Vec_Info.restype = C.POINTER(Vec); ng.ngGet_Vec_Info.argtypes = [C.c_char_p]
wave = {'x': np.zeros(2), 'rate': 1.0}
def _src(p, t, name, n, u):
    f = t * wave['rate']; i = int(f); x = wave['x']; p[0] = float(x[i] + (x[i + 1] - x[i]) * (f - i)) if i + 1 < len(x) else 0.0; return 0
cb = (SC(lambda s, n, u: (log.append(s.decode('latin1')), 0)[1]), SC(lambda s, n, u: 0), EX(lambda *a: 0), SD(lambda *a: 0), SD(lambda *a: 0), BG(lambda *a: 0), VS(_src))
ng.ngSpice_Init(*cb[:6], None); ng.ngSpice_Init_Sync(cb[6], None, None, C.byref(C.c_int(0)), None)
def cmd(s): ng.ngSpice_Command(s.encode())
def run(lines, analysis):
    log.clear(); cmd('destroy all'); L = ['aurora'] + lines + [analysis, '.end']; A = (C.c_char_p * (len(L) + 1))(*[x.encode() for x in L], None)
    ng.ngSpice_Circ(A); cmd('run')
    if any(re.search(r'error|singular|aborted|too small', x, re.I) for x in log): raise SystemExit('ngspice: ' + '\n'.join(x for x in log if 'rror' in x or 'small' in x or 'ingular' in x)[:1500])
def vec(n):
    v = ng.ngGet_Vec_Info(n.encode())
    if not v: raise SystemExit('no vector ' + n)
    v = v.contents
    if v.real: return np.ctypeslib.as_array(v.real, (v.length,)).copy()
    a = np.ctypeslib.as_array(C.cast(v.comp, C.POINTER(C.c_double)), (v.length * 2,)).copy(); return a[0::2] + 1j * a[1::2]

# ---- the netlist ----
def parse(t):
    st = [[]]
    for m in re.finditer(r'"((?:[^"\\]|\\.)*)"|([()])|([^\s()"]+)', t):
        if m[2] == '(': st.append([])
        elif m[2] == ')': x = st.pop(); st[-1].append(x)
        else: st[-1].append(m[1] if m[1] is not None else m[3])
    return st[0][0]
kid = lambda x, n: next(k for k in x if isinstance(k, list) and k[0] == n)
kids = lambda x, n: [k for k in x if isinstance(k, list) and k[0] == n]
tree = parse(open(NET, encoding='utf8').read())
value = {kid(c, 'ref')[1]: kid(c, 'value')[1] for c in kids(kid(tree, 'components'), 'comp')}
pins = {}
for n in kids(kid(tree, 'nets'), 'net'):
    name = kid(n, 'name')[1]; name = '0' if name == 'GND' else 'p5' if name == '+5V' else 'p12' if name == '+12V' else re.sub(r'\W', '', re.sub(r'^/([^/]+/)?', '', name)).lower()
    for d in kids(n, 'node'): pins.setdefault(kid(d, 'ref')[1], {})[kid(d, 'pin')[1]] = name
def num(v):
    m = re.match(r'(\d+)([RkunpM]?)(\d*)', v); return float(m[1] + '.' + (m[3] or '0')) * {'': 1, 'R': 1, 'k': 1e3, 'M': 1e6, 'u': 1e-6, 'n': 1e-9, 'p': 1e-12}[m[2]]
MODELS = ['.model BC547 NPN(IS=1.8e-14 BF={bf} VAF=80 IKF=0.1 RB=10 RC=1 CJE=13p CJC=4p TF=640p TR=50n)', '.model BC337 NPN(IS=4e-14 BF={bf} VAF=100 IKF=0.8 RC=0.3 CJE=50p CJC=12p TF=600p)', '.model D1N4148 D(IS=2.5e-9 RS=0.6 N=1.75 CJO=4p TT=6n)']
def circuit(want, tol=0.0, rnd=None, bf=250, pot=None, trim=17e-12, clean=()):
    """the parts within the nets that hang together with the nets in want, through R, C, L, D, Q"""
    PWR = {'0', 'p5', 'p12', 'v5a', 'v12x'}; seen, todo, use = set(), set(want), {}
    val = lambda r, t: num(value[r]) * (1 + (rnd.choice((-1, 1)) * t if rnd else 0))
    while todo:
        n = todo.pop(); seen.add(n)
        for r, p in pins.items():
            if r[0] == 'K': p = {k: p[k] for k in '29'}      # only the coil
            if r in use or not re.match(r'(R|C|L|Q|D|RV|CT|K)\d+$', r) or n not in p.values() or n in PWR: continue
            use[r] = p; todo |= {x for x in p.values() if x not in PWR and x not in seen and x not in clean}
    out = [m.format(bf=bf) for m in MODELS]
    for r, p in use.items():
        if re.match(r'R\d', r): out.append(f'{r} {p["1"]} {p["2"]} {val(r, tol):.6g}')
        elif r[:2] == 'RV': w = (pot or {}).get(r, .5); R = num(value[r]); out += [f'{r}a {p["1"]} {p["2"]} {R * (1 - w) + 1:.6g}', f'{r}b {p["2"]} {p["3"]} {R * w + 1:.6g}']
        elif r[:2] == 'CT': out.append(f'{r} {p["1"]} {p["2"]} {trim:.6g}')
        elif r[0] == 'C': out.append(f'{r} {p["1"]} {p["2"]} {val(r, tol * 2):.6g}')
        elif r[0] == 'L': out += [f'{r} {p["1"]} {r}x {val(r, tol * 2):.6g}', f'R{r} {r}x {p["2"]} 1']
        elif r[0] == 'D': out.append(f'{r} {p["2"]} {p["1"]} D1N4148')
        elif r[0] == 'Q': out.append(f'{r} {p["1"]} {p["2"]} {p["3"]} {value[r]}')
        elif r[0] == 'K': out.append(f'R{r} {p["2"]} {p["9"]} 167')
    return out
bad = 0
def say(ok, text):
    global bad; bad += not ok; print(('ok   ' if ok else 'FAIL ') + text)
SUP = ['vp5 p5 0 5', 'vp12 p12 0 12']

def ladder():
    lo = [9, 9, 9, 9]; hi = [0, 0, 0, 0]; en = [9, 0]; rnd = random.Random(1)
    for k in range(40):
        for c in 'rgb' if k == 0 else 'g':
            v, e = [], []
            for lev in range(4):
                run(circuit([c + 'mix'], .01, rnd if k else None, 400 if k % 2 else 110) + SUP + ['rlv v5a p5 0.5', f'vs1 s1 0 {4.95 * (lev >> 1)}', f'vs0 s0 0 {4.95 * (lev & 1)}', f'rs1 s1 v{c}1 40', f'rs0 s0 v{c}0 40', f'rcab {c}din 0 75', f'rin {c}enc 0 10k'], '.op')
                v.append(vec(c + 'din')[0]); e.append(vec(c + 'div')[0])
            for i in range(4): lo[i] = min(lo[i], v[i] - v[0]); hi[i] = max(hi[i], v[i] - v[0])
            x = (e[3] - e[0]) * .973; en = [min(en[0], x), max(en[1], x)]
            if k == 0 and c == 'r': print('     red, no tolerances: ' + ', '.join(f'{x:.3f} V' for x in v) + f' in 75 ohms; to the encoder {x:.2f} Vpp')
    say(all(abs((lo[i] + hi[i]) / 2 - .7 * i / 3) < .035 and hi[i] - lo[i] < .06 for i in range(4)), 'RGB above black, 1% resistors, best and worst transistor: ' + ', '.join(f'{lo[i]:.3f}-{hi[i]:.3f}' for i in range(1, 4)) + ' V (meant: 0.233 0.467 0.700)')
    say(en[0] > .9 and en[1] < 1.1, f'to the MC1377: {en[0]:.2f}-{en[1]:.2f} Vpp (meant: 1.0)')
    run(circuit(['rmix']) + SUP + ['rlv v5a p5 0.5', 'vs s 0 pulse(0 4.95 200n 6n 6n 137n 286n)', 'rs1 s vr1 40', 'rs0 s vr0 40', 'rcab rdin 0 75', 'ccab rdin 0 100p', 'rin renc 0 10k'], '.tran 1n 2u 1u')
    v = vec('rdin'); say(v.max() - v.min() > .66, f'one black and one white pixel in turn (3.5 MHz), 100 pF of cable: {v.max() - v.min():.2f} V of the 0.70')

def chroma():
    def f(trim, tol=0, rnd=None):
        run(circuit(['ch1', 'ch2'], tol, rnd, trim=trim) + ['vc a 0 ac 1', 'rc a chout 50', 'rin chin 0 10k', 'cin chin 0 4p', 'cs ch2 0 3p'], '.ac lin 1601 2e6 8e6'); return vec('frequency').real, vec('chin')
    def look(trim, *a):
        fr, v = f(trim, *a); m = abs(v); k = int(np.argmin(abs(fr - 4.433619e6))); ph = np.unwrap(np.angle(v)); d = -np.gradient(ph, 2 * np.pi * fr)[k]; w = fr[m > m.max() * .707]
        return fr[m.argmax()], m[k], d, w[0], w[-1]
    pk = [look(t)[0] / 1e6 for t in (5e-12, 30e-12)]; rnd = random.Random(2); worst = [min(look(5e-12, .05, rnd)[0] for _ in range(20)) / 1e6, max(look(30e-12, .05, rnd)[0] for _ in range(20)) / 1e6]
    say(pk[1] < 4.43 < pk[0], f'colour filter: the trimmer turns its top from {pk[1]:.2f} to {pk[0]:.2f} MHz (needed: 4.43)')
    say(worst[1] < 4.43 < worst[0], f'the same with a 10% coil and capacitor the wrong way: still {worst[1]:.2f} to {worst[0]:.2f}')
    best = min(np.arange(5e-12, 30e-12, .5e-12), key=lambda t: abs(look(t)[0] - 4.4336e6)); top, g, d, a, b = look(best)
    say(.63 < g < .79, f'colour filter: {20 * math.log10(g):.1f} dB at 4.43 MHz (the data sheet wants -3), {a / 1e6:.2f} to {b / 1e6:.2f} MHz, {d * 1e9:.0f} ns late')
    run(circuit(['yout']) + ['vy yout 0 ac 1', 'rin yin 0 10k', 'cin yin 0 3p'], '.ac lin 1000 2e4 8e6'); fr, v = vec('frequency').real, vec('yin'); m = abs(v); dy = -np.gradient(np.unwrap(np.angle(v)), 2 * np.pi * fr); at = lambda x: int(np.argmin(abs(fr - x)))
    say(abs(dy[at(1e6)] - d) < 25e-9, f'brightness: {dy[at(1e6)] * 1e9:.0f} ns late at 1 MHz, {dy[at(3e6)] * 1e9:.0f} at 3 MHz; the difference with the colour is {abs(dy[at(1e6)] - d) * 1e9:.0f} ns (a pixel is 143)')
    say(.45 < m[0] < .55 and m[at(3.5e6)] / m[0] > .7, f'brightness: gain {m[0]:.2f} (data sheet circuit: 0.48), at 3.5 MHz {20 * math.log10(m[at(3.5e6)] / m[0]):+.1f} dB')
    t = lambda v, k: -56e-6 * k * math.log(1 - v / 8.2) * 1e6
    say(t(5, 1.06) < 62, f'the burst ramp is back in time for the next line: {t(5, .94):.0f}-{t(5, 1.06):.0f} us of 64 (worst parts; past 64 the colours would alternate wrongly)')
    say(t(1.3, 1.06) < 10.4, f'the burst ends {t(1.3, .94):.1f}-{t(1.3, 1.06):.1f} us after the start of the sync at the latest; the border begins at 10.4')
    run(circuit(['cvbs']) + ['vc a 0 dc 4 ac 1', 'rc a cvbs 10', 'vv v5a 0 5', 'rt cvout 0 75', 'rm modvid 0 1k'], '.ac dec 20 1 10e6'); fr, v = vec('frequency').real, abs(vec('cvout'))
    say(.44 < v[-20] < .56 and v[int(np.argmin(abs(fr - 50)))] / v[-20] > .99, f'VIDEO: {2 * v[-20]:.2f} Vpp in 75 ohms from the 2 Vpp of the chip; at 50 Hz {v[int(np.argmin(abs(fr - 50)))] / v[-20] * 100:.1f}% of that')

def sound():
    S = SUP + ['ia 0 aya dc 0.5m ac 1m', 'rsnd soundin 0 1meg', 'rhi hifi 0 47k', 'rmod modsnd 0 10k', 'rpa volt volw 1', 'rpb volw 0 10k', 'rlm volw 0 50k']
    run(circuit(['mix', 'modsnd']) + S, '.ac dec 40 5 200k'); fr = vec('frequency').real; h, w, mo = abs(vec('hifi')), abs(vec('volw')), abs(vec('modsnd')); k = int(np.argmin(abs(fr - 1000))); band = fr[h > h[k] * .707]
    say(band[0] < 40 and 12e3 < band[-1] < 40e3, f'HI-FI: {h[k] * 1000:.0f} mV for each volt of one voice, {band[0]:.0f} Hz to {band[-1] / 1000:.0f} kHz')
    top = 3 * w[k]; say(.1 < top < .8, f'speaker: three voices of 1 Vpp give {top * 1000:.0f} mVpp with the volume full open, times 20 is {top * 20:.1f} Vpp on a 5 V amplifier')
    print(f'     modulator: up to {3 * mo[k] * 2:.2f} Vpp of sound with the preset full open')
    run(circuit(['mix']) + S, '.op'); say(2 < vec('se')[0] < 9, f'the mixer rests at {vec("se")[0]:.1f} V')
    for voh in (2.7,):
        run(circuit(['motor'], bf=100) + SUP + [f'vm x 0 {voh}', 'rx x motor 120'], '.op'); c = vec('coil')[0]; say(5 - c > 4 , f'relay: {5 - c:.2f} V on its 5 V coil with the weakest transistor (it needs 4)')
    run(circuit(['casout']) + ['vc casout 0 pulse(0.2 3.4 1m 20n 20n 250u 500u)', 'rl mic 0 10k'], '.tran 2u 40m 30m'); v = vec('mic'); say(.01 < v.max() - v.min() < .05, f'MIC: {1000 * (v.max() - v.min()):.0f} mVpp')

    run(circuit(['earin']) + SUP + ['vin earin 0 0', 'rq ear 0 1meg'], '.op'); v = vec('vmid')[0]
    say(2.2 < v < 2.8, f'EAR: the comparator works round {v:.2f} V (the LM393 may go to 3 V on a 5 V supply)')

def ear(src, rate, dst):
    x = np.fromfile(src, dtype='<f4'); wave['x'] = x; wave['rate'] = float(rate); dur = len(x) / wave['rate']
    # LM393: open collector, 5 mV of offset the wrong way
    o, m, q = (pins['U53'][k] for k in '123')
    run(circuit(['earin'], clean=('d7',)) + SUP + ['vin r 0 dc 0 external', 'rr r earin 100', f'bd dx 0 V = 0.5 + 0.5 * tanh((V({m}) - V({q}) - 5m) * 1000)', 'rd dx dy 1k', 'cd dy 0 1n',      # 1 us to make up its mind
        f'bo {o} 0 I = V({o}) * (1e-7 + max(0, V(dy)) / 40)', f'co {o} 0 100p', 'rtp ear 0 1meg', '.options reltol=0.003 method=gear maxord=1', '.save v(ear)'], f'.tran 4u {dur} 0 4u')
    t, v = vec('time'), vec('ear'); hi = v > 1.4; k = np.nonzero(hi[1:] != hi[:-1])[0]; e = t[k] + (1.4 - v[k]) / (v[k + 1] - v[k]) * (t[k + 1] - t[k])
    open(dst, 'w').write('\n'.join(f'{a:.9f}' for a in e)); print(f'{v.min():.2f} {v.max():.2f} {len(e)}')

if sys.argv[1] == 'library': pass       # test-supply.py uses the rest
elif sys.argv[1] == 'ear': ear(*sys.argv[2:5])
else:
    for f in {'levels': (ladder, chroma, sound)}[sys.argv[1]]: f()
    sys.exit(1 if bad else 0)
