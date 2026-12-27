(() => {
  'use strict';

  /* ---------- Bildirim (toast) ---------- */

  const toastEl = document.getElementById('toast');
  let toastTimer;

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 3600);
  }

  /* ---------- Navigasyon ---------- */

  function initNav() {
    const nav = document.getElementById('nav');
    const toggle = document.getElementById('navToggle');
    if (!nav) return;

    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    };

    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.querySelectorAll('.nav__menu a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', (e) => { if (!nav.contains(e.target)) setOpen(false); });

    // Kaydırma: menü altına ince çizgi
    let ticking = false;
    const onScroll = () => {
      nav.classList.toggle('is-scrolled', window.scrollY > 24);
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    // Görünen bölüme göre aktif menü bağlantısı
    const links = [...nav.querySelectorAll('.nav__link')];
    const sections = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
    if (!('IntersectionObserver' in window)) return;

    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === `#${entry.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- Henüz adresi girilmemiş bağlantılar (href="#") ---------- */

  function initPlaceholderLinks() {
    document.querySelectorAll('a[href="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        toast(link.dataset.soon || 'Bu bağlantı yakında eklenecek.');
      });
    });
  }

  /* ---------- İletişim formu ----------
     Sunucu gerektirmez: doğrulamadan sonra mesajı ziyaretçinin e-posta
     uygulamasında hazır taslak olarak açar. Alıcı adresi, iletişim kartındaki
     e-posta bağlantısından (#contactEmail) okunur. */

  function initForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const rules = {
      ad: (v) => v.length >= 2 || 'Lütfen adınızı girin.',
      soyad: (v) => v.length >= 2 || 'Lütfen soyadınızı girin.',
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Geçerli bir e-posta adresi girin.',
      mesaj: (v) => v.length >= 10 || 'Mesajınız en az 10 karakter olmalı.',
    };

    const validate = (input) => {
      const result = rules[input.name](input.value.trim());
      const field = input.closest('.field');
      const valid = result === true;
      field.classList.toggle('is-invalid', !valid);
      field.querySelector('.field__error').textContent = valid ? '' : result;
      input.setAttribute('aria-invalid', String(!valid));
      return valid;
    };

    const inputs = Object.keys(rules).map((name) => form.elements[name]);

    inputs.forEach((input) => {
      input.addEventListener('blur', () => { if (input.value.trim()) validate(input); });
      input.addEventListener('input', () => {
        if (input.closest('.field').classList.contains('is-invalid')) validate(input);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const invalid = inputs.filter((input) => !validate(input));
      if (invalid.length) {
        invalid[0].focus();
        return;
      }

      const data = Object.fromEntries(inputs.map((input) => [input.name, input.value.trim()]));
      const emailLink = document.getElementById('contactEmail');
      const recipient = emailLink ? emailLink.getAttribute('href').replace(/^mailto:/, '') : '';
      const subject = `Portföy iletişim: ${data.ad} ${data.soyad}`;
      const body = `${data.mesaj}\n\n— ${data.ad} ${data.soyad}\n${data.email}`;

      window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      toast('E-posta uygulamanız açılıyor; mesajınız gönderime hazır.');
    });
  }

  /* ---------- Başlat ---------- */

  initNav();
  initPlaceholderLinks();
  initForm();

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();

/* Kuyumcum TR bölümü: sayfa bağlantısını panoya kopyala (müşterilerle paylaşmak için) */
(() => {
  const btn = document.getElementById('ktCopy');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const url = new URL('kuyumcumtr/', location.href).href;
    const label = btn.querySelector('span');
    try { await navigator.clipboard.writeText(url); label.textContent = 'Kopyalandı ✓'; }
    catch (e) { prompt('Bağlantıyı kopyalayın:', url); }
    setTimeout(() => { label.textContent = 'Bağlantıyı kopyala'; }, 2200);
  });
})();

/* Dinamik katman: belirme, ilerleme çubuğu, yazı efekti, imleç ışığı */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));
  } else items.forEach((el) => el.classList.add('is-visible'));

  const bar = document.getElementById('progress');
  if (bar) {
    let t = false;
    const upd = () => { const m = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${m > 0 ? Math.min(scrollY / m, 1) : 0})`; t = false; };
    addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  const typed = document.getElementById('typed');
  if (typed) {
    const phrases = ['B2B platformlar geliştiriyorum', 'Mobil ve web uygulamalar kodluyorum', 'Ölçeklenebilir mimariler tasarlıyorum'];
    if (reduce) typed.textContent = phrases[0];
    else {
      let p = 0, i = 0, del = false;
      (function tick() {
        const text = phrases[p];
        i += del ? -1 : 1;
        typed.textContent = text.slice(0, i);
        let d = del ? 28 : 55;
        if (!del && i === text.length) { del = true; d = 1800; }
        else if (del && i === 0) { del = false; p = (p + 1) % phrases.length; d = 350; }
        setTimeout(tick, d);
      })();
    }
  }

  if (fine && !reduce) {
    document.querySelectorAll('.project').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }
})();
