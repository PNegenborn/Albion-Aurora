// Makes rom/fpconst.asm: the constants of the floating point routines,
// in the Aurora's 5 byte format.
//
//   [m0][m1][m2][m3 + sign in bit 7][exponent]
//
// The value is 0.1mmm... (binary) x 2^(exponent - 128); the leading 1 of
// the mantissa is not stored, its place holds the sign. Exponent 0 is zero.
//
//   node tools/fpconst.js
'use strict';
const fs = require('fs');
const path = require('path');

function pack(v) {
  if (v === 0) return [0, 0, 0, 0, 0];
  const sign = v < 0 ? 0x80 : 0;
  v = Math.abs(v);
  let e = Math.floor(Math.log2(v)) + 1;      // v = f * 2^e, f in [0.5, 1)
  let f = v / Math.pow(2, e);
  while (f >= 1) { f /= 2; e++; }
  while (f < 0.5) { f *= 2; e--; }
  let m = Math.round(f * 4294967296);
  if (m >= 4294967296) { m = 2147483648; e++; }
  const exp = e + 128;
  if (exp < 1 || exp > 255) throw new Error('out of range: ' + v);
  return [m & 255, (m >>> 8) & 255, (m >>> 16) & 255, ((m >>> 24) & 0x7f) | sign, exp];
}

function unpack(b) {
  if (b[4] === 0) return 0;
  const m = (b[0] + b[1] * 256 + b[2] * 65536 + ((b[3] & 0x7f) | 0x80) * 16777216);
  const v = m / 4294967296 * Math.pow(2, b[4] - 128);
  return b[3] & 0x80 ? -v : v;
}

const out = [];
const hex = (b) => b.map((x) => '&' + x.toString(16).toUpperCase().padStart(2, '0')).join(',');
function konst(label, v, note) {
  out.push(`${label.padEnd(12)}db ${hex(pack(v))}   ; ${note || v}`);
}
// A table for poly: [n] then c_n ... c_0
function table(label, coefs, note) {
  out.push(`; ${note}`);
  out.push(`${label}:`);
  out.push(`        db ${coefs.length - 1}`);
  for (let i = coefs.length - 1; i >= 0; i--) {
    out.push(`        db ${hex(pack(coefs[i]))}   ; c${i} = ${coefs[i]}`);
  }
}
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));

out.push('; ===========================================================================');
out.push(';  Constants of the floating point routines. Made by tools/fpconst.js:');
out.push(';  do not change by hand.');
out.push('; ===========================================================================');
// (fp_one and fp_half live between the keys, in keytab_shift of aurora.asm;
// 10 and 1E8 are in the table of powers)
konst('fp_1e9:', 1e9);
konst('fp_pi:', Math.PI, 'pi');
konst('fp_pi2:', Math.PI / 2, 'pi / 2');
konst('fp_pi6:', Math.PI / 6, 'pi / 6');
konst('fp_inv2pi:', 1 / (2 * Math.PI), '1 / (2 pi)');
konst('fp_ln2:', Math.LN2, 'ln 2');
konst('fp_log2e:', Math.LOG2E, '1 / ln 2');
konst('fp_sqrt3:', Math.sqrt(3), 'root 3');
konst('fp_tan15:', 2 - Math.sqrt(3), 'tan 15 degrees');
konst('fp_rhalf:', Math.SQRT1_2, 'root 1/2');
out.push('; 10^1, 10^2, 10^4, 10^8, 10^16, 10^32: one for each bit of a power');
out.push('pow10_tab:');
for (const p of [1, 2, 4, 8, 16, 32]) out.push(`${({ 1: 'fp_ten:', 8: 'fp_1e8:' }[p] || '').padEnd(8)}db ${hex(pack(Math.pow(10, p)))}   ; 1E${p}`);

// sin(u pi/2) = u * P(u^2), u in [0,1]
table('sin_coef', Array.from({ length: 8 }, (_, k) =>
  (k % 2 ? -1 : 1) * Math.pow(Math.PI / 2, 2 * k + 1) / fact(2 * k + 1)),
  'SIN: sin(u * pi/2) = u * P(u^2) for u in 0..1');
// atn t = t * P(t^2), |t| <= tan 15
table('atn_coef', Array.from({ length: 8 }, (_, k) => (k % 2 ? -1 : 1) / (2 * k + 1)),
  'ATN: atn t = t * P(t^2) for |t| <= tan 15 degrees');
// ln m = s * P(s^2), s = (m-1)/(m+1)
table('log_coef', Array.from({ length: 6 }, (_, k) => 2 / (2 * k + 1)),
  'LOG: ln m = s * P(s^2), s = (m-1)/(m+1), m in root 1/2 .. root 2');
// e^g = P(g), |g| <= ln2 / 2
table('exp_coef', Array.from({ length: 10 }, (_, k) => 1 / fact(k)),
  'EXP: e^g = P(g) for |g| <= (ln 2) / 2');

if (require.main === module) {
  const file = path.join(__dirname, '..', 'rom', 'fpconst.asm');
  fs.writeFileSync(file, out.join('\n') + '\n');
  console.log('wrote', file);
}

// For programs that take the maths of the ROM with them: the two numbers that
// the ROM itself keeps in keytab_shift.
const ONE_HALF = `fp_one: db ${hex(pack(1))}   ; 1\nfp_half: db ${hex(pack(0.5))}   ; 0.5\n`;

module.exports = { pack, unpack, ONE_HALF };
