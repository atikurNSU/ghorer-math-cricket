/* ওয়েবক্যাম চালু করা, ফ্রেমগুলো worker-এ পাঠানো আর ছোট প্রিভিউ আঁকা। ছবি এই ডিভাইসের বাইরে যায় না। */
class Tracker {
  constructor(video, canvas) { this.v = video; this.c = canvas; this.x = canvas.getContext('2d'); this.sw = new SwingTracker(); this.jog = new JogDetector(); this.last = null; this.ready = false; this.busy = false; this.fps = 0; this.lat = 90; this.on = false; this.cb = null; this.tips = []; this.seenAt = 0; }

  async load(progress) {
    if (this.ready) return;
    try { await this.load1(progress); } catch (e) { if (this.worker) { this.worker.terminate(); this.worker = null; } this.ready = false; throw e; }
  }
  async load1(progress) {
    if (this.model0) return this.spawn(Tracker.DELEGATES);
    const get = async (u, a, b) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); const tot = +r.headers.get('content-length') || 0; if (!r.body) return new Uint8Array(await r.arrayBuffer()); const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; progress && progress(n, tot, a, b); } const o = new Uint8Array(n); let k = 0; for (const p of parts) { o.set(p, k); k += p.length; } return o; };
    const base = new URL('.', document.baseURI).href;
    const raw = atob(JSON.parse(new TextDecoder().decode(await get(base + 'vendor/' + Tracker.MODEL, 0, 0.45))).b64), model = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) model[i] = raw.charCodeAt(i);
    await get(base + 'vendor/' + Tracker.WASM, 0.45, 1);
    this.model0 = model; this.base = base; await this.spawn(Tracker.DELEGATES);
  }
  async spawn(delegates) {
    const base = this.base, buf = this.model0.slice().buffer; this.ready = false; if (this.worker) this.worker.terminate(); this.n = 0; this.sum = 0; this.err = 0; this.busy = false;
    const w = this.worker = new Worker(base + 'js/pose-worker.js');
    await new Promise((ok, no) => {
      const to = setTimeout(() => no(new Error('timeout')), 60000);
      w.onerror = e => { clearTimeout(to); no(new Error(e.message || 'worker')); };
      w.onmessage = e => { const m = e.data; if (m.type === 'ready') { clearTimeout(to); this.delegate = m.delegate; ok(); } else if (m.type === 'error') { clearTimeout(to); no(new Error(m.message)); } };
      w.postMessage({ type: 'init', delegates, wasm: base + 'vendor/' + Tracker.WASM, model: buf }, [buf]);
    });
    w.onerror = null; w.onmessage = e => this.recv(e.data); this.ready = true;
  }

  async start() {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60, min: 15 } }, audio: false });
    this.stop(); this.stream = s; s.getVideoTracks().forEach(t => { t.onended = () => { if (this.stream === s) { this.stop(); if (this.onLost) this.onLost(); } }; }); this.v.srcObject = s; this.v.muted = true; this.v.playsInline = true; await this.v.play(); this.on = true; this.loop();
  }
  stop() { this.on = false; if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = null; this.v.srcObject = null; }

  loop() {
    if (!this.on) return; const v = this.v, id = this.lid = (this.lid || 0) + 1;
    const step = (now, meta) => { if (!this.on || this.lid !== id) return; const cap = meta && meta.captureTime && Math.abs(performance.now() - meta.captureTime) < 600 ? meta.captureTime : performance.now() - 35; this.frame(cap); next(); };
    const next = () => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(step); else requestAnimationFrame(t => { if (v.currentTime !== this.vt) { this.vt = v.currentTime; step(t); } else next(); }); };
    next();
  }
  async frame(ts) {
    if (!this.ready || this.busy || this.v.readyState < 2 || !this.v.videoWidth) return; this.busy = true;
    const W = 480, H = Math.round(480 * this.v.videoHeight / this.v.videoWidth / 2) * 2;
    try { let b; try { b = await createImageBitmap(this.v, { resizeWidth: W, resizeHeight: H }); } catch (e) { b = await createImageBitmap(this.v); } this.sent = performance.now(); this.worker.postMessage({ type: 'frame', bmp: b, ts, W, H }, [b]); } catch (e) { this.busy = false; }
  }
  recv(m) {
    if (m.type === 'pose') {
      this.busy = false; const now = performance.now(); this.lat += ((now - m.ts) - this.lat) * 0.08; if (this.pt) this.fps += (1000 / Math.max(5, m.ts - this.pt) - this.fps) * 0.08; this.pt = m.ts; this.ms = m.ms;
      if (++this.n > 6 && this.n <= 26) { this.sum += m.ms; if (this.n === 26 && this.delegate === 'GPU' && this.sum / 20 > 60) return this.useCpu(); }
      this.last = m; this.jog.push(m); const s = this.sw.push(m); m.seen = m.ok && this.visible(m); if (m.seen) this.seenAt = now;
      if (s && s.a !== null) this.tips.push([m.grip[0] / m.W + Math.cos(m.stick.ang) * Math.min(m.stick.len, 0.8) * m.ppm / m.W, m.grip[1] / m.H + Math.sin(m.stick.ang) * Math.min(m.stick.len, 0.8) * m.ppm / m.H]); if (this.tips.length > 7) this.tips.shift();
      if (this.cb) this.cb(m, s); this.draw();
    } else if (m.type === 'learned') { this.model = m.model; if (this.onLearn) this.onLearn(m.model); }
    else if (m.type === 'error') { this.busy = false; if (++this.err >= 3 && this.delegate === 'GPU') this.useCpu(); }
  }
  /* GPU-তে সমস্যা বা ধীর হলে CPU-তে চালানো */
  useCpu() { this.spawn(['CPU']).then(() => { if (this.onRestart) this.onRestart(); }).catch(e => console.warn(e)); }
  visible(m) { const v = i => m.pts[i * 3 + 2]; const sh = Math.max(v(11), v(12)), hd = Math.max(v(15), v(16)); return sh > 0.5 && hd > 0.25; }
  learn(on) { this.worker.postMessage({ type: 'learn', on }); }
  gripAt() { const b = this.sw.buf; return b.length ? b[b.length - 1] : null; }

  draw() {
    const c = this.c, x = this.x, m = this.last, w = c.width, h = c.height, v = this.v; if (!v.videoWidth) return;
    const ar = v.videoWidth / v.videoHeight, k = Math.max(w / ar / h, 1), dw = Math.max(w, h * ar), dh = dw / ar, ox = (w - dw) / 2, oy = (h - dh) / 2;
    x.save(); x.translate(w, 0); x.scale(-1, 1); x.drawImage(v, ox, oy, dw, dh); x.fillStyle = 'rgba(8,34,26,.28)'; x.fillRect(0, 0, w, h);
    if (m && m.ok) {
      const P = i => [ox + m.pts[i * 3] * dw, oy + m.pts[i * 3 + 1] * dh, m.pts[i * 3 + 2]], ln = (a, b) => { const A = P(a), B = P(b); if (Math.min(A[2], B[2]) < 0.2) return; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.stroke(); };
      x.lineCap = 'round'; x.lineWidth = Math.max(2, w / 90); x.strokeStyle = '#f6f4ea'; for (const [a, b] of [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24]]) ln(a, b);
      if (this.tips.length > 1) { x.strokeStyle = 'rgba(255,196,64,.55)'; x.lineWidth = Math.max(2, w / 110); x.beginPath(); this.tips.forEach((t, i) => x[i ? 'lineTo' : 'moveTo'](ox + t[0] * dw, oy + t[1] * dh)); x.stroke(); }
      if (m.stick && m.stick.conf > 0.3) { const s = m.stick, a = s.ang, gx = m.grip[0] - Math.sin(a) * s.off * m.ppm, gy = m.grip[1] + Math.cos(a) * s.off * m.ppm; x.strokeStyle = '#ff3b30'; x.lineWidth = Math.max(4, w / 45); x.beginPath(); x.moveTo(ox + gx / m.W * dw, oy + gy / m.H * dh); x.lineTo(ox + (gx + Math.cos(a) * s.len * m.ppm) / m.W * dw, oy + (gy + Math.sin(a) * s.len * m.ppm) / m.H * dh); x.stroke(); }
      x.fillStyle = '#ffc440'; x.beginPath(); x.arc(ox + m.grip[0] / m.W * dw, oy + m.grip[1] / m.H * dh, Math.max(3, w / 50), 0, 7); x.fill();
    }
    x.restore();
  }
}
Tracker.MODEL = 'pose_lite.json'; Tracker.WASM = 'vision_wasm_internal.wasm'; Tracker.DELEGATES = ['GPU', 'CPU'];
