// The example sheets on the disc Back Office.
'use strict';
const HOUSE = (() => {
  const c = { A1: 'Our house, 1985', A3: 'In', B3: ['Jan', 'r'], C3: ['Feb', 'r'], D3: ['Mar', 'r'], E3: ['Total', 'r'] };
  const rows = [['Wages', 612.4, 612.4, 640.1], ['Evening job', 45, 0, 60], null, ['Rent', 148, 148, 148], ['Food', 131.25, 118.6, 140.35], ['Coal', 38.5, 41, 22.75], ['Bus', 21.6, 21.6, 24.3], ['Telephone', 0, 0, 34.12], ['Tapes', 9.95, 14.9, 7.95]];
  let r = 4; for (const x of rows) { if (!x) { c.A6 = 'All in'; c.A8 = 'Out'; for (const k of 'BCDE') c[k + 6] = [`=SUM(${k}4:${k}5)`, 'm']; r = 9; continue; } c['A' + r] = x[0]; 'BCD'.split('').forEach((k, i) => { c[k + r] = [x[i + 1], 2]; }); c['E' + r] = [`=SUM(B${r}:D${r})`, 2]; r++; }
  c.A15 = 'All out'; c.A17 = 'Left over'; c.A18 = 'Saved'; for (const k of 'BCDE') { c[k + 15] = [`=SUM(${k}9:${k}14)`, 'm']; c[k + 17] = [`=${k}6-${k}15`, 'm']; c[k + 18] = [`=${k}17/${k}6`, '%']; }
  return c;
})();
const CHIPS = (() => {
  const c = { A1: "Denise's chip shop, one week", A3: 'Day', B3: ['Fish', 'r'], C3: ['Chips', 'r'], D3: ['Peas', 'r'], E3: ['Takings', 'r'], A4: 'Price', B4: ['`0.85', 'm'], C4: ['`0.35', 'm'], D4: ['`0.18', 'm'] };
  [['Monday', 41, 88, 23], ['Tuesday', 38, 79, 25], ['Wednesday', 45, 97, 31], ['Thursday', 52, 104, 30], ['Friday', 163, 287, 94], ['Saturday', 118, 240, 71]].forEach((x, i) => { const r = 6 + i; c['A' + r] = x[0]; 'BCD'.split('').forEach((k, j) => { c[k + r] = x[j + 1]; }); c['E' + r] = [`=B${r}*B$4+C${r}*C$4+D${r}*D$4`, 'm']; });
  Object.assign(c, { A13: 'Together', B13: '=SUM(B6:B11)', C13: '=SUM(C6:C11)', D13: '=SUM(D6:D11)', E13: ['=SUM(E6:E11)', 'm'], A14: 'Best day', E14: ['=MAX(E6:E11)', 'm'], A15: 'Average', E15: ['=AVERAGE(E6:E11)', 'm'], A17: 'Potatoes', E17: ['`-61.50', 'm'], A18: 'Fish', E18: ['`-184.20', 'm'], A19: 'Gas', E19: ['`-23.75', 'm'], A21: 'Profit', E21: ['=E13+SUM(E17:E19)', 'm'], A22: 'A good week?', E22: '=IF(E21>250,1,0)' });
  delete c.E17; delete c.E18; delete c.E19; Object.assign(c, { E17: ['-61.5', 'm'], E18: ['-184.2', 'm'], E19: ['-23.75', 'm'] }); return c;
})();
const LOAN = { A1: 'What does a loan cost?', A3: 'You borrow', C3: ['349', 'm'], A4: 'Interest a year', C4: ['14.5%', '%1'], A5: 'Months', C5: '24', A7: 'Interest a month', C7: ['=C4/12', '%1'], A8: 'You pay a month', C8: ['=C3*C7/(1-(1+C7)^-C5)', 'm'], A9: 'That is together', C9: ['=C8*C5', 'm'], A10: 'So it costs you', C10: ['=C9-C3', 'm'], A12: 'An Aurora is 349 pounds.', A13: 'Put your own dream in C3.' };
// Cups of tea at Albion Works. Tom had the machine finished in August.
const TEA = (() => {
  const c = { A1: 'Cups of tea a day, 1984', A3: 'Month', B3: ['Tom', 'r'], C3: ['Ray', 'r'], D3: ['Mark', 'r'], E3: ['Kevin', 'r'], F3: ['All', 'r'] };
  [['Jan', 6, 4, 3], ['Feb', 6, 4, 4], ['Mar', 7, 5, 4], ['Apr', 7, 4, 5], ['May', 9, 5, 5], ['Jun', 10, 5, 7, 1], ['Jul', 12, 6, 9, 2], ['Aug', 14, 6, 9, 2], ['Sep', 8, 7, 6, 3], ['Oct', 7, 8, 5, 3], ['Nov', 7, 9, 5, 4], ['Dec', 5, 7, 4, 11]].forEach((x, i) => { const r = 4 + i; c['A' + r] = x[0]; 'BCDE'.split('').forEach((k, j) => { if (x[j + 1] !== undefined) c[k + r] = x[j + 1]; }); c['F' + r] = `=SUM(B${r}:E${r})`; });
  c.A17 = 'Average'; for (const k of 'BCDEF') c[k + 17] = [`=AVERAGE(${k}4:${k}15)`, 1]; c.A19 = 'December: Kevin found the biscuits.'; return c;
})();
module.exports = { HOUSE: { cells: HOUSE, widths: { A: 13, B: 8, C: 8, D: 8 }, chart: ['pie', 'E9:E14'] }, CHIPS: { cells: CHIPS, widths: { A: 10, B: 6, C: 6, D: 6, E: 9 }, chart: ['bars', 'B6:D11'] }, TEA: { cells: TEA, widths: { A: 9, B: 6, C: 6, D: 6, E: 6, F: 6 }, chart: ['lines', 'B4:E15'] }, LOAN: { cells: LOAN, widths: { C: 12 } } };
