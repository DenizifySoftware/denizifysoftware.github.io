/* ==========================================================================
   Kuyumcum TR tanıtım sayfası — etkileşim ve animasyonlar (derlemesiz, bağımlılıksız)
   • Ring: ham WebGL ışın izleme ile gerçek zamanlı 3D yüzük (Three.js kullanılmadı)
   • player: müşteri / yönetici / kasa ekranlarını sırayla oynatan sahne oynatıcı
   Tüm ekran verileri örnektir; gerçek müşteri bilgisi içermez.
   ========================================================================== */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ic = id => `<svg class="icon"><use href="#i-${id}"/></svg>`;
  const tr = (n, d = 2) => n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- nav, reveal ---------- */
  const nav = $('#nav');
  addEventListener('scroll', () => nav.classList.toggle('solid', scrollY > 24), { passive: true });
  $('#burger').addEventListener('click', e => {
    const o = $('#links').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o);
  });
  $$('#links a').forEach(a => a.addEventListener('click', () => $('#links').classList.remove('open')));
  $('#yil').textContent = new Date().getFullYear();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
    $$('.reveal').forEach(el => io.observe(el));
  } else $$('.reveal').forEach(el => el.classList.add('in'));

  /* ---------- 3D yüzük (WebGL ışın izleme) ---------- */
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uRes;uniform float uYaw,uPitch,uBand,uGem,uDist,uRough;uniform vec3 uMetal,uGemCol;
const float R=1.0;
float sdBand(vec3 p){float rr=length(p.xy)-R;float ta=.065;return (length(vec2(rr/ta,p.z/uBand))-1.)*ta;}
float gemY(){return R+.02+uGem*.75;}
float sdGem(vec3 p){
  vec3 g=p-vec3(0.,gemY(),0.);
  float e=max(max(abs(g.x),abs(g.z)),(abs(g.x)+abs(g.z))*.7071);
  float sy=g.y>0.?uGem*.7:uGem*.95;
  float d=(e/uGem+abs(g.y)/sy-1.)*min(uGem,sy)*.75;
  return max(d,g.y-sy*.62);
}
float sdProngs(vec3 p){
  vec3 q=p-vec3(0.,gemY(),0.);q.x=abs(q.x);q.z=abs(q.z);
  float a=uGem*.8;
  return length(q-vec3(a,.0,a))-.03;
}
vec2 map(vec3 p){
  float b=min(sdBand(p),sdProngs(p));float g=sdGem(p);
  return g<b?vec2(g,2.):vec2(b,1.);
}
vec3 env(vec3 d){
  float h=d.y*.5+.5;
  vec3 c=mix(vec3(.04,.03,.025),vec3(.62,.55,.45),smoothstep(0.,1.,h));
  c+=vec3(1.5)*smoothstep(.82,.96,dot(d,normalize(vec3(.5,.8,.4))));
  c+=vec3(.9,.95,1.)*1.3*smoothstep(.86,.98,dot(d,normalize(vec3(-.7,.3,.5))));
  c+=vec3(.8)*smoothstep(.9,.99,dot(d,normalize(vec3(.1,-.2,-1.))));
  c+=.55*smoothstep(0.,.05,.05-abs(d.y-.22))*(.55+.45*sin(d.x*3.+1.));
  c+=vec3(1.,.8,.5)*.9*smoothstep(.93,.99,dot(d,normalize(vec3(.2,-.9,.3))));
  return c;
}
vec3 nrm(vec3 p){vec2 e=vec2(1.,-1.)*.0012;return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  vec3 ro=uDist*vec3(sin(uYaw)*cos(uPitch),sin(uPitch),cos(uYaw)*cos(uPitch));
  vec3 ww=normalize(-ro),uu=normalize(cross(ww,vec3(0.,1.,0.))),vv=cross(uu,ww);
  vec3 rd=normalize(uv.x*uu+uv.y*vv+2.1*ww);
  float b=dot(ro,rd),c=dot(ro,ro)-2.6,h=b*b-c;
  if(h<0.){gl_FragColor=vec4(0.);return;}
  float t=-b-sqrt(h),tmax=-b+sqrt(h);float id=0.;
  for(int i=0;i<110;i++){
    vec2 m=map(ro+rd*t);
    if(m.x<.0007){id=m.y;break;}
    t+=m.x*.9;if(t>tmax)break;
  }
  if(id<.5){gl_FragColor=vec4(0.);return;}
  vec3 p=ro+rd*t,n=nrm(p);vec3 col;
  if(id<1.5){
    vec3 r=reflect(rd,n);
    float ao=.55+.45*clamp(map(p+n*.05).x/.05,0.,1.);
    vec3 e=mix(env(r),env(normalize(r+n*.6)),uRough);
    float fr=pow(1.+dot(rd,n),3.);
    col=uMetal*e*ao*.95+uMetal*.05+fr*.25;
  }else{
    vec3 rr=refract(rd,n,1./2.4);vec3 inner=reflect(rr,-n);
    vec3 L=normalize(vec3(.5,.8,.4));
    vec3 c=vec3(env(inner).r,env(normalize(inner+vec3(.05,0.,-.05))).g,env(normalize(inner-vec3(.05,.03,-.05))).b);
    c=c*uGemCol*1.25+pow(max(dot(inner,L),0.),10.)*2.2*mix(vec3(1.),uGemCol,.6);
    float fr=pow(1.+dot(rd,n),3.);
    col=c+env(reflect(rd,n))*(.22+fr*.6);
  }
  col=1.-exp(-col*1.25);col=pow(col,vec3(.4545));
  gl_FragColor=vec4(col,1.);
}`;
  const METALS = {
    sari: { n: 'Sarı altın', css: 'linear-gradient(135deg,#f7dc8a,#c5931c)', v: [1.0, .78, .34] },
    beyaz: { n: 'Beyaz altın', css: 'linear-gradient(135deg,#fff,#a9adb6)', v: [.92, .92, .95] },
    rose: { n: 'Rose altın', css: 'linear-gradient(135deg,#f6c0ae,#c47a68)', v: [.96, .62, .52] },
  };
  const GEMS = {
    pirlanta: { n: 'Pırlanta', css: 'linear-gradient(135deg,#fff,#bfe3ff)', v: [1, 1, 1] },
    zumrut: { n: 'Zümrüt', css: 'linear-gradient(135deg,#6ef0a8,#0e8a4d)', v: [.3, 1, .6] },
    yakut: { n: 'Yakut', css: 'linear-gradient(135deg,#ff7a8a,#b3122c)', v: [1, .28, .36] },
    safir: { n: 'Safir', css: 'linear-gradient(135deg,#8fb0ff,#1d3fa8)', v: [.35, .55, 1] },
  };
  class Ring {
    constructor(canvas, o = {}) {
      this.c = canvas; this.s = { yaw: .7, pitch: .3, auto: true, band: .16, gem: .2, metal: METALS.sari.v, gc: GEMS.pirlanta.v, rough: .05, dist: 3.5, speed: .45, ...o };
      this.run = false; this.vis = true; this.scale = Math.min(devicePixelRatio || 1, 1.6); this.ft = []; this.drag = null;
      const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
      if (!gl) { this.ok = false; canvas.closest('.stage,.cv3')?.classList.add('nogl'); return; }
      this.gl = gl; this.ok = true;
      const mk = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); this.ok = false; } return s; };
      const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!this.ok || !gl.getProgramParameter(pr, gl.LINK_STATUS)) { this.ok = false; canvas.closest('.stage,.cv3')?.classList.add('nogl'); return; }
      gl.useProgram(pr); this.pr = pr;
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      this.u = {}; ['uRes', 'uYaw', 'uPitch', 'uBand', 'uGem', 'uDist', 'uRough', 'uMetal', 'uGemCol'].forEach(n => this.u[n] = gl.getUniformLocation(pr, n));
      this.resize(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas);
      this.io = new IntersectionObserver(es => { this.vis = es[0].isIntersecting; if (this.vis) this.start(); }, { threshold: 0 }); this.io.observe(canvas);
      const el = canvas;
      el.addEventListener('pointerdown', e => { this.drag = { x: e.clientX, y: e.clientY, yaw: this.s.yaw, pitch: this.s.pitch }; el.setPointerCapture(e.pointerId); this.s.auto = false; });
      el.addEventListener('pointermove', e => { if (!this.drag) return; this.s.yaw = this.drag.yaw - (e.clientX - this.drag.x) * .01; if (e.pointerType === 'mouse') this.s.pitch = Math.max(-.2, Math.min(1.2, this.drag.pitch + (e.clientY - this.drag.y) * .008)); });
      const end = () => { if (this.drag) { this.drag = null; clearTimeout(this.rs); this.rs = setTimeout(() => { if (this.autoWanted !== false) this.s.auto = true; }, 2500); } };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      this.start();
    }
    resize() {
      const r = this.c.getBoundingClientRect(); const w = Math.max(2, Math.round(r.width * this.scale)), h = Math.max(2, Math.round(r.height * this.scale));
      if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; this.gl.viewport(0, 0, w, h); }
    }
    set(o) { Object.assign(this.s, o); }
    start() { if (!this.ok || this.run) return; this.run = true; this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); }
    frame(t) {
      if (!this.run) return;
      if (!this.vis || document.hidden) { this.run = false; return; }
      const dt = Math.min(.05, (t - this.last) / 1000); this.last = t;
      if (this.s.auto && !reduce) this.s.yaw += dt * this.s.speed;
      const gl = this.gl, s = this.s, u = this.u;
      gl.uniform2f(u.uRes, this.c.width, this.c.height); gl.uniform1f(u.uYaw, s.yaw); gl.uniform1f(u.uPitch, s.pitch);
      gl.uniform1f(u.uBand, s.band); gl.uniform1f(u.uGem, s.gem); gl.uniform1f(u.uDist, s.dist); gl.uniform1f(u.uRough, s.rough);
      gl.uniform3fv(u.uMetal, s.metal); gl.uniform3fv(u.uGemCol, s.gc);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.ft.push(dt); if (this.ft.length > 40) { const a = this.ft.reduce((x, y) => x + y) / this.ft.length; this.ft = []; if (a > .034 && this.scale > .6) { this.scale *= .8; this.resize(); } }
      requestAnimationFrame(t2 => this.frame(t2));
    }
    destroy() { this.run = false; this.ok = false; this.ro?.disconnect(); this.io?.disconnect(); try { this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { } }
  }

  // hero yüzüğü
  const hero = new Ring($('#heroRing'), { dist: 5.2 });
  // 3D atölye
  const lab = new Ring($('#labRing'), { dist: 5.2, yaw: .9 });
  const st = { metal: 'sari', gem: 'pirlanta' };
  function mkSw(box, data, key) {
    box.innerHTML = Object.entries(data).map(([k, v]) => `<button class="sw" type="button" data-k="${k}" aria-pressed="${st[key] === k}"><i style="background:${v.css}"></i>${v.n}</button>`).join('');
    box.addEventListener('click', e => { const b = e.target.closest('.sw'); if (!b) return; st[key] = b.dataset.k; $$('.sw', box).forEach(x => x.setAttribute('aria-pressed', x === b)); upd(); });
  }
  const gSize = $('#gemSize'), bandR = $('#band');
  function upd() {
    lab.set({ metal: METALS[st.metal].v, gc: GEMS[st.gem].v, gem: +gSize.value, band: +bandR.value });
    const ct = Math.pow(+gSize.value / .2, 3) * .5, mm = +bandR.value * 25, g = 1.2 + +bandR.value * 13.75;
    $('#gemOut').textContent = tr(ct) + ' ct'; $('#bandOut').textContent = tr(mm, 1) + ' mm';
    $('#spGram').textContent = tr(g, 1) + ' g'; $('#spGem').textContent = GEMS[st.gem].n; $('#spAyar').textContent = '14 ayar';
  }
  mkSw($('#metals'), METALS, 'metal'); mkSw($('#gems'), GEMS, 'gem');
  gSize.addEventListener('input', upd); bandR.addEventListener('input', upd);
  $('#spin').addEventListener('change', e => { lab.autoWanted = e.target.checked; lab.set({ auto: e.target.checked }); });
  upd();

  /* ---------- sahne oynatıcı ---------- */
  function player(root, scenes, chrome, dur = 6500) {
    const tabs = $('.tabs', root), scr = $('.scr', root) || $('.pos', root);
    tabs.innerHTML = scenes.map((s, i) => `<button class="tab" type="button" role="tab" aria-selected="false" data-i="${i}"><span class="n">${i + 1}</span><span><b>${s.t}${s.pilot ? ' <span class="chip chip--pilot" style="margin-left:.3rem">Pilot</span>' : ''}</b><p>${s.d}</p></span><i class="bar"></i></button>`).join('');
    let idx = -1, timer = null, vis = false, ctx = null;
    function clean() { if (ctx) { ctx.timers.forEach(clearTimeout); ctx.timers.forEach(clearInterval); ctx.rings.forEach(r => r.destroy()); } ctx = { timers: [], rings: [], after(fn, ms) { const t = setTimeout(fn, ms); this.timers.push(t); return t; }, every(fn, ms) { const t = setInterval(fn, ms); this.timers.push(t); return t; } }; }
    function show(i, user) {
      clearTimeout(timer); clean(); idx = i; const s = scenes[i];
      $$('.tab', tabs).forEach((b, k) => b.setAttribute('aria-selected', k === i));
      scr.innerHTML = chrome(s); const el = $('.scr__in, .pos__main', scr); s.init && s.init(el, ctx);
      const wait = user ? dur * 2.2 : dur; root.style.setProperty('--dur', wait + 'ms');
      if (vis) timer = setTimeout(() => show((idx + 1) % scenes.length), wait);
    }
    tabs.addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) show(+b.dataset.i, true); });
    const io = new IntersectionObserver(es => {
      vis = es[0].isIntersecting;
      if (vis && root.offsetParent !== null) show(idx < 0 ? 0 : idx); else { clearTimeout(timer); clean(); }
    }, { threshold: .3 });
    io.observe(root);
    root.reshow = () => { if (vis) show(idx < 0 ? 0 : idx); };
  }

  // ---- ortak parçalar
  const IMG = {
    ring: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="15" r="6"/><path d="m9.5 6 1.3-3h2.4l1.3 3-2.5 3z"/></svg>',
    bil: '<svg class="icon" viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="9" ry="5.5"/><ellipse cx="12" cy="12" rx="5" ry="2.8"/></svg>',
    kol: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 5c1 9 3 11 8 14 5-3 7-5 8-14"/><path d="m12 19-2-3 2-2 2 2z"/></svg>',
    kup: '<svg class="icon" viewBox="0 0 24 24"><path d="M8 3v4M16 3v4"/><path d="m8 7-3 5 3 6 3-6zm8 0-3 5 3 6 3-6z"/></svg>',
  };
  const custChrome = s => `<div class="sb"><span>9:41</span><span>●●● 5G</span></div><div class="scr__in">${s.html}</div>
    <div class="tabbar"><span class="${s.tb === 0 ? 'on' : ''}">${ic('home')}Canlı Fiyatlar</span><span class="${s.tb === 1 ? 'on' : ''}">${ic('calc')}Çevirici</span><span class="${s.tb === 2 ? 'on' : ''}">${ic('book')}Katalog</span><span class="${s.tb === 3 ? 'on' : ''}">${ic('user')}Hesabım</span></div>`;
  const admChrome = s => `<div class="sb"><span>9:41</span><span>●●● 5G</span></div><div class="scr__in">${s.html}</div>
    <div class="tabbar"><span class="${s.tb === 0 ? 'on' : ''}">${ic('home')}Pano</span><span class="${s.tb === 1 ? 'on' : ''}">${ic('box')}Ürünler</span><span class="${s.tb === 2 ? 'on' : ''}">${ic('chart')}Rapor</span><span class="${s.tb === 3 ? 'on' : ''}">${ic('mic')}Asistan</span></div>`;
  const posChrome = s => `<div class="pos__side">${['home', 'calc', 'box', 'file', 'book', 'bank'].map((n, i) => `<b class="${i === s.side ? 'on' : ''}">${ic(n)}</b>`).join('')}</div><div class="pos__main">${s.html}</div>`;
  const countUp = (el, to, ms, fmt) => { const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / ms); el.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); };
  const type = (ctx, el, txt, speed = 34, start = 0) => { el.classList.add('caret'); let i = 0; ctx.after(() => { ctx.every(() => { if (i >= txt.length) return; i++; el.firstChild ? el.firstChild.nodeValue = txt.slice(0, i) : el.textContent = txt.slice(0, i); }, speed); }, start); };

  /* ---------- MÜŞTERİ ---------- */
  const PR = [['HAS (örnek)', 'Altın', 2424.76, 2432.76], ['22 Ayar Bilezik', 'Altın', 2201.68, 2252.74], ['Çeyrek Altın', 'Altın', 3940.24, 4074.87], ['Gram 14 Ayar', 'Altın', 1417.30, 1450.10]];
  const cust = [
    { t: 'Canlı altın fiyatları', d: 'Has, ayarlı altın ve çeyrek için alış-satış fiyatları ana ekranda anlık güncellenir. "Satış için QR\'ım" ile mağazada hızlı işlem.', tb: 0,
      html: `<div class="app-h"><b>Kuyumcum TR</b><span>${ic('bell')}</span></div><div class="qrbtn">${ic('qr')} Satış için QR'ım</div>
      <div class="cards"><div class="pc"><small>HAS ALIŞ</small><b>${tr(PR[0][2])}</b></div><div class="pc"><small>HAS SATIŞ</small><b>${tr(PR[0][3])}</b></div><div class="pc"><small>USD ALIŞ</small><b>35,81</b></div></div>
      ${PR.map((r, i) => `<div class="pl" style="animation-delay:${i * .08}s"><div><b>${r[0]}</b><small>${r[1]}</small></div><div class="v"><small>Alış</small><span data-a="${i}">${tr(r[2])} ₺</span></div><div class="v up"><small>Satış</small><span data-s="${i}">${tr(r[3])} ₺</span></div></div>`).join('')}`,
      init(el, c) { const base = PR.map(r => [r[2], r[3]]); c.every(() => { const i = Math.floor(Math.random() * 4), d = (Math.random() - .45) * .0016; base[i][0] *= 1 + d; base[i][1] *= 1 + d; const a = $(`[data-a="${i}"]`, el), s = $(`[data-s="${i}"]`, el); if (!a) return; a.textContent = tr(base[i][0]) + ' ₺'; s.textContent = tr(base[i][1]) + ' ₺'; const row = a.closest('.pl'); row.classList.remove('flash-up', 'flash-down'); void row.offsetWidth; row.classList.add(d >= 0 ? 'flash-up' : 'flash-down'); }, 900); } },
    { t: 'Dolu katalog', d: 'Mağazanın güncel ürünleri; kategori, ayar ve gram bilgisiyle tek listede.', tb: 2,
      html: `<div class="app-h"><b>Ürün Kataloğu</b></div><div class="chips"><span class="ch on">Tümü</span><span class="ch">Yüzük</span><span class="ch">Bilezik</span><span class="ch">Kolye</span></div>
      <div class="grid2">${[['ring', 'Tektaş Yüzük', '14 ayar · 3,42 g', 1], ['bil', 'Burgulu Bilezik', '22 ayar · 12,50 g'], ['kol', 'Kalp Kolye', '14 ayar · 5,75 g'], ['kup', 'Zümrüt Küpe', '18 ayar · 4,10 g']].map((p, i) => `<div class="prod ${p[3] ? 'hl' : ''}" style="animation-delay:${i * .09}s"><div class="im">${IMG[p[0]]}</div><b>${p[1]}</b><small>${p[2]}</small></div>`).join('')}</div><span class="finger" style="left:52px;top:196px"></span>` },
    { t: 'Ürün detayı', d: 'Ayar, gram, açıklama ve fotoğraflar tek ekranda. 3D inceleme ve ayırtma buradan başlar.', tb: 2,
      html: `<div class="hero-im">${IMG.ring}<span class="badge3d">3D</span></div><div class="app-h"><b style="font-size:17px">Tektaş Yüzük</b></div><div class="ph"><span>14 ayar</span><span>3,42 g</span></div><p style="color:#6b6350;line-height:1.5">Beyaz altın, tek taşlı yüzük. Hediyelik kutusuyla teslim edilir.</p>
      <div class="row2" style="margin-top:auto"><div class="bt press">3D İncele</div><div class="bt fill">Ayırt</div></div>` },
    { t: '3D inceleme', d: 'Ürünü parmakla çevirin, her açıdan yakından görün. Satın almadan önce kararınız netleşir.', tb: 2,
      html: `<div class="app-h"><b>Tektaş Yüzük</b><span class="badge3d" style="position:static">3D</span></div><div class="cv3"><canvas></canvas><span>Döndürmek için sürükleyin</span></div>`,
      init(el, c) { const r = new Ring($('canvas', el), { dist: 8.4, speed: .9, band: .15, gem: .22 }); c.rings.push(r); } },
    { t: 'Mağazadan ayırtın', d: 'Beğendiğiniz ürünü tek dokunuşla ayırtın; mağaza talebi anında görür ve sizi bilgilendirir.', tb: 2,
      html: `<div class="app-h"><b>Ayırtma</b></div><div class="pl"><div><b>Tektaş Yüzük</b><small>14 ayar · 3,42 g</small></div><span style="color:#8a5200">${IMG.ring.replace('class="icon"', 'class="icon" style="width:26px;height:26px"')}</span></div>
      <div class="sheet"><b style="font-size:13px">Ürünü ayırt</b><div class="ph"><span>Mağaza</span><b>Örnek Kuyumculuk</b></div><p style="color:#6b6350;line-height:1.4">Mağaza talebinizi görür ve onaylar; size bildirim gelir.</p><div class="bt fill press" style="flex:none">Ayırtma talebi gönder</div></div>`,
      init(el, c) { c.after(() => { el.innerHTML = `<div class="ok" style="animation-delay:0s"><i>✓</i><b style="font-size:15px">Talebiniz mağazaya iletildi</b><span style="color:#6b6350">Onaylandığında bildirim alacaksınız</span></div>`; }, 2800); } },
    { t: 'Tamir randevusu', d: 'Tamir talebi oluşturun, mağazanın teklifini görün, size uygun günü ve saati seçin.', tb: 3,
      html: `<div class="app-h"><b>Tamir randevusu</b></div><div class="pl"><div><b>Yüzük daraltma</b><small>Teklif: Örnek Kuyumculuk</small></div><b style="color:#137333">Onaylandı</b></div>
      <b style="font-size:12px">Gün seçin</b><div class="days">${[['Sal', 14], ['Çar', 15, 1], ['Per', 16], ['Cum', 17]].map(d => `<div class="day ${d[2] ? 'sel' : ''}">${d[0]}<b>${d[1]}</b></div>`).join('')}</div>
      <b style="font-size:12px">Saat seçin</b><div class="slots">${['10:00', '11:30', '13:00', '14:30', '16:00', '17:30'].map((h, i) => `<div class="slot ${i === 3 ? 'sel' : ''}">${h}</div>`).join('')}</div><div class="bt fill press" style="margin-top:auto;flex:none">Randevuyu al</div>`,
      init(el, c) { c.after(() => { el.innerHTML = `<div class="ok" style="animation-delay:0s"><i>✓</i><b style="font-size:15px">Randevunuz oluşturuldu</b><span style="color:#6b6350">Çarşamba · 14:30</span></div>`; }, 3000); } },
    { t: 'Size özel kampanyalar', d: 'Doğum günü ve özel günlerde, mağazanın hazırladığı kişiye özel teklifler bildirim olarak gelir.', pilot: true, tb: 0,
      html: `<div class="app-h"><b>Bildirimler</b></div><div class="toast"><i>${ic('gift')}</i><div><b>Doğum gününüz kutlu olsun!</b><div style="color:#6b6350;font-size:11px;margin-top:2px">Örnek Kuyumculuk size özel bir teklif hazırladı.</div></div></div>
      <div class="coupon"><small>Size özel</small><b>%10 indirim</b><span style="color:#6b6350">Bu ay boyunca geçerli</span></div>` },
  ];

  /* ---------- YÖNETİCİ (mobil) ---------- */
  const adm = [
    { t: 'Pano', d: 'Günün satışı, bekleyen ayırtmalar ve canlı fiyat bandı açılışta karşınızda.', tb: 0,
      html: `<div class="app-h"><b>Merhaba</b><span style="color:#e3b44a">${ic('bell')}</span></div>
      <div class="kpi"><div class="card"><small>Bugünkü satış</small><b data-k>0 ₺</b></div><div class="card"><small>Bekleyen ayırtma</small><b>3</b></div></div>
      <div class="card"><small>Haftalık satış</small><div class="bars" style="margin-top:8px">${[38, 62, 48, 80, 56, 92, 70].map((h, i) => `<i style="--h:${h}%;--i:${i}"></i>`).join('')}</div></div>
      <div class="card" style="display:flex;justify-content:space-between"><span>HAS</span><b style="color:#34d399">2.432,76 ₺ ▲</b></div>`,
      init(el, c) { countUp($('[data-k]', el), 148320, 1400, v => tr(Math.round(v), 0) + ' ₺'); } },
    { t: 'Ayırtma bildirimi', d: 'Müşteri ürünü ayırttığı anda telefonunuza bildirim düşer. Tek dokunuşla onaylayın.', tb: 1,
      html: `<div class="app-h"><b>Ayırtmalar</b></div><div class="push"><i>E</i><div><b>Yeni ayırtma talebi</b><div style="color:#a79c82;font-size:11px">Elif D. · Tektaş Yüzük (14 ayar, 3,42 g)</div><span class="btn-s press" data-b>Onayla</span></div></div>
      <div class="card"><small>Bekleyen talepler</small><div class="li" style="--i:1"><div><b>Kalp Kolye</b><small>Ayşe K. · dün</small></div><span class="stk">Bekliyor</span></div><div class="li" style="--i:2"><div><b>Çift Alyans</b><small>Mehmet T. · dün</small></div><span class="stk">Bekliyor</span></div></div>`,
      init(el, c) { c.after(() => { const b = $('[data-b]', el); if (b) { b.textContent = 'Onaylandı ✓'; b.style.background = '#34d399'; } }, 2800); } },
    { t: 'Ürünler ve 3D', d: 'Ürünleri, stoğu ve fotoğrafları telefondan yönetin; ürünün 3D modelini oluşturun.', tb: 1,
      html: `<div class="app-h"><b>Ürünler</b><span class="chip" style="font-size:9px">+ Ürün ekle</span></div><div class="card" style="padding:6px 11px">${[['Tektaş Yüzük', '14 ayar · 3,42 g', 1, '3D hazır'], ['Burgulu Bilezik', '22 ayar · 12,50 g', 2, '3D hazır'], ['Kalp Kolye', '14 ayar · 5,75 g', 4, ''], ['Zümrüt Küpe', '18 ayar · 4,10 g', 3, ''], ['Çift Alyans', '14 ayar · 7,00 g', 6, '3D hazır']].map((p, i) => `<div class="li" style="--i:${i}"><div><b>${p[0]}</b><small>${p[1]}${p[3] ? ' · <span style="color:#34d399">' + p[3] + '</span>' : ''}</small></div><span class="stk">${p[2]} adet</span></div>`).join('')}</div>` },
    { t: 'Günlük rapor', d: 'Gün sonunda satış, ödeme türleri ve stok hareketleri tek raporda.', tb: 2,
      html: `<div class="app-h"><b>Gün sonu raporu</b></div><div class="donut" id="dn"><b>0%</b></div><small style="text-align:center">Ödeme dağılımı · Kart</small>
      <div class="card">${[['Nakit', '62.400 ₺'], ['Kart', '71.920 ₺'], ['Havale', '14.000 ₺']].map((r, i) => `<div class="li" style="--i:${i}"><b>${r[0]}</b><span class="stk">${r[1]}</span></div>`).join('')}</div>`,
      init(el, c) { const d = $('#dn', el); let k = 0; c.every(() => { if (k >= 48) return; k += 2; d.style.setProperty('--p', k + '%'); $('b', d).textContent = k + '%'; }, 24); } },
    { t: 'Sesli asistan', d: 'Konuşarak sorun: "Bugün kaç gram sattık?" Asistan verinize bakıp cevaplar. Yalnızca okuma yapar.', pilot: true, tb: 3,
      html: `<div class="app-h"><b>Asistan</b></div><div class="mic">${ic('mic').replace('class="icon"', 'class="icon" style="width:28px;height:28px"')}</div><div class="bub me" data-q></div><div class="bub" data-a style="visibility:hidden"></div>`,
      init(el, c) { type(c, $('[data-q]', el), 'Bugün kaç gram sattık?', 40, 400); c.after(() => { const a = $('[data-a]', el); a.style.visibility = 'visible'; type(c, a, 'Bugün toplam 38,4 gram ürün sattınız. En çok satan kategori: alyans.', 22, 0); }, 2200); } },
  ];

  /* ---------- KASA (PC) ---------- */
  const pos = [
    { t: 'Barkodla satış', d: 'Ürünün barkodunu okutun: ad, ayar, gram ve güncel fiyatla sepete düşer.', side: 1,
      html: `<div class="pos__top"><b>Satış</b><span class="pill">Kasa 1</span></div><div class="scanbox"><span>▮▮▮▮▯▮</span><span>999000000012 okutuluyor…</span></div><div class="cart" data-c></div><div class="tot"><span>Toplam</span><b data-t>0 ₺</b></div>`,
      init(el, c) { const cart = $('[data-c]', el), t = $('[data-t]', el); const add = (n, s, v, to) => { cart.insertAdjacentHTML('beforeend', `<div class="crow"><div><b>${n}</b><small>${s}</small></div><span></span><b>${tr(v, 0)} ₺</b></div>`); countUp(t, to, 700, x => tr(Math.round(x), 0) + ' ₺'); }; c.after(() => add('Tektaş Yüzük', '14 ayar · 3,42 g', 14620, 14620), 1500); c.after(() => add('Zincir', '14 ayar · 2,10 g', 4310, 18930), 3200); } },
    { t: 'Ödeme', d: 'Nakit, kart veya havale. Ödeme alındığında satış kapanır, stok ve defter kendiliğinden güncellenir.', side: 1,
      html: `<div class="pos__top"><b>Ödeme</b><span class="pill" data-s>Bekliyor</span></div><div class="tot"><span>Ödenecek</span><b>18.930 ₺</b></div><div class="pay"><div>Nakit</div><div class="sel">Kart</div><div>Havale</div></div><div class="crow" style="margin-top:auto"><div><b>Satışı tamamla</b><small>Fiş ve fatura hazırlanır</small></div><span></span><b style="color:#e3b44a">→</b></div>`,
      init(el, c) { c.after(() => { const s = $('[data-s]', el); s.textContent = 'Ödeme alındı ✓'; s.className = 'pill ok'; }, 2300); } },
    { t: 'Stok', d: 'Satılan ürün stoktan otomatik düşer; azalan ürünleri bir bakışta görürsünüz.', side: 2,
      html: `<div class="pos__top"><b>Stok</b><span class="pill">Tümü</span></div><div class="tbl"><div class="tr th"><span>Ürün</span><span>Ayar</span><span>Gram</span><span>Stok</span></div>${[['Tektaş Yüzük', '14', '3,42', 1], ['Burgulu Bilezik', '22', '12,50', 2], ['Kalp Kolye', '14', '5,75', 4], ['Zümrüt Küpe', '18', '4,10', 3], ['Çift Alyans', '14', '7,00', 6]].map((r, i) => `<div class="tr" style="--i:${i}"><span>${r[0]}</span><span>${r[1]}</span><span>${r[2]}</span><b data-st="${i}">${r[3]}</b></div>`).join('')}</div>`,
      init(el, c) { c.after(() => { const b = $('[data-st="0"]', el); if (b) { b.textContent = '0'; b.style.color = '#f87171'; b.closest('.tr').style.background = 'rgba(248,113,113,.12)'; } }, 1500); } },
    { t: 'e-Fatura', d: 'Satıştan e-fatura / e-arşiv belgesi hazırlayıp gönderin. Şu an test ortamında çalışır.', pilot: true, side: 3,
      html: `<div class="pos__top"><b>e-Arşiv Fatura</b><span class="pill">Test ortamı</span></div><div class="doc"><div style="display:flex;justify-content:space-between"><b>Örnek Kuyumculuk</b><span>No: TEST-0001</span></div><hr><span>Alıcı: Elif D.</span><div style="display:flex;justify-content:space-between"><span>Tektaş Yüzük · 14 ayar · 3,42 g</span><b>14.620 ₺</b></div><div style="display:flex;justify-content:space-between"><span>Zincir · 14 ayar · 2,10 g</span><b>4.310 ₺</b></div><hr><div style="display:flex;justify-content:space-between"><b>Toplam</b><b>18.930 ₺</b></div><span class="stamp">GÖNDERİLDİ</span></div>` },
    { t: 'Defter', d: 'Günlük nakit, has ve ürün hareketleri tek defterde; açık/kapalı kalemler izlenir.', side: 4,
      html: `<div class="pos__top"><b>Defter</b><span class="pill">Bugün</span></div><div class="tbl"><div class="tr th"><span>Açıklama</span><span>Tür</span><span>Gram</span><span>Tutar</span></div>${[['Satış — Yüzük', 'Gelir', '3,42', '14.620'], ['Satış — Zincir', 'Gelir', '2,10', '4.310'], ['Tedarikçi ödemesi', 'Gider', '—', '−9.500'], ['Hurda alımı', 'Alış', '8,00', '−11.200'], ['Kasa devri', 'Nakit', '—', '25.000']].map((r, i) => `<div class="tr" style="--i:${i}"><span>${r[0]}</span><span>${r[1]}</span><span>${r[2]}</span><b>${r[3]}</b></div>`).join('')}</div>`, },
    { t: 'Banka mutabakatı', d: 'Banka hareketlerini satışlarla eşleştirir. Şu an test (sandbox) ortamında.', pilot: true, side: 5,
      html: `<div class="pos__top"><b>Banka hareketleri</b><span class="pill">Test ortamı</span></div><div class="tbl">${[['Havale — Elif D.', '18.930', 'Satış #1042'], ['EFT — Tedarikçi', '−9.500', 'Ödeme #218'], ['Havale — Ahmet Y.', '6.200', 'Eşleşmedi']].map((r, i) => `<div class="tr" style="grid-template-columns:1.4fr .6fr 1fr;--i:${i}"><span>${r[0]}</span><b>${r[1]}</b><span data-m="${i}" style="color:#a79c82">${r[2]}</span></div>`).join('')}</div><div class="scale" style="margin-top:auto"><small>Eşleşme</small><b data-n style="font-size:22px">0 / 3</b></div>`,
      init(el, c) { let n = 0; [900, 1700].forEach((ms, i) => c.after(() => { const m = $(`[data-m="${i}"]`, el); if (m) { m.textContent += ' ✓'; m.style.color = '#34d399'; n++; $('[data-n]', el).textContent = n + ' / 3'; } }, ms)); } },
  ];

  const pc = $('#plCust'), pa = $('#plAdm'), pp = $('#plPos');
  player(pc, cust, custChrome); player(pa, adm, admChrome); player(pp, pos, posChrome, 6000);
  const segM = $('#segM'), segP = $('#segP');
  function seg(mobile) {
    segM.setAttribute('aria-pressed', mobile); segP.setAttribute('aria-pressed', !mobile);
    pa.hidden = !mobile; pp.hidden = mobile; pp.classList.add('in'); const t = mobile ? pa : pp; setTimeout(() => t.reshow && t.reshow(), 80);
  }
  segM.addEventListener('click', () => seg(true)); segP.addEventListener('click', () => seg(false));

  /* ---------- özellikler ---------- */
  const F = [
    ['chart', 'Canlı altın fiyatları', 'Has, ayarlı altın, çeyrek ve döviz için anlık alış-satış.', 1],
    ['cube', '3D ürün inceleme', 'Ürünü döndürüp yakından görme; yönetici telefondan 3D model oluşturur.', 1],
    ['hand', 'Fotoğrafta dene', 'Yüzüğü elinizin fotoğrafında deneme. Geliştirme aşamasında.', 0],
    ['tag', 'Mağazadan ayırtma', 'Müşteri ürünü ayırtır, yönetici bildirimle onaylar.', 1],
    ['wrench', 'Tamir randevusu', 'Talep, teklif, gün-saat seçimi ve randevu takibi.', 1],
    ['gift', 'Kişiye özel kampanya', 'Doğum günü ve özel günler için müşteriye özel teklifler.', 0],
    ['qr', 'Satış için QR', 'Müşteri QR göstererek kasada hızlıca tanınır.', 1],
    ['calc', 'Barkodlu kasa (POS)', 'Barkod okutma, sepet, ödeme ve fiş; masaüstü program.', 1],
    ['box', 'Stok ve ürün yönetimi', 'Ayar, gram, fotoğraf ve stok; satışta otomatik düşüm.', 1],
    ['book', 'Defter', 'Nakit, has ve ürün hareketleri, tedarikçi hesapları.', 1],
    ['chart', 'Günlük rapor', 'Gün sonu satış ve ödeme dağılımı.', 1],
    ['shield', 'Has pozisyonu ve fiyat kilidi', 'Pozisyon takibi, fiyat kilitleme ve geri alım işlemleri.', 1],
    ['file', 'e-Fatura / e-Arşiv', 'Satıştan belge hazırlama; test ortamında.', 0],
    ['bank', 'Banka hareketleri', 'Hareketleri satışla eşleştirme; test ortamında.', 0],
    ['id', 'NFC kimlik okuma', 'Müşteri kimliğini telefonla okuyarak forma aktarma.', 0],
    ['scale', 'Terazi bağlantısı', 'Gramı teraziden okuyup satışa aktarma.', 0],
    ['mic', 'Sesli asistan', 'Konuşarak veriyle ilgili soru sorma (yalnızca okuma).', 0],
    ['truck', 'Çok işletmeli yapı', 'Her işletmenin verisi ayrı tutulur.', 1],
  ];
  const ICON_ALT = { hand: '<svg class="icon" viewBox="0 0 24 24"><path d="M8 13V5a1.5 1.5 0 0 1 3 0v6m0-1V3.5a1.5 1.5 0 0 1 3 0V10m0 0V5a1.5 1.5 0 0 1 3 0v8c0 4-2 8-6 8-3 0-4-2-6-5l-2-3a1.5 1.5 0 0 1 2.4-1.6L8 13"/></svg>' };
  $('#fgrid').innerHTML = F.map(f => `<article class="fcard reveal"><span class="ic">${ICON_ALT[f[0]] || ic(f[0])}</span><h3>${f[1]} <span class="chip ${f[3] ? 'chip--new' : 'chip--pilot'}">${f[3] ? 'Hazır' : 'Pilot'}</span></h3><p>${f[2]}</p></article>`).join('');
  if ('IntersectionObserver' in window) { const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }), { threshold: .1 }); $$('.fcard').forEach(el => io2.observe(el)); } else $$('.fcard').forEach(el => el.classList.add('in'));
})();
