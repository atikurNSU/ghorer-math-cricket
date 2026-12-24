/* সব শব্দ ব্রাউজারেই তৈরি হয়, কোনো অডিও ফাইল নেই */
class Sound {
  constructor() { this.on = true; }
  init() {
    if (this.a) { this.a.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { this.a = new A(); } catch (e) { return; }
    const a = this.a, n = a.sampleRate * 3, b = this.nb = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = l * 1.6; }
    this.m = a.createGain(); this.m.gain.value = this.on ? 0.8 : 0; const cp = a.createDynamicsCompressor(); this.m.connect(cp); cp.connect(a.destination);
    this.cg = []; for (const [f, q, g] of [[380, 0.7, 0.05], [900, 0.8, 0.032], [2100, 0.9, 0.012]]) { const s = a.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = 0.7 + Math.random() * 0.4; const p = a.createBiquadFilter(); p.type = 'bandpass'; p.frequency.value = f; p.Q.value = q; const v = a.createGain(); v.gain.value = g; const o = a.createOscillator(), og = a.createGain(); o.frequency.value = 0.13 + Math.random() * 0.25; og.gain.value = g * 0.3; o.connect(og); og.connect(v.gain); o.start(); s.connect(p); p.connect(v); v.connect(this.m); s.start(); this.cg.push([v, g]); }
  }
  set(on) { this.on = on; if (this.a) this.m.gain.setTargetAtTime(on ? 0.8 : 0, this.a.currentTime, 0.05); }
  noise(dur, f, q, g, type, at) { const a = this.a; if (!a) return; const t = a.currentTime + (at || 0), s = a.createBufferSource(); s.buffer = this.nb; const p = a.createBiquadFilter(); p.type = type || 'bandpass'; p.frequency.value = f; p.Q.value = q; const v = a.createGain(); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(p); p.connect(v); v.connect(this.m); s.start(t, Math.random() * 2, dur + 0.05); }
  tone(f0, f1, dur, g, type, at) { const a = this.a; if (!a) return; const t = a.currentTime + (at || 0), o = a.createOscillator(), v = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(v); v.connect(this.m); o.start(t); o.stop(t + dur + 0.02); }
  bat(q) { const g = 0.35 + 0.65 * q; this.tone(q > 0.45 ? 820 : 520, q > 0.45 ? 300 : 210, 0.09, g, 'triangle'); this.noise(0.06, q > 0.45 ? 2600 : 1500, 0.8, g * 1.6); this.tone(190, 90, 0.12, g * 0.6); }
  edge() { this.noise(0.035, 3800, 2, 0.6); }
  bounce() { this.tone(150, 70, 0.09, 0.4); this.noise(0.05, 600, 0.8, 0.35); }
  step(v) { this.noise(0.05, 260, 0.9, 0.1 + 0.2 * v); }
  stumps() { for (const [t, f] of [[0, 1500], [0.03, 1100], [0.09, 1750], [0.17, 1300], [0.28, 980]]) { this.tone(f, f * 0.7, 0.07, 0.4, 'triangle', t); this.noise(0.04, f * 2, 1.5, 0.5, 'bandpass', t); } }
  catchIt() { this.noise(0.07, 480, 0.8, 0.8); }
  cheer(k, dur) { if (!this.a) return; const t = this.a.currentTime; for (const [v, g] of this.cg) { v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(g * (1 + 7 * k), t, 0.12); v.gain.setTargetAtTime(g, t + dur, 1.1); } if (k > 0.6) for (let i = 0; i < 5; i++) { const at = Math.random() * dur * 0.7; this.tone(1900 + Math.random() * 700, 2500, 0.28, 0.02, 'sine', at); } }
  groan() { if (!this.a) return; const t = this.a.currentTime; for (const [v, g] of this.cg.slice(0, 2)) { v.gain.setTargetAtTime(g * 4, t, 0.1); v.gain.setTargetAtTime(g, t + 0.7, 0.6); } }
  fire() { this.noise(0.9, 500, 0.5, 0.5, 'lowpass'); this.tone(180, 720, 0.55, 0.16, 'sawtooth'); this.tone(360, 1080, 0.55, 0.08, 'triangle', 0.08); }
  tick() { this.tone(880, 880, 0.08, 0.12); }
  ok() { this.tone(660, 660, 0.1, 0.14); this.tone(990, 990, 0.18, 0.14, 'sine', 0.1); }
}
