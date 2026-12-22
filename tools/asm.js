// Z80 assembler for the Albion Aurora project.
// Usage (Node): node tools/asm.js input.asm -o output.bin [--from &0000 --size 16384 --fill 255] [--sym out.sym]
// Also usable as a module: const { assemble } = require('./asm.js');
//
// Syntax: Zilog mnemonics, labels with a colon (or in column 0), local labels
// starting with '.' (scoped to the previous global label), numbers as 123,
// &FF, $FF, 0xFF, 0FFh, %1010, 'c'. '$' alone is the current address.
// Directives: ORG, EQU (or =), DB/DEFB/DEFM, DW/DEFW, DS/DEFS, ALIGN,
// INCBIN "file", INCLUDE "file", ASSERT expr[,"message"], STRBIT7 "text"
// (string with bit 7 set on the last character), JPS [cond,]target.
// JPS is a JP that becomes a JR where it can: straight to the target, or to
// another JPS nearby that goes to the same place on the same condition (or on
// none). Such a hop costs 12 T-states and saves a byte. Conditions NZ, Z, NC, C.
'use strict';

const fs = require('fs');
const path = require('path');

class AsmError extends Error {
  constructor(msg, file, line) { super(`${file}:${line}: ${msg}`); }
}

const R8 = { B: 0, C: 1, D: 2, E: 3, H: 4, L: 5, A: 7 };
const R8IDX = { IXH: [4, 1], IXL: [5, 1], IYH: [4, 2], IYL: [5, 2], HX: [4, 1], LX: [5, 1], HY: [4, 2], LY: [5, 2] };
const RP = { BC: 0, DE: 1, HL: 2, SP: 3 };
const CC = { NZ: 0, Z: 1, NC: 2, C: 3, PO: 4, PE: 5, P: 6, M: 7 };
const ALU = { ADD: 0, ADC: 1, SUB: 2, SBC: 3, AND: 4, XOR: 5, OR: 6, CP: 7 };
const ROT = { RLC: 0, RRC: 1, RL: 2, RR: 3, SLA: 4, SRA: 5, SLL: 6, SL1: 6, SRL: 7 };
const SIMPLE = {
  NOP: [0x00], HALT: [0x76], DI: [0xf3], EI: [0xfb], EXX: [0xd9], DAA: [0x27], CPL: [0x2f],
  CCF: [0x3f], SCF: [0x37], RLCA: [0x07], RRCA: [0x0f], RLA: [0x17], RRA: [0x1f],
  NEG: [0xed, 0x44], RETN: [0xed, 0x45], RETI: [0xed, 0x4d], RRD: [0xed, 0x67], RLD: [0xed, 0x6f],
  LDI: [0xed, 0xa0], CPI: [0xed, 0xa1], INI: [0xed, 0xa2], OUTI: [0xed, 0xa3],
  LDD: [0xed, 0xa8], CPD: [0xed, 0xa9], IND: [0xed, 0xaa], OUTD: [0xed, 0xab],
  LDIR: [0xed, 0xb0], CPIR: [0xed, 0xb1], INIR: [0xed, 0xb2], OTIR: [0xed, 0xb3],
  LDDR: [0xed, 0xb8], CPDR: [0xed, 0xb9], INDR: [0xed, 0xba], OTDR: [0xed, 0xbb],
};

