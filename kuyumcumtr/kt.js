/* ==========================================================================
   Kuyumcum TR tanıtım sayfası — etkileşim ve animasyonlar (derlemesiz, bağımlılıksız)
   • 3D: gerçek yüzük modeli (assets/yuzuk.glb) <model-viewer> ile; metal ön ayarları uygulamadakiyle aynı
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

  /* ---------- 3D yüzük: GERÇEK model (assets/yuzuk.glb) + uygulamadaki metal ön ayarları ---------- */
  const PRE = {
    k22: { n: '22 Ayar Altın', c: [1.0, .735, .29], r: .18, sw: '#E6B34A' },
    k14: { n: '14 Ayar Altın', c: [.955, .76, .42], r: .2, sw: '#DDBB78' },
    rose: { n: 'Rose Altın', c: [.95, .64, .54], r: .2, sw: '#E2A88F' },
    beyaz: { n: 'Beyaz Altın', c: [.87, .86, .82], r: .16, sw: '#DCDAD2' },
    gumus: { n: 'Gümüş', c: [.972, .96, .915], r: .22, sw: '#C9CCD1' },
  };
  const applyPre = mv => { if (!mv.model || !mv._p) return; mv.model.materials.forEach(m => { const b = m.pbrMetallicRoughness; b.setBaseColorFactor([...mv._p.c, 1]); b.setMetallicFactor(1); b.setRoughnessFactor(mv._p.r); }); };
  function setPre(mv, p) { mv._p = p; if (mv.loaded) applyPre(mv); else if (!mv._h) { mv._h = 1; mv.addEventListener('load', () => applyPre(mv)); } }
  const heroMv = $('#heroRing'), labMv = $('#labRing');
  setPre(heroMv, PRE.k22); setPre(labMv, PRE.k14);
  const LIGHTS = { notr: ['Nötr stüdyo', 'assets/studio-notr.hdr', 'linear-gradient(135deg,#fff,#cfd3da)'], kucuk: ['Küçük stüdyo', 'assets/studio-kucuk.hdr', 'linear-gradient(135deg,#f4e3c0,#9b8350)'] };
  const sw = (box, data, cur, fn) => {
    box.innerHTML = Object.entries(data).map(([k, v]) => `<button class="sw" type="button" data-k="${k}" aria-pressed="${k === cur}"><i style="background:${v.sw || v[2]}"></i>${v.n || v[0]}</button>`).join('');
    box.addEventListener('click', e => { const b = e.target.closest('.sw'); if (!b) return; $$('.sw', box).forEach(x => x.setAttribute('aria-pressed', x === b)); fn(b.dataset.k); });
  };
  sw($('#metals'), PRE, 'k14', k => { setPre(labMv, PRE[k]); $('#spAyar').textContent = PRE[k].n.replace(' Altın', ''); });
  sw($('#lights'), LIGHTS, 'notr', k => { labMv.environmentImage = LIGHTS[k][1]; });
  $('#expo').addEventListener('input', e => { labMv.exposure = +e.target.value; $('#expoOut').textContent = tr(+e.target.value); });
  $('#spin').addEventListener('change', e => { labMv.autoRotate = e.target.checked; });
  const mvTag = (pre, extra = '') => `<model-viewer src="assets/yuzuk.glb" poster="assets/ring-poster.png" alt="Tektaş yüzük 3D" environment-image="assets/studio-notr.hdr" tone-mapping="neutral" exposure="1.05" shadow-intensity="0.7" shadow-softness="0.9" camera-controls auto-rotate rotation-per-second="40deg" interaction-prompt="none" disable-zoom camera-orbit="0deg 75deg 120%" ${extra}></model-viewer>`;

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
      const base = s.dur || dur, wait = user ? base * 1.6 : base; root.style.setProperty('--dur', wait + 'ms');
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
    <div class="tabbar"><span class="${s.tb === 0 ? 'on' : ''}">${ic('home')}Canlı Fiyatlar</span><span class="${s.tb === 1 ? 'on' : ''}">${ic('calc')}Altın Çevirici</span><span class="${s.tb === 2 ? 'on' : ''}">${ic('book')}Ürün Kataloğu</span><span class="${s.tb === 3 ? 'on' : ''}">${ic('user')}Hesabım</span></div>`;
  const admChrome = s => `<div class="sb"><span>9:41</span><span>●●● 5G</span></div><div class="scr__in">${s.html}</div>
    <div class="tabbar"><span class="${s.tb === 0 ? 'on' : ''}">${ic('home')}Pano</span><span class="${s.tb === 1 ? 'on' : ''}">${ic('box')}Ürünler</span><span class="${s.tb === 2 ? 'on' : ''}">${ic('chart')}Rapor</span><span class="${s.tb === 3 ? 'on' : ''}">${ic('mic')}Asistan</span></div>`;
  const posChrome = s => `<div class="pos__side">${['home', 'calc', 'box', 'file', 'book', 'bank'].map((n, i) => `<b class="${i === s.side ? 'on' : ''}">${ic(n)}</b>`).join('')}</div><div class="pos__main">${s.html}</div>`;
  const countUp = (el, to, ms, fmt) => { const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / ms); el.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); };
  const type = (ctx, el, txt, speed = 34, start = 0) => { el.classList.add('caret'); let i = 0; ctx.after(() => { ctx.every(() => { if (i >= txt.length) return; i++; el.firstChild ? el.firstChild.nodeValue = txt.slice(0, i) : el.textContent = txt.slice(0, i); }, speed); }, start); };

  /* ---------- MÜŞTERİ (metinler uygulamadaki ekranlardan) ---------- */
  const PR = [['HAS', 2424.76, 2432.76], ['22 Ayar Bilezik', 2201.68, 2252.74], ['22 Ayar Hurda', 2201.68, 2228.41], ['Yeni Çeyrek', 3940.24, 4074.87]];
  const P = n => n === 'ring' ? 'assets/ring-poster.png' : `assets/urunler/${n}.jpg`;
  const CAT = [['assets/ring-poster.png', 'Tektaş Yüzük', '14 Ayar · 3,42 g', 'ÖNE ÇIKAN', 1], [P('bilezik'), 'Burgulu Bilezik', '22 Ayar · 12,50 g', ''], [P('kolye'), 'Kalp Kolye', '14 Ayar · 5,75 g', 'YENİ'], [P('kupe'), 'Zümrüt Küpe', '18 Ayar · 4,10 g', '']];
  const pad = n => String(n).padStart(2, '0');
  const clock = () => { const d = new Date(); return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const cust = [
    { t: 'Canlı fiyatlar', d: 'Has, ayarlı altın ve çeyrek için alış-satış fiyatları ana ekranda anlık güncellenir. "Satış için QR\'ım" ile mağazada hızlı işlem.', tb: 0,
      html: `<div class="app-top"><span>${ic('menu')}</span><span class="bellw">${ic('bell')}<i class="dot"></i></span><span class="themebtn">☾</span></div>
      <div class="logo-tile"><img src="logo.png" alt=""></div><div class="clock" data-clk>${clock()}</div>
      <div class="qrbtn">${ic('qr')} Satış için QR'ım</div>
      <div class="cards"><div class="pc"><small>HAS ALIŞ</small><b data-ca>${tr(PR[0][1])}</b></div><div class="pc"><small>HAS SATIŞ</small><b data-cs>${tr(PR[0][2])}</b></div><div class="pc"><small>USD ALIŞ</small><b>35,81</b></div></div>
      <div class="marq"><span>Kuyumcum TR Canlı Kurlar ✦ Kuyumcum TR Canlı Kurlar ✦ Kuyumcum TR Canlı Kurlar ✦ Kuyumcum TR Canlı Kurlar</span></div>
      ${PR.slice(0, 3).map((r, i) => `<div class="pl" style="animation-delay:${i * .08}s"><div><b>${r[0]}</b><small>Altın</small></div><span class="arrowt">↗</span><div class="v"><small>Alış:</small><span data-a="${i}">${tr(r[1])} ₺</span></div><div class="v up"><small>Satış:</small><span data-s="${i}">${tr(r[2])} ₺</span></div></div>`).join('')}`,
      init(el, c) { const base = PR.map(r => [r[1], r[2]]); c.every(() => { $('[data-clk]', el).textContent = clock(); }, 1000); c.every(() => { const i = Math.floor(Math.random() * 3), d = (Math.random() - .45) * .0016; base[i][0] *= 1 + d; base[i][1] *= 1 + d; const a = $(`[data-a="${i}"]`, el), s = $(`[data-s="${i}"]`, el); if (!a) return; a.textContent = tr(base[i][0]) + ' ₺'; s.textContent = tr(base[i][1]) + ' ₺'; if (i === 0) { $('[data-ca]', el).textContent = tr(base[0][0]); $('[data-cs]', el).textContent = tr(base[0][1]); } const row = a.closest('.pl'); row.classList.remove('flash-up', 'flash-down'); void row.offsetWidth; row.classList.add(d >= 0 ? 'flash-up' : 'flash-down'); }, 900); } },
    { t: 'Ürün kataloğu', d: 'Mağazanın güncel ürünleri; arama, kategori, ayar, gram ve stok bilgisiyle. "Öne çıkan" ve "yeni" ürünler etiketlenir.', tb: 2,
      html: `<div class="app-h"><b>Ürün Kataloğu</b></div><div class="search">${ic('tag')}<span data-q>Ürün ara...</span></div><div class="chips"><span class="ch on">Tümü</span><span class="ch">Yüzük</span><span class="ch">Bilezik</span><span class="ch">Kolye</span></div>
      <div class="grid2">${CAT.map((p, i) => `<div class="prod ${p[4] ? 'hl' : ''}" style="animation-delay:${i * .09}s"><div class="im"><img src="${p[0]}" alt="${p[1]}">${p[3] ? `<em class="bdg">${p[3]}</em>` : ''}</div><b>${p[1]}</b><small>${p[2]}</small><small class="stok">Stok: ${[1, 2, 4, 3][i]}</small></div>`).join('')}</div><span class="finger" style="left:52px;top:240px"></span>` },
    { t: 'Ürün detayı', d: 'Fotoğraf, ayar, gram ve stok tek ekranda. Fiyat alarmı kurun, favorilere ekleyin, 3D inceleyin ya da takıyı ayırtın.', tb: 2,
      html: `<div class="hero-im"><img src="assets/ring-poster.png" alt="Tektaş Yüzük"><span class="badge3d">3D</span></div><div class="app-h"><b style="font-size:17px">Tektaş Yüzük</b><span class="bdg2">ÖNE ÇIKAN</span></div>
      <div class="kv"><span>Ayar</span><b>14 Ayar</b></div><div class="kv"><span>Gramaj</span><b>3,42 g</b></div><div class="kv"><span>Stok</span><b>1</b></div>
      <p style="color:#6b6350;line-height:1.45">Tek taşlı (tektaş) yüzük. 3D görünümü mevcut.</p>
      <div class="row2" style="margin-top:auto"><div class="bt">Fiyat Alarmı Kur</div><div class="bt">Favorilere Ekle</div></div><div class="bt fill press" style="flex:none">Takıyı Ayırt</div>` },
    { t: '3D inceleme', d: 'Gerçek 3D model: parmakla çevirin, her açıdan görün. Metali (22 ayar, 14 ayar, rose, beyaz altın, gümüş) seçerek farkı görün.', tb: 2,
      html: `<div class="app-h"><b>Tektaş Yüzük</b><span class="badge3d" style="position:static">3D</span></div><div class="cv3" data-mv>${mvTag()}</div>
      <div class="presets" data-pr>${Object.entries(PRE).map(([k, v], i) => `<span class="pre ${i === 0 ? 'on' : ''}" data-k="${k}"><i style="background:${v.sw}"></i>${v.n}</span>`).join('')}</div>
      <small class="disc">Bu 3D görünüm ürün fotoğraflarından yapay zekâ ile üretilmiştir; ölçü, renk ve ayrıntılar gerçek üründen farklı olabilir.</small>`,
      init(el, c) { const mv = $('model-viewer', el); setPre(mv, PRE.k22); const keys = Object.keys(PRE); let i = 0; c.every(() => { i = (i + 1) % keys.length; setPre(mv, PRE[keys[i]]); $$('.pre', el).forEach(p => p.classList.toggle('on', p.dataset.k === keys[i])); }, 1500); } },
    { t: 'Takıyı ayırt', d: 'Cep telefonunuzu girin, gelen kodla doğrulayın. Takı sizin için ayırtılır; mağazadan teslim alırsınız. İstediğiniz an iptal edebilirsiniz.', tb: 2, dur: 9000,
      html: `<div class="app-h"><b>Takıyı Ayırt</b></div><div class="pl"><div><b>Tektaş Yüzük</b><small>14 Ayar · 3,42 g</small></div><img class="mini" src="assets/ring-poster.png" alt=""></div>
      <div class="sheet" data-sh><b style="font-size:13px">Cep telefonu</b><div class="field" data-f>05</div><small style="color:#6b6350;line-height:1.35">Bu numaraya doğrulama kodu gönderilir; mağaza sizi bu numaradan arayabilir.</small><div class="bt fill" data-bt>Doğrulama Kodu Gönder</div></div>`,
      init(el, c) { const f = $('[data-f]', el), bt = $('[data-bt]', el), sh = $('[data-sh]', el); type(c, f, '0555 000 00 00', 70, 300);
        c.after(() => { bt.classList.add('press'); }, 2100);
        c.after(() => { sh.innerHTML = `<b style="font-size:13px">Doğrulama kodu</b><div class="codes">${[4, 8, 1, 7, 2, 9].map((d, i) => `<i style="animation-delay:${i * .25}s">${d}</i>`).join('')}</div><small style="color:#6b6350">Kodun süresi 3 dakikadır. · Kodu yeniden gönder</small><div class="bt fill press" style="animation-delay:1.9s">Onayla</div>`; }, 3000);
        c.after(() => { el.innerHTML = `<div class="ok" style="animation-delay:0s"><i>✓</i><b style="font-size:15px">Takı sizin için ayırtıldı</b><span style="color:#6b6350;line-height:1.4">Mağazadan teslim alabilirsiniz.</span><span class="chipok">Sizin için ayırtıldı · İptal et</span></div>`; }, 6400); } },
    { t: 'Tamir talebi', d: 'Ürünü ve sorunu yazın, isterseniz fotoğraf ekleyin. Mağaza talebi inceler.', tb: 3, dur: 7000,
      html: `<div class="app-h"><b>Yeni tamir talebi</b></div><b style="font-size:12px">Ürün</b><div class="field" style="min-height:0">Tektaş Yüzük</div><b style="font-size:12px">Sorun açıklaması</b><div class="field tall" data-f></div><small style="color:#6b6350;line-height:1.35">Fotoğraf eklemek ürünün mağazaya teslim edildiği anlamına gelmez.</small><div class="bt fill" style="margin-top:auto;flex:none" data-bt>Gönder</div>`,
      init(el, c) { type(c, $('[data-f]', el), 'Yüzük bir ölçü daraltılacak, taşın tırnakları kontrol edilsin.', 38, 300); c.after(() => $('[data-bt]', el).classList.add('press'), 3400);
        c.after(() => { el.innerHTML = `<div class="app-h"><b>Tamir taleplerim</b></div><div class="pl"><div><b>Yüzük daraltma</b><small>Tektaş Yüzük</small></div><span class="chipst">İnceleniyor</span></div><div class="pl"><div style="line-height:1.4"><b>Mağaza talebi inceliyor</b><small>Teklif hazır olduğunda bildirim alacaksınız.</small></div></div>`; }, 4800); } },
    { t: 'Tamir teklifi ve randevu', d: 'Mağazanın "ön tahmin" veya "kesin teklif"ini görün; size uygun günü ve saati seçip kabul edin. Fiyat veya kapsam değişirse yeniden onayınız istenir.', tb: 3, dur: 8000,
      html: `<div class="app-h"><b>Tamir teklifleri</b></div><div class="pl" style="flex-direction:column;align-items:flex-start;gap:5px"><div style="display:flex;justify-content:space-between;width:100%"><b>Yüzük daraltma</b><span class="chipst" data-st>Onay bekliyor</span></div><span class="chipst alt">Kesin teklif</span><small style="color:#6b6350;line-height:1.35">Fiyat, kapsam veya randevu değişirse yeni teklif için onayınız alınır.</small></div>
      <div class="days">${[['Sal', 14], ['Çar', 15, 1], ['Per', 16], ['Cum', 17]].map(d => `<div class="day ${d[2] ? 'sel' : ''}">${d[0]}<b>${d[1]}</b></div>`).join('')}</div>
      <div class="slots">${['10:00', '11:30', '13:00', '14:30', '16:00', '17:30'].map((h, i) => `<div class="slot ${i === 3 ? 'sel' : ''}">${h}</div>`).join('')}</div><div class="bt fill press" style="margin-top:auto;flex:none;animation-delay:2.2s" data-bt>Seçilen saatle kabul et</div>`,
      init(el, c) { c.after(() => { $('[data-st]', el).textContent = 'Planlandı'; $('[data-st]', el).style.background = '#d7f3df'; const b = $('[data-bt]', el); b.textContent = 'Randevu: Çarşamba · 14:30'; b.style.background = '#137333'; b.style.borderColor = '#137333'; }, 3600); } },
    { t: 'Size özel kampanyalar', d: 'Doğum günü ve özel günlerde, mağazanın hazırladığı kişiye özel teklifler bildirim olarak gelir.', pilot: true, tb: 0,
      html: `<div class="app-h"><b>Bildirimler</b></div><div class="toast"><i>${ic('gift')}</i><div><b>Doğum gününüz kutlu olsun!</b><div style="color:#6b6350;font-size:11px;margin-top:2px">Örnek Kuyumculuk size özel bir teklif hazırladı.</div></div></div>
      <div class="coupon"><small>Size özel</small><b>%10 indirim</b><span style="color:#6b6350">Bu ay boyunca geçerli</span></div>` },
  ];

  /* ---------- YÖNETİCİ (mobil) ---------- */
  const botMsg = (cls, html) => `<div class="bub ${cls}">${html}</div>`;
  const adm = [
    { t: 'Pano', d: 'Günün satışı, bekleyen ayırtmalar ve canlı fiyat bandı açılışta karşınızda.', tb: 0,
      html: `<div class="app-h"><b>Merhaba</b><span style="color:#e3b44a">${ic('bell')}</span></div>
      <div class="kpi"><div class="card"><small>Bugünkü satış</small><b data-k>0 ₺</b></div><div class="card"><small>Bekleyen ayırtma</small><b>3</b></div></div>
      <div class="card"><small>Haftalık satış</small><div class="bars" style="margin-top:8px">${[38, 62, 48, 80, 56, 92, 70].map((h, i) => `<i style="--h:${h}%;--i:${i}"></i>`).join('')}</div></div>
      <div class="card" style="display:flex;justify-content:space-between"><span>HAS satış</span><b style="color:#34d399">${tr(PR[0][2])} ₺ ▲</b></div>`,
      init(el, c) { countUp($('[data-k]', el), 148320, 1400, v => tr(Math.round(v), 0) + ' ₺'); } },
    { t: 'Ayırtma bildirimi', d: 'Müşteri takıyı ayırttığı anda telefonunuza bildirim düşer. Tek dokunuşla onaylayın.', tb: 1,
      html: `<div class="app-h"><b>Ayırtmalar</b></div><div class="push"><i>E</i><div><b>Yeni ayırtma talebi</b><div style="color:#a79c82;font-size:11px">Elif D. · Tektaş Yüzük (14 Ayar, 3,42 g)</div><span class="btn-s press" data-b>Onayla</span></div></div>
      <div class="card"><small>Bekleyen talepler</small><div class="li" style="--i:1"><div><b>Kalp Kolye</b><small>Ayşe K. · dün</small></div><span class="stk">Bekliyor</span></div><div class="li" style="--i:2"><div><b>Çift Alyans</b><small>Mehmet T. · dün</small></div><span class="stk">Bekliyor</span></div></div>`,
      init(el, c) { c.after(() => { const b = $('[data-b]', el); if (b) { b.textContent = 'Onaylandı ✓'; b.style.background = '#34d399'; } }, 2800); } },
    { t: 'Ürünler ve 3D', d: 'Ürünleri, stoğu ve fotoğrafları telefondan yönetin; ürün fotoğrafından 3D model üretin.', tb: 1,
      html: `<div class="app-h"><b>Ürünler</b><span class="chip" style="font-size:9px">+ Ürün ekle</span></div><div class="card" style="padding:6px 11px">${[['ring', 'Tektaş Yüzük', '14 Ayar · 3,42 g', 1, '3D hazır'], ['bilezik', 'Burgulu Bilezik', '22 Ayar · 12,50 g', 2, ''], ['kolye', 'Kalp Kolye', '14 Ayar · 5,75 g', 4, ''], ['kupe', 'Zümrüt Küpe', '18 Ayar · 4,10 g', 3, ''], ['alyans', 'Çift Alyans', '14 Ayar · 7,00 g', 6, '']].map((p, i) => `<div class="li" style="--i:${i}"><div style="display:flex;gap:9px;align-items:center"><img class="thumb" src="${P(p[0])}" alt=""><div><b>${p[1]}</b><small>${p[2]}${p[4] ? ' · <span style="color:#34d399">' + p[4] + '</span>' : ''}</small></div></div><span class="stk">${p[3]} adet</span></div>`).join('')}</div>` },
    { t: 'Günlük rapor', d: 'Gün sonunda satış, ödeme türleri ve stok hareketleri tek raporda.', tb: 2,
      html: `<div class="app-h"><b>Gün sonu raporu</b></div><div class="donut" id="dn"><b>0%</b></div><small style="text-align:center">Ödeme dağılımı · Kart</small>
      <div class="card">${[['Nakit', '62.400 ₺'], ['Kart', '71.920 ₺'], ['Havale', '14.000 ₺']].map((r, i) => `<div class="li" style="--i:${i}"><b>${r[0]}</b><span class="stk">${r[1]}</span></div>`).join('')}</div>`,
      init(el, c) { const d = $('#dn', el); let k = 0; c.every(() => { if (k >= 48) return; k += 2; d.style.setProperty('--p', k + '%'); $('b', d).textContent = k + '%'; }, 24); } },
    { t: 'Asistan: yazarak sor', d: 'Fiyat, stok veya müşteri geçmişini sorun; asistan ilgili veriye bakıp cevaplar. Hatırlatma ve fiyat alarmı gibi değişiklikler için ekranda onay kartı çıkar.', pilot: true, tb: 3, dur: 11000,
      html: `<div class="app-h"><b>Asistan</b><span style="display:flex;gap:9px;color:#e3b44a">${ic('chart')}${ic('mic')}</span></div><div class="chat" data-ch></div><div class="inbar"><span>Örn: Çeyrek kaç? · Yarın 10'da tedarikçiyi aramayı hatırlat</span><i>${ic('mic')}</i></div>`,
      init(el, c) { const ch = $('[data-ch]', el); const add = h => { ch.insertAdjacentHTML('beforeend', h); return ch.lastElementChild; };
        c.after(() => add(botMsg('me', 'Çeyrek kaç?')), 400);
        c.after(() => { const t = add(`<div class="tool"><i class="spin"></i>Fiyatlara bakılıyor</div>`); c.after(() => { t.innerHTML = '<i>✓</i>Fiyatlara bakılıyor'; t.classList.add('done'); }, 900); }, 1200);
        c.after(() => add(botMsg('', 'Yeni çeyrek: alış <b>3.940,24 ₺</b> · satış <b>4.074,87 ₺</b>.')), 2300);
        c.after(() => add(botMsg('me', 'Yarın 10\'da tedarikçiyi aramayı hatırlat')), 3800);
        c.after(() => { const t = add(`<div class="tool"><i class="spin"></i>Hatırlatma öneriliyor</div>`); c.after(() => { t.innerHTML = '<i>✓</i>Hatırlatma öneriliyor'; t.classList.add('done'); }, 900); }, 4600);
        c.after(() => add(`<div class="conf"><b>Onayınız gerekiyor</b><small>Önce: Hatırlatma yok</small><small>Sonra: Yarın 10:00 — Tedarikçiyi ara</small><div class="cbtn"><span>Vazgeç</span><span class="ok1">Onayla</span></div></div>`), 5800);
        c.after(() => { const o = $('.ok1', ch); o && o.classList.add('prs'); }, 7800);
        c.after(() => { const cf = $('.conf', ch); if (cf) cf.innerHTML = '<b style="color:#34d399">✓ Hatırlatma kuruldu</b><small>Yarın 10:00 — Tedarikçiyi ara</small>'; }, 8700); } },
    { t: 'Asistan: canlı sesle sor', d: 'Düğmeye basılı tutup konuşun, bırakın; asistan sesle yanıtlar. Yalnızca basılıyken dinler, arka planda dinlemez. Sesli yanıttaki rakamlar doğrulanmış hesap değildir; kesin tutar için ilgili ekrana bakılır.', pilot: true, tb: 3, dur: 9500,
      html: `<div class="app-h"><b>Canlı sesli asistan</b></div><div class="chat" data-ch style="justify-content:flex-start"></div>
      <div class="lv"><div class="holdbtn" data-h>${ic('mic')}<s></s><s></s></div><b data-ph>Hazır — basılı tutun ve konuşun</b><small>Yalnız basılıyken dinler; arka planda dinlemez.</small></div>`,
      init(el, c) { const ch = $('[data-ch]', el), h = $('[data-h]', el), ph = $('[data-ph]', el); const add = x => { ch.insertAdjacentHTML('beforeend', x); return ch.lastElementChild; };
        c.after(() => { h.classList.add('on'); ph.textContent = 'Dinleniyor… bırakınca gönderilir'; }, 700);
        c.after(() => { h.classList.remove('on'); ph.textContent = 'Yanıtlanıyor…'; add(botMsg('me', 'Çeyrek altının satış fiyatı ne kadar?')); }, 3200);
        c.after(() => { const b = add(botMsg('', '<span data-t></span><small class="vsm">Sesli yanıt (model) · rakamlar doğrulanmış hesap değildir</small>')); h.classList.add('talk'); type(c, $('[data-t]', b), 'Yeni çeyrek altının satış fiyatı 4.074 lira 87 kuruş.', 30, 0); }, 4300);
        c.after(() => { h.classList.remove('talk'); ph.textContent = 'Hazır — basılı tutun ve konuşun'; }, 7000); } },
    { t: 'Asistan neler yapar?', d: 'Fiyat, stok, müşteri geçmişi, satış ve cari özeti okur; hatırlatma, fiyat alarmı, mesaj ve not taslağı hazırlar. Satış, iade, ödeme ve fatura gönderimi yapmaz.', pilot: true, tb: 3, dur: 8000,
      html: `<div class="app-h"><b>Asistan</b></div><div class="card"><b style="color:#34d399">Yapabilir</b>${['Altın fiyatına bakar', 'Stok arar', 'Müşteri bulur, geçmişini okur', 'Günlük satış özeti hazırlar', 'Cari özet okur', 'Fiyat alarmı ve hatırlatma önerir', 'Mesaj ve not taslağı yazar', 'Müşteri tercihi kaydı önerir'].map((x, i) => `<div class="li" style="--i:${i}"><span>${x}</span><span style="color:#34d399">✓</span></div>`).join('')}</div>
      <div class="card"><b style="color:#f87171">Yapmaz</b><div class="li" style="--i:9"><span>Satış, iade, ödeme</span><span style="color:#f87171">✕</span></div><div class="li" style="--i:10"><span>Fatura gönderimi</span><span style="color:#f87171">✕</span></div></div>
      <small style="color:#a79c82;line-height:1.4">Değişiklik yapan her öneri için ekrandaki kartla onayınız istenir.</small>` },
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
    ['bot', 'Yazılı asistan', 'Fiyat, stok, müşteri geçmişi sorar; hatırlatma ve fiyat alarmını onay kartıyla kurar.', 0],
    ['mic', 'Canlı sesli asistan', 'Basılı tutup konuşun, sesle yanıt alın. Satış, iade, ödeme ve fatura yapmaz.', 0],
    ['truck', 'Çok işletmeli yapı', 'Her işletmenin verisi ayrı tutulur.', 1],
  ];
  const ICON_ALT = { hand: '<svg class="icon" viewBox="0 0 24 24"><path d="M8 13V5a1.5 1.5 0 0 1 3 0v6m0-1V3.5a1.5 1.5 0 0 1 3 0V10m0 0V5a1.5 1.5 0 0 1 3 0v8c0 4-2 8-6 8-3 0-4-2-6-5l-2-3a1.5 1.5 0 0 1 2.4-1.6L8 13"/></svg>' };
  $('#fgrid').innerHTML = F.map(f => `<article class="fcard reveal"><span class="ic">${ICON_ALT[f[0]] || ic(f[0])}</span><h3>${f[1]} <span class="chip ${f[3] ? 'chip--new' : 'chip--pilot'}">${f[3] ? 'Hazır' : 'Pilot'}</span></h3><p>${f[2]}</p></article>`).join('');
  if ('IntersectionObserver' in window) { const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }), { threshold: .1 }); $$('.fcard').forEach(el => io2.observe(el)); } else $$('.fcard').forEach(el => el.classList.add('in'));
})();
