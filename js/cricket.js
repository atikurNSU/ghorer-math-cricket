/* ক্রিকেটের হিসাব: ডেলিভারির গতিপথ, শট, ফিল্ডিং, নিয়ম আর স্কোর। এখানে কোনো ছবি আঁকা হয় না।
   মাপ: মিটার, সেকেন্ড। ব্যাটসম্যানের স্টাম্প z=0, বোলারের স্টাম্প z=-20.12। x>0 = ব্যাটসম্যানের ডান দিক।
   hand: ডানহাতি +1, বাঁহাতি -1। off = x*hand (অফ সাইড ধনাত্মক)। */
(function (root) {
  const G = 9.81, PITCH = 20.12, CREASE = 1.22, CONTACT_Z = -1.85, CENTER_Z = -10.06, ROPE = 66, RING = 27.43, RUN = 2.7;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = Math.PI / 180;
  const rnd = (a, b) => a + Math.random() * (b - a), gauss = s => s * (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.0;
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const LEVELS = {
    easy: { name: 'সহজ', rate: 0.5, win: 0.21, reach: 0.65, pace: 0.88, skill: 0.55, field: 0.88, rr: 8.6 },
    medium: { name: 'মাঝারি', rate: 0.64, win: 0.16, reach: 0.45, pace: 0.96, skill: 0.75, field: 0.93, rr: 9.8 },
    hard: { name: 'কঠিন', rate: 0.84, win: 0.115, reach: 0.32, pace: 1.02, skill: 0.92, field: 0.97, rr: 10.6 },
  };

  const BOWLERS = [
    { id: 0, name: 'রাশেদ', kind: 'pace', style: 'ডানহাতি ফাস্ট', arm: 1, v: [137, 147], swing: 0.12, seam: 0.5 },
    { id: 1, name: 'ইমরান', kind: 'pace', style: 'বাঁহাতি ফাস্ট মিডিয়াম', arm: -1, v: [127, 137], swing: 0.3, seam: 0.45 },
    { id: 2, name: 'নাঈম', kind: 'spin', style: 'অফ স্পিনার', arm: 1, v: [82, 93], turn: -1, spin: 1.5 },
    { id: 3, name: 'সোহেল', kind: 'pace', style: 'ডানহাতি মিডিয়াম', arm: 1, v: [118, 129], swing: 0.24, seam: 0.4, slower: 0.25 },
    { id: 4, name: 'ফাহিম', kind: 'spin', style: 'লেগ স্পিনার', arm: 1, v: [77, 89], turn: 1, spin: 2.0 },
    { id: 5, name: 'কবির', kind: 'pace', style: 'ডানহাতি ফাস্ট মিডিয়াম', arm: 1, v: [130, 139], swing: 0.18, seam: 0.5 },
  ];
  const BATTERS = ['আরিফ', 'তানভীর', 'সাব্বির', 'মেহেদী', 'রুবেল', 'জাহিদ', 'শামীম', 'নাহিদ', 'তারেক', 'হাসান', 'মামুন'];

  /* ---------- ডেলিভারি ---------- */
  const LENGTHS = { yorker: [1.4, 2.4, 'ইয়র্কার'], full: [2.6, 4.4, 'ফুল লেংথ'], good: [4.9, 7.0, 'গুড লেংথ'], back: [7.2, 8.6, 'ব্যাক অব লেংথ'], short: [9.0, 11.0, 'শর্ট বল'] };
  const SPIN_LENGTHS = { yorker: [1.2, 1.9, 'ইয়র্কার'], full: [2.0, 3.1, 'ফুল লেংথ'], good: [3.3, 4.9, 'গুড লেংথ'], back: [5.0, 5.8, 'ব্যাক অব লেংথ'], short: [6.0, 7.4, 'শর্ট বল'] };
  const lengthName = (len, kind) => { const T = kind === 'spin' ? SPIN_LENGTHS : LENGTHS; for (const k of ['yorker', 'full', 'good', 'back', 'short']) if (len <= T[k][1] + 0.12) return T[k][2]; return 'শর্ট বল'; };
  const lineName = off => off > 0.62 ? 'অফ স্টাম্পের অনেক বাইরে' : off > 0.2 ? 'অফ স্টাম্পের বাইরে' : off > 0.06 ? 'অফ স্টাম্পে' : off > -0.08 ? 'মিডল স্টাম্পে' : off > -0.2 ? 'লেগ স্টাম্পে' : 'লেগ সাইডে';

  function buildDelivery(o) { // o: {kind,kmh,len,xp,x0,swing(মিটার),dev(m/s),bounce}
    const v = o.kmh / 3.6, z0 = -18.75, y0 = o.kind === 'spin' ? 2.2 : 2.18, zp = -o.len;
    const d = zp - z0, hv = v * 0.985, t1 = d / hv, vy0 = (0.036 - y0 + 0.5 * G * t1 * t1) / t1, vyIn = vy0 - G * t1;
    const e = o.bounce, vy2 = -vyIn * e, hv2 = hv * (o.kind === 'spin' ? 0.80 : 0.88);
    const sw = o.swing || 0, vxEnd = (o.xp - o.x0) / t1 + sw / t1, vx2 = vxEnd * (o.kind === 'spin' ? 0.8 : 0.9) + (o.dev || 0);
    const at = t => {
      if (t < t1) { const u = t / t1; return { x: o.x0 + (o.xp - o.x0) * u + sw * (u * u - u), y: y0 + vy0 * t - 0.5 * G * t * t, z: z0 + hv * t }; }
      let q = t - t1, y = vy2 * q - 0.5 * G * q * q + 0.036; const T2 = 2 * vy2 / G; if (q > T2) { const r = q - T2, w = vy2 * 0.45; y = Math.max(0.036, w * r - 0.5 * G * r * r + 0.036); }
      return { x: o.xp + vx2 * q, y, z: zp + hv2 * q };
    };
    const tz = z => z < zp ? (z - z0) / hv : t1 + (z - zp) / hv2;
    const tc = tz(CONTACT_Z), c = at(tc), c2 = at(tc + 0.004), s = at(tz(0));
    return { ...o, t1, at, tz, tContact: tc, tStumps: tz(0), pitch: { x: o.xp, z: zp }, contact: { ...c, vx: (c2.x - c.x) / 0.004, vy: (c2.y - c.y) / 0.004, vz: (c2.z - c.z) / 0.004, speed: Math.hypot(hv2, 0) }, stumps: s, hitsStumps: Math.abs(s.x) < 0.114 + 0.034 && s.y < 0.711 + 0.034 };
  }

  function bowl(bw, hand, level, ctx) {
    const L = LEVELS[level], c = ctx || {}, spin = bw.kind === 'spin', T = spin ? SPIN_LENGTHS : LENGTHS;
    const W = c.phase === 'death' ? { yorker: 34, full: 22, good: 18, back: 12, short: 14 } : c.phase === 'pp' ? { yorker: 5, full: 24, good: 44, back: 17, short: 10 } : { yorker: 9, full: 24, good: 38, back: 17, short: 12 };
    if (level === 'easy') { W.yorker *= 0.35; W.full *= 1.5; W.short *= 0.6; }
    if (c.plan) for (const k in W) { const p = c.plan[k]; if (p && p.b > 0) W[k] *= clamp(1.55 - 0.32 * (p.r + 1.2) / (p.b + 1) * 1.6 + 0.9 * p.w / p.b, 0.35, 2.4); } // যে লেংথে মার খাচ্ছে সেটা কমায়, যেটায় কাজ হচ্ছে সেটা বাড়ায়
    if (c.first) { W.yorker = 0; W.short = 0; }
    let r = Math.random() * Object.values(W).reduce((a, b) => a + b), k; for (k in W) { r -= W[k]; if (r <= 0) break; }
    const len = rnd(T[k][0], T[k][1]);
    let kmh = rnd(...bw.v) * L.pace, slow = false; if (bw.slower && Math.random() < bw.slower) { kmh *= 0.82; slow = true; }
    // লাইন: বেশির ভাগ অফ স্টাম্পের আশেপাশে; ভালো বোলারের ভুল কম
    let off = 0.12 + gauss(0.2 + (1 - L.skill) * 0.18); if (Math.random() < 0.14) off = rnd(0.35, 0.72); if (Math.random() < 0.1) off = rnd(-0.32, -0.12);
    const wideP = c.practice ? 0 : 0.035 + (1 - L.skill) * 0.02; let wide = false; if (Math.random() < wideP) { off = Math.random() < 0.7 ? rnd(1.05, 1.35) : rnd(-0.62, -0.5); wide = true; }
    const x0 = 0.42 * bw.arm;
    let swing = 0, dev = 0;
    if (spin) { const dirSpin = bw.turn; dev = dirSpin * rnd(0.55, 1) * bw.spin * (0.45 + 0.55 * L.skill) * (Math.random() < 0.14 ? -0.6 : 1); }
    else { swing = (Math.random() < 0.65 ? -bw.arm : bw.arm) * rnd(0.2, 1) * bw.swing * (0.5 + 0.5 * L.skill); dev = gauss(bw.seam * L.skill); }
    // চাওয়া লাইনটা ব্যাটের কাছে; সেখান থেকে পিছিয়ে পিচের x বের করা
    const target = off * hand, mk = xp => buildDelivery({ kind: bw.kind, kmh, len, xp, x0, swing, dev, bounce: spin ? rnd(0.6, 0.68) : rnd(0.53, 0.62) });
    let xp = target, d = mk(xp); const b = d.bounce; for (let i = 0; i < 3; i++) { xp += (target - d.contact.x) * 0.9; d = buildDelivery({ kind: bw.kind, kmh, len, xp, x0, swing, dev, bounce: b }); }
    d.noBall = !c.practice && Math.random() < 0.012; d.slow = slow; d.wideBall = wide; d.lengthKey = k; d.lengthName = lengthName(len, bw.kind); d.lineName = lineName(d.contact.x * hand);
    return d;
  }
  const isWide = (d, hand) => { const o = d.stumps.x * hand, c = d.contact.x * hand; return c > 0.92 || (o < -0.42 && c < -0.36) || d.stumps.y > 2.05; };

  /* ---------- শট ---------- */
  function resolveShot(d, sw, hand, level) {
    const L = LEVELS[level], c = d.contact, offL = c.x * hand, h = c.y, out = { timing: null, dt: sw.dt };
    if (sw.mode === 'none') return { ...out, contact: 'leave', name: 'ছেড়ে দিলেন' };
    if (sw.mode === 'block') {
      if (Math.abs(offL) > 0.42 || h > 1.35) return { ...out, contact: 'leave', name: 'ছেড়ে দিলেন' };
      const sp = rnd(2.2, 5.5), th = (gauss(26) + offL * 60) * DEG;
      return { ...out, contact: 'block', name: 'ডিফেন্স', q: 0.8, theta: th / DEG, elev: -10, speed: sp, v: [hand * Math.sin(th) * sp, -0.6, -Math.cos(th) * sp] };
    }
    const n = sw.dt / (L.win * (sw.fire ? 1.2 : 1)), an = Math.abs(n); out.timing = an < 0.28 ? 'একদম ঠিক সময়ে' : n < 0 ? (an > 0.75 ? 'অনেক আগে' : 'একটু আগে') : (an > 0.75 ? 'অনেক দেরিতে' : 'একটু দেরিতে');
    if (an >= 1) return { ...out, contact: 'miss', name: 'মিস' };
    const dir = sw.dirX * hand, legSide = !sw.vertical && dir < 0, offSide = !sw.vertical && dir >= 0, P = clamp(sw.power * (sw.fire ? 1.12 : 1), 0.08, 1.25);
    let suit = 1;
    if (sw.vertical) { suit -= clamp((h - 0.95) / 0.5, 0, 0.6); suit -= clamp((Math.abs(offL) - 0.55) / 0.6, 0, 0.35); }
    else if (legSide) { suit -= clamp((0.42 - h) / 0.5, 0, 0.45); suit -= clamp((offL - 0.35) / 0.6, 0, 0.45); }
    else { suit -= clamp((0.08 - offL) / 0.35, 0, 0.5); suit -= clamp((0.28 - h) / 0.5, 0, 0.3); }
    if (Math.abs(offL) > 0.98) suit -= clamp((Math.abs(offL) - 0.98) / 0.3, 0, 0.8);
    if (sw.reach != null) suit -= clamp((Math.abs(sw.reach) - L.reach) / 0.5, 0, 0.4);
    const tq = 1 - Math.pow(an, 1.7), q = clamp(tq * clamp(suit, 0.15, 1), 0, 1); out.q = q;
    let th, el, sp;
    if (q < 0.13) { // পাতলা এজ
      const up = Math.random(); if (n < 0 && up < 0.45) { th = rnd(-60, 60) ; el = rnd(48, 70); sp = rnd(13, 19); out.contact = 'top'; out.name = 'টপ এজ'; }
      else { th = (offL > -0.12 || n > 0 ? 1 : -1) * rnd(150, 176); el = rnd(-6, 14); sp = c.speed * rnd(0.6, 0.8); out.contact = 'edge'; out.name = 'ব্যাটের কানায় লেগেছে'; }
    } else {
      if (sw.vertical) { th = dir * 80 + offL * 32 + n * 40; if (offL < -0.06 && dir < -0.12 && P < 0.62) th -= 62; }
      else if (legSide) th = -(52 + 32 * Math.abs(dir)) + n * 46 + offL * 14;
      else th = 58 + 30 * Math.abs(dir) + n * 50 + offL * 8;
      th += gauss((1 - q) * 22);
      const lf = clamp((P - 0.6) / 0.38, 0, 1) * 0.72 + clamp(sw.loft, 0, 1) * (P > 0.5 ? 0.3 : 0.1);
      el = sw.vertical ? -5 + 40 * lf : legSide ? -6 + 38 * lf + clamp((h - 1.05) * 26, 0, 10) : -8 + 26 * lf;
      el += -n * 12 * (P > 0.5 ? 1 : 0.4) + (q < 0.45 ? rnd(-6, 26) * (0.6 - q) * 2 : 0); el = clamp(el, -12, 72);
      sp = (13 + 17.5 * P + 3.2 * P * clamp((q - 0.8) / 0.2, 0, 1)) * (0.3 + 0.7 * q) + 0.1 * c.speed * q; el += gauss(3 + (1 - q) * 13); if (!sw.vertical && !legSide) sp *= 0.93;
      out.contact = q > 0.82 ? 'perfect' : q > 0.45 ? 'good' : 'weak';
      const a = Math.abs(th), air = el > 14;
      out.name = sw.vertical ? (th < -95 ? 'লেগ গ্ল্যান্স' : a < 14 ? (air ? 'সোজা তুলে মারা' : 'স্ট্রেট ড্রাইভ') : th > 0 ? (th < 34 ? 'অফ ড্রাইভ' : th < 72 ? 'কভার ড্রাইভ' : th < 112 ? 'স্কয়ার ড্রাইভ' : 'লেট কাট') : (th > -34 ? 'অন ড্রাইভ' : 'ফ্লিক'))
        : legSide ? (h > 0.75 ? 'পুল শট' : 'স্লগ সুইপ') : (th > 118 ? 'লেট কাট' : 'কাট শট');
      if (sw.vertical && air && a >= 14 && th > -95) out.name = 'লফটেড ' + out.name;
    }
    while (th > 180) th -= 360; while (th < -180) th += 360;
    out.theta = th; out.elev = el; out.speed = sp;
    const ch = Math.cos(el * DEG) * sp; out.v = [hand * Math.sin(th * DEG) * ch, Math.sin(el * DEG) * sp, -Math.cos(th * DEG) * ch];
    return out;
  }

  /* ---------- ফিল্ডিং ---------- */
  const POS = { // কোণ (সোজা=0, অফ সাইড +), দূরত্ব; deep = বাউন্ডারির কাছে
    slip1: ['স্লিপ', 168, 13.5], slip2: ['দ্বিতীয় স্লিপ', 160, 13.5], slipS: ['স্লিপ', 160, 4.5], gully: ['গালি', 132, 14], bpoint: ['ব্যাকওয়ার্ড পয়েন্ট', 106, 23], point: ['পয়েন্ট', 90, 24], cover: ['কভার', 60, 25], xcover: ['এক্সট্রা কভার', 41, 26],
    midoff: ['মিড অফ', 20, 31], midon: ['মিড অন', -20, 31], midwkt: ['মিড উইকেট', -52, 25], sqleg: ['স্কয়ার লেগ', -86, 24], shfine: ['শর্ট ফাইন লেগ', -140, 22], shthird: ['শর্ট থার্ড', 142, 22], silly: ['শর্ট লেগ', -72, 5],
    third: ['থার্ড ম্যান', 146, 0], dpoint: ['ডিপ পয়েন্ট', 93, 0], sweep: ['সুইপার কভার', 64, 0], longoff: ['লং অফ', 17, 0], longon: ['লং অন', -17, 0], cow: ['ডিপ মিড উইকেট', -46, 0], dsq: ['ডিপ স্কয়ার লেগ', -82, 0], fine: ['ফাইন লেগ', -142, 0],
  };
  const PRESETS = {
    paceAttack: ['আক্রমণাত্মক', 'pp', 'pace', 'slip1 slip2 gully bpoint cover midoff midon midwkt fine'],
    pacePP: ['পাওয়ারপ্লে', 'pp', 'pace', 'slip1 bpoint cover midoff midon midwkt sqleg third fine'],
    pacePP2: ['অফ সাইড বন্ধ', 'pp', 'pace', 'slip1 point cover xcover midoff midon midwkt sweep fine'],
    pacePP3: ['লেগ সাইড বন্ধ', 'pp', 'pace', 'point cover midoff midon midwkt sqleg shthird dsq cow'],
    paceMid: ['ছড়ানো ফিল্ড', 'mid', 'pace', 'bpoint cover midoff midwkt sweep longon dsq third fine'],
    paceMidOff: ['অফ সাইড ভারী', 'mid', 'pace', 'bpoint xcover midon midwkt dpoint sweep longoff third fine'],
    paceMidLeg: ['লেগ সাইড ভারী', 'mid', 'pace', 'point cover midoff midwkt longon cow dsq sweep shthird'],
    paceDeath: ['শেষের ওভার', 'mid', 'pace', 'shthird point xcover shfine longoff longon cow dsq dpoint'],
    paceDeathSt: ['সোজা দিক বন্ধ', 'mid', 'pace', 'shthird cover midwkt shfine longoff longon cow sweep dsq'],
    spinAttack: ['স্পিনে আক্রমণ', 'pp', 'spin', 'slipS silly point cover midoff midon midwkt shfine cow'],
    spinPP: ['স্পিন পাওয়ারপ্লে', 'pp', 'spin', 'slipS bpoint cover midoff midwkt sqleg shfine longon sweep'],
    spinMid: ['স্পিন, ছড়ানো ফিল্ড', 'mid', 'spin', 'shthird point cover midwkt longoff longon cow dsq sweep'],
    spinMidLeg: ['স্পিন, লেগে ভারী', 'mid', 'spin', 'slipS point cover shfine longoff longon cow dsq sweep'],
    spinMidOff: ['স্পিন, অফে ভারী', 'mid', 'spin', 'shthird xcover midon midwkt dpoint sweep longoff longon cow'],
  };
  function place(key, hand) {
    const [name, deg, r] = POS[key]; let R = r; const s = Math.sin(deg * DEG), k = -Math.cos(deg * DEG), oz = -1;
    if (!r) { const b = k * (oz - CENTER_Z), c = (oz - CENTER_Z) ** 2 - (ROPE - 4) ** 2; R = -b + Math.sqrt(b * b - c); }
    return { key, name, deg, x: hand * s * R, z: oz + k * R };
  }
  const outsideRing = f => { const z = clamp(f.z, -PITCH, 0); return Math.hypot(f.x, f.z - z) > RING; };
  function checkField(fs, hand, pp) { // সাদা বলের নিয়ম
    const out = fs.filter(outsideRing).length, leg = fs.filter(f => f.x * hand < 0).length, behind = fs.filter(f => f.x * hand < 0 && f.z > -CREASE).length;
    return { out, leg, behind, ok: fs.length === 9 && out <= (pp ? 2 : 5) && leg <= 5 && behind <= 2 };
  }
  function chooseField(kind, phase, hand, hot, prevKey, level) {
    const pp = phase === 'pp'; let best = null; const list = [];
    for (const k in PRESETS) {
      const [name, ph, kd, s] = PRESETS[k]; if (kd !== kind) continue; if (pp && ph !== 'pp') continue; if (!pp && ph === 'pp') continue;
      const f = s.split(' ').map(q => place(q, hand)); if (!checkField(f, hand, pp).ok) continue;
      let cost = Math.random() * 0.35; // ব্যাটসম্যান কোথায় মারছেন, সেদিকের ফাঁক যত বড়, খরচ তত বেশি
      for (const [i, z] of hot.entries()) { const w = z.w * Math.pow(0.86, hot.length - 1 - i); let g = 180; for (const p of f) { if (z.far && !outsideRing(p)) continue; const d = Math.abs(((p.deg - z.deg + 540) % 360) - 180); g = Math.min(g, d); } cost += w * Math.min(g, 60) / 60; }
      if (phase === 'death' && !/Death|spin/.test(k)) cost += 0.5; if (phase === 'mid' && /Death/.test(k)) cost += 0.35; if (/Attack/.test(k)) cost += hot.length > 5 ? 0.6 : -0.1; if (k === prevKey) cost -= 0.05;
      list.push([cost, k, name, f]);
    }
    list.sort((a, b) => a[0] - b[0]); best = list[0]; return { key: best[1], name: best[2], fielders: best[3] };
  }

  function zoneName(deg) { const a = Math.abs(deg), o = deg > 0; if (a < 11) return 'সোজা'; if (a < 34) return o ? 'মিড অফ' : 'মিড অন'; if (a < 68) return o ? 'কভার' : 'মিড উইকেট'; if (a < 104) return o ? 'পয়েন্ট' : 'স্কয়ার লেগ'; if (a < 160) return o ? 'থার্ড ম্যান' : 'ফাইন লেগ'; return 'উইকেটের পেছন'; }

  /* ---------- মারার পর বল ---------- */
  function flight(p0, v0, tMax) {
    const dt = 1 / 100, K = 0.0062, pts = [[p0.x, p0.y, p0.z]]; let [x, y, z] = pts[0], [vx, vy, vz] = v0, t = 0, bounced = -1, roll = false, cross = null, apex = y;
    while (t < (tMax || 11)) {
      const s = Math.hypot(vx, vy, vz);
      if (!roll) { vx -= K * s * vx * dt; vy -= (G + K * s * vy) * dt; vz -= K * s * vz * dt; }
      else { const a = (1.6 + 0.045 * s) * dt; if (s < a + 0.02) { vx = vz = 0; } else { vx -= vx / s * a; vz -= vz / s * a; } vy = 0; }
      x += vx * dt; y += vy * dt; z += vz * dt; t += dt; if (y > apex) apex = y;
      if (y < 0.036 && !roll) { y = 0.036; if (bounced < 0) bounced = t; const im = -vy; vy = im * 0.44; const f = im > 3 ? 0.76 : 0.9; vx *= f; vz *= f; if (vy < 0.7) { roll = true; vy = 0; } }
      pts.push([x, y, z]);
      if (cross === null && Math.hypot(x, z - CENTER_Z) > ROPE) { cross = t; if (tMax === undefined) { for (let i = 0; i < 130; i++) { if (!roll) { vy -= G * dt; } x += vx * dt * 0.9; y = Math.max(0.036, y + vy * dt); if (y <= 0.036) { vy = Math.abs(vy) * 0.35; vx *= 0.9; vz *= 0.9; } z += vz * dt * 0.9; pts.push([x, y, z]); } break; } }
      if (roll && vx === 0 && vz === 0) break;
    }
    return { dt, pts, bounced, cross, apex, T: (pts.length - 1) * dt };
  }

  function fieldBall(fl, team, level) { // team: [{x,z,role}] — কে, কখন, কীভাবে বল পাবে
    const L = LEVELS[level]; let best = null;
    const lim = fl.cross === null ? fl.pts.length : Math.floor(fl.cross / fl.dt);
    const ready = team.map(f => f.role === 'bowler' ? 0.85 : f.role === 'keeper' ? 0.16 : 0.38);
    const tried = new Set();
    for (let i = 2; i < lim; i++) {
      const [x, y, z] = fl.pts[i], t = i * fl.dt; if (y > 2.55) continue;
      const air = fl.bounced < 0 || t < fl.bounced;
      for (let k = 0; k < team.length; k++) {
        if (tried.has(k)) continue; const f = team[k], d = Math.hypot(x - f.x, z - f.z), stretch = air ? 1.25 : 1.15, run = Math.max(0, d - stretch), need = run < 0.05 ? 0.1 : ready[k] + run / (f.role === 'bowler' ? 4 : 6.7);
        if (t < need) continue;
        const slack = t - need, vNow = i > 2 ? Math.hypot(x - fl.pts[i - 2][0], y - fl.pts[i - 2][1], z - fl.pts[i - 2][2]) / (2 * fl.dt) : 30;
        if (air) {
          if (y < 0.12) continue; tried.add(k);
          let p = L.field; if (t < 0.55) p -= 0.34 * clamp((vNow - 12) / 22, 0, 1) + (f.role === 'keeper' ? 0 : 0.1); if (run > 1.5 && slack < 0.12) p -= 0.25; if (d > 1 && t < 0.8) p -= 0.18; if (f.role === 'bowler') p -= 0.25;
          if (Math.random() < p) return { type: 'caught', t, i, k, at: [x, y, z] };
          return { type: 'dropped', t, i, k, at: [x, y, z] };
        }
        tried.add(k);
        if (t < 0.6 && vNow > 17 && Math.random() < 0.35 * (1.3 - L.field)) continue; // হাত ফসকে গেছে
        if (Math.random() < 0.05 * (1.4 - L.field)) { return { type: 'fumble', t, i, k, at: [x, y, z] }; }
        return { type: 'field', t, i, k, at: [x, y, z] };
      }
    }
    if (fl.cross !== null) return { type: fl.bounced < 0 || fl.bounced > fl.cross ? 'six' : 'four', t: fl.cross, i: lim, k: -1, at: fl.pts[lim] };
    const e = fl.pts[fl.pts.length - 1]; let k = 0, bd = 1e9; team.forEach((f, j) => { const d = Math.hypot(e[0] - f.x, e[2] - f.z); if (d < bd) { bd = d; k = j; } });
    return { type: 'field', t: Math.max(fl.T, 0.4 + bd / 6.7), i: fl.pts.length - 1, k, at: e };
  }
  function runsFor(r) {
    if (r.type === 'four') return 4; if (r.type === 'six') return 6; if (r.type === 'caught') return 0;
    const [x, , z] = r.at, toS = Math.hypot(x, z), toB = Math.hypot(x, z + PITCH), arrive = r.t + (r.type === 'field' ? 0.7 : 2.3) + Math.min(toS, toB) / 26;
    r.arrive = arrive; r.end = toS < toB ? 'striker' : 'bowler';
    let n = 0, need = RUN; while (n < 3 && arrive > need + 0.05 + n * 0.12) { n++; need += RUN; } return n;
  }

  /* বাড়তি এক রানের ঝুঁকি: থ্রো আসার আগে শেষ করা যাবে কি না। effort 0..1 = কত জোরে দৌড়ানো হচ্ছে */
  function extraRun(r, n) { if (r.type === 'four' || r.type === 'six' || r.type === 'caught' || n >= 3) return null; const need = RUN * (n + 1) + 0.12, margin = r.arrive - need; return margin > -0.6 ? { margin, need, chance: clamp((margin + 0.42 + 0.3) / 0.6, 0.05, 0.97) } : null; }

  /* ---------- চ্যালেঞ্জ ---------- */
  const CHALLENGES = [
    { id: 'last6', t: 'শেষ বলে ছক্কা', d: 'এক বল বাকি, দরকার ৬। মাঠের সবাই বাউন্ডারিতে।', overs: 20, start: { balls: 1, need: 6, left: 4, score: 162, only: [0], bat: [41, 24, 3, 2] } },
    { id: 'over14', t: 'শেষ ওভারের থ্রিলার', d: 'ছয় বলে ১৪, হাতে ৩ উইকেট।', overs: 20, start: { balls: 6, need: 14, left: 3, score: 151, only: [0], bat: [28, 19, 2, 1] } },
    { id: 'lastman', t: 'শেষ জুটি', d: '১২ বলে ১৮, হাতে একটাই উইকেট।', overs: 20, start: { balls: 12, need: 18, left: 1, score: 138, only: [3, 0], bat: [6, 9, 0, 0] } },
    { id: 'spin', t: 'স্পিনের ফাঁদ', d: 'দুই স্পিনার, তিন ওভারে ২৬।', overs: 15, start: { balls: 18, need: 26, left: 6, score: 97, only: [4, 2] } },
    { id: 'pace', t: 'গতির ঝড়', d: 'শুধু ফাস্ট বোলার, তিন ওভারে ২৮।', overs: 20, start: { balls: 18, need: 28, left: 5, score: 134, only: [0, 5] } },
    { id: 'pp', t: 'পাওয়ারপ্লে ঝড়', d: 'বৃত্তের বাইরে মাত্র ২ জন। তিন ওভারে ৩৩।', overs: 3, ppAll: true, start: { balls: 18, need: 33, left: 10, score: 0, only: [0, 1] } },
    { id: 'ton', t: 'সেঞ্চুরির হাতছানি', d: '৮৮ রানে ব্যাট করছেন। ১২ বলে ২০ তুলুন, আউট হলেই শেষ।', overs: 20, start: { balls: 12, need: 20, left: 1, score: 156, only: [5, 3], bat: [88, 51, 8, 4] } },
    { id: 'six36', t: 'ছয় বলে ৩০', d: 'প্রায় অসম্ভব। ছয় বলে ৩০ রান।', overs: 20, start: { balls: 6, need: 30, left: 2, score: 145, only: [4], bat: [52, 27, 4, 3] } },
  ];

  /* ---------- ম্যাচ ---------- */
  class Match {
    constructor(o) { // {overs, hand, level, mode:'chase'|'practice'}
      Object.assign(this, o); this.maxBalls = o.overs * 6; this.ppOvers = Math.max(1, Math.round(o.overs * 0.3)); this.quota = Math.max(1, Math.ceil(o.overs / 5));
      this.runs = 0; this.wkts = 0; this.balls = 0; this.extras = 0; this.freeHit = false; this.over = []; this.log = []; this.hot = []; this.done = null; this.fours = 0; this.sixes = 0;
      this.bat = BATTERS.map(n => ({ n, r: 0, b: 0, f: 0, s: 0, out: null })); this.s = 0; this.ns = 1; this.next = 2;
      this.bowl = BOWLERS.map(b => ({ id: b.id, balls: 0, runs: 0, w: 0 })); this.cur = 0; this.last = -1; this.field = null;
      this.target = null; if (o.mode === 'chase') { const rr = LEVELS[o.level].rr + (o.overs <= 5 ? 1.2 : 0); this.oppR = Math.max(8, Math.round(o.overs * rr * rnd(0.86, 1.14))); this.oppW = clamp(Math.round(o.overs * rnd(0.25, 0.5)), 0, 9); this.target = this.oppR + 1; }
      this.cur = 0; this.maxW = o.maxW || 10; this.plan = {}; this.rhythm = 0; this.fire = 0; this.streak = 0; this.bowlRow = {}; if (o.start) this.preset(o.start);
    }
    /* চ্যালেঞ্জ: ম্যাচের মাঝখান থেকে শুরু */
    preset(q) {
      this.only = q.only || null; this.balls = this.maxBalls - q.balls; this.wkts = 10 - q.left; this.target = q.score + q.need; this.runs = q.score; this.oppR = this.target - 1; this.oppW = q.oppW == null ? 6 : q.oppW; this.startBalls = this.balls; this.startW = this.wkts;
      for (let i = 0; i < this.wkts; i++) this.bat[i].out = 'caught'; this.s = this.wkts; this.ns = this.wkts + 1; if (this.wkts > 9) { this.s = 9; this.ns = 10; for (let i = 0; i < 9; i++) this.bat[i].out = 'caught'; } this.next = Math.max(this.s, this.ns) + 1; if (q.left === 1) { for (let i = 0; i < 9; i++) this.bat[i].out = 'caught'; this.bat[9].out = this.bat[10].out = null; this.s = 9; this.ns = 10; this.next = 11; }
      if (q.bat) { this.bat[this.s].r = q.bat[0]; this.bat[this.s].b = q.bat[1]; this.bat[this.s].f = q.bat[2]; this.bat[this.s].s = q.bat[3]; }
      if (this.only) this.cur = this.only[0]; else this.cur = q.cur == null ? 0 : q.cur;
    }
    static load(d) { return Object.assign(Object.create(Match.prototype), d); }
    get overNo() { return Math.floor(this.balls / 6); }
    get phase() { if (this.ppAll) return 'pp'; if (this.overs === 1) return 'death'; if (this.mode === 'practice') return this.overNo % 3 === 0 ? 'pp' : 'mid'; return this.overNo < this.ppOvers ? 'pp' : this.overNo >= this.overs - Math.max(1, Math.round(this.overs * 0.2)) && this.overs > 2 ? 'death' : 'mid'; }
    get oversText() { return this.overNo + '.' + (this.balls % 6); }
    get bowler() { return BOWLERS[this.cur]; }
    setField(force) { const f = chooseField(this.bowler.kind, this.phase, this.hand, this.hot, this.field && this.field.key, this.level); const ch = !this.field || f.key !== this.field.key; if (ch || force) this.field = f; this.field.changed = ch; return ch; }
    nextBowler() {
      this.last = this.cur; const avail = BOWLERS.filter(b => b.id !== this.last && (!this.only || this.only.includes(b.id)) && (this.mode === 'practice' || this.bowl[b.id].balls < this.quota * 6));
      const list = avail.length ? avail : BOWLERS.filter(b => b.id !== this.last), ph = this.phase;
      const sc = b => (ph !== 'mid' ? (b.kind === 'pace' ? 1 : 0.1) : (b.kind === 'spin' ? 1 : 0.45)) + (ph === 'death' && b.id === 0 ? 0.6 : 0) - this.bowl[b.id].balls / 60 + Math.random() * 0.5;
      this.cur = list.map(b => [sc(b), b.id]).sort((a, b) => b[0] - a[0])[0][1]; return this.bowler;
    }
    /* r: {runs, out:null|'bowled'|'caught', wide, noBall, theta, far, fielder} */
    apply(r) {
      const ev = { overEnd: false, wicket: false, end: null, label: '' }, B = this.bat[this.s], w = this.bowl[this.cur], prac = this.mode === 'practice', free = this.freeHit; this.freeHit = false;
      let team = r.runs || 0;
      if (r.wide) { this.freeHit = free; team = 1; this.extras++; w.runs++; ev.label = 'ওয়া'; }
      else {
        if (r.noBall) { team++; this.extras++; w.runs++; this.freeHit = true; }
        const was = B.r; B.b++; B.r += r.runs; for (const m of [50, 100, 150]) if (was < m && B.r >= m) ev.mile = { n: B.n, m, b: B.b }; w.runs += r.runs; if (r.runs === 4) { B.f++; this.fours++; } if (r.runs === 6) { B.s++; this.sixes++; }
        if (!r.noBall) { this.balls++; w.balls++; }
        ev.label = r.noBall ? 'নো' + (r.runs ? '+' + r.runs : '') : String(r.runs);
        if (r.out === 'runout' && !prac) { // রান আউট: ফ্রি হিট বা নো বলেও হয়; বোলারের খাতায় যায় না
          if (r.runs % 2 === 1) [this.s, this.ns] = [this.ns, this.s]; ev.wicket = true; ev.label = r.runs ? r.runs + 'W' : 'W'; this.wkts++;
          const o = r.end === 'bowler' ? this.s : this.ns, stay = r.end === 'bowler' ? this.ns : this.s, nw = this.next < 11 ? this.next++ : o; this.bat[o].out = 'runout'; ev.outIdx = o; if (r.end === 'bowler') { this.s = stay; this.ns = nw; } else { this.ns = stay; this.s = nw; }
        } else if (r.out && !prac && !free && !r.noBall) { ev.outIdx = this.s; ev.wicket = true; ev.label = 'W'; B.out = r.out; this.wkts++; w.w++; if (this.next < 11) { this.s = this.next++; } }
        else if (r.out) ev.saved = prac ? 'practice' : 'free';
        if (r.runs % 2 === 1 && !ev.wicket) [this.s, this.ns] = [this.ns, this.s];
        if (r.theta != null && (r.runs > 0)) { this.hot.push({ deg: r.theta, w: r.runs >= 4 ? 1.4 : 0.35 * r.runs, far: r.runs >= 2 }); if (this.hot.length > 14) this.hot.shift(); }
      }
      if (r.len) { const p = this.plan[r.len] || (this.plan[r.len] = { r: 0, b: 0, w: 0 }); p.b++; p.r += r.runs; if (r.out && r.out !== 'runout') p.w++; }
      const row = this.bowlRow; if (ev.wicket && r.out !== 'runout') row[this.cur] = (row[this.cur] || 0) + 1; else if (!r.wide) row[this.cur] = 0; ev.hat = row[this.cur] || 0;
      const q = r.q || 0; ev.fired = false; if (this.fire > 0 && !r.wide) this.fire--;
      if (ev.wicket) { this.rhythm = 0; this.fire = 0; this.streak = 0; } else if (!r.wide) { this.rhythm += r.runs === 6 ? 30 : r.runs === 4 ? 24 : r.miss ? -14 : (q > 0.82 ? 16 : q > 0.45 ? 9 : 2) + r.runs * 3 - (r.runs ? 0 : 5); this.rhythm = clamp(this.rhythm, 0, 100); this.streak = r.runs >= 4 ? this.streak + 1 : 0; if (this.rhythm >= 100 && !this.fire) { this.fire = 6; this.rhythm = 0; ev.fired = true; } } // ছন্দ ভরলে ছয় বলের জন্য আগুনে ফর্ম
      this.runs += team; ev.team = team; this.over.push(ev.label); this.log.push({ label: ev.label, theta: r.theta, runs: r.runs, dist: r.dist, out: ev.wicket, over: this.overNo });
      const legal = !r.wide && !r.noBall;
      if (this.target && this.runs >= this.target) ev.end = 'won';
      else if (this.wkts >= this.maxW) ev.end = this.target && this.runs === this.target - 1 ? 'tie' : 'allout';
      else if (!prac && this.balls >= this.maxBalls) ev.end = this.target ? (this.runs === this.target - 1 ? 'tie' : 'lost') : 'closed';
      if (legal && this.balls % 6 === 0) { ev.overEnd = true; [this.s, this.ns] = [this.ns, this.s]; ev.overRuns = this.over; }
      this.done = ev.end; return ev;
    }
    endOver() { this.over = []; this.nextBowler(); return this.setField(); }
    get need() { return this.target ? Math.max(0, this.target - this.runs) : null; }
    get ballsLeft() { return this.maxBalls - this.balls; }
    get wktsLeft() { return this.maxW - this.wkts; }
  }

  const API = { G, PITCH, CREASE, CONTACT_Z, CENTER_Z, ROPE, RING, RUN, LEVELS, BOWLERS, BATTERS, POS, PRESETS, bowl, buildDelivery, isWide, resolveShot, place, checkField, outsideRing, chooseField, zoneName, flight, fieldBall, runsFor, extraRun, CHALLENGES, Match, clamp, rnd, gauss, pick, lengthName, lineName };
  root.Cricket = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof self !== 'undefined' ? self : globalThis);
