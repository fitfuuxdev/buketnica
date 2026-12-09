/* Букетница — поведение страницы
   Без библиотек. Всё, что двигается, отключается при prefers-reduced-motion. */

(function () {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $  = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const PRICE = n => n.toLocaleString('ru-RU') + ' ₽';
  const imgWeb = n => 'assets/img/web/' + n + '.jpg';
  const imgSm  = n => 'assets/img/sm/' + n + '.jpg';

  /* ── год в подвале ─────────────────────────────────── */
  const y = $('#year');
  if (y) y.textContent = new Date().getFullYear();

  /* ── хедер и прогресс скролла ──────────────────────── */
  const head = $('#head');
  const bar  = $('#progress');
  let lastY = -1;

  function onScroll() {
    const yPos = window.scrollY || window.pageYOffset;
    if (yPos === lastY) return;
    lastY = yPos;
    if (head) head.classList.toggle('is-stuck', yPos > 24);
    if (bar) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, (yPos / h) * 100) : 0) + '%';
    }
    parallax(yPos);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ── мобильное меню ────────────────────────────────── */
  const burger = $('#burger');
  const drawer = $('#drawer');

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    if (burger) {
      burger.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Открыть меню');
    }
    document.body.style.overflow = '';
  }
  function openDrawer() {
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    burger.classList.add('is-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    document.body.style.overflow = 'hidden';
    $$('.drawer__nav a', drawer).forEach((a, i) => {
      a.style.transitionDelay = (0.08 + i * 0.055) + 's';
    });
  }
  if (burger) {
    burger.addEventListener('click', () => {
      drawer.classList.contains('is-open') ? closeDrawer() : openDrawer();
    });
  }
  $$('.drawer__nav a', drawer).forEach(a => a.addEventListener('click', closeDrawer));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeDrawer();
  });

  /* ── разбивка заголовков на слова ──────────────────── */
  function splitText(el) {
    const nodes = Array.from(el.childNodes);
    el.textContent = '';
    el.classList.add('split');

    const line = document.createElement('span');
    line.className = 'line';
    el.appendChild(line);

    nodes.forEach(node => {
      if (node.nodeType === 3) {
        const words = node.textContent.split(/(\s+)/);
        words.forEach(w => {
          if (!w.trim()) { line.appendChild(document.createTextNode(' ')); return; }
          const outer = document.createElement('span');
          outer.className = 'word';
          const inner = document.createElement('span');
          inner.textContent = w;
          outer.appendChild(inner);
          line.appendChild(outer);
        });
      } else if (node.nodeType === 1) {
        if (node.tagName === 'BR') { line.appendChild(document.createElement('br')); return; }
        const em = node.tagName === 'EM';
        const words = node.textContent.split(/(\s+)/);
        words.forEach(w => {
          if (!w.trim()) { line.appendChild(document.createTextNode(' ')); return; }
          const outer = document.createElement('span');
          outer.className = 'word';
          const inner = document.createElement('span');
          if (em) {
            const e = document.createElement('em');
            e.textContent = w;
            inner.appendChild(e);
          } else {
            inner.textContent = w;
          }
          outer.appendChild(inner);
          line.appendChild(outer);
        });
      }
    });
  }

  const splitEls = $$('[data-split]');
  if (!reduce) {
    splitEls.forEach(splitText);
  }

  /* ── появление при скролле ─────────────────────────── */
  const revealTargets = $$('[data-reveal]');
  const splitTargets  = reduce ? [] : splitEls;

  revealTargets.forEach(el => {
    const d = el.getAttribute('data-delay');
    if (d) el.style.transitionDelay = d + 'ms';
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    revealTargets.forEach(el => io.observe(el));

    const io2 = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        // ступенчатая задержка по словам
        $$('.word > span', en.target).forEach((w, i) => {
          w.style.transitionDelay = Math.min(i * 0.045, 0.6) + 's';
        });
        io2.unobserve(en.target);
      });
    }, { threshold: 0.25 });
    splitTargets.forEach(el => io2.observe(el));
  } else {
    revealTargets.forEach(el => el.classList.add('is-in'));
    splitTargets.forEach(el => el.classList.add('is-in'));
  }

  /* ── параллакс ─────────────────────────────────────── */
  const pItems = $$('[data-parallax]').map(el => ({
    el,
    k: parseFloat(el.getAttribute('data-parallax')) || 0.05,
    img: $('img', el)
  })).filter(o => o.img && !reduce);

  function parallax(yPos) {
    if (!pItems.length) return;
    const vh = window.innerHeight;
    pItems.forEach(o => {
      const r = o.el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const mid = r.top + r.height / 2 - vh / 2;
      const shift = -mid * o.k;
      o.img.style.transform = 'translate3d(0,' + shift.toFixed(2) + 'px,0) scale(1.12)';
    });
  }

  /* ── счётчики ──────────────────────────────────────── */
  const counters = $$('[data-count]');
  function runCount(el) {
    const target = parseFloat(el.getAttribute('data-count'));
    const from = parseFloat(el.getAttribute('data-from') || '0');
    const dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    const final = target.toFixed(dec).replace('.', ',');
    if (reduce) { el.textContent = final; return; }
    const dur = 1500;
    const t0 = performance.now();
    let done = false;
    function tick(t) {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = (from + (target - from) * e).toFixed(dec).replace('.', ',');
      if (p < 1) requestAnimationFrame(tick); else done = true;
    }
    requestAnimationFrame(tick);
    // страховка: если вкладка была в фоне и rAF не сработал — ставим финальное значение
    setTimeout(() => { if (!done) el.textContent = final; }, dur + 400);
  }
  if (counters.length && 'IntersectionObserver' in window) {
    const ioC = new IntersectionObserver((en) => {
      en.forEach(e => { if (e.isIntersecting) { runCount(e.target); ioC.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(c => ioC.observe(c));
  }

  /* ── карточки букетов ──────────────────────────────── */
  const cardsBox = $('#cards');
  if (cardsBox && window.BK) {
    cardsBox.innerHTML = window.BK.bouquets.map((b, i) => `
      <article class="card" data-cat="${b.cat}" data-reveal>
        <a class="card__media" href="https://t.me/buketnicaa" target="_blank" rel="noopener">
          <span class="card__tag">${b.tag}</span>
          <img src="${imgSm(b.img)}"
               srcset="${imgSm(b.img)} 900w, ${imgWeb(b.img)} 1800w"
               sizes="(max-width:620px) 92vw, (max-width:1120px) 46vw, 31vw"
               alt="${b.name}" loading="${i < 3 ? 'eager' : 'lazy'}" width="900" height="1060">
          <span class="card__order">Заказать букет</span>
        </a>
        <div class="card__body">
          <h3 class="card__name">${b.name}</h3>
          <p class="card__meta">${b.meta}</p>
          <div class="card__foot">
            <span class="card__price">${PRICE(b.price)}</span>
            <span class="card__vol">за букет</span>
          </div>
        </div>
      </article>`).join('');

    // последовательное появление
    const newCards = $$('.card', cardsBox);
    newCards.forEach((c, i) => {
      c.style.transitionDelay = Math.min(i % 3 * 90, 270) + 'ms';
    });
    const ioCards = new IntersectionObserver((en) => {
      en.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); ioCards.unobserve(e.target); } });
    }, { threshold: 0.08 });
    newCards.forEach(c => ioCards.observe(c));

    // фильтр
    $$('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        $$('.chip').forEach(c => c.classList.remove('is-on'));
        chip.classList.add('is-on');
        const f = chip.getAttribute('data-filter');
        let shown = 0;
        newCards.forEach(card => {
          const ok = f === 'all' || card.getAttribute('data-cat') === f;
          card.classList.toggle('is-hidden', !ok);
          if (ok) {
            card.classList.add('is-in');
            card.style.transitionDelay = Math.min(shown * 45, 260) + 'ms';
            shown++;
          }
        });
      });
    });
  }

  /* ── срезка: прайс и подсказка-картинка ────────────── */
  const stemsList = $('#stemsList');
  const preview = $('#stemPreview');
  if (stemsList && window.BK) {
    stemsList.innerHTML = window.BK.stems.map(s => `
      <li data-img="${imgWeb(s.img)}">
        <span class="stems__name">${s.name}</span>
        <span class="stems__price">${s.price}</span>
      </li>`).join('');

    if (preview && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
      const rows = $$('li', stemsList);
      let raf = null, mx = 0, my = 0;
      function move() {
        raf = null;
        preview.style.left = mx + 'px';
        preview.style.top  = my + 'px';
      }
      rows.forEach(row => {
        row.addEventListener('mouseenter', () => {
          preview.style.backgroundImage = 'url("' + row.getAttribute('data-img') + '")';
          preview.classList.add('is-on');
        });
        row.addEventListener('mouseleave', () => preview.classList.remove('is-on'));
      });
      stemsList.addEventListener('mousemove', e => {
        mx = e.clientX; my = e.clientY;
        if (!raf) raf = requestAnimationFrame(move);
      });
    }
  }

  /* ── отзывы ────────────────────────────────────────── */
  const track = $('#revTrack');
  if (track && window.BK) {
    const lit = n => '★'.repeat(n) + '☆'.repeat(5 - n);
    track.innerHTML = window.BK.reviews.map(r => `
      <article class="rev__card">
        <div class="rev__top">
          <span class="rev__ava" aria-hidden="true">${r.name.trim().charAt(0).toUpperCase()}</span>
          <span class="rev__who">
            <b>${r.name}</b>
            <time>${r.date}</time>
          </span>
          <span class="rev__stars" aria-label="${r.rating} из 5">${lit(r.rating)}</span>
        </div>
        <p class="rev__text">${r.text}</p>
        ${r.answer ? `<div class="rev__answer"><p>${r.answer}</p></div>` : ''}
      </article>`).join('');

    const prev = $('#revPrev');
    const next = $('#revNext');
    function step() {
      const card = $('.rev__card', track);
      return card ? card.getBoundingClientRect().width + 18 : 320;
    }
    function sync() {
      if (!prev || !next) return;
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    }
    if (prev) prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    if (next) next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }

  /* ── галерея и лайтбокс ────────────────────────────── */
  const gal = $('#gal');
  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbCap = $('#lbCap');
  let lbIndex = 0;
  let items = [];

  if (gal && window.BK) {
    // строки мозаики: сумма span в строке = 12, аспект пропорционален ширине,
    // поэтому все фото в строке получаются одной высоты — без дыр
    const rows = [
      { h: 4.2, spans: [7, 5] },
      { h: 3.3, spans: [4, 4, 4] },
      { h: 3.7, spans: [5, 7] },
      { h: 3.1, spans: [4, 4, 4] },
      { h: 3.9, spans: [6, 6] },
      { h: 3.4, spans: [4, 4, 4] },
      { h: 3.2, spans: [4, 4, 4] }
    ];
    const cells = [];
    let ri = 0;
    while (cells.length < window.BK.gallery.length) {
      const r = rows[ri % rows.length];
      r.spans.forEach(s => cells.push({ span: s, h: r.h }));
      ri++;
    }

    gal.innerHTML = window.BK.gallery.map((g, i) => {
      const c = cells[i];
      return `
      <figure data-i="${i}" tabindex="0" role="button"
              style="--sp:${c.span};--ar:${c.span} / ${c.h}"
              aria-label="Открыть фото: ${g.cap}">
        <img src="${imgSm(g.img)}"
             srcset="${imgSm(g.img)} 900w, ${imgWeb(g.img)} 1800w"
             sizes="(max-width:620px) 46vw, (max-width:900px) 46vw, 30vw"
             alt="${g.cap}" loading="lazy">
      </figure>`;
    }).join('');

    items = $$('figure', gal);
  }

  function openLb(i) {
    if (!lb) return;
    lbIndex = (i + items.length) % items.length;
    const g = window.BK.gallery[lbIndex];
    lbImg.src = imgWeb(g.img);
    lbImg.alt = g.cap;
    lbCap.textContent = g.cap + ' · ' + (lbIndex + 1) + ' / ' + items.length;
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeLb() {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (gal) {
    gal.addEventListener('click', e => {
      const fig = e.target.closest('figure');
      if (fig) openLb(parseInt(fig.getAttribute('data-i'), 10));
    });
    gal.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const fig = e.target.closest('figure');
      if (fig) { e.preventDefault(); openLb(parseInt(fig.getAttribute('data-i'), 10)); }
    });
  }
  if (lb) {
    $('#lbClose').addEventListener('click', closeLb);
    $('#lbPrev').addEventListener('click', () => openLb(lbIndex - 1));
    $('#lbNext').addEventListener('click', () => openLb(lbIndex + 1));
    lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', e => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') openLb(lbIndex - 1);
      if (e.key === 'ArrowRight') openLb(lbIndex + 1);
    });
  }

  /* ── активный пункт меню ───────────────────────────── */
  const navLinks = $$('.nav a');
  const sections = navLinks
    .map(a => ({ a, el: $(a.getAttribute('href')) }))
    .filter(o => o.el);

  if (sections.length && 'IntersectionObserver' in window) {
    const ioN = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        navLinks.forEach(l => l.removeAttribute('aria-current'));
        const hit = sections.find(s => s.el === en.target);
        if (hit) hit.a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => ioN.observe(s.el));
  }

  /* ── первый расчёт ─────────────────────────────────── */
  onScroll();
})();
