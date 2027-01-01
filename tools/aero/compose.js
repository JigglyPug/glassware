// aero:compose start
// Recolours a pre-rendered scene from the page's art (tools/aero/build.py explains the two pictures):
// scene = E + W * D in linear light, then the same curve build.py previews with (a little extra saturation,
// ACES at 0.72 exposure, gamma, a soft vignette). e and d are the two pictures' RGBA bytes, se and sd their
// scales from scenes.json, rgb the art colour in sRGB bytes; out receives the finished RGBA bytes. y0 and H let it
// work in slices (rows y0 to y0 + h of a picture H rows tall), so the script never holds the page up for long.
// Lookup tables keep it to a few multiplies a pixel: a full HD scene takes a few tens of milliseconds, and it
// runs only when the art colour changes.
function aeroCompose(e, d, se, sd, rgb, w, h, out, y0 = 0, H = h) {
  const dec = (s) => { const t = new Float32Array(256); for (let i = 0; i < 256; i++) t[i] = Math.pow(i / 255, 2.2) * s; return t; };
  const E = dec(se), D = dec(sd);
  const W = rgb.map(v => Math.pow(Math.max(0, Math.min(255, v)) / 255, 2.2));
  // the curve on 0..MAX, indexed by the square root of the value so the darks, where it's steepest, get fine steps
  // (past MAX it's flat white anyway)
  const MAX = 16, N = 4096, curve = new Uint8ClampedArray(N + 1);
  for (let i = 0; i <= N; i++) {
    const x = (i / N) * (i / N) * MAX * 0.72;
    const a = Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
    curve[i] = Math.pow(a, 1 / 2.2) * 255 + 0.5;
  }
  const K = N / Math.sqrt(MAX), SAT = 1.18;
  for (let y = 0, i = 0; y < h; y++) {
    const dy = (y0 + y) / H - 0.5;
    for (let x = 0; x < w; x++, i += 4) {
      let r = E[e[i]] + W[0] * D[d[i]], g = E[e[i + 1]] + W[1] * D[d[i + 1]], b = E[e[i + 2]] + W[2] * D[d[i + 2]];
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = l + (r - l) * SAT; g = l + (g - l) * SAT; b = l + (b - l) * SAT;
      const dx = x / w - 0.5, v = 0.92 + 0.08 * Math.min(1, Math.max(0, (1.2 - Math.sqrt(dx * dx + dy * dy)) / 0.9));
      out[i] = curve[Math.min(N, Math.sqrt(Math.max(0, r)) * K + 0.5 | 0)] * v;
      out[i + 1] = curve[Math.min(N, Math.sqrt(Math.max(0, g)) * K + 0.5 | 0)] * v;
      out[i + 2] = curve[Math.min(N, Math.sqrt(Math.max(0, b)) * K + 0.5 | 0)] * v;
      out[i + 3] = 255;
    }
  }
  return out;
}
// aero:compose end
if (typeof module !== 'undefined') module.exports = { aeroCompose };
