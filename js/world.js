/* স্টেডিয়াম, দর্শক, খেলোয়াড়, বল আর ব্যাটসম্যানের চোখ (ক্যামেরা) — সব ছবি এখানে আঁকা হয় */
(function () {
  const T = THREE, C = Cricket, { CENTER_Z, ROPE, PITCH, clamp } = C;
  const lerp = (a, b, u) => a + (b - a) * u, ss = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, TAU = Math.PI * 2;
  const FONT = '"Anek Bangla","Noto Sans Bengali","Hind Siliguri",sans-serif';
  const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

  function tex(w, h, draw, opt) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; Object.assign(t, opt || {}); return t; }

  /* ---------- খেলোয়াড় ---------- */
  const GEO = {};
  function geos() {
    GEO.torso = new T.CylinderGeometry(0.205, 0.165, 0.54, 12); GEO.torso.scale(1, 1, 0.64);
    GEO.hip = new T.SphereGeometry(0.175, 12, 8); GEO.hip.scale(1, 0.75, 0.72);
    GEO.sh = new T.SphereGeometry(0.083, 10, 8); GEO.head = new T.SphereGeometry(0.108, 14, 12); GEO.head.scale(0.92, 1.12, 1);
    GEO.neck = new T.CylinderGeometry(0.05, 0.058, 0.12, 8);
    const limb = (r1, r2, l) => { const g = new T.CylinderGeometry(r1, r2, l, 9); g.translate(0, -l / 2, 0); return g; };
    GEO.ua = limb(0.062, 0.05, 0.29); GEO.fa = limb(0.044, 0.033, 0.27); GEO.hand = new T.SphereGeometry(0.046, 8, 6); GEO.th = limb(0.094, 0.066, 0.44); GEO.sn = limb(0.068, 0.046, 0.42);
    GEO.shoe = new T.BoxGeometry(0.095, 0.075, 0.27); GEO.shoe.translate(0, -0.03, 0.055);
    GEO.cap = new T.SphereGeometry(0.119, 14, 8, 0, TAU, 0, 1.45); GEO.brim = new T.CylinderGeometry(0.1, 0.1, 0.014, 14, 1, false, -Math.PI / 2, Math.PI); GEO.brim.scale(1, 1, 1.15);
    GEO.hat = new T.CylinderGeometry(0.2, 0.2, 0.014, 18); GEO.pad = new T.BoxGeometry(0.17, 0.62, 0.1); GEO.pad.translate(0, -0.2, 0.05);
    GEO.shadow = new T.PlaneGeometry(1, 1); GEO.shadow.rotateX(-Math.PI / 2);
  }
  const mats = {}; const mat = (c, r) => mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c }));
  let shadowMat;

  class Player {
    constructor(o) {
      const g = this.g = new T.Group(), sk = mat(o.skin), sh = mat(o.shirt), pt = mat(o.pants), tr = mat(o.trim || o.pants), add = (p, ge, m, x, y, z) => { const e = new T.Mesh(ge, m); e.position.set(x || 0, y || 0, z || 0); p.add(e); return e; };
      const grp = (p, x, y, z) => { const e = new T.Group(); e.position.set(x, y, z); p.add(e); return e; };
      this.body = grp(g, 0, 0, 0); this.hips = grp(this.body, 0, 0.93, 0); add(this.hips, GEO.hip, pt);
      this.spine = grp(this.hips, 0, 0.05, 0); add(this.spine, GEO.torso, sh, 0, 0.29, 0); add(this.spine, GEO.sh, sh, 0.195, 0.52, 0); add(this.spine, GEO.sh, sh, -0.195, 0.52, 0);
      add(this.spine, GEO.neck, sk, 0, 0.6, 0.005); this.head = grp(this.spine, 0, 0.75, 0.015); add(this.head, GEO.head, sk);
      if (o.hat === 'cap') { add(this.head, GEO.cap, mat(o.cap || o.shirt), 0, 0.02, -0.004); add(this.head, GEO.brim, mat(o.cap || o.shirt), 0, 0.035, 0.08); }
      else if (o.hat === 'helmet') { const h = add(this.head, GEO.cap, mat(o.cap), 0, 0.02, 0); h.scale.setScalar(1.13); add(this.head, GEO.brim, mat(o.cap), 0, 0.03, 0.1); for (let i = 0; i < 3; i++) { const b = add(this.head, GEO.bar || (GEO.bar = new T.TorusGeometry(0.115, 0.005, 4, 14, Math.PI)), mat('#9aa3a8'), 0, -0.03 - i * 0.035, 0.01); b.rotation.x = Math.PI / 2; } }
      else if (o.hat === 'wide') { add(this.head, GEO.hat, mat(o.cap), 0, 0.055, 0); add(this.head, GEO.cap, mat(o.cap), 0, 0.03, 0); }
      else add(this.head, GEO.cap, mat('#17110d'), 0, 0.012, -0.014);
      this.arm = {}; this.leg = {};
      for (const [k, s] of [['L', 1], ['R', -1]]) { // সামনে +z তাকালে বাঁ হাত +x
        const a = grp(this.spine, 0.225 * s, 0.52, 0); add(a, GEO.ua, sh); const f = grp(a, 0, -0.28, 0); add(f, GEO.fa, sk); const hd = add(f, GEO.hand, o.gloves ? mat(o.gloves) : sk, 0, -0.29, 0); if (o.gloves) hd.scale.setScalar(o.bigGloves ? 2 : 1.45); this.arm[k] = { s: a, e: f, h: hd };
        const l = grp(this.hips, 0.092 * s, -0.04, 0); add(l, GEO.th, pt); const n = grp(l, 0, -0.43, 0); add(n, GEO.sn, pt); if (o.pads) add(n, GEO.pad, mat(o.pads)); add(n, GEO.shoe, mat(o.shoe || '#eef0ee'), 0, -0.44, 0); this.leg[k] = { h: l, k: n };
      }
      this.sh = new T.Mesh(GEO.shadow, shadowMat); this.sh.position.y = 0.012; this.sh.scale.set(2.3, 1, 2.3); this.sh.renderOrder = 1; g.add(this.sh);
      this.phase = Math.random() * 6; this.cur = null; this.tgt = null; this.seed = Math.random(); this.set(Player.P.stand);
    }
    /* p: [yaw,lean,side, LsF,LsO,Le, RsF,RsO,Re, LhF,Lk, RhF,Rk, y, LhO,RhO] — F সামনে, O বাইরে, e/k ভাঁজ */
    set(p) {
      const b = this; b.body.rotation.y = p[0]; b.spine.rotation.set(p[1], 0, p[2]); b.head.rotation.x = -p[1] * 0.75;
      b.arm.L.s.rotation.set(-p[3], 0, p[4]); b.arm.L.e.rotation.x = -p[5]; b.arm.R.s.rotation.set(-p[6], 0, -p[7]); b.arm.R.e.rotation.x = -p[8];
      b.leg.L.h.rotation.set(-p[9], 0, p[14] || 0); b.leg.L.k.rotation.x = p[10]; b.leg.R.h.rotation.set(-p[11], 0, -(p[15] || 0)); b.leg.R.k.rotation.x = p[12]; b.body.position.y = p[13]; this.cur = p;
    }
    to(p, u) { const c = this.cur, r = new Array(16); for (let i = 0; i < 16; i++) r[i] = lerp(c[i] || 0, p[i] || 0, u); this.set(r); }
    static run(ph, k) { const s = Math.sin(ph), c = Math.cos(ph), A = 0.85 * k; return [0, 0.1 + 0.1 * k, 0, -0.8 * s * k, 0.12, 1.25, 0.8 * s * k, 0.12, 1.25, 0.12 + A * s, 0.22 + 1.15 * k * Math.max(0, c), 0.12 - A * s, 0.22 + 1.15 * k * Math.max(0, -c), -0.05 + 0.06 * Math.abs(c) * k, 0, 0]; }
    static mirror(p) { return [-p[0], p[1], -p[2], p[6], p[7], p[8], p[3], p[4], p[5], p[11], p[12], p[9], p[10], p[13], p[15] || 0, p[14] || 0]; }
  }
  Player.P = {
    stand: [0, 0.02, 0, 0.05, 0.12, 0.15, 0.05, 0.12, 0.15, 0.02, 0.04, 0.02, 0.04, 0, 0.06, 0.06],
    ready: [0, 0.62, 0, 0.75, 0.1, 0.35, 0.75, 0.1, 0.35, 0.72, 0.95, 0.72, 0.95, -0.17, 0.2, 0.2],
    six: [0, -0.05, 0, 3.0, 0.15, 0.05, 3.0, 0.15, 0.05, 0, 0, 0, 0, 0, 0.06, 0.06], wide: [0, 0, 0, 0, 1.55, 0, 0, 1.55, 0, 0, 0, 0, 0, 0, 0.06, 0.06], out: [0, 0, 0, 0.05, 0.1, 0.1, 2.9, 0.05, 0.25, 0, 0, 0, 0, 0, 0.06, 0.06], nb: [0, 0, 0, 0.05, 0.1, 0.1, 0, 1.5, 0, 0, 0, 0, 0, 0, 0.06, 0.06],
    catchHi: [0, -0.12, 0, 2.6, 0.12, 0.5, 2.6, 0.12, 0.5, 0.1, 0.3, 0.1, 0.3, -0.05, 0.12, 0.12], catchLo: [0, 0.75, 0, 0.9, -0.1, 0.5, 0.9, -0.1, 0.5, 0.9, 1.3, 0.5, 1.0, -0.28, 0.1, 0.1], throwB: [0.8, -0.15, 0, 1.3, 0.3, 0.2, -0.6, 1.3, 1.4, 0.4, 0.3, -0.2, 0.2, 0, 0.1, 0.1], throwF: [-0.3, 0.45, 0, -0.3, 0.3, 0.6, 1.3, 0.2, 0.2, 0.5, 0.3, -0.5, 0.4, -0.04, 0.1, 0.1], joy: [0, -0.1, 0, 2.7, 0.4, 0.3, 2.7, 0.4, 0.3, 0.1, 0.4, 0.1, 0.4, 0.05, 0.1, 0.1], sad: [0, 0.3, 0, 0.5, 0.45, 1.8, 0.5, 0.45, 1.8, 0, 0, 0, 0, 0, 0.08, 0.08],
  };
  /* বোলিং অ্যাকশন (ডানহাতি): সময় বল ছাড়ার মুহূর্ত থেকে মাপা */
  const PACE = [[-0.62, null], [-0.46, [0.9, -0.12, 0.1, 2.3, 0.25, 0.5, 0.9, 0.2, 1.9, 0.95, 1.2, 0.35, 0.9, 0.3, 0, 0]], [-0.32, [1.15, -0.2, 0.16, 2.75, 0.2, 0.15, 0.1, 0.15, 0.7, 0.95, 0.9, 0.05, 0.45, 0.08, 0, 0]], [-0.2, [1.0, -0.14, 0.18, 1.9, 0.25, 0.2, -1.1, 0.2, 0.15, 0.95, 0.35, -0.2, 0.4, 0, 0, 0]], [-0.09, [0.55, 0.05, 0.16, 0.7, 0.3, 0.8, -2.2, 0.15, 0.05, 0.62, 0.05, -0.45, 0.5, -0.03, 0, 0]], [0, [0.1, 0.32, 0.1, -0.3, 0.3, 1.2, -3.22, 0.08, 0.02, 0.42, 0.0, -0.6, 0.85, 0.0, 0, 0]], [0.13, [-0.5, 0.85, -0.05, -0.9, 0.3, 0.9, -4.7, 0.1, 0.1, 0.1, 0.1, -0.2, 1.3, -0.05, 0, 0]], [0.32, [-0.6, 0.95, -0.05, -0.7, 0.3, 0.9, -5.5, 0.05, 0.4, -0.45, 0.7, 0.75, 0.6, -0.1, 0, 0]], [0.6, [-0.1, 0.55, 0, 0.4, 0.25, 1.0, -6.0, 0.2, 0.9, 0.6, 0.5, -0.4, 0.8, -0.05, 0, 0]], [1.0, [0, 0.35, 0, 0.6, 0.2, 0.6, -5.75, 0.2, 0.6, 0.4, 0.6, 0.3, 0.6, -0.08, 0.1, 0.1]]];
  function actionPose(t, K, from) {
    if (t >= K[K.length - 1][0]) return K[K.length - 1][1];
    for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { const a = K[i][1] || from, b = K[i + 1][1], u = clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1), r = []; for (let j = 0; j < 16; j++) r.push(lerp(a[j] || 0, b[j] || 0, u)); return r; }
  }

  /* ---------- দৃশ্য ---------- */
  class World {
    constructor(canvas) {
      const R = this.R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; this.dpr = Math.min(devicePixelRatio || 1, 1.75); R.setPixelRatio(this.dpr);
      const S = this.S = new T.Scene(); S.fog = new T.Fog('#54507e', 90, 330);
      this.cam = new T.PerspectiveCamera(50, 1, 0.05, 600); this.look = new T.Vector3(0, 3, -30); this.fov = 50; this.time = 0; this.excite = 0; this.exT = 0.08;
      S.add(this.hemi = new T.HemisphereLight('#aeb8ff', '#3d6b38', 1.35)); const L = (x, y, z, i, c) => { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); S.add(l); return l; }; this.dl3 = [L(60, 80, 40, 1.5, '#fff6e6'), L(-60, 70, 50, 1.05, '#eef4ff'), L(20, 60, -120, 0.7, '#ffd9b0')];
      geos();
      this.sunShadow = tex(128, 128, (g) => { const q = g.createLinearGradient(64, 64, 118, 30); q.addColorStop(0, 'rgba(6,24,10,.62)'); q.addColorStop(1, 'rgba(6,24,10,.12)'); g.fillStyle = q; g.save(); g.translate(64, 64); g.rotate(-0.55); g.beginPath(); g.ellipse(27, 0, 33, 9, 0, 0, TAU); g.fill(); g.restore(); });
      shadowMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(128, 128, (g) => { for (const a of [0.6, 2.2, 3.7, 5.3]) { g.save(); g.translate(64, 64); g.rotate(a); const q = g.createLinearGradient(0, 0, 62, 0); q.addColorStop(0, 'rgba(6,20,10,.42)'); q.addColorStop(1, 'rgba(6,20,10,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(26, 0, 34, 8, 0, 0, TAU); g.fill(); g.restore(); } const q = g.createRadialGradient(64, 64, 0, 64, 64, 18); q.addColorStop(0, 'rgba(6,16,8,.55)'); q.addColorStop(1, 'rgba(6,16,8,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }) });
      this.sky(); this.ground(); this.stands(); this.crowd(); this.props(); this.players(); this.ballKit(); this.batKit(); this.fireworks(); this.setTime('dusk'); this.resize();
    }
    sky() {
      const V = (a, b, c) => ({ value: new T.Vector3(a, b, c) }), m = this.skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: V(0, 0, 0), mid: V(0, 0, 0), hot: V(0, 0, 0), gold: V(0, 0, 0), c0: V(0, 0, 0), c1: V(0, 0, 0), stars: { value: 0 }, cloud: { value: 0.6 } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 top,mid,hot,gold,c0,c1;uniform float stars,cloud;
        float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);} float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ float y=max(p.y,0.), w=smoothstep(.55,-1.,p.z);
        vec3 c=mix(mid,top,smoothstep(.12,.75,y)); c=mix(c,hot,w*smoothstep(.42,.05,y)*.85); c=mix(c,gold,w*smoothstep(.2,.0,y)*.7);
        vec2 q=vec2(atan(p.x,-p.z)*3.,y*16.); float k=n(q)*.6+n(q*2.3)*.3+n(q*5.)*.15; float cl=smoothstep(.52,.85,k)*smoothstep(.04,.16,y)*smoothstep(.62,.25,y); c=mix(c,mix(c0,c1,w),cl*cloud);
        vec2 sq=vec2(atan(p.x,p.z)*90.,p.y*90.),s=floor(sq); vec2 fs=fract(sq)-.5; float st=step(.988,h(s))*smoothstep(.13,.02,length(fs))*smoothstep(.3,.6,y); c+=st*.75*stars; gl_FragColor=vec4(pow(c,vec3(1.6)),1.); #include <colorspace_fragment>
        }`.replace('#include', '\n#include') });
      this.S.add(new T.Mesh(new T.SphereGeometry(400, 32, 20), m));
    }
    /* মাঠের সময়: day | dusk | night */
    setTime(k) {
      const K = { day: { top: [.13, .33, .68], mid: [.42, .65, .92], hot: [.72, .86, .97], gold: [.93, .96, 1], c0: [.96, .97, 1], c1: [1, 1, 1], stars: 0, cloud: .85, hemi: ['#dcebff', '#6a9a4c', 1.75], l: [2.5, .55, .3], glow: .12, crowd: 1.12, fog: '#b7d0e6', exp: 1.02 }, dusk: { top: [.045, .065, .2], mid: [.2, .17, .42], hot: [.95, .42, .33], gold: [1, .72, .42], c0: [.32, .22, .42], c1: [1, .55, .45], stars: 1, cloud: .62, hemi: ['#aeb8ff', '#3d6b38', 1.35], l: [1.5, 1.05, .7], glow: 1, crowd: .82, fog: '#54507e', exp: 1.12 }, night: { top: [.012, .02, .07], mid: [.04, .055, .16], hot: [.1, .12, .3], gold: [.2, .2, .4], c0: [.08, .09, .2], c1: [.14, .15, .3], stars: 1.6, cloud: .5, hemi: ['#9fb4ff', '#2f5c33', 1.2], l: [1.75, 1.35, .55], glow: 1.15, crowd: .78, fog: '#1d2447', exp: 1.14 } }[k]; if (!K) return;
      this.tod = k; const u = this.skyM.uniforms; for (const q of ['top', 'mid', 'hot', 'gold', 'c0', 'c1']) u[q].value.set(...K[q]); u.stars.value = K.stars; u.cloud.value = K.cloud; this.hemi.color.set(K.hemi[0]); this.hemi.groundColor.set(K.hemi[1]); this.hemi.intensity = K.hemi[2]; this.dl3.forEach((l, i) => { l.intensity = K.l[i]; }); this.glows.forEach(g => { g.material.opacity = Math.min(1, K.glow); }); this.crM.uniforms.b.value = K.crowd; this.S.fog.color.set(K.fog); this.fw.material.uniforms.day.value = k === 'day' ? 1 : 0; this.fw.material.blending = k === 'day' ? T.NormalBlending : T.AdditiveBlending; this.fw.material.needsUpdate = true; this.R.toneMappingExposure = K.exp; if (!this.flShadow) this.flShadow = shadowMat.map; shadowMat.map = k === 'day' ? this.sunShadow : this.flShadow;
    }
    /* আতশবাজি */
    fireworks() {
      const n = this.fwN = 1300, g = new T.BufferGeometry(), A = (k, s) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s)); A('position', 3); A('v', 3); A('c', 3); A('b', 2); this.fwI = 0; for (let i = 0; i < n; i++) g.attributes.b.setXY(i, -99, 1);
      this.fw = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, h: { value: 700 }, day: { value: 0 } }, vertexShader: 'attribute vec3 v,c;attribute vec2 b;uniform float t,h;varying vec3 k;varying float a;void main(){float q=t-b.x,l=q/b.y;k=c;a=(q<0.||l>1.)?0.:(1.-l)*(1.-l*.4);vec3 p=position+v*(1.-exp(-2.1*max(q,0.)))/2.1;p.y-=2.6*q*q;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=a>0.?projectionMatrix*m:vec4(2.,2.,2.,1.);gl_PointSize=a>0.?clamp(1.15*h/-m.z*(.6+.6*(1.-l)),2.,26.):0.;}', fragmentShader: 'uniform float day;varying vec3 k;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float s=smoothstep(1.,.0,d);gl_FragColor=day>.5?vec4(k*1.05,a*smoothstep(1.,.55,d)):vec4(mix(k,vec3(1.),s*s*.65)*1.7,a*s);}' })); this.fw.frustumCulled = false; this.S.add(this.fw);
    }
    burst(n, x0, wait) { const pal = ['#ff4d3d', '#ffd05a', '#54e08a', '#6fb7ff', '#ff8ad0', '#fff3d6'], g = this.fw.geometry.attributes, c = new T.Color(); for (let k = 0; k < n; k++) { const x = (x0 || 0) + rand(-62, 62), y = rand(56, 84), z = CENTER_Z - rand(96, 128), t = this.time + (wait || 0) + k * 0.32 + rand(0, 0.14), m = 105, sp = rand(20, 30), a = pal[Math.floor(Math.random() * 6)], b = pal[Math.floor(Math.random() * 6)]; for (let i = 0; i < m; i++) { const j = this.fwI++ % this.fwN, u = Math.random() * 2 - 1, f = Math.random() * TAU, r = Math.sqrt(1 - u * u), q = sp * (i % 4 ? 1 : 0.55); g.position.setXYZ(j, x, y, z); g.v.setXYZ(j, r * Math.cos(f) * q, u * q, r * Math.sin(f) * q); c.set(i % 4 ? a : b); g.c.setXYZ(j, c.r, c.g, c.b); g.b.setXY(j, t, rand(1.2, 1.9)); } } for (const q of ['position', 'v', 'c', 'b']) g[q].needsUpdate = true; }
    /* আগুনে ফর্ম: ব্যাট আর বলের লেজ জ্বলে ওঠে */
    setFire(on) { this.fireOn = on; this.trail.material.uniforms.c.value.set(on ? '#ff7a26' : '#fff4dc'); this.trail.material.uniforms.o.value = on ? 0.95 : 0.6; this.bat.children.forEach(c => { if (c.material.emissive) { if (!c.material.e0) c.material.e0 = c.material.emissive.getHex(); c.material.emissive.setHex(on ? 0x8a2a00 : c.material.e0); } }); }
    ground() {
      const RR = 84, N = 2048, k = N / (2 * RR);
      const gt = tex(N, N, (g) => {
        g.fillStyle = '#2f7d32'; g.fillRect(0, 0, N, N); g.save(); g.translate(N / 2, N / 2);
        for (let i = -17; i < 17; i++) { g.fillStyle = i & 1 ? 'rgba(150,215,95,.26)' : 'rgba(6,50,20,.2)'; g.fillRect(i * 5 * k, -N / 2, 5 * k, N); }
        for (let i = -17; i < 17; i++) { g.fillStyle = i & 1 ? 'rgba(170,225,110,.13)' : 'rgba(6,45,20,.12)'; g.fillRect(-N / 2, i * 5 * k, N, 5 * k); }
        g.fillStyle = 'rgba(190,200,110,.28)'; g.fillRect(-13 * k, -11.5 * k, 26 * k, 23 * k); for (let i = -4; i < 5; i++) if (i) { g.fillStyle = i & 1 ? 'rgba(200,190,120,.3)' : 'rgba(150,170,90,.25)'; g.fillRect((i * 2.9 - 1.4) * k, -10.6 * k, 2.8 * k, 21.2 * k); }
        g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.13 * k; g.setLineDash([1.6 * k, 1.1 * k]); const r = C.RING * k, d = PITCH / 2 * k; g.beginPath(); g.arc(0, d, r, 0, Math.PI); g.lineTo(-r, -d); g.arc(0, -d, r, Math.PI, TAU); g.lineTo(r, d); g.stroke(); g.restore();
        const im = g.getImageData(0, 0, N, N), D = im.data; for (let i = 0; i < D.length; i += 4) { const q = (Math.random() - 0.5) * 20; D[i] += q; D[i + 1] += q * 1.2; D[i + 2] += q * 0.6; } g.putImageData(im, 0, 0);
      });
      const m = new T.Mesh(new T.CircleGeometry(RR, 96), new T.MeshLambertMaterial({ map: gt })); m.rotation.x = -Math.PI / 2; m.position.z = CENTER_Z; this.S.add(m);
      const dt = tex(512, 512, (g) => { for (let i = 0; i < 9000; i++) { const l = Math.random() < 0.5; g.strokeStyle = l ? `rgba(190,235,130,${0.1 + Math.random() * 0.22})` : `rgba(4,40,14,${0.1 + Math.random() * 0.26})`; g.lineWidth = 1 + Math.random() * 1.4; const x = Math.random() * 512, y = Math.random() * 512, a = (Math.random() - 0.5) * 7, b = 5 + Math.random() * 11; for (const ox of [0, x > 490 ? -512 : 512]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + a, y - b); g.stroke(); } } }); dt.wrapS = dt.wrapT = T.RepeatWrapping; dt.repeat.set(20, 24);
      const dm = new T.Mesh(new T.PlaneGeometry(30, 36), new T.MeshLambertMaterial({ map: dt, transparent: true, depthWrite: false, opacity: 0.85 })); dm.rotation.x = -Math.PI / 2; dm.position.set(0, 0.004, -9); this.S.add(dm);
      const pw = 384, ph = 2816, pk = pw / 3.05, L = ph / pk; // পিচ
      this.pitchLen = L; const pt = tex(pw, ph, (g) => {
        const q = g.createLinearGradient(0, 0, pw, 0); q.addColorStop(0, '#a9925f'); q.addColorStop(0.18, '#cfb583'); q.addColorStop(0.5, '#dcc392'); q.addColorStop(0.82, '#cfb583'); q.addColorStop(1, '#a9925f'); g.fillStyle = q; g.fillRect(0, 0, pw, ph);
        for (let i = 0; i < 5600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '92,72,38' : '240,222,176'},${Math.random() * 0.13})`; g.fillRect(Math.random() * pw, Math.random() * ph, 1 + Math.random() * 3, 3 + Math.random() * 26); }
        const zpx = z => (z + PITCH + (L - PITCH) / 2) * pk; // ক্যানভাসের উপরটা বোলারের দিক
         g.strokeStyle = 'rgba(88,66,34,.35)'; for (let i = 0; i < 26; i++) { g.lineWidth = 0.8 + Math.random(); g.beginPath(); let x = Math.random() * pw, y = Math.random() * ph; g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (Math.random() - 0.5) * 46; y += Math.random() * 34; g.lineTo(x, y); } g.stroke(); }
        for (const z of [-1.6, -2.3, -17.6, -18.6]) for (const x of [-0.45, 0.4]) { const a = pw / 2 + x * pk, b = zpx(z), rg = g.createRadialGradient(a, b, 0, a, b, 60); rg.addColorStop(0, 'rgba(110,82,44,.5)'); rg.addColorStop(1, 'rgba(110,82,44,0)'); g.fillStyle = rg; g.fillRect(a - 60, b - 60, 120, 120); }
        g.fillStyle = '#fff'; const ln = (x, z, w, h) => g.fillRect(pw / 2 + (x - w / 2) * pk, zpx(z - h / 2), w * pk, Math.max(5, h * pk));
        for (const e of [0, 1]) { const f = z => e ? -PITCH - z : z; ln(0, f(0), 2.64, 0.05); ln(0, f(-1.22), 3.05, 0.05); for (const x of [-1.32, 1.32]) ln(x, f(-0.3), 0.05, 1.8); }
      });
      const pm = new T.Mesh(new T.PlaneGeometry(3.05, L), new T.MeshLambertMaterial({ map: pt })); pm.rotation.x = -Math.PI / 2; pm.position.set(0, 0.008, CENTER_Z); this.S.add(pm);
      // বাউন্ডারির দড়ি
      const seg = 180, rope = new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.16, TAU * ROPE / seg * 0.94, 3).rotateZ(Math.PI / 2), new T.MeshLambertMaterial({ color: '#fff' }), seg), M = new T.Object3D(), col = new T.Color();
      for (let i = 0; i < seg; i++) { const a = i / seg * TAU; M.position.set(Math.sin(a) * ROPE, 0.12, CENTER_Z + Math.cos(a) * ROPE); M.rotation.set(0, a, 0); M.updateMatrix(); rope.setMatrixAt(i, M.matrix); rope.setColorAt(i, col.set(Math.floor(i / 6) % 2 ? '#f4f2ea' : '#e23b34')); } this.S.add(rope);
    }
    ring(r0, y0, r1, y1, m, seg) { const g = new T.CylinderGeometry(r1, r0, 1, seg || 96, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 0 ? y1 : y0); g.computeVertexNormals(); const e = new T.Mesh(g, m); e.position.z = CENTER_Z; this.S.add(e); return e; }
    stands() {
      const ds = T.DoubleSide, conc = new T.MeshLambertMaterial({ color: '#5d6475', side: ds }), dark = new T.MeshLambertMaterial({ color: '#232a3d', side: ds }), wall = new T.MeshLambertMaterial({ color: '#dfe3ea', side: ds });
      this.ring(76, 0, 76, 2.4, wall); this.ring(76, 2.4, 92, 11.6, conc); this.ring(92, 11.6, 92, 17.2, dark); this.ring(91, 15.2, 91, 17.4, wall); this.ring(91, 17.4, 110, 32, conc); this.ring(110, 32, 111, 40, dark);
      this.ring(90, 40.5, 114, 43.5, new T.MeshLambertMaterial({ color: '#c9d2e4', side: ds })); this.ring(90, 39.6, 90, 41.2, new T.MeshBasicMaterial({ color: '#f7f3e4', side: ds, fog: false })); 
      const cols = new T.InstancedMesh(new T.CylinderGeometry(0.3, 0.3, 24, 6), dark, 36), M = new T.Object3D(); for (let i = 0; i < 36; i++) { const a = (i + 0.5) / 36 * TAU; M.position.set(Math.sin(a) * 104, 30, CENTER_Z + Math.cos(a) * 104); M.updateMatrix(); cols.setMatrixAt(i, M.matrix); } this.S.add(cols);
      // আলোকিত বক্স সারি
      const bx = tex(1024, 64, (g, w, h) => { g.fillStyle = '#1b2134'; g.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) { g.fillStyle = Math.random() < 0.8 ? '#ffe2a6' : '#7f8db0'; g.globalAlpha = 0.55 + Math.random() * 0.45; g.fillRect(i * 32 + 3, 14, 26, 34); g.globalAlpha = 1; g.fillStyle = '#2b2a3a'; for (let k = 0; k < 2; k++) if (Math.random() < 0.7) { const x = i * 32 + 7 + k * 12; g.beginPath(); g.arc(x, 32, 3, 0, 7); g.fill(); g.fillRect(x - 4, 35, 8, 13); } } }); bx.wrapS = T.RepeatWrapping; bx.repeat.x = 8;
      this.ring(91.8, 11.7, 91.8, 15.1, new T.MeshBasicMaterial({ map: bx, side: ds }));
      // বাউন্ডারির LED বোর্ড
      const board = (list, bg) => { const t = tex(4096, 96, (g, w, h) => { let x = 0; const n = 8; for (let i = 0; i < n; i++) { const [s, b, f] = list[i % list.length]; g.fillStyle = b; g.fillRect(i * w / n, 0, w / n + 1, h); g.fillStyle = f; g.font = `800 66px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, (i + 0.5) * w / n, h / 2 + 6); } }); t.wrapS = T.RepeatWrapping; t.repeat.set(-4, 1); return t; };
      this.led = { ads: board([['ঘরের মাঠ', '#0d3b2e', '#f6f4ea'], ['নদীর চা', '#c42f2a', '#fff'], ['ঝালমুড়ি কর্নার', '#f3c14b', '#3a1d12'], ['পাড়ার ব্যাট হাউস', '#1f3f8f', '#fff']]), four: board([['চার!', '#e23b34', '#fff'], ['চার!', '#fff', '#e23b34']]), six: board([['ছক্কা!', '#f6f4ea', '#0d3b2e'], ['ছক্কা!', '#0d7a4d', '#fff']]), out: board([['আউট!', '#1a1c2c', '#fff']]) };
      this.ledM = new T.MeshBasicMaterial({ map: this.led.ads, side: ds, toneMapped: false, color: '#d8d8d8' }); this.ring(70.5, 0.05, 70.5, 1.15, this.ledM, 128);
      // ফ্লাডলাইট
      const lamp = tex(256, 192, (g, w, h) => { g.fillStyle = '#3a4258'; g.fillRect(0, 0, w, h); for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) { const X = 16 + x * 32, Y = 16 + y * 32, q = g.createRadialGradient(X, Y, 2, X, Y, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.6, '#fffbe8'); q.addColorStop(1, 'rgba(255,240,200,.1)'); g.fillStyle = q; g.beginPath(); g.arc(X, Y, 15, 0, 7); g.fill(); } });
      const glow = tex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,250,232,.95)'); q.addColorStop(0.16, 'rgba(255,246,220,.5)'); q.addColorStop(0.5, 'rgba(220,214,255,.12)'); q.addColorStop(1, 'rgba(200,200,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }); this.glowT = glow;
      for (const a of [-0.52, 0.52, -1.35, 1.35, -2.4, 2.4]) { const x = Math.sin(a) * 122, z = CENTER_Z - Math.cos(a) * 122, p = new T.Mesh(new T.CylinderGeometry(0.7, 1.3, 66, 8), dark); p.position.set(x, 33, z); this.S.add(p); const f = new T.Mesh(new T.PlaneGeometry(17, 12), new T.MeshBasicMaterial({ map: lamp, fog: false, toneMapped: false })); f.position.set(x, 68, z); f.lookAt(0, 0, CENTER_Z); this.S.add(f); const s = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); s.position.set(x * 0.985, 68, (z - CENTER_Z) * 0.985 + CENTER_Z); s.scale.setScalar(62); this.S.add(s); (this.glows = this.glows || []).push(s); }
      // বড় পর্দা
      this.scr = document.createElement('canvas'); this.scr.width = 1024; this.scr.height = 416; this.scrT = new T.CanvasTexture(this.scr); this.scrT.colorSpace = T.SRGBColorSpace; const fr = new T.Mesh(new T.BoxGeometry(33.5, 14.6, 0.8), dark); fr.position.set(0, 25.4, CENTER_Z - 92); this.S.add(fr); const sm = new T.Mesh(new T.PlaneGeometry(32, 13), new T.MeshBasicMaterial({ map: this.scrT, fog: false, toneMapped: false })); sm.position.set(0, 25.4, CENTER_Z - 91.5); this.S.add(sm);
      const ssc = new T.Mesh(new T.BoxGeometry(15, 7.6, 0.3), new T.MeshLambertMaterial({ color: '#0b0e14' })); ssc.position.set(0, 4.3, CENTER_Z - 72.5); this.S.add(ssc); const sf = new T.Mesh(new T.BoxGeometry(15.6, 0.3, 0.5), wall); sf.position.set(0, 8.2, CENTER_Z - 72.5); this.S.add(sf);
    }
    crowd() {
      const off = [], col = [], sd = [], c = new T.Color(), pal = ['#0f8f56', '#0f8f56', '#e23b34', '#e23b34', '#f6f4ea', '#f6f4ea', '#f2b632', '#2d6fd0', '#e9793a', '#8d55c4', '#33b0b5', '#d64a86'];
      const tier = (r0, y0, r1, y1, rows) => { for (let j = 0; j < rows; j++) { const u = (j + 0.5) / rows, r = lerp(r0, r1, u), y = lerp(y0, y1, u), n = Math.floor(TAU * r / 0.86); for (let i = 0; i < n; i++) { const a = (i + (j & 1) * 0.5) / n * TAU, sec = (a / TAU * 36) % 1; if (sec < 0.035 || sec > 0.965 || Math.random() < 0.05) continue; const fa = Math.abs(((a + TAU) % TAU) - Math.PI); if (r > 90 && fa < 0.19 && y < 33) continue; if (r < 84 && fa < 0.095) continue; off.push(Math.sin(a) * r, y + 0.42, CENTER_Z + Math.cos(a) * r, a); c.set(pal[Math.floor(Math.random() * pal.length)]); const l = 0.62 + 0.38 * (1 - u) + (Math.random() - 0.5) * 0.2; col.push(c.r * l, c.g * l, c.b * l); sd.push(Math.random()); } } };
      tier(77, 3, 91.4, 11.3, 13); tier(92, 18.2, 109.4, 31.6, 15);
      const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(0.92, 1.25); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; g.setAttribute('o', new T.InstancedBufferAttribute(new Float32Array(off), 4)); g.setAttribute('c', new T.InstancedBufferAttribute(new Float32Array(col), 3)); g.setAttribute('s', new T.InstancedBufferAttribute(new Float32Array(sd), 1)); g.instanceCount = sd.length;
      this.crM = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: { value: 0 }, e: { value: 0 }, b: { value: 0.82 } }, vertexShader: `attribute vec4 o;attribute vec3 c;attribute float s;uniform float t,e;varying vec3 k;varying vec2 u;varying float q,a;void main(){k=c;u=uv;q=s;float w=clamp(e*1.6-s*.6,0.,1.);a=w;vec3 p=o.xyz;float j=abs(sin(t*(5.+s*3.)+s*40.))*.42*w+sin(t*.7+s*30.)*.02;vec3 r=vec3(cos(o.w),0.,-sin(o.w));p+=r*(position.x+sin(t*.9+s*50.)*.03)+vec3(0.,position.y+j,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 k;varying vec2 u;varying float q,a;uniform float t,b;void main(){vec2 p=(u-vec2(.5,.0))*vec2(.92,1.25);float h=length(p-vec2(0.,.80));vec3 sk=mix(vec3(.42,.25,.15),vec3(.72,.48,.32),fract(q*7.));vec3 c;float al=0.;if(h<.125){al=1.;c=p.y>.83?vec3(.05,.035,.03):sk;}else if(abs(p.x)<.215-.25*max(0.,p.y-.52)&&p.y<.68){al=1.;c=k*(.75+.35*u.y);}
        if(a>.25){float x=abs(p.x);float d=abs(x-(.2+.09*(p.y-.6)/.5));if(p.y>.55&&p.y<1.12&&d<.045){al=1.;c=p.y>.82?sk:k;}}
        if(al<.5)discard;float f=step(.993,fract(q*91.+floor(t*3.+q*9.)*.137));c=mix(c,vec3(3.),f*step(h,.2));gl_FragColor=vec4(c*b,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` });
      const m = new T.Mesh(g, this.crM); m.frustumCulled = false; this.S.add(m);
      // পতাকা
      this.flagM = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: { value: 0 }, m: { value: tex(128, 80, (g) => { g.fillStyle = '#0b7a4b'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#f6f4ea'; for (let i = 0; i < 3; i++) { g.beginPath(); for (let x = 0; x <= 128; x += 4) g.lineTo(x, 26 + i * 14 + Math.sin(x / 11 + i) * 4); for (let x = 128; x >= 0; x -= 4) g.lineTo(x, 32 + i * 14 + Math.sin(x / 11 + i) * 4); g.fill(); } }) } }, vertexShader: 'uniform float t;varying vec2 u;varying float s;void main(){u=uv;vec3 p=position;float a=t*5.+modelMatrix[3].x;p.z+=sin(p.x*1.6-a)*.32*uv.x;p.y+=sin(p.x*1.1-a*.8)*.18*uv.x;s=.85+.25*cos(p.x*1.6-a);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform sampler2D m;varying vec2 u;varying float s;void main(){gl_FragColor=vec4(texture2D(m,u).rgb*s,1.);\n#include <colorspace_fragment>\n}' });
      const fg = new T.PlaneGeometry(4.2, 2.6, 14, 4); fg.translate(2.1, 0, 0); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + 0.21, up = i % 2, r = up ? 97 : 83, f = new T.Mesh(fg, this.flagM); f.position.set(Math.sin(a) * r, up ? 25.5 : 9, CENTER_Z + Math.cos(a) * r); f.rotation.y = a; this.S.add(f); }
    }
    props() {
      const wood = new T.MeshLambertMaterial({ color: '#f0d9a8', emissive: '#3a2a12' }), sg = new T.CylinderGeometry(0.019, 0.019, 0.711, 10), bg = new T.CylinderGeometry(0.011, 0.011, 0.11, 6).rotateZ(Math.PI / 2); this.st = [];
      for (const z of [0, -PITCH]) { const e = { p: [], z }; for (let i = -1; i < 2; i++) { const m = new T.Mesh(sg, wood); m.position.set(i * 0.095, 0.355, z); this.S.add(m); e.p.push(m); } for (const x of [-0.05, 0.05]) { const m = new T.Mesh(bg, wood); m.position.set(x, 0.72, z); this.S.add(m); e.p.push(m); } e.home = e.p.map(m => m.position.clone()); this.st.push(e); }
    }
    breakStumps(i, dir) { const e = this.st[i || 0]; e.v = e.p.map((m, k) => ({ v: new T.Vector3((Math.random() - 0.5) * 1.6 + (dir || 0), k > 2 ? rand(2.4, 3.6) : rand(0.6, 1.6), k > 2 ? rand(0.6, 2) : rand(0.5, 1.4)), w: new T.Vector3(rand(2, 5), rand(-3, 3), rand(-4, 4)), on: k > 2 || Math.random() < 0.75 })); }
    resetStumps() { for (const e of this.st) { e.v = null; e.p.forEach((m, k) => { m.position.copy(e.home[k]); m.rotation.set(0, 0, 0); }); } }
    players() {
      const skins = ['#8a5a3b', '#a06a45', '#74482e', '#94613f', '#b07b54'], kit = () => ({ skin: skins[Math.floor(Math.random() * 5)], shirt: '#1d4fb3', pants: '#173f92', cap: '#f2b632', hat: 'cap' });
      this.f = []; for (let i = 0; i < 9; i++) { const p = new Player(kit()); p.role = 'f'; this.S.add(p.g); this.f.push(p); }
      this.kp = new Player({ ...kit(), hat: 'wide', cap: '#1d4fb3', gloves: '#f2b632', bigGloves: true, pads: '#e9edf5' }); this.kp.role = 'keeper'; this.S.add(this.kp.g);
      this.bw = new Player({ ...kit(), hat: 'none' }); this.bw.role = 'bowler'; this.S.add(this.bw.g);
      this.ns = new Player({ skin: skins[1], shirt: '#0b7a4b', pants: '#0a5f3c', cap: '#0b5f3c', hat: 'helmet', gloves: '#f6f4ea', pads: '#f6f4ea' }); this.S.add(this.ns.g); const b = this.mkBat(); b.scale.setScalar(0.95); b.position.set(0, -0.3, 0.05); b.rotation.x = -2.0; this.ns.arm.R.e.add(b);
      this.um = new Player({ skin: skins[3], shirt: '#f3f1ea', pants: '#20242e', hat: 'wide', cap: '#f3f1ea', shoe: '#22252c' }); this.S.add(this.um.g); this.um.g.position.set(-0.2, 0, -PITCH - 2.6);
      this.all = [...this.f, this.kp, this.bw, this.ns, this.um]; for (const p of this.all) { p.home = new T.Vector3(); p.mode = 'ready'; }
    }
    /* ফিল্ডারদের জায়গা; jump=true হলে সাথে সাথে */
    placeField(fs, hand, spin, jump) {
      const used = new Set(); if (jump) fs.forEach((f, i) => { this.f[i].spot = f; }); else { // কাছের জন কাছের জায়গায় যায়
        const free = [...this.f]; for (const f of fs) { let b = 0, d = 1e9; free.forEach((p, i) => { const q = Math.hypot(p.g.position.x - f.x, p.g.position.z - f.z); if (q < d) { d = q; b = i; } }); free.splice(b, 1)[0].spot = f; } }
      for (const p of this.f) { p.home.set(p.spot.x, 0, p.spot.z); if (jump) p.g.position.copy(p.home); p.mode = 'home'; }
      this.kp.home.set(0.25 * hand, 0, spin ? 1.7 : 12.5); if (jump) this.kp.g.position.copy(this.kp.home); this.kp.mode = 'home'; this.hand = hand; this.ns.home.set(-1.75 * (this.arm || 1), 0, -PITCH + 0.75); this.ns.g.position.copy(this.ns.home); this.ns.mode = 'stand';
    }
    startRunup(b) { this.arm = b.arm; this.bwKind = b.kind; const pace = b.kind === 'pace'; this.runT = pace ? 3.0 : 1.9; this.runV = pace ? 6.1 : 3.4; this.ns.home.set(-1.75 * b.arm, 0, -PITCH + 0.75); this.ns.g.position.copy(this.ns.home); this.bw.g.position.copy(this.bowlerPos(-this.runT)); this.bw.g.rotation.y = 0; this.bw.mode = 'bowl'; this.setBowler(-this.runT); }
    bowlerPos(t) { const v = this.runV, x = 0.68 * this.arm; let z; if (t < -0.3) z = -19.25 - 0.3 * v * 0.8 + (t + 0.3) * v; else if (t < 0) z = -19.25 + t * v * 0.8; else { const u = Math.min(t, 1); z = -19.25 + v * 0.8 * (u - 0.5 * u * u); } return new T.Vector3(x + (t > 0 ? 0.55 * this.arm * ss(t) : 0), 0, z); }
    setBowler(t) {
      const p = this.bw; p.g.position.copy(this.bowlerPos(t)); const start = -this.runT; let run = Player.run(-(t) * (this.bwKind === 'pace' ? 10.2 : 7.6) * -1, this.bwKind === 'pace' ? 1 : 0.62);
      if (t < start + 0.35) { const u = ss((t - start) / 0.35), s = Player.P.stand; run = run.map((v, i) => lerp(s[i] || 0, v, u)); }
      let pose = t < -0.62 ? run : actionPose(t, PACE, run); if (this.arm < 0 && t >= -0.62) pose = Player.mirror(actionPose(t, PACE, Player.mirror(run))); p.set(pose);
    }
    handPos(o) { const h = this.bw.arm[this.arm > 0 ? 'R' : 'L'].h; this.bw.g.updateWorldMatrix(true, true); return h.getWorldPosition(o || new T.Vector3()); }
    ballKit() {
      const bt = tex(256, 128, (g) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#1c6b3f'; g.lineWidth = 4; g.setLineDash([5, 4]); for (const y of [58, 64, 70]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } });
      this.ball = new T.Mesh(new T.SphereGeometry(0.037, 20, 14), new T.MeshLambertMaterial({ map: bt, emissive: '#8c8a80' })); this.ball.visible = false; this.S.add(this.ball);
      this.halo = new T.Sprite(new T.SpriteMaterial({ map: this.glowT, transparent: true, depthWrite: false, opacity: 0.55, blending: T.AdditiveBlending, fog: false })); this.S.add(this.halo); this.halo.visible = false;
      this.bsh = new T.Mesh(GEO.shadow, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 30); q.addColorStop(0, 'rgba(20,12,4,.7)'); q.addColorStop(1, 'rgba(20,12,4,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }) })); this.bsh.scale.setScalar(0.24); this.bsh.renderOrder = 3; this.bsh.visible = false; this.S.add(this.bsh);
      this.tn = 26; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.tn * 6), 3)); const al = new Float32Array(this.tn * 2); for (let i = 0; i < this.tn; i++) al[i * 2] = al[i * 2 + 1] = Math.pow(1 - i / (this.tn - 1), 1.6); g.setAttribute('a', new T.BufferAttribute(al, 1)); const ix = []; for (let i = 0; i < this.tn - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
      this.trail = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: new T.Color('#fff4dc') }, o: { value: 0.6 } }, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float o;varying float v;void main(){gl_FragColor=vec4(c,v*o);}' })); this.trail.frustumCulled = false; this.trail.visible = false; this.S.add(this.trail); this.tp = [];
      // কোথায় ড্রপ পড়বে তার চিহ্ন
      const flat = (ge, c, o) => { const m = new T.Mesh(ge.rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: T.DoubleSide })); m.renderOrder = 4; return m; };
      this.mk = new T.Group(); this.mkDot = flat(new T.CircleGeometry(0.085, 28), '#e8202e', 0.95); this.mkRing = flat(new T.RingGeometry(0.15, 0.2, 40), '#ffffff', 1); this.mkBand = flat(new T.RingGeometry(0.2, 0.245, 40), '#e8202e', 0.95); this.mkOut = flat(new T.RingGeometry(0.93, 1, 48), '#e8202e', 0.9); this.mk.add(this.mkDot, this.mkRing, this.mkBand, this.mkOut); this.mk.position.y = 0.022; this.mk.visible = false; this.S.add(this.mk);
      this.zone = flat(new T.PlaneGeometry(1.7, 0.1), '#ffffff', 0); this.zone.position.set(0, 0.02, C.CONTACT_Z); this.S.add(this.zone);
      this.marks = []; const mt = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: '#5a3f1f', opacity: 0.42 }); for (let i = 0; i < 18; i++) { const m = new T.Mesh(new T.CircleGeometry(0.05, 14).rotateX(-Math.PI / 2), mt); m.position.y = 0.014; m.scale.z = 1.8; m.visible = false; m.renderOrder = 2; this.S.add(m); this.marks.push(m); } this.mi = 0;
      this.dustN = 40; const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(new Float32Array(this.dustN * 3), 3)); this.dust = new T.Points(dg, new T.PointsMaterial({ size: 0.09, map: this.glowT, transparent: true, depthWrite: false, color: '#e8d3a4', opacity: 0 })); this.dust.frustumCulled = false; this.S.add(this.dust); this.dv = []; this.dl = 0;
    }
    puff(x, y, z, n, c) { const p = this.dust.geometry.attributes.position; this.dv = []; for (let i = 0; i < this.dustN; i++) { p.setXYZ(i, x, y, z); const a = Math.random() * TAU, s = Math.random() * n; this.dv.push([Math.cos(a) * s, Math.random() * n * 1.1, Math.sin(a) * s + 0.4]); } p.needsUpdate = true; this.dl = 0.55; this.dust.material.color.set(c || '#e8d3a4'); }
    showMark(d) { this.mk.visible = true; this.mk.position.x = d.pitch.x; this.mk.position.z = d.pitch.z; }
    leaveMark(d) { const m = this.marks[this.mi++ % this.marks.length]; m.position.x = d.pitch.x; m.position.z = d.pitch.z; m.visible = true; }
    mkBat() {
      const g = new T.Group(), will = new T.MeshLambertMaterial({ color: '#ecd3a0', emissive: '#2a1c08', transparent: true }), s = new T.Shape(); s.moveTo(-0.05, 0); s.quadraticCurveTo(-0.054, -0.04, -0.054, -0.08); s.lineTo(-0.054, -0.5); s.quadraticCurveTo(-0.05, -0.56, 0, -0.565); s.quadraticCurveTo(0.05, -0.56, 0.054, -0.5); s.lineTo(0.054, -0.08); s.quadraticCurveTo(0.054, -0.04, 0.05, 0); s.lineTo(0.016, 0.04); s.lineTo(-0.016, 0.04); s.closePath();
      const bl = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.005, bevelSegments: 2 }), will); bl.position.set(0, -0.17, -0.011); g.add(bl); const sp = new T.Mesh(new T.CylinderGeometry(0.014, 0.03, 0.46, 4), will); sp.position.set(0, -0.42, 0.024); sp.scale.x = 1.5; g.add(sp);
      const h = new T.Mesh(new T.CylinderGeometry(0.0175, 0.0165, 0.31, 12), new T.MeshLambertMaterial({ color: '#d9322c', transparent: true })); h.position.y = -0.01; g.add(h); for (const [y, c, w] of [[-0.3, '#0b7a4b', 0.11], [-0.36, '#d9322c', 0.11]]) { const q = new T.Mesh(new T.BoxGeometry(w * 0.97, 0.035, 0.002), new T.MeshBasicMaterial({ color: c, transparent: true })); q.position.set(0, y, -0.021); g.add(q); } return g;
    }
    batKit() { this.bat = this.mkBat(); this.bat.visible = false; this.S.add(this.bat); this.batS = { p: new T.Vector3(0.4, 0.95, -0.55), d: new T.Vector3(0.1, 0.9, 0.3) }; this.batOn = true; this.batA = 0.6; }
    setBat(x, y, a, depth, k, solid) { const s = this.batS; s.p.lerp(new T.Vector3(x, y, -0.62), k); s.d.lerp(new T.Vector3(Math.cos(a), Math.sin(a), -depth).normalize(), k).normalize(); this.batA += ((solid ? 1 : 0.4) - this.batA) * 0.25; }
    drawBat() { const b = this.bat, s = this.batS; b.visible = this.batOn && !this.menu; if (!b.visible) return; b.position.copy(s.p); const y = s.d.clone().negate(), zb = new T.Vector3(0, 0, 1), xb = new T.Vector3().crossVectors(y, zb); if (xb.lengthSq() < 1e-4) xb.set(1, 0, 0); xb.normalize(); zb.crossVectors(xb, y).normalize(); b.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(xb, y, zb)); b.children.forEach(c => { c.material.opacity = this.batA; }); }

    setBall(p, on, trail) {
      const b = this.ball; b.visible = this.halo.visible = this.bsh.visible = on !== false; if (on === false) { this.trail.visible = false; this.tp = []; return; }
      b.position.set(p.x, p.y, p.z); const d = b.position.distanceTo(this.cam.position), k = 1.15 + clamp((d - 2) / 14, 0, 1) * 1.15 + clamp((d - 14) / 60, 0, 1) * 8; b.scale.setScalar(k); this.halo.position.copy(b.position); this.halo.scale.setScalar(0.17 * k); this.bsh.position.set(p.x, 0.016, p.z); this.bsh.scale.setScalar(0.12 * k + p.y * 0.05); this.bsh.material.opacity = clamp(1 - p.y / 14, 0.12, 0.9); b.rotation.x += 0.4;
      if (trail) { this.tp.unshift(b.position.clone()); if (this.tp.length > this.tn) this.tp.pop(); const a = this.trail.geometry.attributes.position, side = new T.Vector3(), v = new T.Vector3(); for (let i = 0; i < this.tn; i++) { const q = this.tp[Math.min(i, this.tp.length - 1)], n = this.tp[Math.min(i + 1, this.tp.length - 1)], m = this.tp[Math.max(0, Math.min(i, this.tp.length - 1) - 1)]; v.subVectors(m, n); side.subVectors(this.cam.position, q).cross(v).normalize().multiplyScalar(0.03 * k * (1 - i / this.tn)); a.setXYZ(i * 2, q.x + side.x, q.y + side.y, q.z + side.z); a.setXYZ(i * 2 + 1, q.x - side.x, q.y - side.y, q.z - side.z); } a.needsUpdate = true; this.trail.visible = this.tp.length > 2; }
    }
    /* চোখ: kind = menu | field | run | ball | hit | stumps */
    eye(kind, o) { this.ek = kind; this.eo = o || {}; }
    updateEye(dt) {
      const s = this.hand || 1, pos = new T.Vector3(-0.13 * s, 1.62, 0.9), L = new T.Vector3(0, 1.2, -PITCH); let f = 46, k = 4.5; const o = this.eo, asp = this.cam.aspect;
      if (this.ek === 'menu' && asp > 1.15) { const w = this.R.domElement.clientWidth, h = this.R.domElement.clientHeight; this.cam.setViewOffset(w, h, -w * 0.2, 0, w, h); this.vo = 1; } else if (this.vo) { this.cam.clearViewOffset(); this.vo = 0; }
      if (this.ek === 'menu') { const a = Math.sin(this.time * 0.07) * 0.22; pos.set(0, 1.9, 3.2); L.set(Math.sin(a) * 40, 9.5, -Math.cos(a) * 40); f = 62; k = 1.4; }
      else if (this.ek === 'field') { const a = Math.sin(this.time * 0.5) * 0.12; L.set(Math.sin(a) * 40, 6.2, -40); f = 56; k = 2.4; }
      else if (this.ek === 'run') { L.set(this.bw.g.position.x * 0.6, 1.25, -PITCH); f = lerp(48, 27, ss(o.u || 0)); L.y = lerp(3.2, 1.0, ss((o.u || 0) * 1.3)); k = 4; }
      else if (this.ek === 'ball') { const u = o.u || 0; f = lerp(43, 60, ss(u * 1.1)); L.set(lerp(0, this.ball.position.x * 0.4, u), lerp(-0.3, -0.6, u * u), lerp(-15, -3.6, u)); k = 9; }
      else if (this.ek === 'hit') { L.copy(this.ball.position); const d = L.distanceTo(pos); L.y = Math.max(0.4, L.y); if (d < 8) L.y = lerp(1.0, L.y, d / 8); f = lerp(58, 25, ss((d - 8) / 62)); k = o.k || 7; }
      else if (this.ek === 'stumps') { pos.set(-0.25 * s, 1.75, 1.55); L.set(0, 0.35, -0.3); f = 56; k = 6; }
      else if (this.ek === 'sky') { L.set(0, 17, -60); f = 58; k = 2.6; }
      else if (this.ek === 'end') { L.set(0.2, 0.7, -PITCH); f = 17; k = 5; }
      else if (this.ek === 'umpire') { L.set(-0.1, 1.25, -PITCH - 2.6); f = 15; k = 3.2; }
      if (asp < 1) f = Math.min(78, 2 * Math.atan(Math.tan(f * Math.PI / 360) * lerp(1, 1.5, clamp((1 - asp) / 0.55, 0, 1))) * 180 / Math.PI);
      const u = 1 - Math.exp(-dt * k); this.cam.position.lerp(pos, 1 - Math.exp(-dt * 5)); if (this.shake > 0) { this.shake -= dt; this.cam.position.x += (Math.random() - 0.5) * 0.05 * this.shake * 4; this.cam.position.y += (Math.random() - 0.5) * 0.05 * this.shake * 4; }
      const a = this.look.clone().sub(this.cam.position), b = L.clone().sub(this.cam.position), la = a.length(), lb = b.length(); a.normalize(); b.normalize(); const ang = a.angleTo(b); if (ang > 1e-4) { let ax = a.clone().cross(b); if (ax.lengthSq() < 1e-6) ax.set(0, 1, 0); if (ang > 2.2) ax.set(0, Math.sign(ax.y || 1), 0); a.applyAxisAngle(ax.normalize(), ang * u); } this.look.copy(this.cam.position).add(a.multiplyScalar(lerp(la, lb, u)));
      this.fov += (f - this.fov) * (1 - Math.exp(-dt * Math.min(k, 6))); this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); this.cam.lookAt(this.look);
    }
    /* দৌড়ে যাওয়া: ফিল্ডার p কে লক্ষ্যের দিকে */
    go(p, x, z, v, dt) { const g = p.g.position, dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz), s = Math.min(d, v * dt); if (d > 0.05) { g.x += dx / d * s; g.z += dz / d * s; const ry = Math.atan2(dx, dz); let e = ry - p.g.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); p.g.rotation.y += e * Math.min(1, dt * 12); p.phase += dt * (v > 4 ? 10.5 : 6.5); p.to(Player.run(p.phase, v > 4 ? 1 : 0.5), 0.5); return false; } return true; }
    face(p, x, z, dt) { const ry = Math.atan2(x - p.g.position.x, z - p.g.position.z); let e = ry - p.g.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); p.g.rotation.y += e * Math.min(1, dt * 7); }
    update(dt) {
      this.time += dt; this.excite += (this.exT - this.excite) * Math.min(1, dt * 3); this.crM.uniforms.t.value = this.time; this.crM.uniforms.e.value = this.excite; this.flagM.uniforms.t.value = this.time; this.fw.material.uniforms.t.value = this.time; this.fw.material.uniforms.h.value = this.R.domElement.height; this.ledM.map.offset.x += dt * (this.ledM.map === this.led.ads ? 0.006 : 0.12);
      for (const p of this.all) {
        if (p.mode === 'home') { const d = p.home.distanceTo(p.g.position); if (this.go(p, p.home.x, p.home.z, d > 6 ? 7.5 : 3, dt)) { this.face(p, 0, -1, dt); p.to(this.crouch ? Player.P.ready : Player.P.stand, Math.min(1, dt * 5)); } }
        else if (p.mode === 'stand') { this.face(p, 0, p === this.um ? 0 : -1, dt); p.to(Player.P.stand, Math.min(1, dt * 6)); }
        else if (p.mode === 'pose') { if (p.faceTo) this.face(p, p.faceTo[0], p.faceTo[1], dt); let q = p.pose; if (p.wave) { q = [...q]; q[3] = 0.9; q[4] = 0.9 + Math.sin(this.time * 9) * 0.6; q[5] = 0.5; } p.to(q, Math.min(1, dt * 9)); }
      }
      for (const e of this.st) if (e.v) e.p.forEach((m, k) => { const v = e.v[k]; if (!v.on) return; v.v.y -= 9.8 * dt; m.position.addScaledVector(v.v, dt); m.rotation.x += v.w.x * dt; m.rotation.z += v.w.z * dt; if (m.position.y < 0.03) { m.position.y = 0.03; v.v.multiplyScalar(0.4); v.v.y = Math.abs(v.v.y) * 0.3; v.w.multiplyScalar(0.4); } });
      if (this.dl > 0) { this.dl -= dt; const p = this.dust.geometry.attributes.position; this.dv.forEach((v, i) => { p.setXYZ(i, p.getX(i) + v[0] * dt, Math.max(0.02, p.getY(i) + v[1] * dt), p.getZ(i) + v[2] * dt); v[1] -= 2.5 * dt; }); p.needsUpdate = true; this.dust.material.opacity = clamp(this.dl * 1.5, 0, 0.75); } else this.dust.material.opacity = 0;
      this.updateEye(dt); this.drawBat(); this.R.render(this.S, this.cam);
    }
    setLed(k) { this.ledM.map = this.led[k] || this.led.ads; this.ledM.needsUpdate = true; }
    screen(d) { // d: {title,score,sub,line}
      const g = this.scr.getContext('2d'), w = 1024, h = 416; g.fillStyle = '#0d3227'; g.fillRect(0, 0, w, h); g.fillStyle = '#0a271f'; g.fillRect(0, 0, w, 84); g.fillStyle = '#f6f4ea'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `700 52px ${FONT}`; g.fillText(d.title, 34, 48); g.textAlign = 'right'; g.fillText(d.right || '', w - 34, 48); g.textAlign = 'center';
      if (d.big) { g.fillStyle = '#e8362f'; g.fillRect(0, 84, w, h - 84); g.fillStyle = '#fff'; g.font = `800 250px ${FONT}`; g.fillText(d.big, w / 2, 270); } else { g.font = `800 190px ${FONT}`; g.fillText(d.score, w / 2, 205); g.font = `600 58px ${FONT}`; g.fillStyle = '#ffd98a'; g.fillText(d.sub || '', w / 2, 354); } this.scrT.needsUpdate = true;
    }
    resize() { const c = this.R.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    quality(d) { this.dpr = clamp(this.dpr * d, 0.7, Math.min(devicePixelRatio || 1, 1.75)); this.R.setPixelRatio(this.dpr); this.resize(); }
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  window.World = World; window.Player3D = Player; window.bn = bn;
})();