// ---------- expressions ----------
function tokenizeExpr(s) {
  const toks = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    let m;
    const rest = s.slice(i);
    if ((m = /^'(\\.|[^'])'/.exec(rest))) {
      let ch = m[1];
      if (ch[0] === '\\') ch = { n: '\n', r: '\r', t: '\t', 0: '\0', '\\': '\\', "'": "'" }[ch[1]] ?? ch[1];
      toks.push({ t: 'num', v: ch.charCodeAt(0) }); i += m[0].length; continue;
    }
    // '&' and '%' start a number only where a value is expected; elsewhere they are AND and MOD
    const last = toks[toks.length - 1];
    const wantValue = !last || (last.t === 'op' && last.v !== ')');
    if ((m = /^0x([0-9a-f]+)/i.exec(rest)) || (wantValue && (m = /^(?:&|\$)([0-9a-f]+)/i.exec(rest)))) { toks.push({ t: 'num', v: parseInt(m[1], 16) }); i += m[0].length; continue; }
    if ((m = /^%([01]+)/.exec(rest)) && wantValue) {
      toks.push({ t: 'num', v: parseInt(m[1], 2) }); i += m[0].length; continue;
    }
    if ((m = /^([0-9][0-9a-f]*)h\b/i.exec(rest))) { toks.push({ t: 'num', v: parseInt(m[1], 16) }); i += m[0].length; continue; }
    if ((m = /^[0-9]+/.exec(rest))) { toks.push({ t: 'num', v: parseInt(m[0], 10) }); i += m[0].length; continue; }
    if ((m = /^[A-Za-z_.][A-Za-z0-9_.]*/.exec(rest))) { toks.push({ t: 'id', v: m[0] }); i += m[0].length; continue; }
    if (c === '$') { toks.push({ t: 'pc' }); i++; continue; }
    if ((m = /^(<<|>>|<=|>=|==|!=|[-+*/%&|^~()<>!])/.exec(rest))) { toks.push({ t: 'op', v: m[0] }); i += m[0].length; continue; }
    throw new Error(`unexpected '${c}' in expression`);
  }
  return toks;
}

function evalExpr(s, ctx) {
  const toks = tokenizeExpr(s);
  let pos = 0;
  const peek = () => toks[pos];
  const isOp = (v) => peek() && peek().t === 'op' && peek().v === v;
  const levels = [['|'], ['^'], ['&'], ['==', '!=', '<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  function primary() {
    const t = toks[pos++];
    if (!t) throw new Error('expression ends too early');
    if (t.t === 'num') return t.v;
    if (t.t === 'pc') return ctx.pc;
    if (t.t === 'id') return ctx.lookup(t.v);
    if (t.t === 'op') {
      if (t.v === '(') { const v = binary(0); if (!isOp(')')) throw new Error('missing )'); pos++; return v; }
      if (t.v === '-') return -primary();
      if (t.v === '+') return primary();
      if (t.v === '~') return ~primary();
      if (t.v === '!') return primary() ? 0 : 1;
    }
    throw new Error(`unexpected '${t.v}'`);
  }
  function binary(level) {
    if (level >= levels.length) return primary();
    let v = binary(level + 1);
    while (peek() && peek().t === 'op' && levels[level].includes(peek().v)) {
      const op = toks[pos++].v, r = binary(level + 1);
      switch (op) {
        case '|': v |= r; break; case '^': v ^= r; break; case '&': v &= r; break;
        case '==': v = v === r ? 1 : 0; break; case '!=': v = v !== r ? 1 : 0; break;
        case '<': v = v < r ? 1 : 0; break; case '>': v = v > r ? 1 : 0; break;
        case '<=': v = v <= r ? 1 : 0; break; case '>=': v = v >= r ? 1 : 0; break;
        case '<<': v <<= r; break; case '>>': v >>= r; break;
        case '+': v += r; break; case '-': v -= r; break;
        case '*': v *= r; break;
        case '/': if (!r) { if (ctx.final) throw new Error('division by zero'); v = 0; } else v = Math.trunc(v / r); break;
        case '%': if (!r) { if (ctx.final) throw new Error('division by zero'); v = 0; } else v %= r; break;
      }
    }
    return v;
  }
  const v = binary(0);
  if (pos !== toks.length) throw new Error('junk at end of expression');
  return v;
}

// ---------- line splitting ----------
function stripComment(line) {
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '"') { q = c; continue; }
    if (c === "'") {
      // a char literal like 'a' or ',' ... but not AF'
      if (/^'(\\.|[^'])'/.test(line.slice(i)) && !/af$/i.test(line.slice(0, i))) { i += line[i + 1] === '\\' ? 3 : 2; continue; }
      continue;
    }
    if (c === ';') return line.slice(0, i);
  }
  return line;
}

