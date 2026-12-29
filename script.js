/* ==========================================================================
   Artículos de limpieza TONY — script.js
   Todo es mejora progresiva: sin JS (o si algo falla) el sitio se ve completo.
   ========================================================================== */
(() => {
  'use strict';

  /* Número de WhatsApp: UNA sola constante. Vacía = se ocultan los botones de WhatsApp. */
  const WHATSAPP_NUMBER = "526644405795";
  const waLink = (texto) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texto)}`;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const safe = (fn, name) => { try { fn(); } catch (e) { console.warn('[tony]', name, e); } };
  const tickers = []; // funciones que corren en cada cuadro de scroll
  const scrollState = { y: scrollY, delta: 0 };

  /* ---------------------------------------------------------------
     WhatsApp: enlaces data-wa y respaldo si no hay número
  --------------------------------------------------------------- */
  function whatsapp() {
    const has = !!WHATSAPP_NUMBER;
    $$('[data-wa]').forEach((a) => {
      if (!has) { a.classList.add('wa-off'); return; }
      a.href = waLink(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener';
    });
    const fl = $('#waFloat');
    if (fl) {
      if (!has) fl.classList.add('wa-off');
      else {
        setTimeout(() => fl.classList.add('show-tip'), 4000);
        setTimeout(() => fl.classList.remove('show-tip'), 11000);
      }
    }
  }

  /* ---------------------------------------------------------------
     Estado abierto / cerrado en hora de Tijuana
  --------------------------------------------------------------- */
  function tijuanaNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Tijuana', weekday: 'short', hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false }).formatToParts(new Date());
    const g = (t) => (parts.find((p) => p.type === t) || {}).value;
    const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: map[g('weekday')] ?? 1, h: (+g('hour')) % 24, m: +g('minute'), s: +g('second') };
  }
  function openStatus() {
    const { day, h, m } = tijuanaNow();
    const mins = h * 60 + m;
    if (day >= 1 && day <= 6 && mins >= 600 && mins < 1080) {
      return { open: true, full: 'Abierto ahora · cierra a las 6:00 p. m.', short: 'Abierto ahora', day };
    }
    let full;
    if (day === 0) full = 'Cerrado · abrimos el lunes a las 10:00 a. m.';
    else if (mins < 600) full = 'Cerrado · abrimos hoy a las 10:00 a. m.';
    else if (day === 6) full = 'Cerrado · abrimos el lunes a las 10:00 a. m.';
    else full = 'Cerrado · abrimos mañana a las 10:00 a. m.';
    return { open: false, full, short: 'Cerrado', day };
  }
  function status() {
    const render = () => {
      const st = openStatus();
      $$('[data-open-chip]').forEach((chip) => {
        chip.classList.toggle('is-closed', !st.open);
        const t = $('[data-open-text]', chip);
        if (t) t.textContent = t.dataset.openText === 'short' ? st.short : st.full;
      });
      $$('.hours tr').forEach((tr) => {
        const days = (tr.dataset.days || '').split(' ').map(Number);
        tr.classList.toggle('is-today', days.includes(st.day));
      });
    };
    render();
    setInterval(render, 60000);
  }

  /* ---------------------------------------------------------------
     Cargador
  --------------------------------------------------------------- */
  let readyDone = false;
  function ready() {
    if (readyDone) return;
    readyDone = true;
    document.body.classList.add('is-ready');
    if (window.anime && !reduced) {
      safe(() => {
        anime({ targets: '.gchip__in', scale: [0.4, 1], opacity: [0, 1], delay: anime.stagger(160, { start: 900 }), duration: 900, easing: 'easeOutBack' });
        anime({ targets: '.spark', opacity: [0, 0.9], delay: anime.stagger(90, { start: 700 }), duration: 800, easing: 'easeOutQuad' });
      }, 'anime-hero');
    }
  }
  function loader() {
    const L = $('#loader');
    if (!L) { ready(); return; }
    const cnt = $('#lCount'); const water = $('#lWater');
    const dur = reduced ? 400 : 1500;
    const t0 = performance.now();
    let opened = false;
    const open = () => {
      if (opened) return; opened = true;
      L.classList.add('is-open');
      ready();
    };
    const step = (now) => {
      const k = clamp((now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 2.2);
      if (cnt) cnt.textContent = String(Math.round(e * 100)).padStart(2, '0') + '%';
      if (water) water.style.setProperty('--ly', (40 - 33 * e).toFixed(2) + 'px');
      if (k < 1) requestAnimationFrame(step); else open();
    };
    requestAnimationFrame(step);
    setTimeout(open, dur + 300);
    setTimeout(() => { L.remove(); }, 2200);
  }

  /* ---------------------------------------------------------------
     Revelado con IntersectionObserver + respaldo por geometría
  --------------------------------------------------------------- */
  const pending = new Set();
  let io = null;
  function countUp(root) {
    $$('[data-count]', root).forEach((el) => {
      const to = +el.dataset.count;
      if (reduced) { el.textContent = to; return; }
      const t0 = performance.now(); const d = 1400;
      const step = (now) => {
        const k = clamp((now - t0) / d);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  function revealEl(el) {
    if (!pending.has(el)) return;
    pending.delete(el);
    el.classList.add('in');
    if (io) io.unobserve(el);
    if (el.classList.contains('stats')) countUp(el);
  }
  function geoReveal() {
    const vh = innerHeight;
    pending.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh * 0.94) revealEl(el);
    });
  }
  function reveal() {
    $$('.stg').forEach((p) => $$(':scope > .rv', p).forEach((c, i) => c.style.setProperty('--d', i * 90 + 'ms')));
    $$('.stats li').forEach((c, i) => c.style.setProperty('--d', i * 110 + 'ms'));
    $$('.stats [data-count]').forEach((el) => { if (!reduced) el.textContent = '0'; });
    const els = $$('.rv, .tile');
    els.forEach((el) => pending.add(el));
    if (!('IntersectionObserver' in window) || reduced) { els.forEach(revealEl); if (reduced) countUp(document); return; }
    io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) revealEl(en.target); });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    els.forEach((el) => io.observe(el));
    tickers.push(geoReveal);
    setTimeout(geoReveal, 600);
    setTimeout(geoReveal, 2000);
    addEventListener('load', () => setTimeout(geoReveal, 300));
  }

  /* ---------------------------------------------------------------
     Header, menú, progreso
  --------------------------------------------------------------- */
  function header() {
    const h = $('#hdr'); const burger = $('#burger'); const menu = $('#menu'); const bar = $('#progress');
    if (!h) return;
    let lastY = scrollY; let menuOpen = false;
    const setMenu = (v) => {
      menuOpen = v;
      menu.classList.toggle('is-open', v);
      menu.setAttribute('aria-hidden', String(!v));
      burger.setAttribute('aria-expanded', String(v));
      burger.setAttribute('aria-label', v ? 'Cerrar menú' : 'Abrir menú');
      document.body.classList.toggle('menu-open', v);
    };
    burger.addEventListener('click', () => setMenu(!menuOpen));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) { setMenu(false); burger.focus(); } });
    tickers.push(() => {
      const y = scrollY;
      h.classList.toggle('is-stuck', y > 20);
      if (!menuOpen) {
        if (y > lastY + 4 && y > 260) h.classList.add('is-hidden');
        else if (y < lastY - 4 || y < 260) h.classList.remove('is-hidden');
      }
      lastY = y;
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
    });
  }

  /* ---------------------------------------------------------------
     Burbujas (hero y cierre)
  --------------------------------------------------------------- */
  const TINTS = [[10, 85, 224], [25, 198, 183], [198, 244, 50], [181, 140, 255]];
  class Bubbles {
    constructor(canvas, o) {
      this.c = canvas; this.ctx = canvas.getContext('2d'); this.o = o; this.host = o.host || canvas.parentElement;
      this.b = []; this.pops = []; this.drops = []; this.vis = true; this.running = false; this.mouse = { x: -999, y: -999 };
      this.resize();
      addEventListener('resize', () => this.resize());
      if (o.interactive) {
        this.host.addEventListener('pointermove', (e) => { const r = this.c.getBoundingClientRect(); this.mouse.x = e.clientX - r.left; this.mouse.y = e.clientY - r.top; });
        this.host.addEventListener('pointerleave', () => { this.mouse.x = this.mouse.y = -999; });
        this.host.addEventListener('pointerdown', (e) => { const r = this.c.getBoundingClientRect(); this.tryPop(e.clientX - r.left, e.clientY - r.top); });
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((en) => { this.vis = en[0].isIntersecting; this.start(); }, { threshold: 0 }).observe(this.host);
      }
      document.addEventListener('visibilitychange', () => this.start());
      this.start();
    }
    spawn(anywhere) {
      const mobile = this.w < 700; const { rMin, rMax } = this.o;
      const r = mobile ? lerp(rMin * .85, rMax * .65, Math.random() ** 1.6) : lerp(rMin, rMax, Math.random() ** 1.8);
      const tint = this.o.white ? [255, 255, 255] : (Math.random() < .25 ? TINTS[3] : TINTS[Math.floor(Math.random() * 3)]);
      return { x: Math.random() * this.w, y: anywhere ? Math.random() * this.h : this.h + r + Math.random() * 60, r, vy: lerp(.2, 1.1, Math.random()), ph: Math.random() * 6.28, fq: lerp(.01, .03, Math.random()), amp: lerp(.2, .7, Math.random()), tint };
    }
    resize() {
      const r = this.host.getBoundingClientRect();
      this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
      const dpr = Math.min(2, devicePixelRatio || 1);
      this.c.width = Math.round(this.w * dpr); this.c.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = this.w < 700 ? this.o.nMobile : Math.round(clamp(this.w / 1400, .5, 1) * this.o.nDesk);
      while (this.b.length < target) this.b.push(this.spawn(true));
      this.b.length = Math.min(this.b.length, target);
      if (reduced) this.draw();
    }
    start() {
      if (reduced) { this.draw(); return; }
      if (this.running || !this.vis || document.hidden) return;
      this.running = true;
      const loop = () => {
        if (!this.vis || document.hidden) { this.running = false; return; }
        this.step(); this.draw(); requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    tryPop(x, y) {
      for (let i = this.b.length - 1; i >= 0; i--) {
        const b = this.b[i];
        if (Math.hypot(b.x - x, b.y - y) < b.r + 6) {
          this.pops.push({ x: b.x, y: b.y, r: b.r, life: 1 });
          for (let k = 0; k < 6; k++) { const a = Math.random() * Math.PI * 2; this.drops.push({ x: b.x, y: b.y, vx: Math.cos(a) * 2, vy: Math.sin(a) * 2 - 1.2, life: 1, tint: b.tint }); }
          this.b[i] = this.spawn(false); break;
        }
      }
    }
    step() {
      const m = this.mouse;
      for (const b of this.b) {
        b.y -= b.vy; b.ph += b.fq; b.x += Math.sin(b.ph) * b.amp;
        const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy);
        if (d < 120 && d > 0.1) { const f = (120 - d) / 120; b.x += (dx / d) * f * 5; b.y += (dy / d) * f * 5; }
        if (b.y < -b.r - 10) { Object.assign(b, this.spawn(false)); }
        if (b.x < -b.r) b.x = this.w + b.r; else if (b.x > this.w + b.r) b.x = -b.r;
      }
      this.pops.forEach((p) => { p.life -= .04; p.r += 2.2; });
      this.pops = this.pops.filter((p) => p.life > 0);
      this.drops.forEach((d) => { d.x += d.vx; d.y += d.vy; d.vy += .18; d.life -= .03; });
      this.drops = this.drops.filter((d) => d.life > 0);
    }
    draw() {
      const ctx = this.ctx; ctx.clearRect(0, 0, this.w, this.h);
      for (const b of this.b) {
        const [r, g, bl] = b.tint; const w = this.o.white;
        const grd = ctx.createRadialGradient(b.x - b.r * .3, b.y - b.r * .3, b.r * .1, b.x, b.y, b.r);
        grd.addColorStop(0, `rgba(${r},${g},${bl},0)`);
        grd.addColorStop(.65, `rgba(${r},${g},${bl},${w ? .04 : .06})`);
        grd.addColorStop(1, `rgba(${r},${g},${bl},${w ? .3 : .38})`);
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.2832); ctx.fillStyle = grd; ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = w ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.65)'; ctx.stroke();
        if (!w) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r + .6, 0, 6.2832); ctx.strokeStyle = `rgba(${r},${g},${bl},.25)`; ctx.lineWidth = .8; ctx.stroke(); }
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r * .78, Math.PI * 1.1, Math.PI * 1.45); ctx.lineWidth = Math.max(1.5, b.r * .07); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
      }
      for (const p of this.pops) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.strokeStyle = `rgba(10,85,224,${p.life * .55})`; ctx.lineWidth = 2; ctx.stroke(); }
      for (const d of this.drops) { const [r, g, b] = d.tint; ctx.beginPath(); ctx.arc(d.x, d.y, 3, 0, 6.2832); ctx.fillStyle = `rgba(${r},${g},${b},${d.life * .8})`; ctx.fill(); }
    }
  }

  /* ---------------------------------------------------------------
     Hero
  --------------------------------------------------------------- */
  function hero() {
    const sec = $('#inicio'); if (!sec) return;
    const cv = $('#heroBubbles');
    if (cv) new Bubbles(cv, { host: sec, nMobile: 28, nDesk: 70, rMin: 6, rMax: 46, interactive: true });

    // Palabra rotatoria
    const win = $('.rot__win'); const col = $('.rot__col'); const mark = $('.rot__mark');
    const words = $$('.rot__word', col || document);
    if (win && col && words.length) {
      let i = 0;
      const setW = () => { win.style.width = words[i].offsetWidth + 'px'; };
      const draw = () => { mark.classList.remove('draw'); void mark.offsetWidth; mark.classList.add('draw'); };
      setW(); draw();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(setW);
      addEventListener('resize', setW);
      if (!reduced) {
        setInterval(() => {
          if (document.hidden) return;
          i = (i + 1) % words.length;
          col.style.setProperty('--i', i);
          setW(); setTimeout(draw, 250);
        }, 2400);
      }
    }

    // Tilt con puntero, parallax interno y chips orbitando
    const tilt = $('#heroTilt'); const visual = $('#heroVisual'); const arch = $('.hero__arch img');
    const chips = $$('.gchip', visual);
    let tx = 0, ty = 0, cx = 0, cy = 0, ang = 0, visible = true, running = false;
    if (fine) sec.addEventListener('pointermove', (e) => {
      const r = visual.getBoundingClientRect();
      tx = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2), -1, 1);
      ty = clamp((e.clientY - (r.top + r.height / 2)) / (innerHeight / 2), -1, 1);
    });
    const frame = () => {
      if (!visible || document.hidden) { running = false; return; }
      cx = lerp(cx, tx, .08); cy = lerp(cy, ty, .08);
      if (fine) {
        tilt.style.setProperty('--rx', (-cy * 8).toFixed(2) + 'deg');
        tilt.style.setProperty('--ry', (cx * 8).toFixed(2) + 'deg');
        if (arch) { arch.style.setProperty('--ix', (-cx * 14).toFixed(1) + 'px'); arch.style.setProperty('--iy', (-cy * 14).toFixed(1) + 'px'); }
      }
      if (!reduced) ang += .007;
      const W = visual.offsetWidth, H = visual.offsetHeight;
      chips.forEach((c, k) => {
        const a = ang + k * (Math.PI * 2 / chips.length) + .6;
        const s = Math.sin(a);
        const x = Math.cos(a) * W * .56, y = s * H * .38 - H * .02;
        const sc = .86 + .16 * ((s + 1) / 2);
        c.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${sc.toFixed(3)})`;
        c.style.zIndex = s > 0 ? 5 : 1;
      });
      requestAnimationFrame(frame);
    };
    const go = () => { if (running) return; running = true; requestAnimationFrame(frame); };
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) go(); }, { threshold: 0 }).observe(sec);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
    go();
    if (reduced) { /* un solo cuadro */ visible = false; frame(); }
  }

  /* ---------------------------------------------------------------
     Cinta de marcas
  --------------------------------------------------------------- */
  function marquee() {
    const rows = $$('.mq__row'); if (!rows.length) return;
    rows.forEach((row) => {
      const g = $('.mq__group', row); const track = $('.mq__track', row);
      const clone = g.cloneNode(true); clone.setAttribute('aria-hidden', 'true'); track.appendChild(clone);
    });
    if (reduced) return;
    let vel = 0, visible = false, running = false;
    const loop = () => {
      if (!visible) { running = false; return; }
      vel = vel * .9 + Math.abs(scrollState.delta) * .1;
      scrollState.delta *= .8;
      const rate = 1 + Math.min(vel * .45, 9);
      rows.forEach((row) => {
        const t = $('.mq__track', row);
        if (t.getAnimations) t.getAnimations().forEach((a) => { a.playbackRate = rate; });
      });
      requestAnimationFrame(loop);
    };
    const sec = $('.mq-sec');
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible && !running) { running = true; requestAnimationFrame(loop); } }, { threshold: 0 }).observe(sec);
  }

  /* ---------------------------------------------------------------
     Manifiesto: palabras que se encienden con el scroll
  --------------------------------------------------------------- */
  function manifest() {
    const sec = $('#idea'); const p = $('#ideaText'); if (!sec || !p) return;
    const text = p.textContent.trim().split(/\s+/);
    p.setAttribute('aria-label', p.textContent.trim());
    p.textContent = '';
    const spans = text.map((w, i) => {
      const s = document.createElement('span'); s.className = 'mw'; s.textContent = w; s.setAttribute('aria-hidden', 'true');
      p.appendChild(s); if (i < text.length - 1) p.appendChild(document.createTextNode(' '));
      return s;
    });
    const rings = $$('.rings i', sec);
    const update = () => {
      const r = sec.getBoundingClientRect();
      const prog = reduced ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight));
      const n = spans.length;
      const base = clamp((prog - .06) / .7);
      spans.forEach((s, i) => { s.style.setProperty('--v', clamp(base * (n + 5) - i).toFixed(3)); });
      if (!reduced) rings.forEach((el, i) => { el.style.translate = `0 ${((.5 - prog) * (40 + i * 30)).toFixed(1)}px`; });
    };
    update();
    tickers.push(update);
  }

  /* ---------------------------------------------------------------
     Pasillos: scroll horizontal fijado
  --------------------------------------------------------------- */
  function aisles() {
    const sec = $('#pasillos'); const track = $('#aisleTrack'); if (!sec || !track) return;
    const panels = $$('.aisle', track); const n = panels.length;
    const nEl = $('#aisleN'); const barEl = $('#aisleBar');
    const mq = matchMedia('(min-width: 1024px)');
    let pinned = false, trackW = 0, dist = 0;
    const setIdx = (p) => {
      const idx = Math.round(p * (n - 1));
      if (nEl) nEl.textContent = String(idx + 1).padStart(2, '0');
      if (barEl) barEl.style.transform = `scaleX(${((idx + 1) / n * .4 + p * .6 * (1 - 1 / n) + (1 / n) * .6).toFixed(3)})`;
    };
    const measure = () => {
      const want = mq.matches && !reduced;
      if (want) {
        sec.classList.add('is-pinned');
        track.style.transform = '';
        trackW = track.scrollWidth; dist = Math.max(0, trackW - innerWidth);
        sec.style.height = (dist + innerHeight) + 'px';
        pinned = true;
      } else {
        sec.classList.remove('is-pinned'); sec.style.height = ''; track.style.transform = ''; pinned = false;
      }
      update();
    };
    const update = () => {
      let p;
      if (pinned) {
        const r = sec.getBoundingClientRect();
        p = clamp(-r.top / Math.max(1, sec.offsetHeight - innerHeight));
        track.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
      } else {
        p = clamp(track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth));
      }
      panels.forEach((pan) => {
        const r = pan.getBoundingClientRect();
        const off = clamp((r.left + r.width / 2 - innerWidth / 2) / innerWidth, -1.2, 1.2);
        const fig = $('.aisle__fig', pan); if (fig) fig.style.setProperty('--px', (off * -34).toFixed(1) + 'px');
      });
      setIdx(p);
    };
    track.addEventListener('scroll', () => { if (!pinned) requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', measure);
    addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    measure();
    tickers.push(update);
  }

  /* ---------------------------------------------------------------
     Todo en un vistazo: el marco se abre
  --------------------------------------------------------------- */
  function vistazo() {
    const sec = $('#vistazo'); const frame = $('#vzFrame'); const title = $('#vzTitle'); if (!sec || !frame) return;
    const img = $('img', frame);
    const update = () => {
      const r = sec.getBoundingClientRect();
      const p = reduced ? 1 : clamp(-r.top / Math.max(1, sec.offsetHeight - innerHeight));
      const e = ease(clamp(p / .72));
      const mob = innerWidth < 700;
      frame.style.setProperty('--t', lerp(mob ? 18 : 24, 0, e).toFixed(2) + '%');
      frame.style.setProperty('--s', lerp(mob ? 8 : 26, 0, e).toFixed(2) + '%');
      frame.style.setProperty('--r', lerp(mob ? 28 : 36, 0, e).toFixed(1) + 'px');
      frame.style.setProperty('--zi', lerp(1.3, 1, e).toFixed(3));
      const k = clamp(p / .5);
      if (title && !reduced) { title.style.opacity = (1 - k).toFixed(3); title.style.transform = `translateY(${(-60 * k).toFixed(1)}px)`; }
      sec.classList.toggle('late', p >= .7 || reduced);
    };
    update();
    tickers.push(update);
  }

  /* ---------------------------------------------------------------
     Cómo pedir: trazo que se dibuja
  --------------------------------------------------------------- */
  function steps() {
    const root = $('#como .steps'); if (!root) return;
    const nodes = $$('.step', root); const path = $('#stepsPath');
    const update = () => {
      const r = root.getBoundingClientRect(); const vh = innerHeight;
      const q = reduced ? 1 : clamp((vh * .72 - r.top) / (r.height * .95));
      root.style.setProperty('--q', q.toFixed(3));
      if (path) {
        if (window.anime) anime.set(path, { strokeDashoffset: +(1 - q).toFixed(3) });
        else path.style.strokeDashoffset = (1 - q).toFixed(3);
      }
      nodes.forEach((nd) => {
        const nr = $('.step__node', nd).getBoundingClientRect();
        nd.classList.toggle('on', reduced || nr.top + nr.height / 2 < vh * .72);
      });
    };
    update();
    tickers.push(update);
  }

  /* ---------------------------------------------------------------
     Mostrador: parallax suave de las tarjetas
  --------------------------------------------------------------- */
  function tiles() {
    if (reduced) return;
    const ts = $$('.tile[data-speed]');
    const mq = matchMedia('(min-width: 900px)');
    tickers.push(() => {
      if (!mq.matches) { ts.forEach((t) => t.style.removeProperty('--ty')); return; }
      const vh = innerHeight;
      ts.forEach((t) => {
        const r = t.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const off = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
        t.style.setProperty('--ty', (off * +t.dataset.speed).toFixed(1) + 'px');
      });
    });
  }

  /* ---------------------------------------------------------------
     Bento: brillo que sigue al puntero y reloj
  --------------------------------------------------------------- */
  function bento() {
    $$('.bcard').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    const hh = $('#hHour'), hm = $('#hMin'), hs = $('#hSec');
    if (!hh) return;
    const tick = () => {
      const { h, m, s } = tijuanaNow();
      hh.setAttribute('transform', `rotate(${(h % 12) * 30 + m * .5} 50 50)`);
      hm.setAttribute('transform', `rotate(${m * 6 + s * .1} 50 50)`);
      hs.setAttribute('transform', `rotate(${s * 6} 50 50)`);
    };
    tick(); if (!reduced) setInterval(tick, 1000);
  }

  /* ---------------------------------------------------------------
     Arma tu pedido: ticket en vivo y envío a WhatsApp
  --------------------------------------------------------------- */
  function order() {
    const form = $('#orderForm'); if (!form) return;
    const list = $('#tkList'), empty = $('#tkEmpty'), total = $('#tkTotal'), msg = $('#orderMsg'), send = $('#orderSend');
    const dateEl = $('#tkDate');
    if (dateEl) dateEl.textContent = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Tijuana' });
    const items = new Map(); const rows = new Map(); const chips = new Map();
    $$('.chip[data-item]', form).forEach((c) => chips.set(c.dataset.item, c));
    if (!WHATSAPP_NUMBER && send) send.classList.add('wa-off');

    const refresh = () => {
      let n = 0; items.forEach((q) => { n += q; });
      total.textContent = n;
      empty.hidden = items.size > 0;
      msg.hidden = true;
    };
    const addRow = (name) => {
      const li = document.createElement('li'); li.className = 'tk__line';
      const nm = document.createElement('span'); nm.textContent = name;
      const qty = document.createElement('span'); qty.className = 'tk__qty';
      const minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', 'Quitar uno de ' + name); minus.dataset.act = 'minus';
      const b = document.createElement('b'); b.textContent = '1';
      const plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', 'Agregar uno de ' + name); plus.dataset.act = 'plus';
      qty.append(minus, b, plus);
      const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'tk__rm'; rm.textContent = '×'; rm.setAttribute('aria-label', 'Quitar ' + name); rm.dataset.act = 'rm';
      li.append(nm, qty, rm); li.dataset.name = name;
      list.appendChild(li); rows.set(name, { li, b });
    };
    const setQty = (name, q) => {
      if (q <= 0) {
        items.delete(name); const r = rows.get(name); if (r) { r.li.remove(); rows.delete(name); }
        const c = chips.get(name); if (c) c.setAttribute('aria-pressed', 'false');
      } else {
        items.set(name, q);
        if (!rows.has(name)) addRow(name);
        rows.get(name).b.textContent = q;
        const c = chips.get(name); if (c) c.setAttribute('aria-pressed', 'true');
      }
      refresh();
    };
    chips.forEach((c, name) => c.addEventListener('click', () => setQty(name, items.has(name) ? 0 : 1)));
    list.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]'); if (!btn) return;
      const name = btn.closest('li').dataset.name; const q = items.get(name) || 1;
      if (btn.dataset.act === 'plus') setQty(name, q + 1);
      else if (btn.dataset.act === 'minus') setQty(name, q - 1);
      else setQty(name, 0);
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      const nombre = $('#fName').value.trim(); const notas = $('#fNotes').value.trim();
      if (!items.size && !notas) {
        msg.textContent = 'Toca al menos un artículo o escribe una nota para armar tu lista.'; msg.hidden = false; return;
      }
      let t = `Hola, soy ${nombre || 'un cliente'}. Quiero pedir en Artículos de limpieza TONY:\n`;
      items.forEach((q, name) => { t += `- ${q} x ${name}\n`; });
      if (notas) t += `Notas: ${notas}\n`;
      t += '¿Me confirman existencia y precio?';
      const w = window.open(waLink(t), '_blank');
      if (w) { w.opener = null; } else { location.href = waLink(t); }
    });
  }

  /* ---------------------------------------------------------------
     FAQ con animación de altura
  --------------------------------------------------------------- */
  function faq() {
    $$('.faq details').forEach((d) => {
      if (d.open) d.classList.add('is-open');
      if (reduced) { d.addEventListener('toggle', () => d.classList.toggle('is-open', d.open)); return; }
      const s = $('summary', d);
      s.addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open) { d.classList.remove('is-open'); setTimeout(() => { d.open = false; }, 450); }
        else { d.open = true; requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open'))); }
      });
    });
  }

  /* ---------------------------------------------------------------
     Cierre: burbujas blancas y TONY gigante
  --------------------------------------------------------------- */
  function closing() {
    const sec = $('#cierre'); if (!sec) return;
    const cv = $('#closeBubbles');
    if (cv) new Bubbles(cv, { host: sec, white: true, nMobile: 14, nDesk: 30, rMin: 8, rMax: 40, interactive: false });
    const big = $('#closeBig'); if (reduced || !big) return;
    tickers.push(() => {
      const r = sec.getBoundingClientRect();
      const p = clamp((innerHeight - r.top) / (innerHeight + r.height));
      big.style.setProperty('--sx', lerp(8, -42, p).toFixed(1) + '%');
    });
  }

  /* ---------------------------------------------------------------
     Cursor de destellos
  --------------------------------------------------------------- */
  function sparkles() {
    const cv = $('#sparkles'); if (!cv || !fine || reduced) return;
    const ctx = cv.getContext('2d'); const parts = []; let running = false, last = 0;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
    const star = (x, y, r, rot) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
      for (let i = 0; i < 8; i++) { const rad = i % 2 ? r * .28 : r; const a = (i * Math.PI) / 4; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    };
    const loop = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vy += .02; p.life -= .022; p.rot += .05;
        ctx.fillStyle = p.c.replace('A', Math.max(0, p.life).toFixed(2)); star(p.x, p.y, p.s * p.life + 1, p.rot);
      }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
      if (parts.length) requestAnimationFrame(loop); else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    };
    addEventListener('pointermove', (e) => {
      const now = performance.now(); if (now - last < 28) return; last = now;
      parts.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - .5) * 1.2, vy: Math.random() * .8 - .2, life: 1, s: 5 + Math.random() * 5, rot: Math.random() * 3, c: Math.random() < .5 ? 'rgba(198,244,50,A)' : 'rgba(25,198,183,A)' });
      if (parts.length > 40) parts.shift();
      if (!running) { running = true; requestAnimationFrame(loop); }
    }, { passive: true });
  }

  /* ---------------------------------------------------------------
     Bucle de scroll único
  --------------------------------------------------------------- */
  function scrollLoop() {
    let ticking = false;
    const run = () => {
      ticking = false;
      const y = scrollY; scrollState.delta += y - scrollState.y; scrollState.y = y;
      tickers.forEach((fn) => safe(fn, 'tick'));
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    addEventListener('load', req);
    req();
  }

  /* ---------------------------------------------------------------
     Arranque
  --------------------------------------------------------------- */
  safe(whatsapp, 'whatsapp');
  safe(status, 'status');
  safe(loader, 'loader');
  safe(reveal, 'reveal');
  safe(header, 'header');
  safe(hero, 'hero');
  safe(marquee, 'marquee');
  safe(manifest, 'manifest');
  safe(aisles, 'aisles');
  safe(vistazo, 'vistazo');
  safe(steps, 'steps');
  safe(tiles, 'tiles');
  safe(bento, 'bento');
  safe(order, 'order');
  safe(faq, 'faq');
  safe(closing, 'closing');
  safe(sparkles, 'sparkles');
  scrollLoop();
  setTimeout(() => { ready(); const L = $('#loader'); if (L) L.remove(); }, 2300);
})();
