(() => {
  // ===== CONFIG =====
  const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/JMFKS2ATCJ';

  const YM_ID = 114309008;

  const loadMetrica = () => {
    if (!YM_ID || window.ym) return;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(YM_ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  };

  let cookieChoice = null;
  try { cookieChoice = localStorage.getItem('sd_cookie'); } catch (_) {}
  if (cookieChoice === 'all') loadMetrica();
  if (!cookieChoice) {
    const bar = document.createElement('div');
    bar.className = 'cookie';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Использование cookie');
    bar.innerHTML = '<p>Мы используем cookie, чтобы сайт работал, и сервис статистики Яндекс Метрика, чтобы понимать, что улучшить. Подробнее в <a href="privacy.html#cookie">политике конфиденциальности</a>.</p>' +
      '<div class="cookie__actions"><button type="button" class="btn btn--outline" data-c="necessary">Только необходимые</button><button type="button" class="btn btn--accent" data-c="all">Принять</button></div>';
    document.body.appendChild(bar);
    bar.addEventListener('click', e => {
      const b = e.target.closest('button[data-c]');
      if (!b) return;
      try { localStorage.setItem('sd_cookie', b.dataset.c); } catch (_) {}
      if (b.dataset.c === 'all') loadMetrica();
      bar.remove();
    });
  }

  // ===== UTILS =====
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Sticky header
  const header = document.getElementById('header');
  const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Burger
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  burger?.addEventListener('click', () => {
    burger.classList.toggle('is-open');
    nav.classList.toggle('is-open');
  });
  nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    burger.classList.remove('is-open');
    nav.classList.remove('is-open');
  }));

  // Phone mask
  document.querySelectorAll('input[type="tel"]').forEach(input => {
    input.addEventListener('input', e => {
      let v = e.target.value.replace(/\D/g, '');
      if (v.startsWith('8')) v = '7' + v.slice(1);
      if (!v.startsWith('7')) v = '7' + v;
      v = v.slice(0, 11);
      let out = '+7';
      if (v.length > 1) out += ' (' + v.slice(1, 4);
      if (v.length >= 4) out += ') ' + v.slice(4, 7);
      if (v.length >= 7) out += '-' + v.slice(7, 9);
      if (v.length >= 9) out += '-' + v.slice(9, 11);
      e.target.value = out;
    });
  });

  // ===== FORM SUBMIT → CLOUDFLARE WORKER → TELEGRAM =====
  const form = document.getElementById('leadForm');
  const leadStatus = document.getElementById('leadStatus');
  let pendingSubmission;
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    if (btn.disabled) return;
    const orig = btn.textContent;

    const fd = new FormData(form);
    const payload = {};
    fd.forEach((v, k) => { payload[k] = v; });

    if (payload._gotcha) return;

    if (!payload.name || (!payload.phone && !payload.contact)) {
      alert('Заполните имя и контактные данные');
      return;
    }

    const formContents = JSON.stringify(payload);
    if (pendingSubmission?.contents !== formContents) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte =>
        byte.toString(16).padStart(2, '0')
      ).join('').toUpperCase();
      pendingSubmission = { contents: formContents, code: 'SD-' + code };
    }
    payload['Код заявки'] = pendingSubmission.code;
    payload['Канал отправки'] = window.location.pathname.endsWith('/kredit.html')
      ? 'Форма на странице о кредите'
      : 'Форма записи на сайте';

    btn.disabled = true;
    btn.textContent = 'Отправляем...';
    if (leadStatus) leadStatus.textContent = '';

    try {
      const resp = await fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok || !(await resp.json()).ok) throw new Error('Ответ сервиса: ' + resp.status);
      btn.textContent = 'Заявка отправлена ✓';
      if (leadStatus) leadStatus.textContent = 'Заявка отправлена. Код: ' + pendingSubmission.code;
      pendingSubmission = undefined;
      try { if (YM_ID && window.ym) window.ym(YM_ID, 'reachGoal', 'lead'); } catch (_) {}
      form.reset();
    } catch (err) {
      console.error(err);
      btn.textContent = 'Ошибка, попробуйте ещё раз';
      if (leadStatus) leadStatus.textContent = 'Отправка не подтверждена. Попробуйте ещё раз.';
    } finally {
      setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 3000);
    }
  });

  // Smooth scroll
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (href.length <= 1) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  // Reveal on scroll
  const targets = document.querySelectorAll(
    '.adv__item, .service, .client-card, .step, .faq__item, .form, .hero__card, .coverage'
  );
  targets.forEach(el => el.classList.add('reveal'));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  targets.forEach(el => io.observe(el));

  // Counters
  const counters = document.querySelectorAll('[data-target]');
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = parseInt(el.dataset.target, 10);
      if (Number.isNaN(target)) return;
      const dur = 1100, start = performance.now();
      const tick = t => {
        const p = Math.min(1, (t - start) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      countIO.unobserve(el);
    });
  }, { threshold: 0.4 });
  counters.forEach(el => countIO.observe(el));
})();