function splitOperands(s) {
  const out = [];
  let depth = 0, q = null, cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { cur += c; if (c === '\\') { cur += s[++i]; continue; } if (c === q) q = null; continue; }
    if (c === '"') { q = c; cur += c; continue; }
    if (c === "'" && /^'(\\.|[^'])'/.test(s.slice(i)) && !/af$/i.test(cur.trim())) {
      const len = s[i + 1] === '\\' ? 4 : 3;
      cur += s.slice(i, i + len); i += len - 1; continue;
    }
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (c === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim() !== '' || out.length) out.push(cur.trim());
  return out;
}

function parseString(s) {
  // "text" with \n \r \t \0 \\ \" escapes
  const out = [];
  for (let i = 1; i < s.length - 1; i++) {
    let c = s[i];
    if (c === '\\') { const n = s[++i]; c = { n: '\n', r: '\r', t: '\t', 0: '\0', '\\': '\\', '"': '"' }[n] ?? n; }
    out.push(c.charCodeAt(0) & 0xff);
  }
  return out;
}

// ---------- operand parsing ----------
function parseOperand(s) {
  const u = s.toUpperCase().replace(/\s+/g, '');
  if (u in R8) return { t: 'r', r: R8[u], idx: 0, name: u };
  if (u in R8IDX) return { t: 'r', r: R8IDX[u][0], idx: R8IDX[u][1], name: u };
  if (u === 'I' || u === 'R') return { t: 'ir', name: u };
  if (u in RP) return { t: 'rp', p: RP[u], idx: 0, name: u };
  if (u === 'IX') return { t: 'rp', p: 2, idx: 1, name: u };
  if (u === 'IY') return { t: 'rp', p: 2, idx: 2, name: u };
  if (u === 'AF') return { t: 'af' };
  if (u === "AF'") return { t: "af'" };
  if (s[0] === '(' && s[s.length - 1] === ')') {
    // check the parentheses wrap the whole operand
    let depth = 0, whole = true;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')') { depth--; if (depth === 0 && i < s.length - 1) { whole = false; break; } }
    }
    if (whole) {
      const inner = s.slice(1, -1).trim(), iu = inner.toUpperCase().replace(/\s+/g, '');
      if (iu === 'HL') return { t: 'r', r: 6, idx: 0, mem: true, name: '(HL)' };
      if (iu === 'BC') return { t: 'ind', name: '(BC)' };
      if (iu === 'DE') return { t: 'ind', name: '(DE)' };
      if (iu === 'SP') return { t: 'ind', name: '(SP)' };
      if (iu === 'C') return { t: 'ind', name: '(C)' };
      const m = /^(IX|IY)(?:([+-])(.*))?$/i.exec(inner.replace(/\s+/g, ''));
      if (m) {
        const idx = m[1].toUpperCase() === 'IX' ? 1 : 2;
        const disp = m[2] ? (m[2] === '-' ? `-(${m[3]})` : m[3]) : '0';
        return { t: 'r', r: 6, idx, mem: true, disp, plain: !m[2], name: `(${m[1].toUpperCase()}+d)` };
      }
      return { t: 'mem', expr: inner };
    }
  }
  return { t: 'imm', expr: s };
}

