// The colours of the drawings, for tools/manual-art.js and tools/press.js.
'use strict';
const INK = '#1d2327', PAPER = '#fbf8ef', CASE = '#4a5055', CASE2 = '#3a4044', CASE3 = '#5b6268', KEY = '#6d757b', KEYT = '#7f888f', KEYS = '#454b50', LIGHT = '#e9e4d6', MID = '#cfc9b8', BOARD = '#9ed3c9';
const NORTH = ['#2fa866', '#1fa98a', '#1c9fb5', '#2f6fc4', '#6a4bc0'];
const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
module.exports = { INK, PAPER, CASE, CASE2, CASE3, KEY, KEYT, KEYS, LIGHT, MID, BOARD, NORTH, shade };
