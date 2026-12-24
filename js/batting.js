/* ট্র্যাকিং-এর নমুনা থেকে ব্যাট-সুইং বোঝা। সব মাপ মিটারে, আয়নার মতো উল্টানো (ডান = আপনার ডান)। */
(function (root) {
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  class SwingTracker {
    constructor() { this.buf = []; this.ref = 7; this.peaks = []; this.L = 0.6; this.lastSeen = 0; }

    push(r) {
      if (!r.ok) { return null; }
      const s = { t: r.ts, gx: (r.W / 2 - r.grip[0]) / r.ppm, gy: (r.H / 2 - r.grip[1]) / r.ppm, c: 0, a: null, len: 0, ppm: r.ppm };
      if (r.stick && r.stick.conf > 0.3) { s.a = Math.atan2(-Math.sin(r.stick.ang), -Math.cos(r.stick.ang)); s.c = r.stick.conf; s.len = r.stick.len; }
      s.hands = Math.max(r.vl, r.vr);
      this.buf.push(s); this.lastSeen = r.ts;
      while (this.buf.length && r.ts - this.buf[0].t > 2500) this.buf.shift();
      return s;
    }

    /* ঝাপসা ফ্রেমে স্টিক না পেলে আগে-পরের কোণ থেকে মাঝেরটা হিসাব করে নেওয়া */
    path(t0, t1) {
      const B = this.buf.filter(s => s.t >= t0 && s.t <= t1); const n = B.length; if (n < 3) return [];
      const P = B.map(s => ({ t: s.t / 1000, gx: s.gx, gy: s.gy, a: s.a, k: s.a !== null }));
      for (let i = 1; i < n - 1; i++) { // হঠাৎ লাফানো হাতের অবস্থান ঠিক করা
        const m = (P[i - 1].gx + P[i + 1].gx) / 2, q = (P[i - 1].gy + P[i + 1].gy) / 2;
        if (Math.hypot(P[i].gx - m, P[i].gy - q) > 0.22) { P[i].gx = m; P[i].gy = q; }
      }
      let last = -1;
      for (let i = 0; i < n; i++) if (P[i].k) {
        if (last < 0) for (let j = 0; j < i; j++) P[j].a = P[i].a;
        else if (i - last > 1) {
          let d = wrap(P[i].a - P[last].a), w = 0;
          if (last > 0 && P[last - 1].a !== null) w = wrap(P[last].a - P[last - 1].a) / Math.max(0.01, P[last].t - P[last - 1].t);
          const guess = w * (P[i].t - P[last].t) * 0.8;
          if (Math.abs(guess) > 1 && Math.abs(d + Math.sign(guess) * 6.283 - guess) < Math.abs(d - guess)) d += Math.sign(guess) * 6.283;
          for (let j = last + 1; j < i; j++) P[j].a = P[last].a + d * (P[j].t - P[last].t) / (P[i].t - P[last].t);
        }
        last = i;
      }
      if (last < 0) return P.map(p => ({ ...p, a: -Math.PI / 2, x: p.gx, y: p.gy - 0.3, none: true }));
      if (last < n - 1) {
        let w = 0; if (last > 0) w = clamp(wrap(P[last].a - P[last - 1].a) / Math.max(0.01, P[last].t - P[last - 1].t), -22, 22);
        for (let j = last + 1; j < n; j++) { const u = P[j].t - P[last].t; P[j].a = P[last].a + w * Math.min(u, 0.12) * 0.8; }
      }
      for (const p of P) { p.x = p.gx + this.L * Math.cos(p.a); p.y = p.gy + this.L * Math.sin(p.a); }
      return P;
    }

    /* [t0,t1] সময়ের মধ্যে সবচেয়ে জোরালো সুইং; around দিলে তার কাছেরটা বেশি গুরুত্ব পায় */
    find(t0, t1, around) {
      const P = this.path(t0, t1), n = P.length; if (n < 4) return null;
      const v = new Array(n).fill(0), vx = new Array(n).fill(0), vy = new Array(n).fill(0);
      for (let i = 0; i < n; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dt = Math.max(0.012, b.t - a.t);
        vx[i] = (b.x - a.x) / dt; vy[i] = (b.y - a.y) / dt; v[i] = Math.hypot(vx[i], vy[i]);
        v[i] = Math.max(v[i], 1.5 * Math.hypot(b.gx - a.gx, b.gy - a.gy) / dt);
      }
      let best = null;
      for (let i = 0; i < n; i++) if (v[i] > 1.7) {
        let j = i, pk = i; while (j + 1 < n && (v[j + 1] > 1.7 || (j + 2 < n && v[j + 2] > 1.7))) { j++; if (v[j] > v[pk]) pk = j; }
        if (v[pk] > 2.6) { const s = this.shape(P, v, vx, vy, i, j, n); if (s) { s.w = s.peak * (around ? Math.exp(-(((s.t - around / 1000) / 0.35) ** 2)) : 1); if (!best || s.w > best.w) best = s; } }
        i = j;
      }
      return best;
    }

    shape(P, v, vx, vy, i0, i1, n) {
      const a = Math.max(0, i0 - 1), b = Math.min(n - 1, i1 + 1);
      let top = a, low = a, drop = 0, topY = P[a].y, lowI = a;
      // সবচেয়ে বড় নামা (ব্যাকলিফট বাদ দিয়ে)
      for (let i = a; i <= b; i++) { if (P[i].y > topY) { topY = P[i].y; top = i; } if (topY - P[i].y > drop) { drop = topY - P[i].y; lowI = i; low = top; } }
      const start = drop > 0.3 ? low : a;
      let down = 0; for (let i = start; i <= b; i++) down = Math.min(down, Math.sin(P[i].a));
      let peak = 0, pk = start, gpeak = 0;
      for (let i = start; i <= b; i++) { if (v[i] > peak) { peak = v[i]; pk = i; } const p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)]; gpeak = Math.max(gpeak, Math.hypot(q.gx - p.gx, q.gy - p.gy) / Math.max(0.012, q.t - p.t)); }
      let hx = 0, hi = start; for (let i = start; i <= b; i++) if (Math.abs(vx[i]) > Math.abs(hx)) { hx = vx[i]; hi = i; }
      let sureDown = false, x0 = 9, x1 = -9;
      for (let i = start; i <= b; i++) { if (P[i].k && Math.sin(P[i].a) < -0.6) sureDown = true; x0 = Math.min(x0, P[i].x); x1 = Math.max(x1, P[i].x); }
      const vertical = down < -0.62 && drop > 0.3 && (sureDown || x1 - x0 < 0.75);
      if (!vertical && drop < 0.25 && Math.abs(hx) < 2.4) return null; // শুধু ব্যাট তোলা
      const c = vertical ? lowI : hi;
      let t = P[c].t;
      const f = vertical ? P.map(p => -p.y) : vx.map(Math.abs);
      if (c > 0 && c < n - 1) { const y0 = f[c - 1], y1 = f[c], y2 = f[c + 1], d = y0 - 2 * y1 + y2; if (d < -1e-6) t += clamp(0.5 * (y0 - y2) / d, -0.6, 0.6) * (P[c + 1].t - P[c - 1].t) / 2; }
      const A = P[Math.max(start, c - 2)], Z = P[Math.min(n - 1, c + 3)], C = P[c];
      let dirX, loft;
      if (vertical) {
        const gx = Z.gx - A.gx, tx = (Z.x - C.x) * 0.6 + (C.x - P[start].x) * 0.25;
        dirX = clamp((gx * 0.9 + tx) / 0.95, -0.75, 0.75);
        loft = clamp((Z.y - C.y) / 0.9, 0, 1);
      } else {
        const dy = Z.y - A.y; dirX = Math.sign(hx) * clamp(0.72 + 0.04 * Math.abs(hx), 0.72, 1);
        loft = clamp(0.35 + dy / 1.1, 0, 1);
      }
      const now = P[n - 1].t, after = now - t, slow = v[n - 1] / Math.max(peak, 0.1);
      const settled = (after > 0.05 && slow < 0.6 && (P[n - 1].k || after > 0.16)) || (after > 0.13 && slow < 0.85 && P[n - 1].k);
      const soft = vertical && gpeak < 1.15 && Math.sin(P[n - 1].a) < -0.55; // ব্যাট নামিয়ে ধরে রাখা = ডিফেন্স
      return { t, soft, gpeak, vEnd: v[n - 1], vertical, dirX, loft, peak, start: P[start].t, gx: C.gx, gy: C.gy, tipX: C.x, tipY: C.y, a: C.a, settled, drop, hx, end: P[b].t };
    }

    power(w) { const p = w.peak * (0.55 + 0.45 * clamp(w.gpeak / 2.6, 0, 1.2)); return clamp(p / (this.ref * 1.05), 0.08, 1.15); }
    learnPeak(p) { this.peaks.push(p); if (this.peaks.length > 14) this.peaks.shift(); const s = [...this.peaks].sort((a, b) => a - b); const hi = s[Math.floor((s.length - 1) * 0.8)]; this.ref = clamp(this.peaks.length < 3 ? Math.max(hi, this.ref * 0.75) : hi, 4, 16); }

    /* সুইং না থাকলে স্টিক কেমন ধরা আছে: 'down' = ডিফেন্সের মতো নিচে, 'up' = ব্যাট তোলা */
    hold(now) {
      const B = this.buf.filter(s => now - s.t < 260 && s.a !== null); if (!B.length) return { state: 'none' };
      const s = B[B.length - 1], y = Math.sin(s.a); return { state: y < -0.6 ? 'down' : y > 0.35 ? 'up' : 'side', a: s.a, gx: s.gx, gy: s.gy, len: s.len };
    }
  }
  /* জায়গায় দাঁড়িয়ে দৌড়ানো ধরা: মাথা আর কাঁধ তালে তালে ওঠানামা করছে কি না */
  class JogDetector {
    constructor() { this.b = []; }
    push(r) {
      if (!r.ok || !r.ppm) return; const v = i => r.pts[i * 3 + 2], y = i => -r.pts[i * 3 + 1] * r.H / r.ppm; let n = 0, w = 0;
      for (const [i, k] of [[0, 1], [11, 1.2], [12, 1.2]]) if (v(i) > 0.4) { n += y(i) * k; w += k; } if (!w) return;
      this.b.push([r.ts / 1000, n / w]); while (this.b.length && r.ts / 1000 - this.b[0][0] > 1.6) this.b.shift();
    }
    /* শেষ span সেকেন্ডে কয়টা পরিষ্কার ওঠানামা; 0 = দৌড়াচ্ছে না, 1 = জোরে */
    level(from) {
      const B = this.b.filter(q => q[0] >= from / 1000); if (B.length < 6) return 0; const AMP = 0.016; let ext = [], dir = 0, hi = B[0], lo = B[0];
      for (const q of B) { if (q[1] > hi[1]) hi = q; if (q[1] < lo[1]) lo = q; if (dir >= 0 && hi[1] - q[1] > AMP) { ext.push([...hi, 1]); dir = -1; lo = q; } else if (dir <= 0 && q[1] - lo[1] > AMP) { ext.push([...lo, 0]); dir = 1; hi = q; } }
      let good = 0; for (let i = ext.length - 1; i > 0; i--) { const dt = ext[i][0] - ext[i - 1][0], a = Math.abs(ext[i][1] - ext[i - 1][1]); if (dt > 0.05 && dt < 0.42 && a < 0.22) good++; else break; }
      return good >= 3 ? clamp((good - 2) / 3, 0.34, 1) : 0;
    }
  }
  root.JogDetector = JogDetector;
  root.SwingTracker = SwingTracker;
  if (typeof module !== 'undefined') module.exports = { SwingTracker, JogDetector };
})(typeof self !== 'undefined' ? self : globalThis);