// ---------- assembler ----------
function assemble(source, opts = {}) {
  const baseDir = opts.baseDir || '.';
  const fileName = opts.fileName || 'input.asm';
  const symbols = new Map();
  let image, written, lastGlobal, pc, pass, final, errors;
  // JPS, by line number: the line of the JPS it hops to, or 'direct'.
  // Not in the map: a full JP.
  const shorts = new Map(), pinned = new Set();
  let jps = [];

  function loadLines(text, file, dir, out, depth) {
    if (depth > 8) throw new Error('INCLUDE nested too deep');
    text.split(/\r?\n/).forEach((line, i) => {
      const m = /^\s*include\s+"([^"]+)"/i.exec(stripComment(line));
      if (m) {
        const p = path.resolve(dir, m[1]);
        loadLines(fs.readFileSync(p, 'utf8'), path.basename(p), path.dirname(p), out, depth + 1);
      } else out.push({ text: line, file, line: i + 1, dir, id: out.length });
    });
    return out;
  }
  const lines = loadLines(source, fileName, baseDir, [], 0);

  function fullName(name) {
    if (name[0] === '.') {
      if (!lastGlobal) throw new Error(`local label ${name} without a global label`);
      return lastGlobal + name;
    }
    return name;
  }
  const ctx = {
    pc: 0, final: false,
    lookup(name) {
      const n = fullName(name);
      if (symbols.has(n)) return symbols.get(n);
      const lower = [...symbols.keys()].find(k => k.toLowerCase() === n.toLowerCase());
      if (lower !== undefined) return symbols.get(lower);
      if (ctx.final) throw new Error(`unknown symbol '${name}'`);
      ctx.unresolved = true;
      return 0;
    },
  };
  const ev = (s) => evalExpr(s, ctx);

  function emit(bytes) {
    for (const b of bytes) {
      if (pass === 'final') {
        if (written[pc]) throw new Error(`address &${pc.toString(16).toUpperCase()} written twice`);
        image[pc] = b & 0xff;
        written[pc] = 1;
      }
      pc = (pc + 1) & 0xffff;
      if (pc === 0 && pass === 'final') throw new Error('assembly wrapped past &FFFF');
    }
  }
  const byte = (v) => {
    if (final && (v < -128 || v > 255)) throw new Error(`byte value ${v} out of range`);
    return v & 0xff;
  };
  const word = (v) => {
    if (final && (v < -32768 || v > 65535)) throw new Error(`word value ${v} out of range`);
    return [v & 0xff, (v >> 8) & 0xff];
  };
  const disp = (o) => {
    const d = ev(o.disp);
    if (final && (d < -128 || d > 127)) throw new Error(`index displacement ${d} out of range`);
    return d & 0xff;
  };
  const pfx = (idx) => (idx === 1 ? [0xdd] : idx === 2 ? [0xfd] : []);

  // r-type operand helpers: returns [prefix..., then caller adds opcode, then disp]
  function rEnc(o) { return { pre: pfx(o.idx), d: o.mem && o.idx ? [disp(o)] : [] }; }

  function checkMix(a, b) {
    if (a.idx && b.idx && a.idx !== b.idx) throw new Error('cannot mix IX and IY');
    if ((a.idx && !a.mem && b.t === 'r' && (b.r === 4 || b.r === 5) && !b.idx) ||
        (b.idx && !b.mem && a.t === 'r' && (a.r === 4 || a.r === 5) && !a.idx)) throw new Error('cannot mix H/L with IXH/IXL');
  }

  function encode(mn, ops) {
    const n = ops.length;
    const o = ops.map(parseOperand);
    const bad = () => { throw new Error(`bad operands for ${mn}: ${ops.join(', ')}`); };

    if (SIMPLE[mn]) { if (n) bad(); return SIMPLE[mn]; }

    switch (mn) {
      case 'LD': {
        if (n !== 2) bad();
        const [a, b] = o;
        if (a.t === 'r' && b.t === 'r') {
          if (a.mem && b.mem) bad();
          checkMix(a, b);
          const idx = a.idx || b.idx;
          const e = a.mem ? rEnc(a) : b.mem ? rEnc(b) : { pre: pfx(idx), d: [] };
          return [...e.pre, 0x40 | (a.r << 3) | b.r, ...e.d];
        }
        if (a.t === 'r' && b.t === 'imm') { const e = rEnc(a); return [...e.pre, 0x06 | (a.r << 3), ...e.d, byte(ev(b.expr))]; }
        if (a.t === 'r' && a.r === 7 && !a.idx) {
          if (b.name === '(BC)') return [0x0a];
          if (b.name === '(DE)') return [0x1a];
          if (b.t === 'mem') return [0x3a, ...word(ev(b.expr))];
          if (b.t === 'ir') return b.name === 'I' ? [0xed, 0x57] : [0xed, 0x5f];
        }
        if (b.t === 'r' && b.r === 7 && !b.idx) {
          if (a.name === '(BC)') return [0x02];
          if (a.name === '(DE)') return [0x12];
          if (a.t === 'mem') return [0x32, ...word(ev(a.expr))];
          if (a.t === 'ir') return a.name === 'I' ? [0xed, 0x47] : [0xed, 0x4f];
        }
        if (a.t === 'rp') {
          if (b.t === 'imm') return [...pfx(a.idx), 0x01 | (a.p << 4), ...word(ev(b.expr))];
          if (b.t === 'mem') {
            if (a.p === 2) return [...pfx(a.idx), 0x2a, ...word(ev(b.expr))];
            return [0xed, 0x4b | (a.p << 4), ...word(ev(b.expr))];
          }
          if (a.p === 3 && b.t === 'rp' && b.p === 2) return [...pfx(b.idx), 0xf9];
        }
        if (a.t === 'mem' && b.t === 'rp') {
          if (b.p === 2) return [...pfx(b.idx), 0x22, ...word(ev(a.expr))];
          return [0xed, 0x43 | (b.p << 4), ...word(ev(a.expr))];
        }
        bad();
      }
      case 'PUSH': case 'POP': {
        if (n !== 1) bad();
        const base = mn === 'PUSH' ? 0xc5 : 0xc1;
        if (o[0].t === 'af') return [base | 0x30];
        if (o[0].t === 'rp' && o[0].p !== 3) return [...pfx(o[0].idx), base | (o[0].p << 4)];
        bad();
      }
      case 'EX': {
        if (n !== 2) bad();
        const [a, b] = o;
        if (a.t === 'af' && b.t === "af'") return [0x08];
        if (a.t === 'rp' && a.p === 1 && b.t === 'rp' && b.p === 2 && !b.idx) return [0xeb];
        if (a.name === '(SP)' && b.t === 'rp' && b.p === 2) return [...pfx(b.idx), 0xe3];
        bad();
      }
      case 'ADD': case 'ADC': case 'SUB': case 'SBC': case 'AND': case 'XOR': case 'OR': case 'CP': {
        const y = ALU[mn];
        let src;
        if (n === 2) {
          const [a, b] = o;
          if (a.t === 'rp' && a.p === 2) {
            if (b.t !== 'rp') bad();
            if (mn === 'ADD') {
              if (b.p === 2 && b.idx !== a.idx) bad();
              return [...pfx(a.idx), 0x09 | (b.p << 4)];
            }
            if (a.idx || b.idx) bad();
            if (mn === 'ADC') return [0xed, 0x4a | (b.p << 4)];
            if (mn === 'SBC') return [0xed, 0x42 | (b.p << 4)];
            bad();
          }
          if (!(a.t === 'r' && a.r === 7 && !a.idx)) bad();
          src = b;
        } else if (n === 1) src = o[0];
        else bad();
        if (src.t === 'r') { const e = rEnc(src); return [...e.pre, 0x80 | (y << 3) | src.r, ...e.d]; }
        if (src.t === 'imm') return [0xc6 | (y << 3), byte(ev(src.expr))];
        bad();
      }
      case 'INC': case 'DEC': {
        if (n !== 1) bad();
        const a = o[0], dec = mn === 'DEC';
        if (a.t === 'r') { const e = rEnc(a); return [...e.pre, (dec ? 0x05 : 0x04) | (a.r << 3), ...e.d]; }
        if (a.t === 'rp') return [...pfx(a.idx), (dec ? 0x0b : 0x03) | (a.p << 4)];
        bad();
      }
      case 'IM': {
        const v = ev(ops[0]);
        if (v === 0) return [0xed, 0x46];
        if (v === 1) return [0xed, 0x56];
        if (v === 2) return [0xed, 0x5e];
        bad();
      }
      case 'RLC': case 'RRC': case 'RL': case 'RR': case 'SLA': case 'SRA': case 'SLL': case 'SL1': case 'SRL': {
        if (n !== 1 || o[0].t !== 'r') bad();
        const a = o[0], op = (ROT[mn] << 3) | a.r;
        if (a.idx && !a.mem) bad();
        if (a.idx) return [...pfx(a.idx), 0xcb, disp(a), op];
        return [0xcb, op];
      }
      case 'BIT': case 'SET': case 'RES': {
        if (n !== 2 || o[1].t !== 'r') bad();
        const b = ev(ops[0]);
        if (b < 0 || b > 7) throw new Error('bit number must be 0-7');
        const a = o[1], base = mn === 'BIT' ? 0x40 : mn === 'RES' ? 0x80 : 0xc0, op = base | (b << 3) | a.r;
        if (a.idx && !a.mem) bad();
        if (a.idx) return [...pfx(a.idx), 0xcb, disp(a), op];
        return [0xcb, op];
      }
      case 'JP': {
        if (n === 1) {
          if (o[0].t === 'r' && o[0].mem && (!o[0].idx || o[0].plain)) return [...pfx(o[0].idx), 0xe9];
          if (o[0].t === 'mem' && /^(ix|iy)$/i.test(o[0].expr.trim())) return [...pfx(/ix/i.test(o[0].expr) ? 1 : 2), 0xe9];
          return [0xc3, ...word(ev(ops[0]))];
        }
        if (n === 2) {
          const c = CC[ops[0].toUpperCase()];
          if (c === undefined) bad();
          return [0xc2 | (c << 3), ...word(ev(ops[1]))];
        }
        bad();
      }
      case 'JR': case 'DJNZ': {
        let opc, target;
        if (mn === 'DJNZ') { if (n !== 1) bad(); opc = 0x10; target = ops[0]; }
        else if (n === 1) { opc = 0x18; target = ops[0]; }
        else if (n === 2) {
          const c = CC[ops[0].toUpperCase()];
          if (c === undefined || c > 3) bad();
          opc = 0x20 | (c << 3); target = ops[1];
        } else bad();
        const off = ev(target) - ((pc + 2) & 0xffff);
        if (final && (off < -128 || off > 127)) throw new Error(`relative jump out of range (${off})`);
        return [opc, off & 0xff];
      }
      case 'CALL': {
        if (n === 1) return [0xcd, ...word(ev(ops[0]))];
        if (n === 2) {
          const c = CC[ops[0].toUpperCase()];
          if (c === undefined) bad();
          return [0xc4 | (c << 3), ...word(ev(ops[1]))];
        }
        bad();
      }
      case 'RET': {
        if (n === 0) return [0xc9];
        const c = CC[ops[0].toUpperCase()];
        if (n !== 1 || c === undefined) bad();
        return [0xc0 | (c << 3)];
      }
      case 'RST': {
        const v = ev(ops[0]);
        if (final && (v & ~0x38)) throw new Error('RST must be 0, 8, &10 ... &38');
        return [0xc7 | (v & 0x38)];
      }
      case 'IN': {
        if (n === 1 && o[0].name === '(C)') return [0xed, 0x70];
        if (n !== 2) bad();
        const [a, b] = o;
        if (a.t === 'r' && a.r === 7 && !a.idx && b.t === 'mem') return [0xdb, byte(ev(b.expr))];
        if (b.name === '(C)') {
          if (a.t === 'r' && !a.idx && !a.mem) return [0xed, 0x40 | (a.r << 3)];
          if (/^F$/i.test(ops[0])) return [0xed, 0x70];
        }
        bad();
      }
      case 'OUT': {
        if (n !== 2) bad();
        const [a, b] = o;
        if (a.t === 'mem' && b.t === 'r' && b.r === 7 && !b.idx) return [0xd3, byte(ev(a.expr))];
        if (a.name === '(C)') {
          if (b.t === 'r' && !b.idx && !b.mem) return [0xed, 0x41 | (b.r << 3)];
          if (b.t === 'imm' && ev(b.expr) === 0) return [0xed, 0x71];
        }
        bad();
      }
    }
    throw new Error(`unknown instruction '${mn}'`);
  }

  function dataBytes(ops, isWord) {
    const out = [];
    for (const op of ops) {
      if (!isWord && (op[0] === '"')) { out.push(...parseString(op)); continue; }
      const v = ev(op);
      if (isWord) out.push(...word(v)); else out.push(byte(v));
    }
    return out;
  }

  function runPass(kind) {
    pass = kind; final = kind === 'final'; ctx.final = final;
    pc = 0; lastGlobal = null; errors = [];
    const jpsAt = new Map(jps.map(j => [j.id, j.at]));
    jps = [];
    let changed = false;
    if (final) { image = new Uint8Array(65536).fill(opts.fill ?? 0xff); written = new Uint8Array(65536); }
    const setSym = (name, v) => {
      const old = symbols.get(name);
      if (old !== v) changed = true;
      if (final && old !== undefined && old !== v) throw new Error(`symbol '${name}' changed value`);
      symbols.set(name, v);
    };
    for (const L of lines) {
      try {
        ctx.pc = pc;
        let text = stripComment(L.text);
        if (!text.trim()) continue;
        // label
        let label = null, m;
        if ((m = /^([A-Za-z_.][A-Za-z0-9_.]*):/.exec(text.trim())) ) { label = m[1]; text = text.trim().slice(m[0].length); }
        else if ((m = /^([A-Za-z_.][A-Za-z0-9_.]*)\s+(?=(equ\b|=))/i.exec(text))) { label = m[1]; text = text.slice(m[0].length); }
        text = text.trim();
        let mn = '', rest = '';
        if (text) { m = /^(\S+)\s*(.*)$/.exec(text); mn = m[1].toUpperCase(); rest = m[2].trim(); }
        if (mn === '=' ) { mn = 'EQU'; }
        if (label) {
          if (mn === 'EQU') {
            if (label[0] !== '.') lastGlobal = label;
            const name = fullName(label);
            ctx.unresolved = false;
            setSym(name, ev(rest));
            continue;
          }
          if (label[0] !== '.') lastGlobal = label;
          setSym(fullName(label), pc);
        }
        if (!mn) continue;
        const ops = rest ? splitOperands(rest) : [];
        ctx.pc = pc;
        switch (mn) {
          case 'ORG': pc = ev(rest) & 0xffff; break;
          case 'DB': case 'DEFB': case 'DEFM': emit(dataBytes(ops, false)); break;
          case 'DW': case 'DEFW': emit(dataBytes(ops, true)); break;
          case 'DS': case 'DEFS': {
            ctx.unresolved = false;
            const count = ev(ops[0]);
            if (ctx.unresolved && !final) changed = true;
            const fill = ops[1] ? ev(ops[1]) & 0xff : 0;
            emit(new Array(Math.max(0, count)).fill(fill));
            break;
          }
          case 'ALIGN': { const a = ev(rest); const pad = (a - (pc % a)) % a; emit(new Array(pad).fill(opts.fill ?? 0xff)); break; }
          case 'INCBIN': {
            const p = path.resolve(L.dir, parseString(rest).map(c => String.fromCharCode(c)).join(''));
            emit([...fs.readFileSync(p)]);
            break;
          }
          case 'STRBIT7': {
            const b = parseString(ops[0]);
            b[b.length - 1] |= 0x80;
            emit(b);
            break;
          }
          case 'ASSERT': {
            if (final && !ev(ops[0])) throw new Error('assertion failed' + (ops[1] ? ': ' + parseString(ops[1]).map(c => String.fromCharCode(c)).join('') : ''));
            break;
          }
          case 'JPS': {
            const cc = ops.length === 2 ? ops[0].toUpperCase() : '';
            if (cc && !(CC[cc] <= 3)) throw new Error('JPS needs NZ, Z, NC or C');
            const to = ev(ops[ops.length - 1]), via = shorts.get(L.id);
            jps.push({ id: L.id, cc, to, at: pc });
            if (via === undefined) { emit(cc ? [0xc2 | (CC[cc] << 3), ...word(to)] : [0xc3, ...word(to)]); break; }
            const off = (via === 'direct' ? to : jpsAt.get(via) ?? pc) - (pc + 2);
            if (final && (off < -128 || off > 127)) throw new Error(`JPS out of range (${off})`);
            emit([cc ? 0x20 | (CC[cc] << 3) : 0x18, off & 0xff]);
            break;
          }
          case 'EQU': throw new Error('EQU without a label');
          default: emit(encode(mn, ops));
        }
      } catch (e) {
        if (final) errors.push(new AsmError(e.message, L.file, L.line).message);
        else if (!/unknown symbol/.test(e.message)) { /* ignored until the final pass */ }
      }
    }
    return changed;
  }

  // Shorten what is in reach. Code only gets shorter, so what is in reach
  // stays there. Hops go forward, or back to a JPS that is then kept as a
  // full JP (pinned): so no ring of hops can come about.
  function shorten() {
    let n = 0;
    const near = (j, a) => { const d = a - (j.at + 2); return d >= -128 && d <= 127; };
    const same = (j, k) => k.to === j.to && (k.cc === j.cc || k.cc === '') && near(j, k.at);
    const open = () => jps.filter(j => !shorts.has(j.id) && !pinned.has(j.id));
    for (const j of open()) if (near(j, j.to)) { shorts.set(j.id, 'direct'); n++; }
    for (const j of open()) {
      const k = jps.filter(x => x.at > j.at && same(j, x)).pop();
      if (k) { shorts.set(j.id, k.id); n++; }
    }
    if (n) return true;
    for (const j of open()) {
      const k = jps.find(x => x.at < j.at && !shorts.has(x.id) && same(j, x));
      if (k && !pinned.has(j.id)) { shorts.set(j.id, k.id); pinned.add(k.id); n++; }
    }
    return n > 0;
  }
  const settle = () => { let guard = 0; while (runPass('scan') && guard++ < 10) { /* iterate until symbols settle */ } };
  settle();
  while (jps.length && shorten()) settle();
  runPass('scan');                      // (the hops need the last addresses)
  runPass('final');
  if (errors.length) { const e = new Error(errors.join('\n')); e.errors = errors; throw e; }
  return { image, written, symbols };
}

