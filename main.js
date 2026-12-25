/* One swipe, one stage. A swipe only says "next" or "back"; how hard it was never matters.
   Position s: 0 meadow, 1 passing through the lens, 2 Josh, 3 to 8 portals, 9 inside the last portal. The page rests at every whole number except 1. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, P = SJ.PORTALS, STOPS = P.length + 4, CONNECT = STOPS - 1;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* film grain */
  (function () { var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'), d = g.createImageData(256, 256); for (var i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); $('grain').style.backgroundImage = 'url(' + c.toDataURL() + ')'; })();

  /* chapters and cards */
  [['Hello', 2]].concat(P.map(function (p, i) { return [p.nav, i === P.length - 1 ? CONNECT : i + 3]; })).forEach(function (n, i) {
    var li = document.createElement('li'), a = document.createElement('a'); a.href = n[1] === CONNECT ? '#connect' : '#'; a.dataset.go = n[1]; a.innerHTML = '<span>' + n[0] + '</span>'; a.setAttribute('aria-label', n[0]);
    a.dataset.n = i + 1; li.appendChild(a); $('chapters').appendChild(li);
  });
  var links = [].slice.call($('chapters').children).map(function (l) { return l.firstChild; });
  links.forEach(function (a) { var b = document.createElement('b'); b.textContent = a.dataset.n; b.className = 'num'; a.appendChild(b); });
  var cards = P.map(function (p, i) {
    var last = i === P.length - 1, el = document.createElement('section'); el.className = 'card ' + (p.pos[0] < 0 ? 'right' : p.pos[0] > 0 ? 'left' : 'center'); el.style.setProperty('--c', p.c1);
    el.innerHTML = '<p class="kicker hard"><b>' + p.kicker + '</b></p><h2>' + p.title + '</h2>' + (p.note ? '<p class="note hard">' + p.note + '</p>' : '') +
      (last ? '<a class="go" id="go-' + i + '" href="#connect" data-go="' + CONNECT + '">Step inside</a>' : '<a class="go" id="go-' + i + '" href="' + p.href + '" target="_blank" rel="noopener">Step through the portal</a>');
    $('cards').appendChild(el); return el;
  });
  var open = $('open'), hero = $('hero'), connect = $('connect'), nav = $('nav'), more = $('more');

  /* moving between stages */
  var s = 0, at = 0, trip = null, queued = 0;
  function glide(t, up, down) { var v = 1 / (1 - up / 2 - down / 2); return t < up ? v * t * t / (2 * up) : t > 1 - down ? 1 - v * (1 - t) * (1 - t) / (2 * down) : v * (t - up / 2); }  // ease in, steady, ease out
  // the drop: over the grass and through the glass, then a long fall. The pace changes gradually, never in a step.
  var DROP = 9.4, dropS = (function () {
    var N = 1000, out = [0], sum = 0, sm = function (a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (var i = 1; i <= N; i++) { var t = (i - .5) / N * DROP; sum += (.3 * sm(0, .35, t) + .7 * sm(.2, 1.7, t)) * (.44 + (.142 - .44) * sm(1.7, 4.2, t)) * (1 - .8 * sm(DROP - 1.6, DROP, t)); out.push(sum); }
    return function (t) { var x = t * N, k = Math.min(N - 1, Math.floor(x)); return (out[k] + (out[k + 1] - out[k]) * (x - k)) / sum; };
  })();
  function goTo(n) {
    n = Math.max(0, Math.min(CONNECT, n)); if (n === 1) n = 2; if (n === at && !trip) return;
    var from = s, d = Math.abs(n - from), kind = 'hop', T = 1.9 + .3 * Math.max(0, d - 1);
    if (Math.min(from, n) < 1.5) { kind = 'fall'; T = n > from ? 6.4 + .35 * Math.max(0, n - 2) : 4.4 + .3 * Math.max(0, from - 2); if (from < .01 && n === 2) { kind = 'drop'; T = DROP; } }
    else if (n === CONNECT && d <= 1.01) { kind = 'letter'; T = 3.6; }
    at = n; if (reduce) { s = n; trip = null; return; }
    trip = { from: from, to: n, t: 0, T: Math.min(T, 12), kind: kind };
  }
  function travel(dt) {
    if (!trip) return; trip.t = Math.min(1, trip.t + dt / trip.T);
    var e = trip.kind === 'drop' ? dropS(trip.t) : trip.kind === 'fall' ? glide(trip.t, .3, .12) : trip.kind === 'letter' ? glide(trip.t, .12, .2) : glide(trip.t, .16, .5);
    s = trip.from + (trip.to - trip.from) * e; if (trip.t >= 1) { s = trip.to; trip = null; }
    if (queued && !busy()) { var q = queued; queued = 0; nudge(q); }
  }
  function busy() { return trip && trip.t < (trip.kind === 'hop' ? .8 : .93); }
  // a second, separate swipe while the first is still arriving is remembered, so it never feels ignored
  var opened = !!window.SJ_STILL;
  function nudge(dir) { if (!opened) return; if (busy()) { if (trip.kind === 'hop' && trip.t > .3) queued = dir; return; } goTo(at === 0 && dir > 0 ? 2 : at === 2 && dir < 0 ? 0 : at + dir); }
  // on a small screen the contact card can be taller than the page: let it scroll before moving on
  function cardScrolls(el, dir) { var c = el && el.closest && el.closest('.connect'); return c && c.scrollHeight > c.clientHeight + 4 && (dir > 0 ? c.scrollTop + c.clientHeight < c.scrollHeight - 4 : c.scrollTop > 4); }

  // wheel and trackpad: add up one push until it is clearly a swipe, act once, then ignore its fading tail.
  // Speeds are measured per frame and pauses are judged against how fast this device is drawing, so a slow moment can't split one swipe into several.
  var wT = -1e4, wV = 0, sum = 0, spent = false, frameMs = 16;
  addEventListener('wheel', function (e) {
    if (e.ctrlKey) return; var y = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1), now = e.timeStamp || performance.now(), gap = now - wT, v = Math.abs(y) * 16 / Math.min(400, Math.max(16, gap));
    if (cardScrolls(e.target, y > 0 ? 1 : -1)) { wT = now; wV = v; spent = true; return; }
    e.preventDefault(); var paused = gap > Math.max(150, frameMs * 3.5), stronger = gap < 60 && v > wV * 2.2 + 18;
    if (paused || stronger) { sum = 0; spent = false; }
    wT = now; wV = spent && v < wV ? wV * .8 + v * .2 : v; if (spent) return;
    sum += y; if (Math.abs(sum) > 14) { spent = true; nudge(sum > 0 ? 1 : -1); }
  }, { passive: false });
  // touch: decided once per finger, as soon as the direction is clear
  var touch = null;
  addEventListener('touchstart', function (e) { touch = e.touches.length === 1 ? { y: e.touches[0].clientY, x: e.touches[0].clientX, used: false } : null; }, { passive: true });
  addEventListener('touchmove', function (e) {
    if (!touch || e.touches.length > 1) return; var dy = touch.y - e.touches[0].clientY, dx = touch.x - e.touches[0].clientX, dir = dy > 0 ? 1 : -1;
    if (!touch.used && cardScrolls(e.target, dir)) { touch.used = true; touch.native = true; } if (touch.native) return;
    if (e.cancelable) e.preventDefault(); if (!touch.used && Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) { touch.used = true; nudge(dir); }
  }, { passive: false });
  addEventListener('touchend', function () { touch = null; }, { passive: true });
  addEventListener('keydown', function (e) {
    var k = e.key, onButton = /^(A|BUTTON)$/.test((document.activeElement || {}).tagName); if (e.metaKey || e.ctrlKey || e.altKey || !opened) return;
    if (k === 'ArrowDown' || k === 'PageDown' || k === 'ArrowRight' || (k === ' ' && !e.shiftKey && !onButton)) { e.preventDefault(); if (!e.repeat) nudge(1); }
    else if (k === 'ArrowUp' || k === 'PageUp' || k === 'ArrowLeft' || (k === ' ' && e.shiftKey && !onButton)) { e.preventDefault(); if (!e.repeat) nudge(-1); }
    else if (k === 'Home') goTo(0); else if (k === 'End') goTo(CONNECT);
  });
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-go]'); if (a) { e.preventDefault(); goTo(+a.dataset.go); } });
  $('fall').addEventListener('click', function () { SJSound.on(); goTo(2); });
  more.addEventListener('click', function () { nudge(1); });
  $('again').addEventListener('click', function () { goTo(0); });
  $('copy').addEventListener('click', function () { var b = $('copy'), done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy'; }, 1600); }; try { navigator.clipboard.writeText('josh.bardwell99@gmail.com').then(function () { done('Copied!'); }, function () { done('Select it'); }); } catch (x) { done('Select it'); } });

  /* 3D */
  var canvas = $('scene'), renderer;
  try { if (!window.THREE) throw 0; renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true }); } catch (x) { $('nogl').classList.add('show'); $('gate').remove(); return; }
  var small = Math.min(innerWidth, innerHeight) < 600, DPR = Math.min(devicePixelRatio || 1, small ? 2.5 : 1.75), SHARP = Math.min(DPR, small ? 2 : 1.25);
  renderer.setClearColor(0x140a24, 1);
  var meadow = SJ.Meadow(small), hole = SJ.Hole(small, DPR, reduce), rt = new THREE.WebGLRenderTarget(4, 4), LU = meadow.lens.material.uniforms, LENS = .7;
  LU.uHole.value = rt.texture;
  function resize() {
    var w = innerWidth, h = innerHeight; renderer.setPixelRatio(DPR); renderer.setSize(w, h, false); hole.PR.value = DPR; meadow.fly.material.uniforms.uPR.value = DPR;
    var b = renderer.getDrawingBufferSize(new THREE.Vector2()); rt.setSize(Math.round(b.x * LENS), Math.round(b.y * LENS)); LU.uRes.value.copy(b); meadow.resize(w, h); hole.resize(w, h);
  }
  addEventListener('resize', resize); resize();

  var nap = SJ.Nap($('nap'), reduce);
  var mouse = new THREE.Vector2(), ndc = new THREE.Vector2(9, 9), par = new THREE.Vector2(), ray = new THREE.Raycaster(), hovered = -1, overSpider = -1;
  addEventListener('pointermove', function (e) { mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ndc.copy(mouse); });
  canvas.addEventListener('pointerdown', function (e) { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); });
  function pick(s) {
    var k = -1, sp = -1; if (s > 1.2 && s < CONNECT - .5) { ray.setFromCamera(ndc, hole.camera); var h = ray.intersectObjects(hole.hits).filter(function (x) { return x.object.parent.visible && x.distance < 42; })[0]; if (h) { if (h.object.userData.spider !== undefined) sp = h.object.userData.spider; else k = h.object.userData.index; } }
    hovered = k; overSpider = sp; canvas.classList.toggle('pointer', k >= 0 || sp >= 0);
  }
  canvas.addEventListener('click', function () { pick(s); if (overSpider >= 0) { hole.spiders[overSpider].goal = 9; return; } if (hovered < 0) return; if (hovered === P.length - 1) goTo(CONNECT); else $('go-' + hovered).click(); });
  if (location.hash === '#connect') s = at = CONNECT;

  var shown = -9, time = 0;
  function clamp(x) { return Math.min(1, Math.max(0, x)); }
  function draw(dt) {
    var under = s >= 1, covered = false;
    var pos = hole.update(Math.max(0, s - 1), time, dt, par.x, par.y, hovered) + 1;
    if (!under) { hole.camera.position.z = 16 - 14 * s * s * s;  // already falling when you reach the glass, so there is no change of speed
      hole.camera.updateMatrixWorld(); covered = meadow.update(s, time, par.x, par.y); }
    if (under || covered) { renderer.setRenderTarget(null); renderer.render(hole.scene, hole.camera); }
    else { hole.PR.value = DPR * LENS; renderer.setRenderTarget(rt); renderer.render(hole.scene, hole.camera); hole.PR.value = DPR; renderer.setRenderTarget(null); renderer.render(meadow.scene, meadow.camera); }

    var o = 1 - clamp(s / .3); open.style.opacity = o; open.style.visibility = o > .01 ? 'visible' : 'hidden'; open.firstElementChild.style.transform = 'translateY(' + (-s * 160) + 'px)';
    $('leak').style.opacity = .75 + .25 * (1 - clamp((s - .6) / .5));
    SJSound.depth(clamp((s - .15) / 1.0));
    var at = Math.round(pos), now = s < 1.2 ? (s < .3 ? 0 : -1) : Math.abs(pos - at) < .2 ? at : -1;
    if (s >= 1.2 && s < 2) now = s > 1.8 ? 2 : -1;
    if (now !== shown) {
      shown = now; hero.classList.toggle('on', now === 2); connect.classList.toggle('on', now === CONNECT); nap.show(now === CONNECT); cards.forEach(function (c, i) { c.classList.toggle('on', now === i + 3); });
    }
    nap.tick(dt, time);
    links.forEach(function (a, i) { a.classList.toggle('on', at === CONNECT ? i === links.length - 1 : at === i + 2); });
    more.classList.toggle('on', !trip && at > 1 && at < CONNECT);
    nav.classList.toggle('off', s < 1.7);
  }
  if (window.SJ_STILL) { $('gate').remove(); window.SJ_STILL = function (q, t) { s = q; time = t; draw(0); }; window.SJ_NAP = function (t) { nap.still(t, t); }; return; }  // lets a test draw one exact frame

  /* draw every object once, small and out of sight, so nothing has to be prepared in the middle of a move */
  var tiny = new THREE.WebGLRenderTarget(16, 16);
  function warm() {
    var seen = []; hole.scene.traverse(function (o) { seen.push([o, o.visible, o.frustumCulled]); if (!(o.material && o.material.visible === false)) o.visible = true; o.frustumCulled = false; });
    renderer.setRenderTarget(tiny); renderer.render(hole.scene, hole.camera); renderer.render(meadow.scene, meadow.camera); renderer.setRenderTarget(null);
    seen.forEach(function (x) { x[0].visible = x[1]; x[0].frustumCulled = x[2]; });
  }
  draw(0); warm(); THREE.DefaultLoadingManager.onLoad = function () { warm(); setTimeout(nap.warm, 400); };

  /* a tiny, ethereal blue shooting star zips through the very top right corner just after the page opens; its sparkles fade within about a second and a half */
  function shootingStar() {
    if (reduce || s > .15) return; SJSound.star();
    var c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.min(devicePixelRatio || 1, 3), w = 220, h = 90, X = Math.min(innerWidth * .3, 150), dust = [], t = 0, born = 0, RUN = .3, was = performance.now(), size = .13;
    c.className = 'star'; c.width = w * k; c.height = h * k; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
    function at(u) { return [w - X + (X + 14) * u, 6 + X * (.13 * u + .07 * u * u)]; }
    function twinkle(x, y, r, a, blue) { g.globalAlpha = a; g.fillStyle = blue ? '#7cc0ff' : '#f2f9ff'; g.beginPath(); for (var i = 0; i < 8; i++) { var q = i * Math.PI / 4, d = i % 2 ? r * .2 : r; g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.fill(); }
    (function step(now) {
      var dt = Math.min(.05, Math.max(0, (now - was) / 1000)); was = now; t += dt; var u = t / RUN; u = u < 1 ? u * (1.25 - .25 * u) : 1.2;
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; c.style.opacity = open.style.opacity;
      var p = at(u);
      if (t < RUN) {
        for (; born < t * 170; born++) { var v = born / 170 / RUN, q = at(v * (1.25 - .25 * v)); dust.push({ x: q[0] + (Math.random() - .5) * 2, y: q[1] + (Math.random() - .5) * 2, vx: 1 + Math.random() * 3, vy: 1 + Math.random() * 3, t: born / 170, life: .8 + Math.random() * .7, r: (4.5 + Math.random() * Math.random() * 8) * size, f: Math.random() * 6 }); }
        for (var i = 0; i < 26; i++) { var a = at(Math.max(-.02, u - i * .022)), b = at(Math.max(-.02, u - (i + 1) * .022)); g.globalAlpha = Math.pow(1 - i / 26, 1.7) * .85; g.strokeStyle = i < 5 ? '#eaf6ff' : '#4fa6ff'; g.lineWidth = (4.4 * (1 - i / 26) + .6) * 2 * size; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
        var R = 46 * size, G = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], R); G.addColorStop(0, 'rgba(235,247,255,1)'); G.addColorStop(.14, 'rgba(160,212,255,.75)'); G.addColorStop(.45, 'rgba(80,150,255,.22)'); G.addColorStop(1, 'rgba(60,120,255,0)'); g.globalAlpha = 1; g.fillStyle = G; g.fillRect(p[0] - R, p[1] - R, R * 2, R * 2); twinkle(p[0], p[1], 13 * size, .95, false);
      }
      dust.forEach(function (d) { var a = t - d.t; if (a < 0 || a > d.life) return; var f = 1 - a / d.life; twinkle(d.x + d.vx * a, d.y + d.vy * a, d.r * (.5 + .5 * f), Math.min(1, f * 1.7) * (.65 + .35 * Math.sin(a * 17 + d.f)), d.r > 6 * size); });
      if (t < RUN + 1.5) requestAnimationFrame(step); else c.remove();
    })(was);
  }
  /* Phones stay silent until a real tap, so the page opens at dusk and that tap brings up the sunset, the music and the shooting star together.
     Where the browser lets sound play by itself, the sunset simply fades in. */
  var gate = $('gate');
  function openGate() {
    if (opened) return; opened = true; SJSound.wake(); gate.classList.add('gone'); setTimeout(shootingStar, reduce ? 0 : 650); setTimeout(function () { gate.remove(); }, 1300);
  }
  gate.addEventListener('click', openGate);
  SJSound.tryAlone(function (free) { if (free) openGate(); else if (!opened) { gate.classList.add('ask'); gate.focus({ preventScroll: true }); } });

  var last = performance.now(), total = 0, seen = 0, tried = null, settled = false;
  requestAnimationFrame(function frame(now) {
    var raw = (now - last) / 1000, dt = Math.min(Math.max(raw, .001), .05); last = now; time += reduce ? dt * .25 : dt;
    frameMs = Math.max(Math.min(raw * 1000, 600), frameMs * .97);  // the slowest recent frame
    travel(dt);
    par.x += (mouse.x - par.x) * .05; par.y += (mouse.y - par.y) * .05; if (!trip) pick(s); draw(dt);
    // Sharpness first. A steady 30 frames a second is normal (phones do that in Low Power Mode), so only a really slow
    // device gets fewer pixels, never below SHARP, and if that doesn't make it faster the pixels come straight back.
    if (raw < .5) { total += raw; seen++; }
    if (seen >= 80 && !trip && !settled) {
      var avg = total / seen; total = seen = 0;
      if (tried) { if (avg > tried.avg * .85) { DPR = tried.dpr; settled = true; resize(); } tried = null; }
      else if (avg > .045 && DPR > SHARP) { tried = { avg: avg, dpr: DPR }; DPR = Math.max(SHARP, DPR * .8); resize(); }
    }
    requestAnimationFrame(frame);
  });
  window.SJ_AT = function () { return [s, at, !!trip]; };
})();
