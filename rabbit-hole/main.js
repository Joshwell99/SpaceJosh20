/* One swipe, one stage. A swipe only says "next" or "back"; how hard it was never matters.
   Position s: -1 the night sky above, 0 meadow, 1 passing through the lens, 2 Josh, 3 to 8 portals, 9 inside the last portal. The page rests at every whole number except 1. */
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
  var s = -1, at = -1, trip = null, queued = 0;
  function glide(t, up, down) { var v = 1 / (1 - up / 2 - down / 2); return t < up ? v * t * t / (2 * up) : t > 1 - down ? 1 - v * (1 - t) * (1 - t) / (2 * down) : v * (t - up / 2); }  // ease in, steady, ease out
  // the drop: over the grass and through the glass, then a long fall. The pace changes gradually, never in a step.
  var DROP = 9.4, dropS = (function () {
    var N = 1000, out = [0], sum = 0, sm = function (a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (var i = 1; i <= N; i++) { var t = (i - .5) / N * DROP; sum += (.3 * sm(0, .35, t) + .7 * sm(.2, 1.7, t)) * (.44 + (.142 - .44) * sm(1.7, 4.2, t)) * (1 - .8 * sm(DROP - 1.6, DROP, t)); out.push(sum); }
    return function (t) { var x = t * N, k = Math.min(N - 1, Math.floor(x)); return (out[k] + (out[k + 1] - out[k]) * (x - k)) / sum; };
  })();
  function goTo(n) {
    n = Math.max(-1, Math.min(CONNECT, n)); if (n === 1) n = 2; if (n === at && !trip) return;
    var from = s, d = Math.abs(n - from), kind = 'hop', T = 1.9 + .3 * Math.max(0, d - 1);
    if (Math.max(from, n) < .01) { kind = 'tilt'; T = 2.8; }
    else if (Math.min(from, n) < 1.5) { kind = 'fall'; T = n > from ? 6.4 + .35 * Math.max(0, n - 2) : 4.4 + .3 * Math.max(0, from - 2); if (Math.abs(from) < .01 && n === 2) { kind = 'drop'; T = DROP; } }
    else if (n === CONNECT && d <= 1.01) { kind = 'letter'; T = 3.6; }
    at = n; if (reduce) { s = n; trip = null; return; }
    trip = { from: from, to: n, t: 0, T: Math.min(T, 12), kind: kind };
  }
  function travel(dt) {
    if (!trip) return; trip.t = Math.min(1, trip.t + dt / trip.T);
    var e = trip.kind === 'drop' ? dropS(trip.t) : trip.kind === 'fall' ? glide(trip.t, .3, .12) : trip.kind === 'letter' ? glide(trip.t, .12, .2) : trip.kind === 'tilt' ? glide(trip.t, .34, .5) : glide(trip.t, .16, .5);
    s = trip.from + (trip.to - trip.from) * e; if (trip.t >= 1) { s = trip.to; trip = null; }
    if (queued && !busy()) { var q = queued; queued = 0; nudge(q); }
  }
  function above() { return at === -1; }
  function ground() { return at === 0; }
  function busy() { return trip && trip.t < (trip.kind === 'hop' || trip.kind === 'tilt' ? .8 : .93); }
  // a second, separate swipe while the first is still arriving is remembered, so it never feels ignored
  function nudge(dir) { if (busy()) { if (trip.kind === 'hop' && trip.t > .3) queued = dir; return; } goTo(at === -1 ? 0 : at === 0 && dir > 0 ? 2 : at === 2 && dir < 0 ? 0 : at + dir); }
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
  var touch = null, pulls = false;  // pulls: this person drags the page down to go on, as the words on the first screen can be read
  addEventListener('touchstart', function (e) { touch = e.touches.length === 1 ? { y: e.touches[0].clientY, x: e.touches[0].clientX, used: false } : null; }, { passive: true });
  addEventListener('touchmove', function (e) {
    if (!touch || e.touches.length > 1) return; var dy = touch.y - e.touches[0].clientY, dx = touch.x - e.touches[0].clientX, dir = dy > 0 ? 1 : -1;
    if (!touch.used && cardScrolls(e.target, dir)) { touch.used = true; touch.native = true; } if (touch.native) return;
    if (e.cancelable) e.preventDefault(); if (!touch.used && Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) { touch.used = true; if (at === -1) pulls = dir < 0; nudge(pulls && at !== CONNECT ? -dir : dir); }
  }, { passive: false });
  addEventListener('touchend', function () { touch = null; }, { passive: true });
  addEventListener('keydown', function (e) {
    var k = e.key, onButton = /^(A|BUTTON)$/.test((document.activeElement || {}).tagName); if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === 'ArrowDown' || k === 'PageDown' || k === 'ArrowRight' || (k === ' ' && !e.shiftKey && !onButton)) { e.preventDefault(); if (!e.repeat) nudge(1); }
    else if (k === 'ArrowUp' || k === 'PageUp' || k === 'ArrowLeft' || (k === ' ' && e.shiftKey && !onButton)) { e.preventDefault(); if (!e.repeat) nudge(-1); }
    else if (k === 'Home') goTo(-1); else if (k === 'End') goTo(CONNECT);
  });
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-go]'); if (a) { e.preventDefault(); goTo(+a.dataset.go); } });
  $('fall').addEventListener('click', function () { SJSound.on(); goTo(2); });
  more.addEventListener('click', function () { nudge(1); });
  $('down').addEventListener('click', function () { goTo(0); });
  $('further').addEventListener('click', function () { SJSound.on(); goTo(2); });
  $('again').addEventListener('click', function () { goTo(0); });
  $('copy').addEventListener('click', function () { var b = $('copy'), done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy'; }, 1600); }; try { navigator.clipboard.writeText('josh.bardwell99@gmail.com').then(function () { done('Copied!'); }, function () { done('Select it'); }); } catch (x) { done('Select it'); } });

  /* 3D */
  var canvas = $('scene'), renderer;
  try { if (!window.THREE) throw 0; renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true }); } catch (x) { $('nogl').classList.add('show'); return; }
  var small = Math.min(innerWidth, innerHeight) < 600, DPR = Math.min(devicePixelRatio || 1, small ? 2.5 : 1.75), SHARP = Math.min(DPR, small ? 2 : 1.25);
  renderer.setClearColor(0x140a24, 1);
  var meadow = SJ.Meadow(small), hole = SJ.Hole(small, DPR, reduce), rt = new THREE.WebGLRenderTarget(4, 4), LU = meadow.lens.material.uniforms, LENS = .7;
  LU.uHole.value = rt.texture;
  // what the plain glass magnifies: the meadow itself, without the glass
  var gl2 = renderer.capabilities.isWebGL2, plain = gl2 ? new THREE.WebGLMultisampleRenderTarget(4, 4) : new THREE.WebGLRenderTarget(4, 4), opened = 0; LU.uPlain.value = plain.texture;
  function resize() {
    var w = innerWidth, h = innerHeight; renderer.setPixelRatio(DPR); renderer.setSize(w, h, false); hole.PR.value = DPR; meadow.fly.material.uniforms.uPR.value = DPR;
    var b = renderer.getDrawingBufferSize(new THREE.Vector2()); rt.setSize(Math.round(b.x * LENS), Math.round(b.y * LENS)); plain.setSize(Math.round(b.x * LENS), Math.round(b.y * LENS)); LU.uRes.value.copy(b); meadow.resize(w, h); hole.resize(w, h); placeTitle();
  }
  /* the title belongs to the night sky: as you look down it goes up out of view with the stars */
  var h1 = open.querySelector('h1'), perch = $('perch'), home = { y: 0, k: 1 };
  function placeTitle() {
    h1.style.transform = 'none'; open.firstElementChild.style.transform = 'none'; var r = h1.getBoundingClientRect();
    home.k = Math.max(1, Math.min(2.1, Math.min(innerWidth * (innerWidth < innerHeight ? .78 : .6), 900) / r.width, innerHeight * .42 / r.height)); home.y = innerHeight * .485 - (r.top + r.height / 2);
  }
  var fly = SJ.Butterfly($('butterfly'), function () { var r = perch.getBoundingClientRect(); return [r.left + r.width * SEAT[0], r.top + r.height * SEAT[1], r.height * SEAT[2]]; }, reduce), SEAT = [.5, .17, .78];
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeTitle);
  addEventListener('resize', resize); resize();

  var nap = SJ.Nap($('nap'), reduce);
  var mouse = new THREE.Vector2(), ndc = new THREE.Vector2(9, 9), par = new THREE.Vector2(), ray = new THREE.Raycaster(), hovered = -1, overSpider = -1;
  addEventListener('pointermove', function (e) { mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ndc.copy(mouse); });
  canvas.addEventListener('pointerdown', function (e) { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); });
  function pick(s) {
    var k = -1, sp = -1; if (s > 1.2 && s < CONNECT - .5) { ray.setFromCamera(ndc, hole.camera); var h = ray.intersectObjects(hole.hits).filter(function (x) { return x.object.parent.visible && x.distance < 42; })[0]; if (h) { if (h.object.userData.spider !== undefined) sp = h.object.userData.spider; else k = h.object.userData.index; } }
    hovered = k; overSpider = sp; canvas.classList.toggle('pointer', k >= 0 || sp >= 0);
  }
  canvas.addEventListener('click', function () { pick(s); if (overSpider >= 0) { hole.spiders[overSpider].goal = 9; return; } if (at === -1) { goTo(0); return; } if (hovered < 0) return; if (hovered === P.length - 1) goTo(CONNECT); else $('go-' + hovered).click(); });
  if (location.hash === '#connect') s = at = CONNECT;

  /* the memory. Falling through the glass is the press of an old camera's shutter; from there on the picture is film: faded, grainier, drifting
     very slightly in the gate, with a speck of dust now and then. The words stay perfectly still, so you are here, looking at then. */
  var memory = (function () {
    var film = $('film'), grain = $('grain'), flash = $('flash'), blade = $('blade'), c = $('dust'), g = c.getContext('2d'), p = 0, was = null, clock = 0, snap = -1, wx = 0, wy = 0, next = 2, bits = [], clean = true, seen = -1;
    function fit() { c.width = Math.round(innerWidth * .75); c.height = Math.round(innerHeight * .75); } fit(); addEventListener('resize', fit);
    function speck() {
      var hair = Math.random() < .22, n = hair ? 1 : 1 + (Math.random() * 3 | 0); bits = [];
      while (n--) bits.push({ x: Math.random() * c.width, y: Math.random() * c.height, r: .6 + Math.random() * 1.5, a: Math.random() * 6.28, hair: hair, light: Math.random() < .6, life: hair ? 3 : 1 + (Math.random() * 2 | 0) });
    }
    function dust() {
      if (!bits.length) { if (!clean) { g.clearRect(0, 0, c.width, c.height); clean = true; } return; }
      g.clearRect(0, 0, c.width, c.height); clean = false;
      bits.forEach(function (b) {
        g.strokeStyle = g.fillStyle = b.light ? 'rgba(255,240,214,.5)' : 'rgba(14,6,12,.5)'; g.save(); g.translate(b.x + (Math.random() - .5) * 2, b.y + (Math.random() - .5) * 2); g.rotate(b.a);
        if (b.hair) { g.lineWidth = .8; g.beginPath(); g.moveTo(-17, 0); g.bezierCurveTo(-6, -11, 5, 9, 18, -5); g.stroke(); } else { g.beginPath(); g.ellipse(0, 0, b.r * 1.5, b.r, 0, 0, 7); g.fill(); }
        g.restore(); b.life--;
      }); bits = bits.filter(function (b) { return b.life > 0; });
    }
    return function (dt, s) {
      var want = s < 0 ? 0 : s < .9 ? .3 * clamp(s * 6 + (s > -.01 ? .6 : 0)) : s < CONNECT - 1 ? 1 : 1 - .75 * clamp(s - CONNECT + 1);  // the letter at the end brings you back to today
      p += (want - p) * (dt > 0 ? Math.min(1, dt * 2.2) : 1); if (Math.abs(p - seen) > .004) { seen = p; film.style.setProperty('--past', p.toFixed(3)); grain.style.opacity = (.06 + .035 * p).toFixed(3); }
      if (reduce) return;
      if (was !== null && was < 1 && s >= 1 && s - was < .5) { snap = 0; SJSound.shutter(); } was = s;
      if (snap >= 0) { snap += dt; blade.style.opacity = snap < .05 ? snap / .05 * .85 : Math.max(0, .85 * (1 - (snap - .05) / .09)); flash.style.opacity = snap < .07 ? 0 : (.62 * Math.pow(Math.max(0, 1 - (snap - .07) / 1.25), 2.4)).toFixed(3); if (snap > 1.4) { snap = -1; blade.style.opacity = flash.style.opacity = 0; } }
      clock += dt; if (clock < 1 / 12) return; clock = 0;  // old film changes twelve times a second, not sixty
      wx += (Math.random() - .5) * .9 - wx * .22; wy += (Math.random() - .5) * 1.1 - wy * .22; var k = p > .5 ? (p - .5) * 2 : 0; canvas.style.transform = k ? 'translate(' + (wx * k).toFixed(2) + 'px,' + (wy * k).toFixed(2) + 'px) scale(' + (1 + .012 * k).toFixed(4) + ')' : '';
      next -= 1 / 12; if (next < 0 && p > .6) { next = 1.6 + Math.random() * 3.6; speck(); } dust();
    };
  })();

  var shown = -9, time = 0, invite = 0, written = false;  // written: the last letter has landed
  // invite: the words in the sky, once the rabbit hole has opened in the glass; then they stay
  function clamp(x) { return Math.min(1, Math.max(0, x)); }
  function draw(dt) {
    var under = s >= 1, covered = false, up = clamp(-s), low = Math.max(0, s);
    var pos = hole.update(Math.max(0, s - 1), time, dt, par.x, par.y, hovered) + 1;
    if (!under) { hole.camera.position.z = 16 - 14 * low * low * low;  // already falling when you reach the glass, so there is no change of speed
      hole.camera.updateMatrixWorld(); covered = meadow.update(low, time, par.x, par.y, up); }
    if (under || covered) { renderer.setRenderTarget(null); renderer.render(hole.scene, hole.camera); }
    else {
      var op = Math.max(opened, clamp(s / .16)); op = op * op * (3 - 2 * op); meadow.open.value = op;
      meadow.pull.value = reduce ? 0 : clamp((op - .5) * 2) * (.78 + .22 * Math.sin(time * .9)) * (1 - clamp(s * 3));
      if (up > .55) { /* the glass is out of sight */ } else { if (op > 0) { hole.PR.value = DPR * LENS; renderer.setRenderTarget(rt); renderer.render(hole.scene, hole.camera); hole.PR.value = DPR; }
      if (op < 1) { var fp = meadow.fly.material.uniforms.uPR; meadow.glass.visible = false; fp.value = DPR * LENS; renderer.setRenderTarget(plain); renderer.render(meadow.scene, meadow.camera); fp.value = DPR; meadow.glass.visible = true; } }
      renderer.setRenderTarget(null); renderer.render(meadow.scene, meadow.camera); }

    var o = 1 - clamp(s / .3); open.style.opacity = o; open.style.visibility = o > .01 ? 'visible' : 'hidden'; open.firstElementChild.style.transform = 'translateY(' + (-low * 160) + 'px)';
    h1.style.visibility = up > .3 ? '' : 'hidden'; h1.style.transform = 'translateY(' + (home.y - (1 - up) * innerHeight * 1.3).toFixed(2) + 'px) scale(' + home.k.toFixed(4) + ')';
    var lit = $('fall').classList.contains('lit'); if (lit) invite = 1; else if (worded) invite = Math.min(1, invite + dt / .8);  // the letters write themselves in; the words only fade in as a whole when that was skipped
     var f = clamp(1 - up * 3.2) * invite * invite * (3 - 2 * invite); $('fall').style.opacity = f; $('fall').style.visibility = f > .01 ? '' : 'hidden'; $('down').classList.toggle('on', above() && up > .97); $('further').classList.toggle('on', ground() && invite >= 1 && (written || !lit) && s < .02 && !up);
    $('sound').classList.toggle('wait', up > .3 && !SJSound.playing()); fly.tick(dt, above() && up > .45, s);
    $('leak').style.opacity = (.75 + .25 * (1 - clamp((s - .6) / .5))) * (1 - .85 * up);
    SJSound.depth(clamp((s - .15) / 1.0)); memory(dt, s);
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
  var letters = [];
  (function () {
    var b = $('fall'), walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), nodes = [], n; b.setAttribute('aria-label', b.textContent); while ((n = walk.nextNode())) nodes.push(n);
    nodes.forEach(function (n) { var f = document.createDocumentFragment(); n.textContent.split(/( )/).forEach(function (w) { if (w === ' ' || !w) { f.appendChild(document.createTextNode(w)); return; } var word = document.createElement('span'); word.className = 'word'; w.split('').forEach(function (ch) { var l = document.createElement('i'); l.textContent = ch; l.setAttribute('aria-hidden', 'true'); word.appendChild(l); letters.push(l); }); f.appendChild(word); }); n.parentNode.replaceChild(f, n); });
    var words = b.querySelectorAll('.word'), dots = words[words.length - 1], hole = words[words.length - 2]; while (dots.firstChild) { dots.firstChild.className = 'dots'; hole.appendChild(dots.firstChild); } dots.remove();  // the dots never drop to a line of their own
  })();
  function openAt(m) { return clamp((m - meadow.RUNS - .1) / 1.9); }  // the hole opens in the glass once the trail has touched it
  if (window.SJ_STILL) { window.SJ_MAGIC = function (m, late) { opened = openAt(m); meadow.magic.value = m; s = 0; time = 13 + (late || 0); draw(0); }; window.SJ_STILL = function (q, t) { opened = invite = 1; s = q; time = t; draw(0); }; window.SJ_NAP = function (t) { nap.still(t, t); }; return; }  // lets a test draw one exact frame

  /* draw every object once, small and out of sight, so nothing has to be prepared in the middle of a move */
  var tiny = new THREE.WebGLRenderTarget(16, 16);
  function warm() {
    var seen = []; hole.scene.traverse(function (o) { seen.push([o, o.visible, o.frustumCulled]); if (!(o.material && o.material.visible === false)) o.visible = true; o.frustumCulled = false; });
    renderer.setRenderTarget(tiny); renderer.render(hole.scene, hole.camera); meadow.everything(); renderer.render(meadow.scene, meadow.camera); renderer.setRenderTarget(null);
    seen.forEach(function (x) { x[0].visible = x[1]; x[0].frustumCulled = x[2]; });
  }
  draw(0); warm(); THREE.DefaultLoadingManager.onLoad = function () { warm(); setTimeout(nap.warm, 400); };

  /* Once, just after the page opens: a tiny blue star falls from the top left corner onto the tip of the castle. Its energy
     snakes down the hill and through the grass to the glass; the rabbit hole opens in it, and the words on the button light up. */
  function overlay(z) { var c = document.createElement('canvas'), k = Math.min(devicePixelRatio || 1, 2); c.className = 'magic'; c.style.zIndex = z; c.width = innerWidth * k; c.height = innerHeight * k; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c); var g = c.getContext('2d'); g.scale(k, k); return { c: c, g: g }; }
  function twinkle(g, x, y, r, a, col) { g.globalAlpha = Math.max(0, a); g.fillStyle = col; g.beginPath(); for (var i = 0; i < 8; i++) { var q = i * Math.PI / 4, d = i % 2 ? r * .2 : r; g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.fill(); }
  function shootingStar(done) {
    var o = overlay(3), g = o.g, dust = [], t = 0, born = 0, RUN = .62, RATE = 130, hit = false;
    SJSound.star();
    return function (dt) {
      t += dt; var end = meadow.tip(), sx = -6, sy = 5; function at(u) { return [sx + (end[0] - sx) * u, sy + (end[1] - sy) * (u * .8 + u * u * .2)]; }
      var u = Math.min(1, t / RUN), i; g.clearRect(0, 0, innerWidth, innerHeight); g.globalCompositeOperation = 'lighter'; o.c.style.opacity = open.style.opacity;
      for (; born < Math.min(t, RUN) * RATE; born++) { var q = at(born / RATE / RUN); dust.push({ x: q[0] + (Math.random() - .5) * 2, y: q[1] + (Math.random() - .5) * 2, vx: 1 + Math.random() * 3, vy: 1 + Math.random() * 3, t: born / RATE, life: .7 + Math.random() * .75, r: .55 + Math.random() * Math.random() * 1.1, f: Math.random() * 6 }); }
      if (u < 1) {
        var p = at(u); for (i = 0; i < 24; i++) { var a = at(Math.max(0, u - i * .009)), b = at(Math.max(0, u - (i + 1) * .009)); g.globalAlpha = Math.pow(1 - i / 24, 1.7) * .85; g.strokeStyle = i < 6 ? '#eaf6ff' : '#4fa6ff'; g.lineWidth = 1.25 * (1 - i / 24) + .15; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
        var R = 6, G = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], R); G.addColorStop(0, 'rgba(235,247,255,1)'); G.addColorStop(.2, 'rgba(150,206,255,.6)'); G.addColorStop(1, 'rgba(60,120,255,0)'); g.globalAlpha = 1; g.fillStyle = G; g.fillRect(p[0] - R, p[1] - R, R * 2, R * 2);
      } else {
        if (!hit) { hit = true; done(); } var z = (t - RUN) / .45; if (z < 1) {  // no star shape: just a soft breath of light on the tip, gone almost at once
          var B = 5 + 5 * z, L = g.createRadialGradient(end[0], end[1], 0, end[0], end[1], B); L.addColorStop(0, 'rgba(255,240,214,1)'); L.addColorStop(.14, 'rgba(255,214,150,.55)'); L.addColorStop(.45, 'rgba(255,170,90,.16)'); L.addColorStop(1, 'rgba(255,140,60,0)'); g.globalAlpha = .7 * Math.pow(1 - z, 2); g.fillStyle = L; g.fillRect(end[0] - B, end[1] - B, B * 2, B * 2); }
      }
      dust.forEach(function (d) { var a = t - d.t; if (a < 0 || a > d.life) return; var f = 1 - a / d.life; twinkle(g, d.x + d.vx * a, d.y + d.vy * a, d.r * (.5 + .5 * f), Math.min(1, f * 1.7) * (.65 + .35 * Math.sin(a * 17 + d.f)), d.r > .9 ? '#f2f9ff' : '#7cc0ff'); });
      if (t < RUN + 1.5) return true; o.c.remove(); return false;
    };
  }
  /* the words catch the light one letter at a time, then give off a few sparkles */
  function lightWords() {
    var b = $('fall'), o = overlay(5), g = o.g, t = 0, made = 0, dust = [], N = letters.length, STEP = .028, box = b.getBoundingClientRect(), where = letters.map(function (l) { var r = l.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; });
    letters.forEach(function (l, i) { l.style.animationDelay = i * STEP + 's'; }); b.classList.add('lit'); SJSound.glints();
    return function (dt) {
      t += dt; g.clearRect(0, 0, innerWidth, innerHeight); o.c.style.opacity = open.style.opacity;
      for (; made < Math.min(N, t / STEP) * 1.6; made++) { var w = where[Math.min(N - 1, Math.floor(made / 1.6))]; dust.push({ x: w[0] + (Math.random() - .5) * 16, y: w[1] + (Math.random() - .5) * w[2] * .9, vx: (Math.random() - .5) * 9, vy: -4 - Math.random() * 13, t: made / 1.6 * STEP + Math.random() * .35, life: .45 + Math.random() * .5, r: 1.6 + Math.random() * Math.random() * 4.5, f: Math.random() * 6 }); }
      dust.forEach(function (d) { var a = t - d.t; if (a < 0 || a > d.life) return; var f = a / d.life; twinkle(g, d.x + d.vx * a, d.y + d.vy * a, d.r * Math.sin(f * Math.PI), Math.sin(f * Math.PI) * (.7 + .3 * Math.sin(a * 15 + d.f)), d.r > 3 ? '#fff6dc' : '#ffb347'); });
      if (t > N * STEP + .1) written = true;
      if (t < N * STEP + 1.5) return true; b.classList.remove('lit'); o.c.remove(); return false;
    };
  }
  var acts = [], spell = -1, worded = false, bloomed = false;
  function bloom() { if (!bloomed) { bloomed = true; SJSound.opening(); } }  // the sound of the rabbit hole waking in the glass
  function finish() { if (spell === -2) return; if (!reduce) bloom(); spell = -2; opened = 1; worded = true; }  // everything in its final state
  function magic(dt) {  // everything runs on the same clock as the scene, so it stays in step on any device
    if (reduce || s > .3) finish();
    if (spell === -1 && at === 0 && s > -.012) { spell = 0; acts.push(shootingStar(function () { if (spell === 0) { spell = .0001; SJSound.trail(); } })); }
    if (spell > 0) { spell += dt * 2;  // the energy's own clock runs at double speed
      if (spell > meadow.RUNS) bloom(); opened = openAt(spell); if (!worded && spell > meadow.RUNS + .9) { worded = true; acts.push(lightWords()); } if (spell > meadow.RUNS + 4) finish(); }
    meadow.magic.value = spell > 0 ? spell : -1; meadow.magicFade.value = 1 - clamp(s * 9);
    acts = acts.filter(function (f) { return f(dt); });
  }
  // Sound starts by itself where the browser allows it; everywhere else the first tap anywhere starts it.
  SJSound.tryAlone(function () {});

  var last = performance.now(), total = 0, seen = 0, tried = null, settled = false;
  requestAnimationFrame(function frame(now) {
    var raw = (now - last) / 1000, dt = Math.min(Math.max(raw, .001), .05); last = now; time += reduce ? dt * .25 : dt;
    frameMs = Math.max(Math.min(raw * 1000, 600), frameMs * .97);  // the slowest recent frame
    travel(dt);
    if (seen > 6 || spell !== -1 || reduce || s > .3) magic(dt);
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