// ---------- command line ----------
if (require.main === module) {
  const args = process.argv.slice(2);
  const num = (s) => evalExpr(s, { pc: 0, lookup() { throw new Error('no symbols here'); } });
  let input, out, from = 0, size = null, fill = 0xff, symOut = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-o') out = args[++i];
    else if (a === '--from') from = num(args[++i]);
    else if (a === '--size') size = num(args[++i]);
    else if (a === '--fill') fill = num(args[++i]);
    else if (a === '--sym') symOut = args[++i];
    else input = a;
  }
  if (!input || !out) { console.error('usage: node asm.js input.asm -o out.bin [--from n] [--size n] [--fill n] [--sym file]'); process.exit(2); }
  try {
    const src = fs.readFileSync(input, 'utf8');
    const { image, written, symbols } = assemble(src, { baseDir: path.dirname(path.resolve(input)), fileName: path.basename(input), fill });
    let end = size !== null ? from + size : 0;
    if (size === null) { for (let i = 65535; i >= 0; i--) if (written[i]) { end = i + 1; break; } }
    for (let i = 0; i < 65536; i++) if (written[i] && (i < from || i >= end)) throw new Error(`code at &${i.toString(16).toUpperCase()} is outside the output range`);
    fs.writeFileSync(out, image.slice(from, end));
    let used = 0; for (let i = from; i < end; i++) used += written[i];
    console.log(`${path.basename(out)}: ${end - from} bytes, ${used} used, ${end - from - used} free`);
    if (symOut) {
      const lines = [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => `${(v & 0xffff).toString(16).toUpperCase().padStart(4, '0')} ${k}`);
      fs.writeFileSync(symOut, lines.join('\n') + '\n');
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

module.exports = { assemble, evalExpr };
