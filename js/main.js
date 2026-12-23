(function () {
  'use strict';
  // Google Apps Script Web app URL (ends in /exec). Empty = demo mode (nothing is sent).
  const FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbz229270ysdRnNeCIZ3SQisrBb3TWzmeBB2M7P83zKbtvITNow9qdYBjTKbvZybXnLDRQ/exec';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- preloader with counter ---------- */
  let pageLoaded = false, shown = 0, finished = false;
  addEventListener('load', () => pageLoaded = true);
  const preNum = $('#preNum'), preBar = $('#preBar');
  const t0 = performance.now();
  (function tick(t) {
    const elapsed = t - t0;
    const target = pageLoaded ? 100 : Math.min(90, elapsed / 30);
    shown += (target - shown) * .08 + .4;
    shown = Math.min(shown, target);
    preNum.textContent = Math.round(shown);
    preBar.style.width = shown + '%';
    if (shown >= 99.5 && elapsed > 900) return finish();
    if (elapsed > 5000) return finish();
    requestAnimationFrame(tick);
  })(t0);
  function finish() {
    if (finished) return; finished = true;
    preNum.textContent = '100'; preBar.style.width = '100%';
    setTimeout(() => {
      $('#preloader').classList.add('done');
      document.body.classList.add('loaded');
      startHero();
    }, 250);
  }

  /* ---------- split headings into words ---------- */
  $$('.split').forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.textContent = '';
    words.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'w'; s.style.setProperty('--i', i); s.textContent = w;
      h.append(s, ' ');
    });
  });

  /* ---------- footer mega text: per-letter ---------- */
  const mega = $('#mega');
  if (mega) {
    const txt = mega.textContent; mega.textContent = '';
    [...txt].forEach((ch, i) => { const sp = document.createElement('span'); sp.className = 'ch'; sp.style.setProperty('--i', i); sp.textContent = ch === ' ' ? '\u00A0' : ch; mega.append(sp); });
  }

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add('in');
    $$('[data-count]', el).concat(el.matches('[data-count]') ? [el] : []).forEach(count);
    io.unobserve(el);
  }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .reveal-scale, .split, .kicker, .mega').forEach(el => io.observe(el));
  // clip-path hides an element from IntersectionObserver, so watch each .wipe's parent instead
  const wipeIo = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    $$(':scope > .wipe', e.target).forEach(w => w.classList.add('in'));
    wipeIo.unobserve(e.target);
  }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  new Set($$('.wipe').map(w => w.parentElement)).forEach(p => wipeIo.observe(p));

  /* ---------- counters ---------- */
  function count(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = +el.dataset.count, suffix = el.dataset.suffix || '', plain = el.dataset.plain;
    const fmt = n => (plain ? String(n) : n.toLocaleString('en-US')) + suffix;
    if (reduce) { el.textContent = fmt(to); return; }
    const s = performance.now(), dur = 2200;
    (function step(t) {
      const p = Math.min((t - s) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step);
    })(s);
  }

  /* ---------- hero: typewriter + flight path ---------- */
  function startHero() {
    const words = ['Private Pilot', 'Commercial Pilot', 'Instrument-Rated Pilot', 'Flight Instructor', 'Multi-engine Pilot', 'Airline Transport Pilot'];
    const article = w => /^[aeiou]/i.test(w) ? 'an' : 'a';
    const el = $('#typed'), artEl = $('#typedArt');
    if (reduce) { el.textContent = words[0]; if (artEl) artEl.textContent = article(words[0]); }
    else {
      let w = 0, c = words[0].length, del = false;
      if (artEl) artEl.textContent = article(words[0]);
      (function loop() {
        let delay = 70;
        if (!del) { c++; if (c >= words[w].length) { c = words[w].length; del = true; delay = 1700; } }
        else {
          c--; delay = 35;
          if (c <= 0) { c = 0; del = false; w = (w + 1) % words.length; delay = 250; if (artEl) artEl.textContent = article(words[w]); }
        }
        el.textContent = words[w].slice(0, c) || '\u00A0';
        setTimeout(loop, delay);
      })();
    }
    flight();
  }
  function flight() {
    const path = $('#flightPath'), plane = $('#flightPlane');
    if (!path || reduce) { if (plane) plane.style.display = 'none'; if (path) path.style.strokeDashoffset = 0; return; }
    const len = path.getTotalLength(), dur = 4200, s = performance.now() + 600;
    plane.setAttribute('opacity', 1);
    (function step(t) {
      const p = clamp((t - s) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
      path.style.strokeDashoffset = 1 - e;
      const pt = path.getPointAtLength(len * e), pt2 = path.getPointAtLength(Math.min(len, len * e + 2));
      const ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI;
      plane.setAttribute('transform', `translate(${pt.x} ${pt.y}) rotate(${ang})`);
      if (p < 1) requestAnimationFrame(step);
      else {
        plane.style.transition = 'opacity 1s'; plane.setAttribute('opacity', 0);
        path.style.transition = 'opacity 3s'; path.style.opacity = 0;
        // after the signature flight, keep the sky alive with new flights
        setTimeout(() => heroSky && heroSky.start(true), 600);
      }
    })(performance.now());
  }

  /* ---------- Sky: repeating, varied flights with contrails ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const PLANE = 'M61 30 38 24 24 4h-6l7 21-13 3-5-6H2l3 10-3 10h2l5-6 13 3-7 21h6l14-20 23-6c3-1 3-4 0-4z';

  function Sky(svg, o) {
    const vb = svg.viewBox.baseVal, W = vb.width, H = vb.height;
    let defs = $('defs', svg);
    if (!defs) { defs = document.createElementNS(NS, 'defs'); svg.prepend(defs); }
    const layer = document.createElementNS(NS, 'g'); svg.append(layer);
    const flyers = []; let running = false, timer = null, raf = 0, uid = 0;
    const opt = Object.assign({ interval: [5000, 9000], yMin: .08, yMax: .85, colors: ['#ffffff', '#5cc8ff'], accent: null, formation: .2, loop: .12 }, o);

    const bez = (p0, p1, p2, p3, n = 140) => {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t;
        pts.push([u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]]);
      }
      return pts;
    };
    const rY = () => rnd(opt.yMin, opt.yMax) * H;
    function makePoints() {
      const kind = Math.random() < opt.loop ? 'loop' : pick(['glide', 'climb', 'dive', 'swoop', 'climb']);
      let pts;
      if (kind === 'loop') {
        const y0 = rnd(.45, .8) * H, r = H * rnd(.05, .075), d = r * 1.55, X0 = W * rnd(.35, .6), n = 90, pre = [], loop = [], post = [];
        const yb = y0 + d;
        for (let i = 0; i <= 30; i++) pre.push([-80 + (X0 - r * Math.PI + 80) * i / 30, yb]);
        for (let i = 0; i <= n; i++) { const th = -Math.PI + 2 * Math.PI * i / n; loop.push([X0 + r * th - d * Math.sin(th), y0 - d * Math.cos(th) + d * 0 + (y0 - y0)]); }
        const last = loop[loop.length - 1];
        const climb = H * rnd(.05, .25);
        for (let i = 1; i <= 40; i++) post.push([last[0] + (W + 80 - last[0]) * i / 40, last[1] - (i / 40) * climb]);
        pts = pre.concat(loop, post);
      } else if (kind === 'glide') {
        const y = rY(); pts = bez([-80, y], [W * .3, y + rnd(-.1, .1) * H], [W * .65, y + rnd(-.1, .1) * H], [W + 80, y + rnd(-.18, .18) * H]);
      } else if (kind === 'climb') {
        pts = bez([-80, rnd(.7, .98) * H], [W * rnd(.2, .4), rnd(.5, .95) * H], [W * rnd(.5, .75), rnd(0, .5) * H], [W + 80, rnd(0, .25) * H]);
      } else if (kind === 'dive') {
        pts = bez([-80, rnd(.02, .25) * H], [W * rnd(.2, .4), rnd(0, .3) * H], [W * rnd(.5, .8), rnd(.5, .95) * H], [W + 80, rnd(.55, .95) * H]);
      } else {
        const a = rY(), b = rY();
        pts = bez([-80, a], [W * .3, a - H * rnd(.2, .45)], [W * .62, b + H * rnd(.2, .45)], [W + 80, b]);
      }
      if (Math.random() < .5) pts = pts.map(p => [W - p[0], p[1]]);
      return pts.map(p => [Math.max(-120, Math.min(W + 120, p[0])), Math.max(-40, Math.min(H + 40, p[1]))]);
    }

    function spawn(pts, cfg) {
      const id = 'tr' + (++uid) + Math.random().toString(36).slice(2, 6);
      const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(${cfg.dx || 0} ${cfg.dy || 0})`);
      const inner = document.createElementNS(NS, 'g'); g.append(inner);
      const d = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
      const color = cfg.color, tail = cfg.tail;
      let stroke = color;
      if (tail >= 1) {
        const lg = document.createElementNS(NS, 'linearGradient'); lg.id = id;
        lg.setAttribute('gradientUnits', 'userSpaceOnUse');
        lg.setAttribute('x1', pts[0][0]); lg.setAttribute('y1', pts[0][1]);
        lg.setAttribute('x2', pts[pts.length - 1][0]); lg.setAttribute('y2', pts[pts.length - 1][1]);
        lg.innerHTML = `<stop offset="0" stop-color="${color}" stop-opacity="0"/><stop offset="1" stop-color="${color}" stop-opacity=".9"/>`;
        defs.append(lg); stroke = `url(#${id})`;
      }
      const glow = document.createElementNS(NS, 'path'), core = document.createElementNS(NS, 'path');
      [glow, core].forEach(el => { el.setAttribute('d', d); el.setAttribute('pathLength', 1); el.setAttribute('fill', 'none'); el.setAttribute('stroke-linecap', 'round'); el.setAttribute('stroke-linejoin', 'round'); el.setAttribute('stroke-dasharray', `${tail} 3`); el.setAttribute('stroke-dashoffset', tail); });
      core.setAttribute('stroke', stroke); core.setAttribute('stroke-width', 2.2 * cfg.scale + .4);
      glow.setAttribute('stroke', color); glow.setAttribute('stroke-opacity', .16); glow.setAttribute('stroke-width', 9 * cfg.scale + 2);
      const pl = document.createElementNS(NS, 'path');
      pl.setAttribute('d', PLANE); pl.setAttribute('fill', cfg.planeColor || color);
      const pg = document.createElementNS(NS, 'g'); pg.append(pl); inner.append(glow, core, pg);
      pg.setAttribute('opacity', 0);
      layer.append(g);
      const poly = document.createElementNS(NS, 'path'); poly.setAttribute('d', d);
      const len = poly.getTotalLength();
      flyers.push({ g, inner, core, glow, pg, poly, len, id, tail, scale: cfg.scale, start: performance.now() + (cfg.delay || 0), dur: cfg.dur, fade: 0, op: cfg.op });
    }

    function burst() {
      const pts = makePoints();
      const col = Math.random() < .25 && opt.accent ? opt.accent : pick(opt.colors);
      const scale = pick([.5, .75, 1, 1.15]), tail = Math.random() < .55 ? 1.05 : rnd(.25, .5);
      const dur = rnd(5200, 9000) / (scale < .6 ? .8 : 1);
      const op = scale < .6 ? .55 : 1;
      if (Math.random() < opt.formation) {
        [[0, 0, 0], [-34, 26, 260], [-34, -26, 260]].forEach(([dx, dy, dl]) => spawn(pts, { color: col, scale: scale * .62, tail: .42, dur, delay: dl, dx, dy, op }));
      } else spawn(pts, { color: col, scale, tail, dur, op });
    }

    function frame(t) {
      for (let i = flyers.length - 1; i >= 0; i--) {
        const f = flyers[i];
        if (t < f.start) continue;
        const p = (t - f.start) / f.dur, end = f.tail >= 1 ? 1 : 1 + f.tail;
        if (p < end) {
          const e = Math.min(p, 1);
          f.core.setAttribute('stroke-dashoffset', f.tail - p); f.glow.setAttribute('stroke-dashoffset', f.tail - p);
          const L = f.len * e, a = f.poly.getPointAtLength(L), b = f.poly.getPointAtLength(Math.min(f.len, L + 3));
          const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
          f.pg.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${(f.scale * .62).toFixed(2)}) translate(-32 -32)`);
          f.pg.setAttribute('opacity', p < 1 ? f.op : 0);
          f.inner.setAttribute('opacity', 1);
        } else {
          f.pg.setAttribute('opacity', 0);
          f.fade = f.fade || t;
          const k = (t - f.fade) / 2200;
          if (k >= 1) { f.g.remove(); const gd = defs.querySelector('#' + f.id); if (gd) gd.remove(); flyers.splice(i, 1); }
          else f.inner.setAttribute('opacity', 1 - k);
        }
      }
      if (running || flyers.length) raf = requestAnimationFrame(frame); else raf = 0;
    }
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(() => { if (running) { burst(); if (Math.random() < .3) setTimeout(() => running && burst(), rnd(700, 1800)); } schedule(); }, rnd(opt.interval[0], opt.interval[1]));
    }
    return {
      start(immediate) { if (running) return; running = true; if (immediate) burst(); schedule(); if (!raf) raf = requestAnimationFrame(frame); },
      stop() { running = false; clearTimeout(timer); },
      burst
    };
  }

  /* ---------- Wind canvas: clouds, streaks, gusts, stars, shooting stars ---------- */
  function Wind(cv, o) {
    const ctx = cv.getContext('2d'); let W = 0, H = 0, run = false, raf = 0, gust = 0, nextGust = performance.now() + rnd(4000, 8000);
    const opt = Object.assign({ clouds: 0, streaks: 14, stars: 0, color: '255,255,255', shooting: false }, o);
    const size = () => { W = cv.width = cv.offsetWidth; H = cv.height = cv.offsetHeight; };
    size(); addEventListener('resize', size);
    const P = Array.from({ length: opt.clouds }, () => ({ x: Math.random(), y: Math.random(), r: 40 + Math.random() * 130, s: .00006 + Math.random() * .0002, a: .03 + Math.random() * .06 }));
    const S = Array.from({ length: opt.streaks }, () => ({ x: Math.random(), y: Math.random(), l: 60 + Math.random() * 180, s: .002 + Math.random() * .004 }));
    const ST = Array.from({ length: opt.stars }, () => ({ x: Math.random(), y: Math.random() * .8, r: Math.random() * 1.4 + .3, ph: Math.random() * 6.3, sp: .5 + Math.random() * 2 }));
    let shoot = null, nextShoot = performance.now() + rnd(2500, 6000);
    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      if (t > nextGust) { gust = 1; nextGust = t + rnd(7000, 13000); }
      gust *= .985;
      const boost = 1 + gust * 6;
      ST.forEach(s => { const a = .35 + .65 * Math.abs(Math.sin(t / 1000 * s.sp + s.ph)); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, 7); ctx.fill(); });
      P.forEach(p => {
        p.x += p.s * boost; if (p.x > 1.2) p.x = -.2;
        const g = ctx.createRadialGradient(p.x * W, p.y * H, 0, p.x * W, p.y * H, p.r);
        g.addColorStop(0, `rgba(255,255,255,${p.a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r, 0, 7); ctx.fill();
      });
      ctx.lineWidth = 1;
      S.forEach(s => {
        s.x += s.s * boost; if (s.x > 1.15) { s.x = -.2; s.y = Math.random(); }
        const x = s.x * W, y = s.y * H, L = s.l * (1 + gust * 1.6), g = ctx.createLinearGradient(x - L, y, x, y);
        g.addColorStop(0, `rgba(${opt.color},0)`); g.addColorStop(1, `rgba(${opt.color},${.22 + gust * .3})`);
        ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x, y); ctx.stroke();
      });
      if (opt.shooting) {
        if (!shoot && t > nextShoot) { shoot = { x: Math.random() * .6 * W + W * .3, y: Math.random() * H * .35, vx: -9 - Math.random() * 6, vy: 4 + Math.random() * 3, life: 1 }; nextShoot = t + rnd(3000, 8000); }
        if (shoot) {
          const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 8, shoot.y - shoot.vy * 8);
          g.addColorStop(0, `rgba(255,255,255,${shoot.life})`); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(shoot.x - shoot.vx * 8, shoot.y - shoot.vy * 8); ctx.stroke();
          shoot.x += shoot.vx; shoot.y += shoot.vy; shoot.life -= .018; if (shoot.life <= 0) shoot = null;
        }
      }
    }
    function loop(t) { if (!run) { raf = 0; return; } draw(t); raf = requestAnimationFrame(loop); }
    return { start() { if (run) return; size(); run = true; raf = requestAnimationFrame(loop); }, stop() { run = false; } };
  }

  /* start/stop things only while their section is on screen */
  function whenVisible(el, on, off, th = .05) {
    new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? on() : off()), { threshold: th }).observe(el);
  }

  let heroSky = null;
  if (!reduce) {
    const hs = $('#flight');
    heroSky = Sky(hs, { interval: [1800, 3200], yMin: .1, yMax: .8 });
    const heroWind = Wind($('#clouds'), { clouds: 40, streaks: 16 });
    whenVisible($('#home'), () => { heroWind.start(); heroSky._vis = true; if (heroSky._wasOn) heroSky.start(); }, () => { heroWind.stop(); heroSky._wasOn = true; heroSky.stop(); });
    const origStart = heroSky.start; let started = false;
    heroSky.start = function (immediate) { started = true; heroSky._wasOn = true; origStart(immediate); };

    const ctaSky = Sky($('#ctaFlight'), { interval: [3800, 6500], yMin: .1, yMax: .85, colors: ['#ffffff', '#cfe6ff'], accent: '#ffe08a', formation: .25 });
    const ctaWind = Wind($('#ctaWind'), { clouds: 0, streaks: 18 });
    whenVisible($('#cta'), () => { ctaWind.start(); ctaSky.start(true); }, () => { ctaWind.stop(); ctaSky.stop(); }, .2);

    const footSky = Sky($('#footFlight'), { interval: [2800, 5200], yMin: .05, yMax: .6, colors: ['#ffffff', '#5cc8ff', '#9ec5ff'], accent: '#ff6b7a', formation: .35, loop: .2 });
    const stars = Wind($('#stars'), { clouds: 0, streaks: 8, stars: 90, shooting: true, color: '180,215,255' });
    const rw = $('#rwPlane');
    let rwAnim = null;
    if (rw.animate) rwAnim = rw.animate([
      { transform: 'translate(-18vw,0) rotate(0deg)', offset: 0, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: 'translate(46vw,0) rotate(0deg)', offset: .42, easing: 'ease-in' },
      { transform: 'translate(66vw,-34px) rotate(-9deg)', offset: .58, easing: 'ease-in' },
      { transform: 'translate(98vw,-240px) rotate(-17deg)', opacity: 1, offset: .8 },
      { transform: 'translate(128vw,-520px) rotate(-20deg)', opacity: 0, offset: 1 }
    ], { duration: 11000, iterations: Infinity });
    if (rwAnim) rwAnim.pause();
    whenVisible($('#footer'), () => { stars.start(); footSky.start(true); rwAnim && rwAnim.play(); }, () => { stars.stop(); footSky.stop(); rwAnim && rwAnim.pause(); }, .1);
  } else {
    const rw = $('#rwPlane'); if (rw) rw.style.display = 'none';
  }

  /* ---------- scroll-driven effects (single rAF loop) ---------- */
  const nav = $('#nav'), prog = $('#progress'), toTop = $('#toTop'), mbar = $('#mbar');
  const hudFill = $('#hudFill'), hudPlane = $('#hudPlane'), hudAlt = $('#hudAlt');
  const links = $$('.menu a[href^="#"]:not(.btn)');
  const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const pimgs = $$('.pimg'), timeline = $('#timeline'), tlFill = $('#tlFill');
  const steps = $$('.step'), dialFg = $('#dialFg'), dialNum = $('#dialNum');
  const marq = $('.track');
  const form = $('#inquire');
  let lastY = scrollY, ticking = false, velocity = 0, curStep = -1, rate = 1;
  const anim = marq && marq.getAnimations ? marq.getAnimations()[0] : null;

  function update() {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight, vh = innerHeight;
    const dy = y - lastY; velocity += (dy - velocity) * .2;
    nav.classList.toggle('scrolled', y > 40);
    nav.classList.toggle('hide', dy > 2 && y > 400 && !$('#menu').classList.contains('open'));
    lastY = y;
    prog.style.width = (y / h * 100) + '%';
    toTop.classList.toggle('show', y > 700);

    // mobile CTA bar: show after hero, hide near form
    const fr = form.getBoundingClientRect();
    mbar.classList.toggle('show', y > vh * .8 && !(fr.top < vh * .7 && fr.bottom > 0));

    // altimeter
    const pct = clamp(y / h, 0, 1);
    hudFill.style.height = pct * 100 + '%';
    hudPlane.style.top = pct * 100 + '%';
    hudAlt.textContent = Math.round(pct * 35000).toLocaleString('en-US');

    // active nav link
    let cur = secs[0];
    secs.forEach(s => { if (s.getBoundingClientRect().top < vh * .4) cur = s; });
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur.id));

    // hero parallax
    if (y < vh * 1.2) $$('[data-parallax]').forEach(el => el.style.transform = `translateY(${y * el.dataset.parallax}px)`);

    // inner image parallax
    pimgs.forEach(f => {
      const r = f.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const c = (r.top + r.height / 2 - vh / 2) / vh;
      f.style.setProperty('--py', (-c * 36).toFixed(1) + 'px');
    });

    // timeline fill
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      tlFill.style.width = clamp((vh * .8 - r.top) / (vh * .5), 0, 1) * 100 + '%';
    }

    // how-it-works steps
    if (steps.length && innerWidth > 980) {
      let idx = 0;
      steps.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top < vh * .55) idx = i; });
      setStep(idx);
    }

    // marquee speeds up with scroll
    if (anim) {
      const target = 1 + Math.min(Math.abs(velocity) * .35, 5);
      rate += (target - rate) * .1; anim.playbackRate = rate;
    }
    ticking = false;
  }
  const dialPlane = $('#dialPlane'), dialNeedle = $('#dialNeedle'), dialAlt = $('#dialAlt'), dialName = $('#dialName');
  const STEP_NAMES = ['Inquire', 'Documents', 'Course', 'Training', 'Fly higher'];
  function setStep(i) {
    if (i === curStep) return; curStep = i;
    steps.forEach((s, k) => s.classList.toggle('active', k === i));
    const pct = (i + 1) / steps.length;
    dialFg.style.setProperty('--p', pct * 100);
    dialPlane.style.transform = `rotate(${pct * 360}deg)`;
    dialNeedle.style.transform = `rotate(${(i * 2 + 1) / 10 * 360}deg)`;
    dialNum.textContent = i + 1;
    dialAlt.textContent = ((i * 2 + 1) * 1000).toLocaleString('en-US');
    dialName.textContent = STEP_NAMES[i];
    dialNum.style.transform = 'scale(1.18)'; setTimeout(() => dialNum.style.transform = '', 220);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  (function loop() { if (Math.abs(velocity) > .05 && anim) update(); velocity *= .95; requestAnimationFrame(loop); })();
  setStep(0);
  update();

  /* ---------- mobile menu ---------- */
  const burger = $('#burger'), menu = $('#menu');
  function closeMenu() { menu.classList.remove('open'); burger.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
  burger.addEventListener('click', () => {
    const o = menu.classList.toggle('open');
    burger.classList.toggle('open', o); burger.setAttribute('aria-expanded', o);
  });
  $$('a', menu).forEach(a => a.addEventListener('click', closeMenu));

  /* ---------- pointer effects ---------- */
  if (fine && !reduce) {
    const glow = $('#glow'), ring = $('#ring');
    let rx = 0, ry = 0, mx = 0, my = 0;
    addEventListener('pointermove', e => {
      glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px';
      mx = e.clientX; my = e.clientY; ring.classList.add('on');
    }, { passive: true });
    (function follow() { rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(follow); })();
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('a,button,.video,.g,select,input,textarea,label');
      ring.classList.toggle('big', !!t && !t.matches('input,textarea,select,label'));
    });
    $$('.magnetic').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      b.addEventListener('pointerleave', () => b.style.transform = '');
    });
    $$('.card').forEach(c => c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
      if (c.classList.contains('in')) c.style.transform = `perspective(900px) rotateX(${(.5 - y) * 6}deg) rotateY(${(x - .5) * 8}deg) translateY(-4px)`;
    }));
    $$('.card').forEach(c => c.addEventListener('pointerleave', () => c.style.transform = ''));
  }

  /* ---------- tabs ---------- */
  $$('.tabs:not(.small) .tab').forEach(t => t.addEventListener('click', () => {
    $$('.tabs:not(.small) .tab').forEach(x => x.classList.toggle('active', x === t));
    const f = t.dataset.filter;
    $$('#courseCards .card').forEach(c => {
      const show = f === 'all' || c.dataset.cat === f;
      c.classList.toggle('hidden', !show);
      if (show) { c.classList.remove('in'); c.style.transition = 'none'; void c.offsetWidth; c.style.transition = ''; requestAnimationFrame(() => c.classList.add('in')); }
    });
  }));
  $$('.tabs.small .tab').forEach(t => t.addEventListener('click', () => {
    $$('.tabs.small .tab').forEach(x => x.classList.toggle('active', x === t));
    $$('.docs').forEach(d => d.classList.toggle('active', d.id === 'doc-' + t.dataset.doc));
  }));

  /* ---------- "inquire about this course" preselects the form ---------- */
  $$('.card .more').forEach(a => a.addEventListener('click', () => {
    const v = a.closest('.card').dataset.course, sel = $('#f-interest');
    if ([...sel.options].some(o => o.text === v)) sel.value = v;
  }));

  /* ---------- carousel (drag + arrows + keyboard) + lightbox ---------- */
  let activeCarousel = null;
  const visibility = new Map();
  function recomputeActive() {
    let best = null, bestRatio = 0;
    visibility.forEach((ratio, car) => { if (ratio > bestRatio) { bestRatio = ratio; best = car; } });
    activeCarousel = bestRatio > .5 ? best : null;
  }
  const carousels = $$('.carousel').map(car => {
    const slides = $('.slides', car); if (!slides) return null;
    let dragging = false, moved = 0, sx = 0, sl = 0;
    slides.addEventListener('pointerdown', e => { dragging = true; moved = 0; sx = e.clientX; sl = slides.scrollLeft; });
    addEventListener('pointermove', e => {
      if (!dragging) return; const d = e.clientX - sx; moved = Math.max(moved, Math.abs(d));
      if (moved > 6) { slides.classList.add('drag'); slides.scrollLeft = sl - d; }
    });
    addEventListener('pointerup', () => { dragging = false; setTimeout(() => slides.classList.remove('drag'), 50); });
    const prev = $('.prev', car), next = $('.next', car);
    const goPrev = () => slides.scrollBy({ left: -slides.clientWidth * .6, behavior: 'smooth' });
    const goNext = () => slides.scrollBy({ left: slides.clientWidth * .6, behavior: 'smooth' });
    if (prev) prev.addEventListener('click', goPrev);
    if (next) next.addEventListener('click', goNext);
    car._moved = () => moved;
    car.setAttribute('tabindex', car.getAttribute('tabindex') || '0');
    car.addEventListener('mouseenter', () => activeCarousel = car);
    car.addEventListener('focusin', () => activeCarousel = car);
    visibility.set(car, 0);
    const steps = Array.from({ length: 21 }, (_, i) => i / 20);
    new IntersectionObserver(es => es.forEach(e => {
      visibility.set(car, e.isIntersecting ? e.intersectionRatio : 0);
      recomputeActive();
    }), { threshold: steps }).observe(car);
    return { car, goPrev, goNext };
  }).filter(Boolean);

  const lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
  let lbItems = [], lbIndex = -1;
  function openLightbox(g) {
    lbItems = [...g.closest('.slides').querySelectorAll('.g')];
    lbIndex = lbItems.indexOf(g);
    showLightboxItem();
    lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
  }
  function showLightboxItem() {
    const g = lbItems[lbIndex];
    lbImg.src = g.dataset.src; lbImg.alt = g.dataset.cap; lbCap.textContent = g.dataset.cap;
  }
  function lbStep(dir) {
    if (!lbItems.length) return;
    lbIndex = (lbIndex + dir + lbItems.length) % lbItems.length;
    showLightboxItem();
  }
  $$('.g').forEach(g => g.addEventListener('click', () => {
    const car = g.closest('.carousel');
    if (car && car._moved && car._moved() > 6) return;
    openLightbox(g);
  }));
  const closeLb = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); lbItems = []; lbIndex = -1; };
  lb.addEventListener('click', e => { if (e.target !== lbImg) closeLb(); });
  addEventListener('keydown', e => {
    if (lb.classList.contains('open')) {
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') { e.preventDefault(); lbStep(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); lbStep(1); }
      return;
    }
    if (!activeCarousel) return;
    const entry = carousels.find(c => c.car === activeCarousel);
    if (!entry) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); entry.goPrev(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); entry.goNext(); }
  });

  /* ---------- click-to-load YouTube ---------- */
  $$('.video').forEach(v => v.addEventListener('click', () => {
    if ($('iframe', v)) return;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube.com/embed/${v.dataset.yt}?autoplay=1&rel=0`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    f.title = 'DAIAA video';
    v.append(f); $('button', v).remove();
  }));

  /* ---------- inquiry form -> Google Sheet (Apps Script web app) ---------- */
  const status = $('#formStatus'), btn = $('#submitBtn');
  const rules = {
    name: v => v.trim().length >= 2 || 'Please enter your name.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter a valid email.',
    phone: v => /^[+\d][\d\s()+-]{6,}$/.test(v.trim()) || 'Please enter a valid mobile number.',
    interest: v => !!v || 'Please choose a course.'
  };
  function check(name) {
    const el = form.elements[name], r = rules[name](el.value), box = el.closest('.field');
    box.classList.toggle('bad', r !== true); $('.err', box).textContent = r === true ? '' : r;
    return r === true;
  }
  Object.keys(rules).forEach(n => form.elements[n].addEventListener('blur', () => check(n)));

  function paperPlanes() {
    if (reduce) return;
    const r = btn.getBoundingClientRect();
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('span');
      s.className = 'fly'; s.textContent = '\u2708';
      s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + 'px';
      s.style.setProperty('--x', (200 + Math.random() * 600) + 'px');
      s.style.setProperty('--y', -(150 + Math.random() * 500) + 'px');
      s.style.animationDelay = i * 60 + 'ms';
      document.body.append(s); setTimeout(() => s.remove(), 2800);
    }
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    status.className = 'status'; status.textContent = '';
    const okAll = Object.keys(rules).map(check).every(Boolean);
    const consent = form.elements.consent.checked;
    $('#consent-err').textContent = consent ? '' : 'Please tick the consent box.';
    if (!okAll || !consent) return;

    const f = form.elements;
    const body = new URLSearchParams({
      name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(),
      interest: f.interest.value, message: f.message.value.trim(),
      consent: 'Yes', page: location.href, company_website: f.company_website.value
    });
    btn.classList.add('sending');
    try {
      if (!FORM_ENDPOINT) { await new Promise(r => setTimeout(r, 800)); }
      else {
        // Apps Script web apps send no CORS headers, so use no-cors (request is delivered, response is opaque).
        await fetch(FORM_ENDPOINT, { method: 'POST', mode: 'no-cors', body });
      }
      status.textContent = 'Thank you! Your inquiry was sent. We will contact you soon.';
      status.classList.add('ok'); form.reset(); paperPlanes();
      $$('.field', form).forEach(x => x.classList.remove('bad'));
    } catch (err) {
      status.textContent = 'Sorry, something went wrong. Please email daiaa@amaes.edu.ph or call 6396 868 92788.';
      status.classList.add('fail');
    } finally { btn.classList.remove('sending'); }
  });
})();
