// The shape of her head: one smooth reshaping of the finished head, fitted to photographs (docs/BIBLE.md, chapter 13).
// Paint, hair and expressions are all worked out on the old head and carried over, so only this file decides what she looks like.
const Face = (() => {
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  const line = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i], t = (x - a) / (b - a), m = k => { const l = T[Math.max(0, k - 1)], r = T[Math.min(T.length - 1, k + 1)]; return (r[1] - l[1]) / (r[0] - l[0]) }, h = b - a; return p * (1 + 2 * t) * (1 - t) ** 2 + m(i - 1) * h * t * (1 - t) ** 2 + q * t * t * (3 - 2 * t) + m(i) * h * t * t * (t - 1) } return T[T.length - 1][1] };
  const EY = 1.6227, WD = .957; // eye line; how much slimmer the whole head is
  // where a point is on the old head -> where the photographs put it. mm from the middle, mm from the eye line
  const PTS = [[43.1, 1.2, 46.2, 2.0], [15.9, -1.2, 16.0, -1.1], [32.3, 7.1, 32.8, 7.9], [31.3, -2.3, 32.2, -2.8], [42.3, 26.4, 41, 28.4], [14.9, 24.2, 14.6, 25.6], [57.9, 15.9, 56, 18.4], [18.9, -33.8, 17.9, -34], [0, -32.6, 0, -31.8], [0, -40.1, 0, -41],
    [27.5, -61.6, 24.2, -62.6], [0, -53.7, 0, -55.6], [0, -61.8, 0, -63], [0, -73.4, 0, -75.4], [0, -105.2, 0, -104.6], [12.5, -104.2, 11.2, -103.6], [30.6, -96.6, 26.4, -95], [54, -75.6, 50.2, -75], [60.3, -63.7, 57, -62.5], [62, -28.2, 60.4, -28], [45.3, -64.5, 42, -63.5], [59.5, 32.5, 57, 31.5], [0, 51.3, 0, 47.5], [0, 70, 0, 64.5], [0, 12, 0, 12.2], [36, 60, 34.4, 55.5]];
  const HOLD = [[0, 100], [45, 97], [75, 40], [80, 0], [80, -45], [70, -95], [45, -125], [0, -128], [20, -126]].map(([x, y]) => [x, y, x * WD, y]);
  // depth down the middle line, in mm: how far back each height goes. The old head was a muzzle: chin as far out as the lips, 20 mm too deep from the ear
  const DZ = [[1.44, 0], [1.500, -13], [1.510, -16], [1.520, -18.5], [1.528, -19], [1.537, -18.5], [1.546, -14.5], [1.556, -13.5], [1.566, -13], [1.573, -13.8], [1.586, -12.9], [1.600, -14], [1.615, -15.5], [1.634, -16.8], [1.650, -14], [1.668, -12.2], [1.690, -10], [1.715, -5], [1.745, 0]].map(([a, b]) => [a, b / 1000]);
  const FZ = [[1.44, .10], [1.505, .104], [1.52, .107], [1.55, .110], [1.572, .110], [1.586, .124], [1.600, .117], [1.615, .106], [1.634, .102], [1.66, .104], [1.69, .098], [1.72, .080], [1.745, .06]];
  const G = 1 / 1.5, NX = 80, NY = 170, Y0 = -135, gx = new Float32Array(NX * NY), gy = new Float32Array(NX * NY); let dz, fz;
  (function fit() {
    const P = [...PTS, ...HOLD], C = []; P.forEach(q => { C.push([q[0], q[1], q[2] - q[0] * WD, q[3] - q[1]]); }); const n = C.length, S = 2 * 17 * 17, k = (x, y, c) => { const d = Math.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2) / S), e = Math.exp(-((x + c[0]) ** 2 + (y - c[1]) ** 2) / S); return [d - e, d + e] };
    const solve = w => { const A = C.map((a, i) => [...C.map((c, j) => k(a[0], a[1], c)[w] + (i === j ? .06 : 0)), a[2 + w]]); if (w === 0) A.forEach((r, i) => { if (!C[i][0]) { r.fill(0); r[i] = 1 } }); for (let i = 0; i < n; i++) { let p = i; for (let r = i; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;[A[i], A[p]] = [A[p], A[i]]; for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; if (f) for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c] } } return A.map((r, i) => r[n] / r[i]) }, a = solve(0), b = solve(1);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = i / G, y = Y0 + j / G; let u = 0, v = 0; for (let q = 0; q < n; q++) { const [d, e] = k(x, y, C[q]); u += a[q] * d; v += b[q] * e } gx[j * NX + i] = u / 1000; gy[j * NX + i] = v / 1000 }
    dz = Float32Array.from({ length: 700 }, (_, i) => line(DZ, 1.42 + i * .0005)); fz = Float32Array.from({ length: 700 }, (_, i) => line(FZ, 1.42 + i * .0005));
  })();
  const at = (T, y) => { const f = Math.min(698, Math.max(0, (y - 1.42) / .0005)), i = f | 0; return T[i] + (T[i + 1] - T[i]) * (f - i) };
  function grid(T, x, y) { const u = Math.min(NX - 1.001, x * 1000 * G), v = Math.min(NY - 1.001, Math.max(0, ((y - EY) * 1000 - Y0) * G)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i; return (T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + NX] * (1 - a) + T[k + NX + 1] * a) * b }
  const out = [0, 0, 0];
  // a point of the old resting head, in metres, to the new one. o: where to put the answer
  function warp(x, y, z, o = out) {
    if (y < 1.43) { o[0] = x; o[1] = y; o[2] = z; return o }
    const s = x < 0 ? -1 : 1, ax = Math.abs(x), h = ss(1.500, 1.545, y), fr = ss(-.005, .035, z); let X = ax * (1 + (WD - 1) * h), Y = y, Z = z;
    // the ear: smaller, and lying closer
    const ear = ss(.064, .072, ax) * ss(1.548, 1.566, y) * ss(1.668, 1.652, y) * ss(-.055, -.040, z) * ss(.034, .022, z) * ss(.105, .095, ax); if (ear) { X -= (ax - .066) * .34 * ear; Y += (1.606 - y) * .15 * ear; Z += (.004 - z) * .13 * ear }
    if (fr) { const k = fr * ss(1.497, 1.507, y); X += grid(gx, ax, y) * k * ss(.0, .0008, ax + .0008); Y += grid(gy, ax, y) * k }
    // young cheeks: soft and full below the bone, never hollow
    { const k = Math.exp(-(((ax - .043) / .019) ** 2) - ((y - 1.578) / .021) ** 2) * ss(.02, .05, z); X += .0022 * k; Z += .0042 * k }
    // the edge of the jaw: the neck tucks in under it, from below the ear to the chin
    { const yj = 1.546 - .40 * Math.min(.10, Math.max(-.01, z)), u = yj - y, sd = ss(-.030, -.004, z) * ss(.085, .060, z) * ss(.018, .032, ax) * ss(.085, .078, ax); X -= .0046 * sd * ss(-.007, .017, u) * ss(.060, .026, u) }
    // eyes sit just behind the bridge of the nose, not deep in the skull
    { const k = Math.exp(-(((ax - .033) / .017) ** 2) - ((y - 1.625) / .016) ** 2) * ss(.03, .055, z); Z += .0050 * k }
    // depth: everything ahead of the ear is drawn back towards it, most at the front
    const f = at(fz, y), t = Math.max(0, z + .012) / (f + .012); Z += at(dz, y) * Math.min(1.15, t) * ss(1.496, 1.507, y + .10 * Math.max(0, z - .035));
    // the throat comes forward under the chin, and the neck leans up to it as a neck does
    Z += .0050 * ss(1.440, 1.492, y) * (1 - ss(1.496, 1.520, y)) * ss(-.045, .012, z) * ss(.075, .040, z) * ss(.085, .045, ax);
    // a slender neck
    { const k = ss(1.440, 1.470, y) * (1 - ss(1.512, 1.535, y)) * ss(.10, .06, ax); X *= 1 - .045 * k; if (z < 0) Z *= 1 - .05 * k }
    // a dancer's small head: about eight to her height
    const q = ss(1.492, 1.575, y), c = 1 - .060 * q; o[0] = s * X * c; o[1] = 1.495 + (Y - 1.495) * (1 - .055 * q); o[2] = Z * c; return o;
  }
  // every point and normal of a packed mesh (28 bytes a point): the new ones as 6 shorts
  function bend(bytes) {
    const n = bytes.length / 28, D = new DataView(bytes.buffer, bytes.byteOffset, bytes.length), R = new Int16Array(n * 6), S = 2 / 32767, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], e = .0008;
    for (let i = 0; i < n; i++) {
      const o = i * 28, x = D.getInt16(o, true) * S, y = D.getInt16(o + 2, true) * S, z = D.getInt16(o + 4, true) * S; let nx = D.getInt8(o + 8), ny = D.getInt8(o + 9), nz = D.getInt8(o + 10), l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; warp(x, y, z, a);
      if (y > 1.43) { // carry two directions lying in the surface, and cross them
        let tx, ty, tz; if (Math.abs(ny) < .9) { l = Math.hypot(nx, nz); tx = nz / l; ty = 0; tz = -nx / l } else { l = Math.hypot(ny, nz); tx = 0; ty = -nz / l; tz = ny / l } const ux = ny * tz - nz * ty, uy = nz * tx - nx * tz, uz = nx * ty - ny * tx;
        warp(x + tx * e, y + ty * e, z + tz * e, b); warp(x + ux * e, y + uy * e, z + uz * e, c); const p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; nx = p[1] * q[2] - p[2] * q[1]; ny = p[2] * q[0] - p[0] * q[2]; nz = p[0] * q[1] - p[1] * q[0]; l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l
      }
      R[i * 6] = a[0] / S; R[i * 6 + 1] = a[1] / S; R[i * 6 + 2] = a[2] / S; R[i * 6 + 3] = nx * 32767; R[i * 6 + 4] = ny * 32767; R[i * 6 + 5] = nz * 32767;
    }
    return R;
  }
  return { warp, bend };
})();
if (typeof module !== 'undefined') module.exports = Face;
