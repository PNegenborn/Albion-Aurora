// What a PAL television does to the picture. The set keeps the colour of the
// line before in a delay line and shows the mean of the two; the brightness of
// every line stays its own. So two colours that are equally bright, on lines
// in turn, are seen as one colour in between. A monitor on the RGB socket does
// not do this. (See IRIS.md, "The television".)
'use strict';

(function (root) {
  // Y is kept to 1/256: a whole number for every pixel, and fast enough
  // for 50 pictures a second.
  function decode(src, dst, width, height) {
    dst.set(src.subarray(0, width));           // nothing came before the first line
    for (let i = width, n = width * height; i < n; i++) {
      const a = src[i], b = src[i - width];
      if (a === b) { dst[i] = a; continue; }
      const ar = a & 255, ag = a >> 8 & 255, ab = a >> 16 & 255;
      const br = b & 255, bg = b >> 8 & 255, bb = b >> 16 & 255;
      // half the difference in brightness has to be put back
      const d = (77 * (ar - br) + 150 * (ag - bg) + 29 * (ab - bb)) / 512;
      let r = (ar + br) / 2 + d, g = (ag + bg) / 2 + d, l = (ab + bb) / 2 + d;
      r = r < 0 ? 0 : r > 255 ? 255 : r + 0.5 | 0;
      g = g < 0 ? 0 : g > 255 ? 255 : g + 0.5 | 0;
      l = l < 0 ? 0 : l > 255 ? 255 : l + 0.5 | 0;
      dst[i] = 0xff000000 | l << 16 | g << 8 | r;
    }
  }
  const Pal = { decode };
  if (typeof module !== 'undefined' && module.exports) module.exports = Pal;
  else root.Pal = Pal;
})(typeof window !== 'undefined' ? window : globalThis);
