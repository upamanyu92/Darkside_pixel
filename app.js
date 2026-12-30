(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mins = t => { const [h, m] = t.split(':'); return h * 60 + +m; };
  const say = m => { m = Math.round(m) % 1440; const h = Math.floor(m / 60); return `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
  const entries = $$('.entry').map(el => ({ el, t: mins(el.dataset.t), place: el.dataset.place }));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const go = (en, smooth = true) => en.el.scrollIntoView({ block: 'center', behavior: smooth && !calm.matches ? 'smooth' : 'instant' });

  // Start at the visitor's own time of day
  const d = new Date(), now = d.getHours() * 60 + d.getMinutes();
  const gap = t => Math.min(Math.abs(t - now), 1440 - Math.abs(t - now));
  const nearest = entries.reduce((a, b) => gap(b.t) < gap(a.t) ? b : a);
  const link = $('#now');
  link.href = '#' + nearest.el.id;
  link.textContent = `It's ${say(now)}. Show me that light`;
  link.addEventListener('click', e => { e.preventDefault(); go(nearest, false); history.replaceState(null, '', link.href); });

  // Day dial: the sun follows the scroll, and dragging it moves the page
  const dial = $('#dial'), track = $('#track'), svg = $('#arc'), out = $('#dial-t'), theme = $('meta[name=theme-color]');
  const T0 = 285, T1 = 1445, UP = 366, DOWN = 1125;
  let W = 1, H = 64, ys = [], sun, cur = -1, dragging = false;
  const X = t => (t - T0) / (T1 - T0) * W;
  const hz = () => H * .6;
  const Y = t => hz() - Math.sin(Math.PI * (t - UP) / (DOWN - UP)) * H * .42;
  function measure() {
    W = track.clientWidth; H = track.clientHeight;
    let p = '';
    for (let t = UP; t <= DOWN; t += 12) p += (p ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(t).toFixed(1);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<path d="${p}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-dasharray="1 5" stroke-linecap="round" stroke-width="2"/>` +
      `<path d="M0 ${hz()}H${W}" stroke="currentColor" stroke-width="1.5"/>` +
      entries.map(e => `<path d="M${X(e.t).toFixed(1)} ${hz()}v${H * .16}" stroke="currentColor" stroke-width="1.5"/>`).join('') +
      `<circle r="8" stroke="currentColor" stroke-width="2"/>`;
    sun = $('circle', svg);
    ys = entries.map(e => { const b = e.el.getBoundingClientRect(); return b.top + scrollY + b.height / 2; });
    for (let i = 1; i < ys.length; i++) if (ys[i] <= ys[i - 1]) ys[i] = ys[i - 1] + 1;
  }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const chapters = $$('.ch').map(el => ({ el, a: hex(el.dataset.from), b: hex(el.dataset.to), light: el.classList.contains('light') }));
  function paint() {
    const mid = scrollY + innerHeight / 2;
    let i = ys.findIndex(y => y > mid), t;
    if (i === 0) t = entries[0].t; else if (i < 0) t = entries.at(-1).t;
    else t = entries[i - 1].t + (entries[i].t - entries[i - 1].t) * (mid - ys[i - 1]) / (ys[i] - ys[i - 1]);
    const night = t < UP || t > DOWN;
    sun.setAttribute('cx', X(t)); sun.setAttribute('cy', night ? hz() + H * .19 : Y(t));
    sun.setAttribute('fill', night ? 'var(--bg)' : '#ffc861');
    const near = ys.reduce((b, y, k) => Math.abs(y - mid) < Math.abs(ys[b] - mid) ? k : b, 0);
    out.textContent = say(t);
    if (near !== cur) {
      cur = near;
      track.setAttribute('aria-valuenow', entries[near].t);
      track.setAttribute('aria-valuetext', say(entries[near].t) + (entries[near].place ? ', ' + entries[near].place : ''));
    }
    // The bar takes the colour of the sky directly behind it
    const edge = innerHeight - H;
    let c = [23, 20, 46], light = true;
    for (const ch of chapters) {
      const r = ch.el.getBoundingClientRect();
      if (r.top <= edge) { const k = Math.min(1, Math.max(0, (edge - r.top) / r.height)); c = ch.a.map((v, j) => Math.round(v + (ch.b[j] - v) * k)); light = ch.light; }
    }
    if ($('.end').getBoundingClientRect().top <= edge) { c = [11, 16, 48]; light = true; }
    const bg = `rgb(${c})`;
    dial.style.setProperty('--bg', bg); dial.style.setProperty('--ink', light ? '#fbeee2' : '#23150f');
    theme.content = bg;
  }
  dial.hidden = false;
  let queued = false;
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } };
  const redo = () => { measure(); paint(); };
  addEventListener('scroll', tick, { passive: true });
  new ResizeObserver(redo).observe(document.body);
  document.fonts?.ready.then(redo);
  redo();

  const seek = e => {
    const r = track.getBoundingClientRect(), t = T0 + Math.min(1, Math.max(0, (e.clientX - r.left) / W)) * (T1 - T0);
    const n = entries.length - 1;
    let y;
    if (t <= entries[0].t) y = ys[0]; else if (t >= entries[n].t) y = ys[n];
    else { const i = entries.findIndex(x => x.t > t), a = entries[i - 1], b = entries[i]; y = ys[i - 1] + (ys[i] - ys[i - 1]) * (t - a.t) / (b.t - a.t); }
    scrollTo({ top: y - innerHeight / 2, behavior: 'instant' });
  };
  track.addEventListener('pointerdown', e => { dragging = true; track.setPointerCapture(e.pointerId); seek(e); });
  track.addEventListener('pointermove', e => dragging && seek(e));
  ['pointerup', 'pointercancel'].forEach(n => track.addEventListener(n, () => { dragging = false; }));
  track.addEventListener('keydown', e => {
    const k = { ArrowRight: cur + 1, ArrowUp: cur + 1, ArrowLeft: cur - 1, ArrowDown: cur - 1, Home: 0, End: entries.length - 1 }[e.key];
    if (k === undefined) return;
    e.preventDefault(); go(entries[Math.min(entries.length - 1, Math.max(0, k))], false);
  });

  // Before / after
  $$('.compare input').forEach(i => i.addEventListener('input', () => i.parentElement.style.setProperty('--x', i.value + '%')));

  // Lightbox
  const box = $('#box'), pic = $('img', box), cap = $('figcaption', box), shots = $$('.shot');
  let at = 0;
  const show = i => {
    at = (i + shots.length) % shots.length;
    const s = $('img', shots[at]), en = shots[at].closest('.entry');
    pic.src = s.getAttribute('src'); pic.alt = s.alt;
    cap.textContent = [say(mins(en.dataset.t)), en.dataset.place].filter(Boolean).join(', ');
  };
  shots.forEach((b, i) => { b.setAttribute('aria-label', 'Enlarge: ' + $('img', b).alt); b.addEventListener('click', () => { show(i); box.showModal(); }); });
  box.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) show(at + +g.dataset.go); else if (e.target.closest('[data-close]') || e.target.tagName === 'FIGURE') box.close();
  });
  box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  let sx = null;
  box.addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1)); });
  box.addEventListener('close', () => { shots[at].focus({ preventScroll: true }); shots[at].scrollIntoView({ block: 'center', behavior: 'instant' }); });
})();
