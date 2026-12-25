# The cut-off of the supply board in ngspice, straight from the netlist KiCad makes of the schematic: does it stay quiet at
# every normal voltage, and does it short the 5 V before the chips are hurt (absolute maximum of TTL: 7 V)?
# Run with KiCad's own Python: python test-supply.py
# Modelled: every R, C and Q as drawn; the TL431 by its reference and gain, the thyristor as a switch that fires at 0.6 to 1.5 V on
# its gate with 15 mA. NOT modelled: the inside of the RACM30, so also not how it behaves when its 5 V is shorted.
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); os.environ.setdefault('AURORA_NET', os.path.join(HERE, '..', 'hardware', 'kicad', 'supply', 'supply.net')); sys.path.insert(0, HERE)
sys.argv = ['analog.py', 'library']
import analog as A, numpy as np
R = {k: v for k, v in A.value.items() if k[0] == 'R'}; ohm = lambda s: float(s.split()[0].replace('k', '.')) * 1000 if 'k' in s else float(s.split()[0])
pin = A.pins; bad = 0
def circuit(vref, up, down, hfe, src):
    n = lambda r, p: pin[r][p]
    tol = {'R1': up, 'R2': down}; L = [src]
    for r in R: L.append('%s %s %s %g' % (r, n(r, '1'), n(r, '2'), ohm(R[r]) * tol.get(r, 1)))
    L += ['%s %s %s %g' % (c, n(c, '1'), n(c, '2'), A.num(A.value[c])) for c in ('C5', 'C6')]
    L += ['Q1 %s %s %s qp' % (n('Q1', '1'), n('Q1', '2'), n('Q1', '3')), '.model qp pnp(is=2e-14 bf=%g ikf=0.5 rb=5 rc=0.5 cje=40p cjc=15p tf=1n)' % hfe]
    # TL431: a current from cathode to anode of 1.5 A/V above the reference, 0 to 100 mA, and not below 2 V
    k, a, r = n('U2', '3'), n('U2', '2'), n('U2', '1')
    L += ['B1 %s %s i = min(0.1, max(0, 1.5*(v(%s)-%g))) * min(1, max(0, (v(%s)-1.8)/0.2))' % (k, a, r, vref, k), 'Iref %s 0 2u' % r]
    L += ['Dg %s gj dg' % n('D1', '3'), 'Vg gj 0 0', '.model dg d(is=1e-13 n=1.1 rs=5)', '.options reltol=1e-4']
    return L
gate = lambda: A.vec('vg#branch')
trips = []
for vref, up, down, hfe in ((2.495, 1, 1, 200), (2.47, .99, 1.01, 400), (2.52, 1.01, .99, 100)):
    A.run(circuit(vref, up, down, hfe, 'V1 p5 0 0'), '.dc V1 4 7 0.005'); v, i = A.vec('v-sweep'), gate(); trips.append(v[np.argmax(i > 0.015)] if (i > 0.015).any() else 99)
lo, hi = min(trips), max(trips); print('fires at %.2f V, with worst parts %.2f to %.2f V' % (trips[0], lo, hi))
for ok, t in ((lo > 5.5, 'stays quiet up to 5.5 V: the module gives at most about 5.2'), (hi < 6.3, 'fires below 6.3 V')): bad += not ok; print(('ok   ' if ok else 'FAIL ') + t)
# the module running away: 6 A into the 1000 uF that are at least there gives 6 V a millisecond
A.run(circuit(2.52, 1.01, .99, 100, 'V1 p5 0 pwl(0 5 1m 5 2m 11)'), '.tran 0.2u 2m'); t, v, i = A.vec('time'), A.vec('p5'), gate(); k = np.argmax((i > 0.015) & (t > 1e-3)); p = v[k] + 6 * 0.01
ok = i[k] > 0.015 and p < 7; bad += not ok; print('%s a rise of 6 V/ms: the gate has its 15 mA at %.2f V, %.0f us after %.2f V; with 10 us for the thyristor %.2f V, below 7' % ('ok  ' if ok else 'FAIL', v[k], (t[k] - 1e-3 - (hi - 5) / 6000) * 1e6, hi, p))
# switching on: 5 V in 1 ms may not fire it
A.run(circuit(2.47, .99, 1.01, 400, 'V1 p5 0 pwl(0 0 1m 5.25 3m 5.25)'), '.tran 1u 3m'); m = gate().max(); ok = m < 0.0005; bad += not ok; print('%s switching on, to 5.25 V in 1 ms: at most %.3f mA into the gate' % ('ok  ' if ok else 'FAIL', m * 1000))
A.run(circuit(2.495, 1, 1, 200, 'V1 p5 0 6.2'), '.op'); g = gate()[0] * 1000; ok = g > 40; bad += not ok; print('%s at 6.2 V the gate gets %.0f mA; the BT151 wants 15' % ('ok  ' if ok else 'FAIL', g))
sys.exit(1 if bad else 0)
