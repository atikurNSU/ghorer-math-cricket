/* খেলার ধারা: মেনু, ক্যামেরা চেনানো, বল-বাই-বল খেলা, স্কোরবোর্ড আর ফিল্ডিং ম্যাপ */
{
  const $ = i => document.getElementById(i), C = Cricket, { clamp } = C, LV = C.LEVELS, lerp = (a, b, u) => a + (b - a) * u;
  const BALL_NAMES = { four: 'চার!', six: 'ছক্কা!' };
  const S = Object.assign({ mode: 'chase', overs: 5, level: 'easy', hand: 1, offset: 0, autoOff: true, showBat: true, sound: true, voice: 0, chal: 'over14' }, (() => { try { return JSON.parse(localStorage.getItem('ghorermath') || '{}'); } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem('ghorermath', JSON.stringify(S)); } catch (e) { } };
  const REC = Object.assign({ stars: {}, best: {}, six: 0, streak: 0 }, (() => { try { return JSON.parse(localStorage.getItem('gm-rec') || '{}'); } catch (e) { return {}; } })()); const saveRec = () => { try { localStorage.setItem('gm-rec', JSON.stringify(REC)); } catch (e) { } };
  const saved = { get() { try { const d = JSON.parse(localStorage.getItem('gm-match') || 'null'); return d && d.M && !d.M.done ? d : null; } catch (e) { return null; } }, put() { try { localStorage.setItem('gm-match', JSON.stringify({ v: 2, input, cfg, M })); } catch (e) { } }, clear() { try { localStorage.removeItem('gm-match'); } catch (e) { } } };
  const snd = new Sound(), talk = new Talk(); snd.on = S.sound; talk.voice = !!S.voice; let cfg = null, told = {}, contNext = false, camTok = 0, mapT = 0;
  const OUT = { bowled: 'বোল্ড', caught: 'ক্যাচ', runout: 'রান আউট' };
  let W3 = null, tr = null, M = null, input = 'touch', st = 'menu', t0 = 0, paused = false, D = null, B = null, tAuto = 0, bias = [], stance = null, gest = null, tBat = null, setupStep = null, mapBig = 0, helpFrom = null, seenT = 0, slowF = 0, lastNow = performance.now();

  /* ---------- ছোট সাহায্যকারী ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let sayT = 0; const say = (s, ms) => { const e = $('say'); if (!s) { e.classList.add('hide'); return; } e.textContent = s; e.classList.remove('hide'); clearTimeout(sayT); if (ms) sayT = setTimeout(() => e.classList.add('hide'), ms); };
  const big = (s, cls) => { const e = $('big'); e.className = ''; e.textContent = s; void e.offsetWidth; e.className = 'pop ' + (cls || ''); };
  const show = (id, on) => { $(id).hidden = !on; };
  const go = s => { st = s; t0 = 0; };

  /* ---------- মেনু ---------- */
  function syncMenu() { document.querySelectorAll('.seg').forEach(g => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(S[g.dataset.k]) === b.dataset.v))); $('rOv').style.display = S.mode === 'chase' ? '' : 'none'; $('rCh').hidden = S.mode !== 'challenge'; $('menu').classList.toggle('ch', S.mode === 'challenge'); drawCh(); $('off').value = S.offset; $('offV').textContent = bn(S.offset > 0 ? '+' + S.offset : S.offset) + ' মি.সে.'; $('autoOff').checked = S.autoOff; $('showBat').checked = S.showBat; $('sndW').style.opacity = S.sound ? 1 : 0.15; if (W3) W3.batOn = S.showBat; }
  document.querySelectorAll('.seg').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = g.dataset.k; S[k] = k === 'overs' || k === 'hand' || k === 'voice' ? +b.dataset.v : b.dataset.v; if (k === 'voice') { talk.voice = !!S.voice; if (S.voice) talk.prime().then(() => talk.say('ধারাভাষ্যে স্বাগতম।')); else talk.stop(); } save(); syncMenu(); }));
  /* চ্যালেঞ্জ আর রেকর্ড */
  const star = n => `<svg viewBox="0 0 60 20" aria-hidden="true">${[0, 1, 2].map(i => `<path transform="translate(${i * 20} 0)" d="M10 1.5l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.9 4.700 17.9l1.200-6L1.400 7.800l6-.7z" fill="${i < n ? '#e8a31c' : 'none'}" stroke="${i < n ? '#e8a31c' : '#7f9a8c'}" stroke-width="1.4"/>`).join('')}</svg>`;
  function drawCh() {
    if (!C.CHALLENGES.some(c => c.id === S.chal)) S.chal = C.CHALLENGES[0].id; $('chs').innerHTML = C.CHALLENGES.map(c => `<button data-c="${c.id}" aria-pressed="${c.id === S.chal}" aria-label="${c.t}, ${bn(REC.stars[c.id] || 0)} তারা">${c.t}${star(REC.stars[c.id] || 0)}</button>`).join(''); const c = C.CHALLENGES.find(q => q.id === S.chal), n = { easy: 1, medium: 2, hard: 3 }[S.level]; $('chD').textContent = `${c.d} ${LV[S.level].name} বোলিংয়ে জিতলে ${bn(n)} তারা।`;
    const L = []; const b = Object.keys(REC.best).map(Number).sort((a, b) => b - a)[0]; if (b) L.push(`${bn(b)} ওভারে সেরা ${bn(REC.best[b])} রান`); if (REC.six) L.push(`সবচেয়ে লম্বা ছক্কা ${bn(REC.six)} মিটার`); const st = Object.values(REC.stars).reduce((a, q) => a + q, 0); if (st) L.push(`চ্যালেঞ্জে ${bn(st)}/${bn(C.CHALLENGES.length * 3)} তারা`); $('rec').hidden = !L.length; $('rec').textContent = 'আপনার রেকর্ড: ' + L.join(', ');
    const d = saved.get(); $('cont').hidden = !d; if (d) { const m = C.Match.load(d.M); $('contT').textContent = `অসমাপ্ত খেলা: ${bn(m.runs + '/' + m.wkts)}, ${bn(m.ballsLeft)} বলে ${bn(m.need)} চাই`; }
  }
  $('chs').onclick = e => { const b = e.target.closest('button'); if (b) { S.chal = b.dataset.c; save(); syncMenu(); } };
  $('contB').onclick = () => { const d = saved.get(); if (!d) return syncMenu(); contNext = true; if (d.input === 'cam') startCam(); else { snd.init(); input = 'touch'; begin(); } };

  const SHOTS = [
    ['ড্রাইভ', 'উপর থেকে নিচে, সোজা সামনে। হালকা ডানে বা বাঁয়ে টানলে বলও সেদিকে।', 'M100 26 C96 70 98 104 100 128', 'M100 128 C102 112 104 96 108 78'],
    ['পুল', 'লেগ সাইডের দিকে আড়াআড়ি। শর্ট বলে সবচেয়ে ভালো।', 'M150 62 C126 82 92 88 52 76', ''],
    ['কাট', 'অফ সাইডের দিকে আড়াআড়ি। বল বাইরে থাকলে মারুন।', 'M70 40 C96 64 124 80 156 84', ''],
    ['ডিফেন্স বা ছাড়া', 'স্টিক নিচে ধরে রাখলে ডিফেন্স, উপরে তুলে রাখলে বল ছেড়ে দেওয়া।', '', ''],
  ];
  function drawHow() {
    const f = S.hand; $('how').innerHTML = SHOTS.map(([n, d, p, q], i) => `<figure><svg viewBox="0 0 200 140" role="img" aria-label="${n}"><g transform="${f < 0 ? 'translate(200 0) scale(-1 1)' : ''}"><circle cx="100" cy="34" r="13" fill="#b9cbbd"/><path d="M74 96 Q76 54 100 52 Q124 54 126 96 V140 H74Z" fill="#1f5a46"/><path d="M80 66 Q74 92 97 96 M120 66 Q126 92 103 96" fill="none" stroke="#b9cbbd" stroke-width="9" stroke-linecap="round"/>${i < 3 ? `<path d="${p}" fill="none" stroke="#e5352c" stroke-width="6" stroke-linecap="round" marker-end="url(#ar)"/>${q ? `<path d="${q}" fill="none" stroke="#e5352c" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"/>` : ''}` : `<path d="M100 96 V136" stroke="#ffcf6b" stroke-width="7" stroke-linecap="round"/><path d="M108 88 L130 26" stroke="#ffcf6b" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round"/>`}</g><defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e5352c"/></marker></defs></svg><figcaption><b>${n}</b>${d}</figcaption></figure>`).join('');
  }
  $('bHelp').onclick = () => { helpFrom = 'menu'; drawHow(); show('help', true); }; $('pHelp').onclick = () => { helpFrom = 'pause'; drawHow(); show('pause', false); show('help', true); }; $('helpX').onclick = () => { show('help', false); if (helpFrom === 'pause') show('pause', true); };

  $('goTouch').onclick = () => { contNext = false; snd.init(); input = 'touch'; begin(); };
  $('goCam').onclick = () => { contNext = false; startCam(); }; $('setTouch').onclick = () => { camTok++; if (tr) tr.stop(); stopSetup(); snd.init(); input = 'touch'; begin(); }; $('setBack').onclick = () => { camTok++; stopSetup(); toMenu(); };

  /* ---------- ক্যামেরা চেনানো ---------- */
  const setMsg = (t, p) => { $('setT').textContent = t; if (p != null) $('setBar').firstElementChild.style.width = Math.round(p * 100) + '%'; };
  function camFail(e) {
    const n = e && e.name; let m = 'ক্যামেরা চালু করা গেল না। অন্য কোনো অ্যাপ ক্যামেরা ব্যবহার করছে কি না দেখুন।';
    if (n === 'NotAllowedError' || n === 'SecurityError') m = 'ক্যামেরার অনুমতি পাওয়া যায়নি। এইমাত্র অনুমতি দিয়ে থাকলে মেনু থেকে আবার চেষ্টা করুন। মোবাইল অ্যাপে ক্যামেরা চলে না, তখন ব্রাউজারে claude.ai খুলে খেলুন।';
    else if (n === 'NotFoundError' || n === 'OverconstrainedError') m = 'এই ডিভাইসে কোনো ক্যামেরা পাওয়া যায়নি।'; else if (e && e.track) m = 'শরীর চেনার অংশটা এই ব্রাউজারে চালু হলো না। Chrome বা Edge-এর নতুন ভার্সনে চেষ্টা করুন।';
    setMsg(m, 0); show('setTouch', true); show('setSkip', false); setupStep = null; if (tr) tr.stop();
  }
  async function startCam() {
    const tok = ++camTok, gone = () => tok !== camTok; snd.init(); input = 'cam'; show('menu', false); show('setup', true); show('setTouch', false); show('setSkip', false); setMsg('ক্যামেরা চালু হচ্ছে। ব্রাউজার জিজ্ঞেস করলে অনুমতি দিন।', 0.03); go('setup');
    try { sessionStorage.setItem('gm-cam', Date.now()); } catch (e) { }
    if (!tr) { tr = new Tracker($('vid'), $('cam')); tr.onRestart = () => { if (setupStep) calibrate(); else if (tr.model) tr.worker.postMessage({ type: 'model', model: tr.model }); }; } window.__tr = tr;
    try { if (!navigator.mediaDevices) throw Object.assign(new Error('none'), { name: 'NotAllowedError' }); await tr.start(); } catch (e) { if (gone()) return; return camFail(e); }
    if (gone()) { if (st === 'menu' || input !== 'cam') tr.stop(); return; } tr.onLost = () => { if (input === 'cam' && M && !paused) { pause(); $('pauseT').textContent = 'ক্যামেরা বন্ধ হয়ে গেছে'; } else if (setupStep) camFail({ name: 'lost' }); };
    try { sessionStorage.removeItem('gm-cam'); } catch (e) { }
    $('setC').height = Math.round(640 * $('vid').videoHeight / $('vid').videoWidth) || 480; $('setC').style.aspectRatio = '640/' + $('setC').height; tr.c = $('setC'); tr.x = tr.c.getContext('2d'); const pv = setInterval(() => { if (tr.ready || st !== 'setup') clearInterval(pv); else tr.draw(); }, 40);
    try { await tr.load((n, tot, a, b) => setMsg('শরীর চেনার অংশ নামছে (' + bn((n / 1048576).toFixed(1)) + ' MB)', lerp(a, b, tot ? n / tot : Math.min(0.95, n / 9.5e6)))); } catch (e) { console.warn(e); if (gone()) return; return camFail({ track: 1 }); }
    if (gone() || st !== 'setup') return; tr.cb = onPose; calibrate();
  }
  function calibrate() { setupStep = { k: 'see', p: 0 }; tr.worker.postMessage({ type: 'reset' }); tr.sw.peaks = []; tr.sw.ref = 7; show('setSkip', false); tr.c = $('setC'); tr.x = tr.c.getContext('2d'); }
  function stopSetup() { setupStep = null; show('setup', false); }
  function onPose(m, s) {
    const z = setupStep; if (!z) return; const now = performance.now(), dt = Math.min(0.2, (now - (z.t || now)) / 1000); z.t = now;
    if (z.k === 'see') {
      const v = i => m.ok ? m.pts[i * 3 + 2] : 0, sh = m.ok && Math.min(1, m.H / m.ppm); let msg = 'ক্যামেরার সামনে দাঁড়ান। মাথা থেকে কোমর আর দুই হাত দেখা যাক।', ok = m.seen && v(0) > 0.4;
      if (ok && m.H / m.ppm < 0.95) { msg = 'একটু পেছনে যান, স্টিক ঘোরানোর জায়গা দরকার।'; ok = false; } else if (ok && m.H / m.ppm > 3.6) { msg = 'একটু কাছে আসুন।'; ok = false; } else if (ok) msg = 'দেখা যাচ্ছে। এভাবেই থাকুন।';
      z.p = clamp(z.p + (ok ? dt / 1.1 : -dt), 0, 1); setMsg(msg, z.p); if (z.p >= 1) { snd.ok(); setupStep = { k: 'raise', p: 0, t: now }; show('setSkip', true); tr.learn(true); }
    } else if (z.k === 'raise') {
      const up = s && s.a !== null && Math.sin(s.a) > 0.8 && s.c > 0.35; z.p = clamp(z.p + (up ? dt / 1.3 : -dt * 0.6), 0, 1); setMsg(up ? 'স্টিক চিনছি, ধরে রাখুন' : 'স্টিকটা দুই হাতে ধরে সোজা উপরে তুলুন', z.p);
      if (z.p >= 1) { tr.onLearn = () => { }; tr.learn(false); snd.ok(); setupStep = { k: 'swing', p: 0, t: now, n: 0, from: now + 900 }; }
    } else if (z.k === 'swing') {
      setMsg('এবার ব্যাটের মতো দুইবার জোরে ঘোরান (' + bn(z.n) + '/২)', z.n / 2);
      if (now > z.from) { const w = tr.sw.find(m.ts - 700, m.ts); if (w && w.settled && w.peak > 3.2 && w.t * 1000 > (z.last || 0) + 450) { z.last = w.t * 1000; z.from = now + 350; z.n++; tr.sw.learnPeak(w.peak * (0.55 + 0.45 * clamp(w.gpeak / 2.6, 0, 1.2))); snd.bat(1); if (z.n >= 2) { snd.ok(); finishSetup(); } } }
    }
  }
  function finishSetup() { const resume = M && !M.done; stopSetup(); tr.c = $('cam'); tr.x = tr.c.getContext('2d'); if (resume) { show('hud', true); paused = false; go('setfield'); } else begin(); }
  $('setSkip').onclick = () => { const z = setupStep; if (!z) return; if (z.k === 'raise') { tr.learn(false); setupStep = { k: 'swing', p: 0, n: 0, from: performance.now() + 600 }; } else finishSetup(); };

  /* ---------- ইনিংস ---------- */
  const tod = () => { const h = new Date().getHours(); return h >= 6 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'dusk' : 'night'; };
  function begin(q) {
    show('menu', false); show('setup', false); show('sheet', false); show('pause', false); show('hud', true); show('camBox', input === 'cam'); $('acts').hidden = true; talk.voice = !!S.voice; if (S.voice) talk.prime(); let open = '';
    const d = contNext ? saved.get() : null; contNext = false;
    if (d) { cfg = d.cfg; M = C.Match.load(d.M); open = `আবার শুরু: ${bn(M.ballsLeft)} বলে ${bn(M.need)} রান চাই।`; }
    else if (q && q.superOver) { cfg = { mode: 'super', hand: q.hand, level: q.level }; M = new C.Match({ overs: 1, hand: q.hand, level: q.level, mode: 'chase', maxW: 2 }); M.oppR = Math.round(C.rnd(7, 15)); M.oppW = Math.random() < 0.5 ? 1 : 0; M.target = M.oppR + 1; open = `সুপার ওভার! মেঘনা করেছে ${bn(M.oppR)}। ছয় বলে ${bn(M.target)} চাই, হাতে ২ উইকেট।`; }
    else if (S.mode === 'challenge') { const c = C.CHALLENGES.find(x => x.id === S.chal); cfg = { mode: 'challenge', id: c.id, hand: S.hand, level: S.level }; M = new C.Match({ overs: c.overs, hand: S.hand, level: S.level, mode: 'challenge', ppAll: c.ppAll, start: c.start }); open = c.t + ': ' + c.d; }
    else { const prac = S.mode === 'practice'; cfg = { mode: S.mode, hand: S.hand, level: S.level }; M = new C.Match({ overs: prac ? 9999 : S.overs, hand: S.hand, level: S.level, mode: S.mode, maxW: prac ? 10 : { 2: 3, 5: 5, 10: 8 }[S.overs] || 10 }); if (prac) M.maxBalls = 1e9; open = prac ? 'নেট প্র্যাকটিস: আউট নেই, যত খুশি খেলুন' : `মেঘনা একাদশ করেছে ${bn(M.oppR)}/${bn(M.oppW)}। জিততে ${bn(M.maxBalls)} বলে ${bn(M.target)} রান চাই, হাতে ${bn(M.maxW)} উইকেট।`; }
    S.hand = M.hand; S.level = M.level; window.__M = M; if (!d) M.setField(true); W3.menu = false; W3.setTime(tod()); W3.marks.forEach(m => m.visible = false); W3.resetStumps(); W3.placeField(M.field.fielders, S.hand, M.bowler.kind === 'spin', true); W3.startRunup(M.bowler); W3.bw.g.position.z -= 1; W3.um.mode = 'stand'; W3.setLed('ads'); W3.setFire(M.fire > 0); stance = null; bias = []; tAuto = 0; paused = false; told = {}; B = null; tBat = null;
    hud(); card(null); flashMap(3.4); go('intro'); W3.eye('field'); snd.cheer(0.5, 1.6); say(open, 4200); talk.say(open);
  }
  function toMenu() { st = 'menu'; M = null; B = null; paused = false; camTok++; talk.stop(); show('runB', false); syncMenu(); show('hud', false); show('pause', false); show('sheet', false); show('setup', false); show('menu', true); $('acts').hidden = false; if (tr) tr.stop(); if (W3) { W3.menu = true; W3.setBall(null, false); W3.mk.visible = false; W3.eye('menu'); W3.setLed('ads'); W3.exT = 0.12; W3.setFire(false); W3.setTime(tod()); menuScreen(); } }
  const menuScreen = () => W3.screen({ title: 'পদ্মা একাদশ', right: 'মেঘনা একাদশ', score: 'ঘরের মাঠ', sub: { day: 'দিনের খেলা', dusk: 'সন্ধ্যার খেলা', night: 'রাতের খেলা' }[W3.tod] });

  /* ---------- HUD ---------- */
  function hud() {
    const b = M.bat[M.s], n = M.bat[M.ns], w = M.bowl[M.cur], prac = M.mode === 'practice';
    $('sRuns').textContent = prac ? bn(M.runs) : bn(M.runs + '/' + M.wkts); $('sOvers').innerHTML = prac ? bn(M.balls) + ' বল' : `${bn(M.oversText)} ওভার<span class="rr"><br>রান রেট ${bn((M.balls ? M.runs / M.balls * 6 : 0).toFixed(1))}</span>`;
    $('sNeed').textContent = M.target ? (M.need ? `${bn(M.ballsLeft)} বলে ${bn(M.need)} রান চাই` : 'জয়!') : 'নেট প্র্যাকটিস';
    $('sBat').innerHTML = `<span class="on"><b>${esc(b.n)}</b></span><span><b>${bn(b.r)}</b> (${bn(b.b)})</span><span class="off" style="padding-left:15px">${esc(n.n)}</span><span class="off">${bn(n.r)} (${bn(n.b)})</span><span class="bw">${esc(M.bowler.name)}, ${esc(M.bowler.style)}</span><span class="bw">${bn(w.w)}-${bn(w.runs)}</span>`;
    $('over').innerHTML = M.over.slice(-9).map(l => `<i class="${l === '4' ? 'b4' : l === '6' ? 'b6' : l === 'W' ? 'w' : /ও|নো/.test(l) ? 'x' : /W/.test(l) ? 'w' : ''}">${l === 'W' ? 'আউট' : /W/.test(l) ? bn(l.replace('W', '')) + '+আউট' : l === 'ওয়া' ? 'ওয়াইড' : l === '0' ? '•' : bn(l)}</i>`).join('');
    $('mapT').textContent = M.field.name; $('mapP').textContent = M.phase === 'pp' ? 'বৃত্তের বাইরে সর্বোচ্চ ২' : 'বৃত্তের বাইরে সর্বোচ্চ ৫'; if (prac) $('mapP').textContent = ''; const hot = M.fire > 0; $('rh').className = $('score').classList.toggle('hot', hot) ? 'hot' : ''; $('rhT').textContent = hot ? `আগুন! ${bn(M.fire)} বল` : 'ছন্দ'; $('rhB').style.width = (hot ? M.fire / 6 * 100 : M.rhythm) + '%';
    W3.screen({ title: 'পদ্মা একাদশ', right: prac ? 'নেট' : bn(M.oversText) + ' ওভার', score: prac ? bn(M.runs) : bn(M.runs + '/' + M.wkts), sub: M.target ? (M.need ? `${bn(M.ballsLeft)} বলে ${bn(M.need)} চাই` : 'জয়!') : M.bowler.name + ' বল করছে' });
  }
  function card(o) { const e = $('card'); if (!o) { e.classList.add('hide'); return; } $('cT').textContent = o.t; $('cD').innerHTML = o.d; $('cW').hidden = o.n == null; if (o.n != null) { $('tm').style.left = 50 + clamp(o.n, -1, 1) * 48 + '%'; $('tTxt').textContent = o.tt || ''; } e.classList.remove('hide'); }
  function flashMap(s) { mapBig = s; $('mapBox').classList.add('big'); }
  $('mapBox').onclick = () => { if ($('mapBox').classList.contains('big')) { mapBig = 0; $('mapBox').classList.remove('big'); } else flashMap(8); };
  function drawMap() {
    const c = $('map'), cw = c.clientWidth, dpr = Math.min(2, devicePixelRatio || 1), n = Math.round(cw * dpr); if (!cw) return; if (c.width !== n) { c.width = c.height = n; } const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); const k = cw / 2 / (C.ROPE + 3.5), X = v => cw / 2 + v * k, Z = z => cw / 2 + (z - C.CENTER_Z) * k;
    x.clearRect(0, 0, cw, cw); x.fillStyle = '#2f7d32'; x.beginPath(); x.arc(cw / 2, cw / 2, C.ROPE * k, 0, 7); x.fill(); x.strokeStyle = '#f6f4ea'; x.lineWidth = 2; x.stroke();
    const r = C.RING * k; x.fillStyle = 'rgba(255,255,255,.09)'; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.2; x.setLineDash([4, 4]); x.beginPath(); x.arc(cw / 2, Z(0), r, 0, Math.PI); x.lineTo(X(0) - r, Z(-C.PITCH)); x.arc(cw / 2, Z(-C.PITCH), r, Math.PI, 2 * Math.PI); x.closePath(); x.fill(); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#dcc392'; x.fillRect(X(-1.7), Z(-C.PITCH - 0.6), 3.4 * k, (C.PITCH + 1.2) * k); x.fillStyle = '#e5352c'; x.fillRect(X(-1.7), Z(-0.4), 3.4 * k, Math.max(2, 1.2 * k));
    if (B && B.fl) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); const e = Math.min(B.fl.pts.length - 1, Math.floor(B.t / B.fl.dt), B.fr.i); for (let i = 0; i <= e; i += 5) { const p = B.fl.pts[i]; x[i ? 'lineTo' : 'moveTo'](X(p[0]), Z(p[2])); } x.stroke(); }
    const names = cw > 290, dot = (px, pz, col, nm) => { const a = X(px), b = Z(pz); x.fillStyle = 'rgba(8,30,20,.5)'; x.beginPath(); x.arc(a, b + 1.5, cw / 48 + 1, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(a, b, cw / 52 + 0.8, 0, 7); x.fill(); if (names && nm) { x.font = `600 ${cw > 330 ? 14 : 12}px "Anek Bangla",sans-serif`; const w = x.measureText(nm).width, up = b > cw * 0.9 || (nm === 'দ্বিতীয় স্লিপ') ? -1 : 1, tx = clamp(a, w / 2 + 3, cw - w / 2 - 3), ty = b + up * (cw / 52 + 10) + 3; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = 'rgba(12,52,28,.85)'; x.strokeText(nm, tx, ty); x.fillStyle = '#fff'; x.fillText(nm, tx, ty); } };
    if (W3 && M) { for (const p of W3.f) dot(p.g.position.x, p.g.position.z, '#ffcf6b', p.spot && !(names && cw < 330 && /স্লিপ|গালি/.test(p.spot.name)) ? p.spot.name : ''); dot(W3.kp.g.position.x, W3.kp.g.position.z, '#ffcf6b'); dot(W3.bw.g.position.x, W3.bw.g.position.z, '#ff8f3a'); }
    if (B && B.pos) { x.fillStyle = '#fff'; x.beginPath(); x.arc(X(B.pos.x), Z(B.pos.z), 3.4, 0, 7); x.fill(); }
  }

  /* ---------- হাতের ইনপুট ---------- */
  const gl = $('gl');
  gl.addEventListener('pointerdown', e => { if (input !== 'touch' || st === 'menu') return; gest = { x: e.clientX, y: e.clientY, t: performance.now(), pts: [[e.clientX, e.clientY, performance.now()]] }; });
  addEventListener('pointermove', e => { if (!gest) return; const n = performance.now(); gest.pts.push([e.clientX, e.clientY, n]); const dx = e.clientX - gest.x, dy = e.clientY - gest.y, d = Math.hypot(dx, dy); if (d > 46 && !gest.hit) gest.hit = n; if (gest.hit && n - gest.hit > 45) fireGest(); });
  addEventListener('pointercancel', () => { gest = null; });
  addEventListener('pointerup', () => { if (gest) fireGest(true); });
  function fireGest(up) { const g = gest; gest = null; if (!M || paused) return; const l = g.pts[g.pts.length - 1], dx = l[0] - g.x, dy = l[1] - g.y, d = Math.hypot(dx, dy); if (d < 22) { if (up) tSwing({ block: true, t: g.t }); return; } const dt = Math.max(16, l[2] - g.t), v = d / dt / Math.min(innerWidth, 900) * 1000, hz = Math.abs(dx) > Math.abs(dy) * 1.35; tSwing({ t: g.hit || l[2], vertical: !hz, dirX: hz ? Math.sign(dx) * clamp(0.7 + Math.abs(dx) / d * 0.25, 0.7, 1) : clamp(dx / d * 1.05, -0.75, 0.75), power: clamp(0.3 + v * 0.42, 0.3, 1.1) }); }
  function tSwing(o) { if (o.block) tBat = { mode: 'block', t: o.t, at: performance.now() }; else tBat = { mode: 'swing', t: o.t, at: performance.now(), vertical: o.vertical, dirX: o.dirX, power: o.power, loft: o.power > 0.7 ? 0.8 : 0.25, used: false }; }
  addEventListener('keydown', e => { if (!M || e.repeat) { return; } if (st === 'sheet' || st === 'setup') return; if (e.key === 'Escape' || e.key === 'p') { paused ? resume() : pause(); return; } if (paused) return; if ((e.key === ' ' || e.key === 'r') && B && B.offer) { e.preventDefault(); callRun(1); return; } if (input !== 'touch') return; const P = e.shiftKey ? 1.02 : 0.6, n = performance.now(); if (e.key === 'ArrowUp') tSwing({ t: n, vertical: true, dirX: 0, power: P }); else if (e.key === 'ArrowLeft') tSwing({ t: n, vertical: false, dirX: -0.9, power: P }); else if (e.key === 'ArrowRight') tSwing({ t: n, vertical: false, dirX: 0.9, power: P }); else if (e.key === 'ArrowDown') tSwing({ block: true, t: n }); else return; e.preventDefault(); });

  const offMs = () => S.offset + (S.autoOff ? tAuto : 0);
  /* বল ব্যাটের কাছে পৌঁছানোর মুহূর্ত T: এর আশেপাশে কী সুইং হলো */
  function readBat(T, now) {
    const win = LV[S.level].win * 1000;
    if (input === 'touch') {
      const s = tBat; if (s && s.mode === 'swing' && !s.used && Math.abs(s.t - T) < win + 260 && now >= T) { s.used = true; return { mode: 'swing', dt: (s.t - T) / 1000, power: s.power, dirX: s.dirX, vertical: s.vertical, loft: s.loft, raw: s }; }
      if (s && s.mode === 'block' && now >= T && now - s.t < 900) return { mode: 'block', dt: 0 }; return now > T + win ? { mode: 'none', dt: 0 } : null;
    }
    const lat = clamp(tr.lat, 40, 260), wait = win + lat + 50; if (now < T + 25) return null;
    const w = tr.sw.find(T - 480, now, T + offMs()), h = tr.sw.hold(now), seen = tr.sw.lastSeen; let r = null;
    if (w) { const dt = w.t * 1000 - T - offMs(); r = { mode: 'swing', dt: dt / 1000, power: tr.sw.power(w), dirX: w.dirX, vertical: w.vertical, loft: w.loft, w, reach: null }; if (stance) r.reach = clamp((w.gx - stance.x) - (D.contact.x - 0.1 * S.hand) * 0.5, -0.8, 0.8); }
    const moving = r && !w.settled;
    const held = !w || (seen - w.t * 1000 > 170 && w.vEnd < 1.7); // ব্যাট নামিয়ে স্থির ধরে রাখা হয়েছে কি না
    if (r && w.soft && ((h.state === 'down' && held) || now > T + wait)) return { mode: 'block', dt: 0, w };
    if (r && r.dt < -0.05 && now < T + 75) return null; // আগেভাগের নড়াচড়া দেখে তাড়াহুড়ো করে সিদ্ধান্ত নয়
    if (r && !w.soft && w.settled && Math.abs(r.dt * 1000) < win) return r;
    if (!moving && held && h.state === 'down' && seen > T + 40) return { mode: 'block', dt: 0 };
    if (now > T + wait + (moving ? 90 : 0)) { if (r && !w.soft && Math.abs(r.dt * 1000) < win + 230) return r; return h.state === 'down' ? { mode: 'block', dt: 0 } : { mode: 'none', dt: 0 }; }
    if (!w && seen > T + win * 0.75) return { mode: 'none', dt: 0 };
    return null;
  }
  function moveBat(dt) {
    const s = S.hand, k = 1 - Math.exp(-dt * 26);
    if (input === 'cam' && tr && tr.on) {
      const b = tr.gripAt(); if (!b || performance.now() - tr.seenAt > 700) { W3.setBat(0.5 * s, 0.9, 1.45, 0.1, 0.1, false); return; } if (!stance) stance = { x: b.gx, y: b.gy };
      if (st === 'ready' || st === 'runup') { const q = 1 - Math.exp(-dt * 1.2); stance.x += (b.gx - stance.x) * q; stance.y += (b.gy - stance.y) * q; }
      const L = tr.model ? tr.model.len : 0.7, dep = b.len ? Math.sqrt(Math.max(0, 1 - Math.min(1, b.len / Math.max(0.4, L)) ** 2)) : 0.3, a = b.a === null ? Math.atan2(W3.batS.d.y, W3.batS.d.x) : b.a; W3.setBat(clamp(0.3 * s + (b.gx - stance.x), -0.9, 0.9), clamp(0.98 + (b.gy - stance.y), 0.55, 1.6), a, dep * 0.9, k, st === 'flight' || st === 'play'); return;
    }
    const now = performance.now(), q = tBat ? (now - tBat.at) / 1000 : 9; let a = 1.35 + (s < 0 ? 0.44 : 0), x = 0.5 * s, y = 0.96, d = 0.1;
    if (tBat && tBat.mode === 'block' && q < 0.7) { a = -1.57; x = 0.06 * s; y = 1.0; d = 0.2; }
    else if (tBat && tBat.mode === 'swing' && q < 0.75) { const u = Math.min(1, q / 0.24), e = tBat.dirX; if (tBat.vertical) { const g = u < 0.4 ? u / 0.4 : 1; a = u < 0.4 ? lerp(1.4, -1.57, g) : lerp(-1.57 + e * 0.5, 1.2 - e * 0.9, (u - 0.4) / 0.6); if (u >= 0.4) a = -1.57 + (e >= 0 ? 1 : -1) * lerp(0, 2.6, (u - 0.4) / 0.6); d = 0.55; x = lerp(0.3 * s, e * 0.35, u); y = u < 0.4 ? lerp(1.05, 0.85, g) : lerp(0.85, 1.35, (u - 0.4) / 0.6); } else { const f = Math.sign(e); a = lerp(f > 0 ? 2.8 : 0.35, f > 0 ? 0.1 : 3.0, u); d = 0.9 * Math.sin(u * Math.PI) + 0.1; x = lerp(-0.25 * f, 0.4 * f, u); y = 1.05; } }
    W3.setBat(x, y, a, d, 1 - Math.exp(-dt * 40), q < 0.8);
  }

  /* ---------- এক বলের পুরো ঘটনা ---------- */
  function newBall() {
    B = null; tBat = null; W3.resetStumps(); W3.setBall(null, false); W3.mk.visible = false; W3.setLed('ads'); W3.exT = 0.1; W3.um.mode = 'stand'; W3.um.wave = false; W3.crouch = false; for (const p of [...W3.f, W3.kp]) { p.mode = 'home'; p.carry = false; }
    W3.startRunup(M.bowler); W3.bw.mode = 'stand'; W3.eye('field'); hud();
    D = C.bowl(M.bowler, S.hand, S.level, { phase: M.phase, first: M.balls === 0 && M.log.length === 0, practice: M.mode === 'practice', plan: M.plan }); window.__D = D; go('ready'); seenT = 0; if (M.mode !== 'practice') saved.put(); W3.setFire(M.fire > 0);
    if (M.target && M.ballsLeft === 1 && !told.b1) { told.b1 = 1; call('lastball'); } else if (M.target && M.ballsLeft === 6 && M.maxBalls > 6 && !told.o1) { told.o1 = 1; call('last'); }
    const bw = M.bowler; $('ball').innerHTML = `${esc(bw.name)}<small>${esc(bw.style)}${M.freeHit ? ', ফ্রি হিট!' : ''}</small>`; $('ball').classList.remove('hide');
  }
  const call = (k, v, hot) => { const s = talk.line(k, { bowler: M.bowler.name, bat: M.bat[M.s].n, ...v }); if (s) { say(s, 2800); talk.say(s, hot); } return s; };
  function release() { snd.step(1); W3.showMark(D); go('flight'); B = { t: 0, hand: W3.handPos(), pos: null, T: null, phase: 'fly', bounced: false, nb: D.noBall }; const k = Math.round(D.kmh); $('ball').innerHTML = `${bn(k)} কিমি/ঘণ্টা<small>${D.lengthName}, ${D.lineName}${D.slow ? ', স্লোয়ার' : ''}${D.noBall ? ', নো বল!' : ''}</small>`; }
  function flightStep(dt, now) {
    const r = LV[S.level].rate, d = D; let rt = r;
    if (B.t >= d.tContact) { if (B.T === null) B.T = now - (B.t - d.tContact) / r * 1000; rt = (d.tStumps + 0.012 - d.tContact) / ((LV[S.level].win + (input === 'cam' ? clamp(tr.lat, 40, 260) / 1000 + 0.09 : 0.02))); rt = Math.min(rt, r); }
    if (B.phase === 'past') rt = r; B.t += dt * rt; let p = d.at(B.t); const u = clamp(B.t / 0.05, 0, 1); if (u < 1) p = { x: lerp(B.hand.x, p.x, u), y: lerp(B.hand.y, p.y, u), z: lerp(B.hand.z, p.z, u) }; B.pos = p; W3.setBall(p, true, true);
    if (!B.bounced && B.t >= d.t1) { B.bounced = true; snd.bounce(); W3.puff(d.pitch.x, 0.03, d.pitch.z, 1.3); W3.leaveMark(d); W3.mkDot.material.opacity = 0.5; }
    const v = B.bounced ? 1 : 1 + 3.4 * (1 - B.t / d.t1); W3.mkOut.scale.setScalar(0.245 * v); W3.mkOut.material.opacity = B.bounced ? 0 : 0.9; W3.mkDot.material.opacity = B.bounced ? 0.45 : 0.95;
    const near = B.t / d.tContact; W3.zone.material.opacity = S.level === 'hard' ? 0 : clamp((near - 0.75) * 4, 0, 1) * (B.phase === 'past' ? 0 : 0.8); W3.eye('ball', { u: clamp(near, 0, 1) });
    if (B.phase === 'fly' && B.T !== null) { const sw = readBat(B.T, now); if (sw) contact(sw, now); }
    if (B.phase === 'past') pastStep(now);
  }
  function contact(sw) {
    sw.fire = M.fire > 0; const d = D, r = C.resolveShot(d, sw, S.hand, S.level); B.sw = sw; B.hitAt = performance.now(); B.r = r; window.__last = { sw, r };
    if (sw.mode === 'swing' && input === 'cam') { if (sw.w) tr.sw.learnPeak(sw.w.peak * (0.55 + 0.45 * clamp(sw.w.gpeak / 2.6, 0, 1.2))); if (S.autoOff && Math.abs(sw.dt) < 0.26) { bias.push(sw.dt * 1000 + tAuto); if (bias.length > 8) bias.shift(); if (bias.length >= 3) { const m = [...bias].sort((a, b) => a - b)[bias.length >> 1]; tAuto = clamp(lerp(tAuto, m, 0.4), -130, 130); } } }
    if (!r.v) { B.phase = 'past'; if (r.contact === 'miss') snd.noise(0.12, 900, 0.5, 0.25); return; }
    B.phase = 'hit'; W3.zone.material.opacity = 0; W3.mk.visible = false; W3.shake = r.q > 0.8 && sw.power > 0.7 ? 0.22 : 0.08; r.contact === 'edge' || r.contact === 'top' ? snd.edge() : snd.bat(r.contact === 'block' ? 0.25 : r.q); W3.puff(B.pos.x, B.pos.y, B.pos.z, 0.9, '#ffffff');
    B.p0 = { ...B.pos }; B.fl = C.flight(B.p0, r.v); const team = [...W3.f, W3.kp, W3.bw].map(p => ({ x: p.g.position.x, z: p.g.position.z, role: p.role })); B.team = [...W3.f, W3.kp, W3.bw]; B.fr = C.fieldBall(B.fl, team, S.level);
    B.out = B.fr.type === 'caught' ? 'caught' : null; B.runs = r.contact === 'block' && B.fr.type === 'field' && B.fr.t < 3 ? 0 : C.runsFor(B.fr); if (B.out && M.freeHit) B.runs = 0; B.t = 0; B.shown = 0; B.from = B.team.map(p => ({ x: p.g.position.x, z: p.g.position.z }));
    if (B.fr.type === 'four' || B.fr.type === 'six') { let k = 0, bd = 1e9; const e = B.fr.at; B.team.forEach((p, i) => { const q = Math.hypot(p.g.position.x - e[0], p.g.position.z - e[2]); if (i < 9 && q < bd) { bd = q; k = i; } }); B.fr.k = k; } for (const p of B.team) p.mode = 'free'; W3.eye('hit'); go('play');
    if (B.fr.type === 'six' || (B.fr.type === 'four' && r.q > 0.6)) snd.cheer(0.5, 1.5); if (B.fr.type !== 'four' && B.fr.type !== 'six') W3.ns.mode = 'free';
    if (B.fr.type === 'field' || B.fr.type === 'dropped' || B.fr.type === 'fumble') { if (B.fr.arrive == null) C.runsFor(B.fr); B.ex = r.contact === 'block' ? null : C.extraRun(B.fr, B.runs); } if (tr && tr.jog) tr.jog.b.length = 0;
  }
  function pastStep() {
    const d = D; if (d.hitsStumps && B.t >= d.tStumps) { W3.breakStumps(0, d.stumps.x * 3); snd.stumps(); W3.setBall({ x: d.stumps.x, y: 0.4, z: 0.1 }, false); W3.eye('stumps'); finish({ runs: 0, out: 'bowled' }); return; }
    const kz = W3.kp.g.position.z - 0.4; if (B.pos.z >= kz || B.t > d.tStumps + 0.6) { snd.catchIt(); W3.setBall(null, false); finish({ runs: 0, wide: !B.nb && C.isWide(d, S.hand) }); }
  }
  /* বাড়তি রানের ডাক */
  function callRun(eff) {
    const e = B && B.ex; if (!e || B.called) return; B.called = true; B.offer = false; show('runB', false); const n = B.runs, fr = B.fr, end = C.RUN * (n + 1); if (e.margin + 0.42 + C.rnd(-0.3, 0.3) + (eff > 0.9 ? 0.05 : 0) > 0) { B.runs = n + 1; B.stole = true; fr.arrive = Math.max(fr.arrive, end + 0.08); } else { B.ro = true; fr.arrive = Math.min(fr.arrive, end - 0.2); } W3.ns.mode = 'free'; say('দৌড়!', 900); snd.cheer(0.45, 1.2); W3.exT = 0.6;
  }
  function runOffer() {
    const e = B.ex; if (!e || B.called) return; const n = B.runs, from = n ? 0.8 : 0.35, to = Math.min(B.fr.arrive - 0.35, C.RUN * n + 1.25), on = B.t > from && B.t < to;
    if (on && !B.offer) { const c = e.chance, w = c > 0.75 ? 'সুযোগ ভালো' : c > 0.4 ? 'ঝুঁকি আছে' : 'বড় ঝুঁকি'; if (input === 'touch') { $('runT').textContent = w; show('runB', true); } else say(`জায়গায় দৌড়ান: আরেক রান! (${w})`); }
    if (!on && B.offer) { show('runB', false); if (input === 'cam') say(''); } B.offer = on; if (on && input === 'cam' && tr.jog) { const l = tr.jog.level(Math.max(B.hitAt + 350, performance.now() - 1150)); if (l) callRun(l); }
  }
  $('runB').onclick = () => { if (!paused) callRun(1); };
  function playStep(dt) {
    if (st === 'play') runOffer();
    const fl = B.fl, fr = B.fr, spd = B.t < 0.7 ? 1 : 1.28; B.t += dt * spd; const end = fr.t, i = Math.min(fl.pts.length - 1, B.t / fl.dt), a = fl.pts[Math.floor(i)], b = fl.pts[Math.min(fl.pts.length - 1, Math.floor(i) + 1)], u = i - Math.floor(i); const bdy = fr.type === 'four' || fr.type === 'six';
    if (B.t < end || bdy) { B.pos = { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), z: lerp(a[2], b[2], u) }; W3.setBall(B.pos, true, true); }
    const catcher = B.team[fr.k], late = B.t >= end;
    B.team.forEach((p, k) => {
      if (k === fr.k) { if (!late) { const need = Math.max(0.05, end - B.t), d = Math.hypot(fr.at[0] - p.g.position.x, fr.at[2] - p.g.position.z); if (B.t > 0.22 && d > 0.45) { W3.go(p, fr.at[0], fr.at[2], bdy ? 6.7 : clamp((d - 0.4) / need, 2.5, 9.5), dt * spd); } else { W3.face(p, B.pos.x, B.pos.z, dt * 2); if (need < 0.7 && !bdy) p.to(fr.at[1] > 1.35 ? Player3D.P.catchHi : Player3D.P.catchLo, Math.min(1, dt * 12)); } } }
      else { const d = Math.hypot(B.pos.x - p.g.position.x, B.pos.z - p.g.position.z); if (B.t > 0.35 && p.role !== 'keeper' && d < 26 && d > 6 && !late) W3.go(p, lerp(p.g.position.x, B.pos.x, 0.5), lerp(p.g.position.z, B.pos.z, 0.5), 4, dt); else if (p.role === 'keeper' && B.t > 0.4) { if (W3.go(p, 0.6 * S.hand, 1.7, 6, dt)) { W3.face(p, B.pos.x, B.pos.z, dt); p.to(Player3D.P.ready, dt * 5); } } else { W3.face(p, B.pos.x, B.pos.z, dt); p.to(Player3D.P.stand, Math.min(1, dt * 5)); } }
    });
    const legs = B.runs + (B.ro ? 1 : 0); if (legs && !bdy && !B.out) { const per = C.RUN, leg = B.t / per, n = Math.min(B.runs, Math.floor(leg)); if (n > B.shown) { B.shown = n; say(bn(n) + (n === 1 ? ' রান' : ' রান'), 900); } const q = Math.min(leg, legs), f = Math.floor(q), v = q - f, dn = f % 2 === 0, z = dn ? lerp(-19.2, -1.0, v) : lerp(-1.0, -19.2, v), g = W3.ns.g; if (leg < legs) { g.rotation.y = dn ? 0 : Math.PI; W3.ns.phase += dt * 12; W3.ns.to(Player3D.run(W3.ns.phase, 0.95), 0.6); } else W3.ns.to(Player3D.P.stand, dt * 6); g.position.z = z; g.position.x = -1.75 * W3.arm; }
    if (bdy) { if (B.t >= end && !B.done) { B.done = 1; finish({ runs: fr.type === 'four' ? 4 : 6 }); } return; }
    if (late && !B.got) { B.got = B.t; if (fr.type === 'caught') { snd.catchIt(); finish({ runs: 0, out: 'caught', by: catcher.role === 'keeper' ? 'কিপার' : catcher.role === 'bowler' ? M.bowler.name : catcher.spot.name }); } else { if (fr.type === 'dropped') { say('ক্যাচ পড়ে গেল!', 1300); snd.groan(); } else if (fr.type === 'fumble') say('হাত ফসকে গেছে', 1000); } }
    if (B.got) { const h = catcher.arm.R.h.getWorldPosition(new THREE.Vector3());
      if (fr.type === 'caught') { catcher.to(fr.at[1] > 1.35 ? Player3D.P.catchHi : Player3D.P.catchLo, dt * 8); W3.setBall(h, true); B.pos = h; return; }
      const rel = B.got + (fr.type === 'field' ? 0.7 : 2.3), arr = Math.max(rel + 0.25, fr.arrive || rel + 0.5), to = fr.end === 'striker' ? { x: 0.3 * S.hand, z: 0.7 } : { x: 0.3, z: -C.PITCH - 0.5 };
      if (B.t < rel) { const w = (B.t - B.got) / (rel - B.got); if (fr.type === 'field') { catcher.to(w < 0.4 ? Player3D.P.catchLo : Player3D.P.throwB, dt * 9); W3.face(catcher, to.x, to.z, dt); W3.setBall(h, true); B.pos = h; } else { const e = fr.at, off = { x: e[0] + (e[0] - 0) * 0.05 * Math.min(1, w * 2), y: Math.max(0.04, e[1] * (1 - w * 5)), z: e[2] + 1.2 * Math.min(1, w * 2) }; B.pos = off; W3.setBall(off, true); if (w > 0.25) W3.go(catcher, off.x, off.z, 4, dt); } B.th = { ...B.pos }; }
      else if (B.t < arr) { catcher.to(Player3D.P.throwF, dt * 12); const w = (B.t - rel) / (arr - rel), dd = Math.hypot(B.th.x - to.x, B.th.z - to.z); B.pos = { x: lerp(B.th.x, to.x, w), y: lerp(B.th.y, 0.9, w) + 4 * w * (1 - w) * dd * 0.055, z: lerp(B.th.z, to.z, w) }; W3.setBall(B.pos, true, true); }
      else if (B.ro && !B.done) { B.done = 1; const i = fr.end === 'striker' ? 0 : 1; W3.breakStumps(i, 0.5); snd.stumps(); W3.setBall({ x: 0.1, y: 0.4, z: i ? -C.PITCH - 0.3 : 0.1 }, false); W3.eye(i ? 'end' : 'stumps'); finish({ runs: B.runs, out: 'runout', end: fr.end }); return; }
      else if (B.t >= Math.min(arr, rel + 1.6) && B.t > B.runs * C.RUN && !B.done) { B.done = 1; W3.setBall(B.pos, false); finish({ runs: B.runs }); }
      if (B.runs === 0 && !B.called && B.t > rel + 0.15 && !B.done) { B.done = 1; finish({ runs: 0 }); } }
  }
  function finish(o) {
    if (B.fin) return; B.fin = true; const r = B.r || {}, free = M.freeHit, res = { runs: o.runs, out: o.out || null, wide: !!o.wide, noBall: B.nb, theta: r.v ? r.theta : null, end: o.end, len: D.lengthKey, q: r.q, miss: r.contact === 'miss' }; show('runB', false); const was = { fire: M.fire, streak: M.streak }; let batter = M.bat[M.s], dist = null;
    if (B.fl) { const l = B.fl.bounced > 0 ? B.fl.pts[Math.floor(B.fl.bounced / B.fl.dt)] : B.fl.pts[B.fl.pts.length - 1]; dist = Math.hypot(l[0], l[2]); if (B.fr.type === 'six') dist = Math.max(dist, Math.hypot(B.fr.at[0], B.fr.at[2]) + 4 + B.fr.at[1] * 0.9); } res.dist = dist;
    const ev = M.apply(res); B.ev = ev; if (ev.outIdx != null) batter = M.bat[ev.outIdx]; let t = r.name || '', d = []; const sp = r.speed ? Math.round(r.speed * 3.6) : 0, zone = r.v ? C.zoneName(r.theta) : '';
    if (o.wide) { t = 'ওয়াইড'; big('ওয়াইড'); W3.um.mode = 'pose'; W3.um.pose = Player3D.P.wide; }
    else if (o.runs === 4 || o.runs === 6) { const k = o.runs === 6 ? 'six' : 'four'; big(BALL_NAMES[k]); snd.cheer(1, 2.6); W3.exT = 1; W3.setLed(k); W3.screen({ title: 'পদ্মা একাদশ', right: bn(M.runs + '/' + M.wkts), big: BALL_NAMES[k] }); W3.um.mode = 'pose'; W3.um.pose = k === 'six' ? Player3D.P.six : Player3D.P.stand; W3.um.wave = k === 'four'; }
    else if (ev.wicket) { big('আউট!', 'out'); snd.groan(); W3.setLed('out'); W3.exT = 0.02; W3.um.mode = 'pose'; W3.um.pose = Player3D.P.out; W3.screen({ title: 'পদ্মা একাদশ', right: bn(M.runs + '/' + M.wkts), big: 'আউট!' }); for (const p of W3.f) if (Math.random() < 0.7) { p.mode = 'pose'; p.pose = Player3D.P.joy; } W3.bw.mode = 'pose'; W3.bw.pose = Player3D.P.joy; }
    else if (ev.saved) say(ev.saved === 'free' ? 'ফ্রি হিট, তাই আউট নয়!' : OUT[o.out] + '! নেটে আউট নেই, আবার খেলুন।', 2200);
    else if (o.runs > 0) W3.exT = 0.35;
    if (B.nb) { say('নো বল! পরের বল ফ্রি হিট।', 2200); W3.um.mode = 'pose'; W3.um.pose = Player3D.P.nb; }
    if (o.out === 'bowled') t = r.contact === 'miss' ? 'মিস, বোল্ড' : r.contact === 'leave' ? 'ছেড়ে দিয়ে বোল্ড' : 'বোল্ড'; if (o.out === 'caught') t += ', ক্যাচ'; if (o.out === 'runout') t = 'রান আউট';
    if (r.v) { d.push(`${zone === 'সোজা' ? 'সোজা' : zone + ' দিয়ে'} ${o.runs ? bn(o.runs) + ' রান' : o.out ? 'উঠল' : 'গেল'}`); if (sp) d.push(`বলের গতি ${bn(sp)} কিমি/ঘণ্টা`); if (o.runs === 6) d.push(`দূরত্ব ${bn(Math.round(dist))} মিটার`); if (o.by) d.push(`ক্যাচ: ${esc(o.by)}`); }
    else if (o.wide) d.push('বল নাগালের বাইরে ছিল'); else if (r.contact === 'miss') d.push(r.timing ? r.timing + ' ঘুরিয়েছেন' : ''); else if (r.contact === 'leave') d.push(o.out ? 'বলটা স্টাম্পেই ছিল' : 'বল কিপারের হাতে');
    if (ev.wicket) d.push(`${esc(batter.n)} ${bn(batter.r)} (${bn(batter.b)})`);
    const sw = B.sw; card({ t, d: d.filter(Boolean).join('<br>'), n: sw && sw.mode === 'swing' ? sw.dt / LV[S.level].win : null, tt: sw && sw.mode === 'swing' ? bn(Math.abs(Math.round(sw.dt * 1000))) + ' মি.সে.' + (Math.abs(sw.dt) < 0.012 ? '' : sw.dt < 0 ? ' আগে' : ' দেরি') : '' });
    $('ball').classList.add('hide'); const keep = { u: W3.ek }; hud(); if (o.runs === 4 || o.runs === 6 || ev.wicket) W3.screen({ title: 'পদ্মা একাদশ', right: bn(M.runs + '/' + M.wkts), big: ev.wicket ? 'আউট!' : BALL_NAMES[o.runs === 6 ? 'six' : 'four'] });
    // ধারাভাষ্য, রেকর্ড আর উদ্‌যাপন
    const v = { shot: r.name, zone, dist: bn(Math.round(dist || 0)), by: o.by || '', bat: batter.n, n: bn(M.streak), zby: zone === 'সোজা' ? 'সোজা' : zone + ' দিয়ে', zto: zone === 'সোজা' ? 'সোজা' : zone + 'ের দিকে', at: o.by === 'কিপার' ? 'কিপারের হাতে' : o.by === M.bowler.name ? 'বোলারেরই হাতে' : `${o.by} ফিল্ডারের হাতে` }, bw = { bowler: M.bowler.name }; let k = null;
    if (ev.wicket) k = o.out; else if (B.nb) k = 'nb'; else if (o.wide) k = 'wide'; else if (ev.saved) k = null; else if (ev.fired) k = 'fire'; else if (M.streak >= 3) k = 'streak'; else if (o.runs === 6) k = 'six'; else if (o.runs === 4) k = 'four'; else if (B.stole) k = 'stolen'; else if (B.fr && B.fr.type === 'dropped') k = 'drop'; else if (o.runs) k = ['one', 'two', 'three'][o.runs - 1]; else k = r.contact === 'miss' ? 'miss' : r.contact === 'block' ? 'block' : r.contact === 'leave' ? 'leave' : r.contact === 'edge' ? 'edge' : 'dot';
    if (ev.wicket && ev.hat === 2) k = 'hat'; if (ev.wicket && ev.hat >= 3) k = 'hat3'; if (ev.mile) { k = ev.mile.m >= 100 ? 'ton' : 'fifty'; v.bat = ev.mile.n; big(bn(ev.mile.m) + '!'); }
    if (k) call(k, { ...bw, ...v }, o.runs >= 4 || ev.wicket); if (ev.fired) { W3.setFire(true); snd.fire(); }
    if (o.runs === 6) { W3.burst(M.fire || ev.fired ? 7 : 5, 0, 1.1); if (dist > REC.six) { REC.six = Math.round(dist); d.push('নতুন রেকর্ড দূরত্ব!'); $('cD').innerHTML = d.filter(Boolean).join('<br>'); } } if (ev.mile || (ev.fired && o.runs !== 6)) W3.burst(5, 0, 1.1); if (M.streak > REC.streak) REC.streak = M.streak; saveRec();
    B.party = o.runs === 6 || !!ev.mile || ev.fired; B.sig = o.wide || ev.mile || ev.fired || o.runs === 4 || o.runs === 6 || ev.wicket || B.nb; go('result');
  }
  function resultStep(dt) {
    const bdy = B.fr && (B.fr.type === 'four' || B.fr.type === 'six'); if (bdy && t0 < 1.25) playStep(dt); else if (B.fr && B.fr.type === 'caught' && t0 < 1.3) playStep(dt);
    if (B.sig && t0 > 1.35 && W3.ek !== 'umpire' && W3.ek !== 'sky') { W3.setBall(null, false); W3.eye(B.party ? 'sky' : 'umpire'); }
    const T = B.party ? 4.2 : B.sig ? 3.5 : 1.9; if (t0 < T) return; const ev = B.ev;
    if (ev.end) { endSheet(ev.end); return; } if (ev.overEnd) { overSheet(); return; } if (ev.wicket) { say(`${M.bat[M.next - 1].n} নামলেন`, 1800); if (M.setField()) fieldMsg(); }
    after();
  }
  function after() { W3.setBall(null, false); W3.placeField(M.field.fielders, S.hand, M.bowler.kind === 'spin', false); B = null; W3.eye('field'); go('setfield'); }
  function fieldMsg() { flashMap(3); say('ফিল্ডিং বদলেছে: ' + M.field.name, 2600); }

  /* ---------- স্কোরকার্ড ---------- */
  function fillSheet() {
    const nb = M.bat.map((b, i) => [b, i]).filter(([b, i]) => b.b || b.out || i === M.s || i === M.ns); $('tBat').innerHTML = '<tr><th>ব্যাটসম্যান</th><th>রান</th><th>বল</th><th>৪</th><th>৬</th></tr>' + nb.map(([b, i]) => `<tr class="${!b.out && (i === M.s || i === M.ns) ? 'n' : ''}"><td>${esc(b.n)}${b.out ? `, ${OUT[b.out]}` : ''}</td><td>${bn(b.r)}</td><td>${bn(b.b)}</td><td>${bn(b.f)}</td><td>${bn(b.s)}</td></tr>`).join('');
    $('tBow').innerHTML = '<tr><th>বোলার</th><th>ওভার</th><th>রান</th><th>উইকেট</th></tr>' + M.bowl.filter(w => w.balls || w.runs).map(w => `<tr><td>${esc(C.BOWLERS[w.id].name)}</td><td>${bn(Math.floor(w.balls / 6) + (w.balls % 6 ? '.' + w.balls % 6 : ''))}</td><td>${bn(w.runs)}</td><td>${bn(w.w)}</td></tr>`).join('');
    const c = $('wag'), x = c.getContext('2d'), n = 440, k = n / 2 / 70, Z = z => n / 2 + (z - C.CENTER_Z) * k; x.clearRect(0, 0, n, n); x.fillStyle = '#2f7d32'; x.beginPath(); x.arc(n / 2, n / 2, 66 * k, 0, 7); x.fill(); x.strokeStyle = '#f6f4ea'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#dcc392'; x.fillRect(n / 2 - 5, Z(-C.PITCH), 10, C.PITCH * k); x.lineCap = 'round';
    for (const l of M.log) if (l.theta != null && l.runs) { const a = l.theta * Math.PI / 180, R = l.runs >= 4 ? 66 : clamp(l.dist || 30, 24, 60), dx = S.hand * Math.sin(a), dz = -Math.cos(a); let e = R; if (l.runs >= 4) { const b = dz * -C.CENTER_Z; e = -b + Math.sqrt(b * b - C.CENTER_Z ** 2 + 66 * 66); } x.strokeStyle = l.runs === 6 ? '#fff' : l.runs === 4 ? '#ffcf6b' : 'rgba(246,244,234,.5)'; x.lineWidth = l.runs >= 4 ? 5 : 3; x.beginPath(); x.moveTo(n / 2, Z(-1)); x.lineTo(n / 2 + dx * e * k, Z(-1 + dz * e)); x.stroke(); }
  }
  let shTimer = 0;
  function overSheet() {
    const rs = M.over.reduce((a, l) => a + (/W/.test(l) ? +l.replace('W', '') || 0 : l === 'ওয়া' ? 1 : /নো/.test(l) ? 1 + (+(l.split('+')[1] || 0)) : +l), 0), no = M.overNo; go('sheet'); fillSheet(); $('shT').textContent = `ওভার শেষ: ${bn(rs)} রান`; const old = M.phase; M.endOver(); const bw = M.bowler;
    $('shS').textContent = M.mode === 'practice' ? `পরের বোলার ${bw.name} (${bw.style})। ফিল্ড: ${M.field.name}।` : `${bn(M.runs + '/' + M.wkts)}, ${bn(no)} ওভার।${M.target ? ` ${bn(M.ballsLeft)} বলে ${bn(M.need)} রান চাই।` : ''} পরের বোলার ${bw.name} (${bw.style})। ${M.phase === 'pp' ? 'পাওয়ারপ্লে চলছে, বৃত্তের বাইরে সর্বোচ্চ ২ জন।' : no === M.ppOvers ? 'পাওয়ারপ্লে শেষ, এখন বৃত্তের বাইরে ৫ জন থাকতে পারবে।' : ''}`;
    $('shGo').textContent = 'পরের ওভার'; show('sheet', true); $('sheet').dataset.k = 'over'; shTimer = input === 'cam' ? 6.5 : 0;
  }
  function endSheet(k) {
    go('sheet'); fillSheet(); saved.clear(); W3.setFire(false); const opp = cfg.mode === 'challenge' ? '' : ` মেঘনা একাদশ ${bn(M.oppR + '/' + M.oppW)}।`, short = Math.max(1, (M.target || 0) - 1 - M.runs);
    const T = { won: `জিতেছেন ${bn(M.wktsLeft)} উইকেটে!`, lost: `হারলেন ${bn(short)} রানে`, tie: 'টাই!', allout: M.target ? `অল আউট, হারলেন ${bn(short)} রানে` : 'অল আউট', closed: 'ইনিংস শেষ', quit: 'নেট শেষ' }; let title = T[k], extra = '', next = 'আবার খেলুন';
    if (cfg.mode === 'challenge') { const n = { easy: 1, medium: 2, hard: 3 }[M.level], i = C.CHALLENGES.findIndex(c => c.id === cfg.id); if (k === 'won') { const old = REC.stars[cfg.id] || 0; if (n > old) { REC.stars[cfg.id] = n; saveRec(); } title = `চ্যালেঞ্জ জিতেছেন! ${bn(n)} তারা`; extra = n < 3 ? ` বোলিং ${n === 1 ? 'মাঝারি' : 'কঠিন'} করে জিতলে ${bn(n + 1)} তারা।` : ''; $('sheet').dataset.nx = C.CHALLENGES[(i + 1) % C.CHALLENGES.length].id; next = 'পরের চ্যালেঞ্জ: ' + C.CHALLENGES[(i + 1) % C.CHALLENGES.length].t; } else { title = `হলো না, ${bn(k === 'tie' ? 1 : M.need)} রান বাকি রইল`; next = 'আরেকবার চেষ্টা'; } }
    if (k === 'tie' && cfg.mode !== 'challenge') { next = 'সুপার ওভার খেলুন'; extra = ' দুই দল সমান! ফয়সালা হবে সুপার ওভারে।'; }
    if (cfg.mode === 'super') title = { won: 'সুপার ওভার জিতেছেন!', lost: 'সুপার ওভারে হার', allout: 'সুপার ওভারে হার', tie: 'সুপার ওভারও টাই! আরেকটা হবে' }[k];
    if (cfg.mode === 'chase' && M.runs > (REC.best[M.overs] || 0)) { if (REC.best[M.overs]) extra += ` ${bn(M.overs)} ওভারে আপনার নতুন সেরা!`; REC.best[M.overs] = M.runs; saveRec(); }
    $('shT').textContent = title; const f = M.log.filter(l => l.theta != null).length, faced = Math.max(1, M.balls - (M.startBalls || 0)), mine = M.runs - (M.startBalls != null && cfg.mode === 'challenge' ? M.target - C.CHALLENGES.find(c => c.id === cfg.id).start.need : 0);
    $('shS').textContent = `${bn(mine)} রান, ${bn(faced)} বলে। স্ট্রাইক রেট ${bn(Math.round(mine / faced * 100))}। চার ${bn(M.fours)}, ছক্কা ${bn(M.sixes)}। ব্যাটে লেগেছে ${bn(f)} বল।${M.target ? opp : ''}${extra}`; $('shGo').textContent = next; show('sheet', true); $('sheet').dataset.k = k === 'tie' && cfg.mode !== 'challenge' ? 'super' : k === 'won' && cfg.mode === 'challenge' ? 'nextch' : 'end'; shTimer = 0; W3.eye('sky');
    const c = { won: 'won', lost: 'lost', allout: 'lost', tie: 'tie' }[k]; if (c && !(c === 'tie' && cfg.mode === 'challenge')) talk.say(talk.line(c), c === 'won'); if (k === 'won') { big('জয়!'); snd.cheer(1, 5); W3.exT = 1; for (let i = 0; i < 3; i++) setTimeout(() => { if (st === 'sheet') W3.burst(4); }, i * 1300); }
  }
  $('shGo').onclick = nextSheet; $('shMenu').onclick = toMenu;
  function nextSheet() { const k = $('sheet').dataset.k; show('sheet', false); shTimer = 0; talk.stop(); if (k === 'super') { begin({ superOver: 1, hand: M.hand, level: M.level }); return; } if (k === 'nextch') { S.chal = $('sheet').dataset.nx; save(); } if (k === 'end' || k === 'nextch') { if (cfg.mode === 'super' && S.mode === 'challenge') S.mode = 'chase'; begin(); return; } hud(); after(); fieldMsg(); }

  /* ---------- থামানো ---------- */
  function pause() { if (!M || st === 'sheet' || st === 'setup' || paused) return; paused = true; $('pauseT').textContent = 'খেলা থেমে আছে'; talk.stop(); show('pause', true); $('pCal').hidden = input !== 'cam'; syncMenu(); }
  function resume() { if (input === 'cam' && tr && !tr.on) { tr.start().then(resume).catch(() => { $('pauseT').textContent = 'ক্যামেরা চালু হচ্ছে না'; }); return; } show('pause', false); show('help', false); paused = false; lastNow = performance.now(); if (st === 'flight' || st === 'runup') { W3.setBall(null, false); W3.mk.visible = false; newBall(); } }
  $('bPause').onclick = pause; $('pGo').onclick = resume; $('pEnd').onclick = () => { if (M && M.mode === 'practice' && M.balls > 0) { show('pause', false); paused = false; endSheet('quit'); } else toMenu(); }; $('pCal').onclick = () => { show('pause', false); paused = false; show('hud', false); show('setup', true); go('setup'); B = null; W3.setBall(null, false); calibrate(); };
  $('off').oninput = e => { S.offset = +e.target.value; save(); syncMenu(); }; $('autoOff').onchange = e => { S.autoOff = e.target.checked; if (!S.autoOff) tAuto = 0; save(); }; $('showBat').onchange = e => { S.showBat = e.target.checked; save(); syncMenu(); };
  $('bSound').onclick = () => { S.sound = !S.sound; snd.init(); snd.set(S.sound); save(); syncMenu(); }; $('bFull').onclick = () => { const d = document; try { const p = d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  /* ---------- মূল লুপ ---------- */
  function step(dt, now) {
    t0 += dt; if (mapBig > 0) { mapBig -= dt; if (mapBig <= 0) $('mapBox').classList.remove('big'); }
    const camOk = input !== 'cam' || (tr && now - tr.seenAt < 500);
    if (input === 'cam' && st !== 'setup' && tr) { const e = $('camS'), h = tr.sw.hold(now), ok = camOk && h.state !== 'none'; e.className = !camOk ? 'bad' : ok ? 'ok' : ''; e.textContent = !camOk ? 'দেখা যাচ্ছে না' : ok ? 'স্টিক ধরা পড়ছে' : 'স্টিক খুঁজছি'; }
    if (st === 'intro') { if (t0 > 3.6) newBall(); }
    else if (st === 'setfield') { if (t0 > (mapBig > 0 ? 2.6 : 0.7)) newBall(); }
    else if (st === 'ready') { seenT = camOk && !window.__hold ? seenT + dt : 0; if (!camOk && t0 > 0.8) say('ক্যামেরার সামনে স্টান্স নিন'); if (seenT > (input === 'cam' ? 1.1 : 0.7)) { say(''); card(null); W3.bw.mode = 'bowl'; B = null; go('runup'); W3.exT = 0.28; W3.crouch = true; } }
    else if (st === 'runup') { const T = W3.runT, t = -T + t0; W3.setBowler(Math.min(t, 0)); W3.setBall(W3.handPos(), true); if (t < -0.3) W3.eye('run', { u: clamp(t0 / (T * 0.8), 0, 1) }); else W3.eye('ball', { u: 0 }); const ph = Math.floor(t0 * (W3.bwKind === 'pace' ? 3.25 : 2.4)); if (ph !== slowF && t < -0.5) { slowF = ph; snd.step(clamp(t0 / T, 0, 1)); } if (t >= 0) release(); }
    else if (st === 'flight') { const b = W3.bw; if (!b.fol) b.fol = 0; b.fol = t0; W3.setBowler(t0 * 0.85); flightStep(dt, now); }
    else if (st === 'play') playStep(dt);
    else if (st === 'result') resultStep(dt);
    else if (st === 'sheet' && shTimer > 0) { shTimer -= dt; $('shGo').textContent = `পরের ওভার (${bn(Math.ceil(shTimer))})`; if (shTimer <= 0) nextSheet(); }
    if (M && st !== 'setup') { moveBat(dt); mapT -= dt; if (mapT <= 0) { mapT = 0.045; drawMap(); } }
  }
  let slow = 0, fc = 0, ft = 0;
  function loop(now) {
    requestAnimationFrame(loop); let dt = (now - lastNow) / 1000; lastNow = now; if (dt <= 0) return; dt = Math.min(dt, 0.1); const n = performance.now();
    fc++; ft += dt; if (ft > 2.5) { const f = fc / ft; if (f < 38 && W3.dpr > 0.75 && !document.hidden) { if (++slow > 1) { W3.quality(0.85); slow = 0; } } else slow = 0; fc = ft = 0; }
    if (!paused) { step(dt, n); W3.update(dt); } else W3.R.render(W3.S, W3.cam);
  }
  async function boot() {
    syncMenu(); try { await Promise.race([Promise.all([document.fonts.load('800 60px "Anek Bangla"', 'চারছক্কা'), document.fonts.load('600 40px "Anek Bangla"', 'রান')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
    try { W3 = new World($('gl')); } catch (e) { console.error(e); $('mNote').textContent = 'এই ব্রাউজারে 3D ছবি (WebGL) চালু নেই, তাই খেলা শুরু করা যাচ্ছে না।'; $('goCam').disabled = $('goTouch').disabled = true; return; }
    W3.hand = S.hand; W3.menu = true; W3.batOn = S.showBat; W3.arm = 1; const f = C.chooseField('pace', 'pp', S.hand, [], null, S.level); W3.placeField(f.fielders, S.hand, false, true); W3.startRunup(C.BOWLERS[0]); W3.bw.mode = 'stand'; W3.eye('menu'); W3.exT = 0.12; W3.setTime(tod()); menuScreen(); W3.cam.position.set(0, 1.9, 3.2); W3.look.set(0, 9.5, -36); W3.fov = 62; window.__W = W3; addEventListener('resize', () => W3.resize()); lastNow = performance.now();
    try { const t = +sessionStorage.getItem('gm-cam'); if (t && Date.now() - t < 120000) { $('mNote').textContent = 'ক্যামেরার অনুমতি পাওয়া গেছে। এবার লাল বোতামটা আরেকবার চাপুন।'; } sessionStorage.removeItem('gm-cam'); } catch (e) { }
    window.__g = { get st() { return st; }, S, tSwing, get B() { return B; }, pause, resume, newBall, get auto() { return tAuto; }, callRun, get tr() { return tr; }, begin, talk, REC }; requestAnimationFrame(loop);
  }
  boot();
}
