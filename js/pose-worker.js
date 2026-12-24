/* ক্যামেরার ফ্রেম থেকে শরীরের জয়েন্ট + হাতের স্টিক খুঁজে বের করে (আলাদা থ্রেডে চলে) */
self.exports = {};
importScripts('../vendor/vision_bundle.js');
const { PoseLandmarker } = self.exports;

let lm = null, cv = null, cx = null, lastTs = 0, model = null, ppm = 0;
let old = null, oldT = 0; // আগের ফ্রেম: নড়াচড়া বোঝার জন্য
let prev = { t: 0, ang: 0, w: 0, conf: 0 };
const learn = { on: false, s: [] };

const clampv = (v, a, b) => Math.max(a, Math.min(b, v));
async function make(delegate, wasmBinaryPath, modelBuf) {
  return PoseLandmarker.createFromOptions(
    { wasmLoaderPath: new URL('../vendor/vision_wasm_internal.js', self.location.href).href, wasmBinaryPath },
    { baseOptions: { modelAssetBuffer: modelBuf.slice(), delegate }, runningMode: 'VIDEO', numPoses: 1,
      minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
}

/* ---- স্টিক খোঁজা: হাতের মুঠো থেকে চারদিকে রশ্মি ফেলে সরু, দুই পাশ থেকে আলাদা রঙের দাগ খোঁজা ---- */
function findStick(D, W, H, G, pp, axis, t) {
  const step = Math.max(2, pp * 0.012), side = Math.max(4, pp * 0.034), r0 = 0.10 * pp, r1 = 0.95 * pp;
  const offs = [-0.06, -0.04, -0.02, 0, 0.02, 0.04, 0.06];
  const dt = Math.min(0.12, (t - prev.t) / 1000), pa = prev.ang + prev.w * dt, usePrev = prev.conf > 0.3 && dt < 0.11;
  let best = null;
  const O = old && old.length === D.length && t - oldT < 160 ? old : null, moved = a => Math.abs(D[a] - O[a]) + Math.abs(D[a + 1] - O[a + 1]) + Math.abs(D[a + 2] - O[a + 2]) > 60;
  let ring = 0; // মুঠোর চারপাশে কতটা জায়গা নড়ছে
  if (O) { let n = 0; for (let i = 0; i < 48; i++) for (let k = 1; k < 9; k++) { const x = (G[0] + Math.cos(i / 48 * 6.283) * pp * (0.12 + k * 0.065)) | 0, y = (G[1] + Math.sin(i / 48 * 6.283) * pp * (0.12 + k * 0.065)) | 0; if (x < 0 || y < 0 || x >= W || y >= H) continue; n++; if (moved((y * W + x) * 4)) ring++; } ring /= Math.max(1, n); }
  const px = (x, y) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return -1; return (y * W + x) * 4; };
  function scan(ang, off) {
    const c = Math.cos(ang), s = Math.sin(ang), ox = G[0] - s * off * pp, oy = G[1] + c * off * pp;
    let sum = 0, last = 0, bad = 0, mv = 0, n = 0, mr = 0, mg = 0, mb = 0, sm = 0, out = 0;
    for (let r = r0; r < r1; r += step) {
      const x = ox + c * r, y = oy + s * r;
      const a = px(x, y); if (a < 0) { out = 1; break; }
      const a1 = px(x - s, y + c), a2 = px(x + s, y - c), l = px(x - s * side, y + c * side), q = px(x + s * side, y - c * side);
      if (a1 < 0 || a2 < 0 || l < 0 || q < 0) { out = 1; break; }
      const R = (D[a] + D[a1] + D[a2]) / 3, g = (D[a + 1] + D[a1 + 1] + D[a2 + 1]) / 3, B = (D[a + 2] + D[a1 + 2] + D[a2 + 2]) / 3;
      const d1 = Math.abs(R - D[l]) + Math.abs(g - D[l + 1]) + Math.abs(B - D[l + 2]);
      const d2 = Math.abs(R - D[q]) + Math.abs(g - D[q + 1]) + Math.abs(B - D[q + 2]);
      const dl = Math.abs(D[l] - D[q]) + Math.abs(D[l + 1] - D[q + 1]) + Math.abs(D[l + 2] - D[q + 2]);
      // সরু দাগ হলে মাঝের রঙ দুই পাশ থেকেই আলাদা; শুধু কিনারা হলে (d1+d2-dl) শূন্যের কাছে
      let e = Math.min(1, (0.8 * Math.max(0, d1 + d2 - dl) / 2 + 0.2 * Math.min(d1, d2)) / 70);
      if (model) {
        const Y = 0.299 * R + 0.587 * g + 0.114 * B, u = R - Y, v = B - Y;
        const dy = (Y - model.Y) / 55, du = (u - model.u) / 16, dv = (v - model.v) / 16;
        const m = Math.exp(-0.5 * (dy * dy + du * du + dv * dv));
        e = e * (0.22 + 1.0 * m);
      }
      if (n > 4) { const k = Math.abs(R - mr) + Math.abs(g - mg) + Math.abs(B - mb); if (k > 90) e *= 0.35; }
      if (e > 0.22) { sum += e; if (ring > 0.018 && (moved(a) || moved(l) || moved(q))) mv++; last = r; bad = 0; n++; const w = 1 / Math.min(n, 12); mr += (R - mr) * w; mg += (g - mg) * w; mb += (B - mb) * w; }
      else { bad += step; if (bad > 0.085 * pp) break; }
    }
    if (n < 5) return null;
    let score = (sum * step / pp);
    if (ring > 0.018 && mv / n < 0.22) score *= clampv(0.55 - ring * 8, 0.16, 0.5); // চারপাশ নড়ছে অথচ এই দাগ স্থির: জামার ভাঁজ বা পেছনের জিনিস
    if (usePrev) { let d = Math.atan2(Math.sin(ang - pa), Math.cos(ang - pa)); score *= 1 + 0.35 * Math.exp(-d * d / 0.8); }
    if (axis) { score *= 1 + 0.25 * (c * axis[0] + s * axis[1]); }
    return { ang, off, len: (last + 0) / pp, score, cut: out, col: [mr, mg, mb] };
  }
  const N = 90;
  for (let i = 0; i < N; i++) for (const o of offs) { const r = scan(i / N * 6.283185, o); if (r && (!best || r.score > best.score)) best = r; }
  if (!best) return null;
  const b0 = best;
  for (let da = -0.06; da <= 0.0601; da += 0.02) for (let o = -0.015; o <= 0.0151; o += 0.0075) { const r = scan(b0.ang + da, b0.off + o); if (r && r.score > best.score) best = r; }
  best.conf = Math.max(0, Math.min(1, (best.score - 0.07) / 0.22));
  return best;
}

function process(bmp, ts, W, H) {
  if (!cv || cv.width !== W) { cv = new OffscreenCanvas(W, H); cx = cv.getContext('2d', { willReadFrequently: true }); }
  const t0 = performance.now();
  const t = Math.max(lastTs + 1, Math.round(ts)); lastTs = t;
  const res = lm.detectForVideo(bmp, t);
  const t1 = performance.now();
  const P = res.landmarks && res.landmarks[0], Q = res.worldLandmarks && res.worldLandmarks[0];
  if (!P) { prev.conf = 0; return { ts, ok: false, ms: t1 - t0, msPose: t1 - t0 }; }
  const p = i => [P[i].x * W, P[i].y * H], vis = i => P[i].visibility;
  let a = 0, b = 0;
  for (const [i, j] of [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [7, 8]]) {
    const A = p(i), B = p(j), w = Math.min(vis(i), vis(j));
    if (w < 0.3) continue;
    a += w * Math.hypot(A[0] - B[0], A[1] - B[1]); b += w * Math.hypot(Q[i].x - Q[j].x, Q[i].y - Q[j].y);
  }
  if (b > 0.15) { const n = a / b; ppm = ppm ? ppm + (n - ppm) * 0.06 : n; }
  const hand = k => { const w = p(15 + k), pk = p(17 + k), ix = p(19 + k); return [(w[0] * 0.6 + pk[0] + ix[0]) / 2.6, (w[1] * 0.6 + pk[1] + ix[1]) / 2.6]; };
  const hl = hand(0), hr = hand(1), vl = vis(15), vr = vis(16);
  const gap = Math.hypot(hl[0] - hr[0], hl[1] - hr[1]) / (ppm || 1);
  const wl = vl * vl + 0.02, wr = vr * vr + 0.02, mid = [(hl[0] * wl + hr[0] * wr) / (wl + wr), (hl[1] * wl + hr[1] * wr) / (wl + wr)];
  const cand = gap < 0.12 ? [[mid, 1]] : [[mid, gap < 0.3 ? 1 : 0.6], [hl, 0.45 + 0.55 * vl], [hr, 0.45 + 0.55 * vr]];
  cx.drawImage(bmp, 0, 0, W, H);
  const D = cx.getImageData(0, 0, W, H).data;
  let st = null, gg = vl > vr + 0.25 ? hl : vr > vl + 0.25 ? hr : mid;
  for (const [c, k] of cand) { const s = findStick(D, W, H, c, ppm, null, ts); if (s && (!st || s.score * k > st.score)) { st = s; st.score *= k; gg = c; } }
  old = D; oldT = ts;
  if (st && st.conf > 0.3) {
    const dt = (ts - prev.t) / 1000; let w = 0;
    if (prev.conf > 0.3 && dt < 0.12 && dt > 0) { w = Math.atan2(Math.sin(st.ang - prev.ang), Math.cos(st.ang - prev.ang)) / dt; w = Math.max(-25, Math.min(25, w)); }
    prev = { t: ts, ang: st.ang, w, conf: st.conf };
    if (learn.on && st.conf > 0.35) learn.s.push([...st.col, st.len, st.conf]);
  } else if (ts - prev.t > 150) prev.conf = 0;
  const pts = []; for (let i = 0; i < 25; i++) pts.push(P[i].x, P[i].y, vis(i));
  return { ts, ok: true, W, H, ppm, grip: gg, hl, hr, vl, vr, gap, pts, stick: st && { ang: st.ang, off: st.off, len: st.len, conf: st.conf, cut: st.cut }, ms: performance.now() - t0, msPose: t1 - t0 };
}

self.onmessage = async e => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      let err = null;
      for (const d of m.delegates) { try { lm = await make(d, m.wasm, new Uint8Array(m.model)); self.delegate = d; break; } catch (x) { err = x; } }
      if (!lm) throw err;
      postMessage({ type: 'ready', delegate: self.delegate });
    } else if (m.type === 'frame') {
      let r; try { r = process(m.bmp, m.ts, m.W, m.H); } finally { m.bmp.close && m.bmp.close(); }
      r.type = 'pose'; r.id = m.id; postMessage(r);
    } else if (m.type === 'learn') {
      learn.on = m.on;
      if (m.on) { learn.s = []; model = null; }
      else if (learn.s.length >= 4) {
        const med = i => learn.s.map(s => s[i]).sort((x, y) => x - y)[learn.s.length >> 1];
        const R = med(0), g = med(1), B = med(2), Y = 0.299 * R + 0.587 * g + 0.114 * B;
        model = { Y, u: R - Y, v: B - Y, rgb: [R, g, B].map(Math.round), len: med(3), n: learn.s.length };
        postMessage({ type: 'learned', model });
      } else postMessage({ type: 'learned', model: null });
    } else if (m.type === 'model') { model = m.model; } else if (m.type === 'reset') { model = null; ppm = 0; prev.conf = 0; }
  } catch (x) { postMessage({ type: 'error', message: String(x && x.message || x) }); }
};
