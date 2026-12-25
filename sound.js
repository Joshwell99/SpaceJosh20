/* Two original loops: sunset meadow + film crackle, and a synth track.
   Above ground the synth is muffled, as if it plays inside the lens. Falling opens the filter. */
var SJSound = (function () {
  var btn = document.getElementById('sound'), label = btn.querySelector('span');
  var phone = Math.min(innerWidth, innerHeight) < 600, LOW = phone ? 2800 : 600;  // phone speakers can't play deep sound, so the homepage mix is brighter and louder there
  var heard = false, asked = false, begun = [];
  var ctx, master, lowpass, synthGain, meadowGain, on = true, depth = 0, loading = false, rolling = false, ready = null, unmuted = false;
  // Sound is on by default. Both tracks are fetched and decoded as the page loads, so the first real tap starts them at once.
  var tracks = {}, LEN = 24 * 4 * 60 / 82;
  function track(url) {
    return tracks[url] || (tracks[url] = fetch(url).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) {
      var O = window.OfflineAudioContext || window.webkitOfflineAudioContext, d = new O(2, 1, 44100);
      return new Promise(function (ok, no) { d.decodeAudioData(b, ok, no); });
    }).catch(function (e) { delete tracks[url]; throw e; }));
  }
  function load(url, out) {
    return track(url).then(function (buf) { return function (from) {
        // each file has half a second of wrap-around at both ends, so the loop points avoid mp3 padding
        var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        var len = url === 'synth.mp3' ? LEN : 24; src.loopStart = 0.3; src.loopEnd = 0.3 + len;
        src.connect(out); src.start(0, 0.3 + (from || 0) % len);
      }; });
  }
  /* iPhones mute web audio when the phone is on silent, unless the page says it is playing music.
     Newer iOS has a setting for that. Older iOS switches over when an ordinary audio element is playing, so a silent one does the job. */
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), quiet;
  function asMusic() {
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; } } catch (e) {}
    if (!IOS) return;
    if (!quiet) {
      var n = 8000, b = new DataView(new ArrayBuffer(44 + n)), w = function (o, t) { for (var i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
      w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true);
      for (var i = 0; i < n; i++) b.setUint8(44 + i, 128);
      quiet = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); quiet.loop = true; quiet.setAttribute('playsinline', '');
    }
    if (!quiet.paused) return; var p = quiet.play(); if (p && p.catch) p.catch(function () {});
  }
  /* iPhones only let web audio start on a finished tap, never on a swipe. An ordinary audio element may start as soon as a finger
     touches the screen, while it could still be a tap. So a swipe starts these: the homepage mix, the full synth (kept muted until
     you are inside the hole) and the shooting star. The first real tap hands over to web audio at the same point in the music. */
  var tape = IOS && window.Audio ? { on: false, trying: false } : null;
  function tapeLoad() {
    function el(url) { var a = new Audio(); a.preload = 'auto'; a.loop = true; a.setAttribute('playsinline', ''); a.src = url; fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { if (a.paused && !tape.trying) a.src = URL.createObjectURL(b); }).catch(function () {}); return a; }
    tape.open = el('opening.mp3'); tape.full = el('synth.mp3'); tape.full.muted = true;
    tape.open.addEventListener('timeupdate', function () { if (tape.open.currentTime > 0.3 + LEN) { tape.open.currentTime -= LEN; tape.full.currentTime = tape.open.currentTime; } });
    try {
      var O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new O(1, 44100 * 1.6, 44100); whoosh(c, c.destination, 0.01);
      c.oncomplete = function (e) {
        var d = e.renderedBuffer.getChannelData(0), b = new DataView(new ArrayBuffer(44 + d.length * 2)), w = function (o, t) { for (var i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
        w(0, 'RIFF'); b.setUint32(4, 36 + d.length * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 44100, true); b.setUint32(28, 88200, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, d.length * 2, true);
        for (var i = 0; i < d.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
        tape.star = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); tape.star.muted = true;
      }; c.startRendering();
    } catch (e) {}
  }
  function tapeSide() { var deep = depth > 0.5; if (tape.full.muted === deep) { tape.full.muted = !deep; tape.open.muted = deep; } }
  function tapePlay() {
    if (!tape || !tape.open || !on || tape.on || tape.trying || (ctx && ctx.state === 'running')) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    tapeSide(); tape.trying = true; var p = tape.open.play(), hush = function () {}; [tape.full, tape.star].forEach(function (a) { if (a) { var q = a.play(); if (q && q.catch) q.catch(hush); } });
    if (p && p.then) p.then(function () { tape.trying = false; if (!on || (ctx && ctx.state === 'running' && unmuted)) { tapeStop(); return; } tape.on = true; paint(); }, function () { tape.trying = false; });
    else { tape.trying = false; tape.on = !tape.open.paused; paint(); }
  }
  function tapeStop() { if (!tape || !tape.open) return; tape.on = false; tape.open.pause(); tape.full.pause(); if (tape.star) tape.star.pause(); }
  function start() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC(); ctx.onstatechange = paint;
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    lowpass = ctx.createBiquadFilter(); lowpass.type = 'lowpass'; lowpass.Q.value = 0.6;
    synthGain = ctx.createGain(); meadowGain = ctx.createGain();
    lowpass.connect(synthGain); synthGain.connect(master); meadowGain.connect(master);
    apply(0.01);
    loading = true;
    Promise.all([load('synth.mp3', lowpass), load('meadow.mp3', meadowGain)])
      .then(function (go) { loading = false; ready = go; paint(); }, function () { loading = false; on = false; label.textContent = 'Sound unavailable'; btn.setAttribute('aria-pressed', 'false'); ctx.onstatechange = null; });
    return true;
  }
  function apply(t) {
    if (!ctx) return;
    var now = ctx.currentTime;
    lowpass.frequency.setTargetAtTime(LOW * Math.pow(16000 / LOW, depth), now, t);
    var top = phone ? 0.8 : 0.45; synthGain.gain.setTargetAtTime(top + (0.86 - top) * depth, now, t);
    var wild = phone ? 1.4 : 1; meadowGain.gain.setTargetAtTime(wild + (0.28 - wild) * depth, now, t); // a little film crackle always stays
  }
  function level(v, secs) {  // a plain ramp from wherever the volume is now
    var g = master.gain, now = ctx.currentTime, was = g.value; g.cancelScheduledValues(now); g.setValueAtTime(was, now); g.linearRampToValueAtTime(v, now + secs);
  }
  function roll() {  // the loops and the volume are only set going once the browser is really running audio; set earlier, some browsers say "running" but stay silent
    var runs = !!(ctx && ctx.state === 'running'); if (!runs) { unmuted = false; return; }
    if (ready && !rolling) { rolling = true; var from = tape && tape.on ? Math.max(0, tape.open.currentTime - 0.3) : 0; ready.forEach(function (go) { go(from); }); }
    if (on && rolling && !unmuted) { unmuted = true; apply(0.01); level(0.8, tape && tape.on ? 0.08 : 0.6); tapeStop(); }
  }
  function audible() { return !!(on && ((tape && tape.on) || (unmuted && ctx.state === 'running'))); }
  function paint() {
    roll();
    if (on && ((ctx && ctx.state === 'running') || (tape && tape.on)) && !heard) { heard = true; begun.forEach(function (f) { f(); }); }
    var live = audible(); btn.setAttribute('aria-pressed', live || (on && !asked) ? 'true' : 'false');
    label.textContent = !on ? 'Sound off' : live || !asked ? 'Sound on' : ctx && ctx.state === 'running' ? 'Sound loading' : 'Tap for sound';  // never claims to be on while the browser is holding it back
  }
  function wake() {  // only works inside a real tap, click or key press
    if (!on) return; asMusic(); if (ctx && ctx.state === 'running') { paint(); return; }
    if (!ctx && !start()) return;
    ctx.resume().then(paint, paint); paint();
  }
  function set(v) {
    if (v === on && ctx) return; on = v;
    if (v) wake();
    else if (ctx) { unmuted = false; level(0, 0.3); if (quiet) quiet.pause(); }
    if (!v) tapeStop();
    paint();
  }
  // if nothing is playing yet, the button starts the sound; it only turns it off once it can really be heard
  btn.addEventListener('click', function () { if (on && !audible()) wake(); else set(!on); });
  // every kind of press, tap, touch or key tries to start it; each browser accepts different ones
  function elsewhere(ev) { return !(ev.target && btn.contains(ev.target)); }
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (e) { addEventListener(e, function (ev) { if (elsewhere(ev)) wake(); }, { passive: true, capture: true }); });
  if (tape) ['touchstart', 'touchmove', 'touchend'].forEach(function (e) { addEventListener(e, function (ev) { if (elsewhere(ev)) tapePlay(); }, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () {
    if (tape && tape.on) { if (document.hidden) { tape.open.pause(); tape.full.pause(); } else if (on) { tape.open.play().catch(function () { tape.on = false; paint(); }); tape.full.play().catch(function () {}); } }
    if (!ctx) return;
    if (document.hidden) { ctx.suspend(); if (quiet) quiet.pause(); } else if (on) { asMusic(); ctx.resume().then(paint, paint); }
  });
  /* the shooting star: a fast rush of air from the left, then the faintest sparkle */
  function whoosh(c, dest, t) {
    var N = c.sampleRate, len = Math.floor(N * .75), buf = c.createBuffer(1, len, N), d = buf.getChannelData(0), p = 0; for (var i = 0; i < len; i++) { p = p * .82 + (Math.random() * 2 - 1) * .18; d[i] = p * 2.6; }  // softened noise, closer to air than hiss
    var n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), out = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); n.buffer = buf;
    f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(3400, t + .26); f.frequency.exponentialRampToValueAtTime(600, t + .66);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.42, t + .25); g.gain.exponentialRampToValueAtTime(.0004, t + .7);
    if (out.pan) { out.pan.setValueAtTime(-.8, t); out.pan.linearRampToValueAtTime(.2, t + .5); } n.connect(f); f.connect(g); g.connect(out); out.connect(dest); n.start(t);
    glint(c, out, t + .5, 8, .085, .009);
  }
  function glint(c, dest, t, n, gap, vol) {  // tiny glints, each one quieter
    for (var i = 0; i < n; i++) {
      var o = c.createOscillator(), e = c.createGain(), at = t + i * gap + Math.random() * .05; o.frequency.value = 5200 + Math.random() * 3600; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(vol * (1 - i / (n + 1)), at + .004); e.gain.exponentialRampToValueAtTime(.00005, at + .13); o.connect(e); e.connect(dest); o.start(at); o.stop(at + .15);
    }
  }
  function glints() { if (on && ctx && ctx.state === 'running') glint(ctx, ctx.destination, ctx.currentTime + .05, 14, .1, .008); }
  function star() { if (on && tape && tape.on && tape.star) { try { tape.star.currentTime = 0; } catch (e) {} tape.star.muted = false; var p = tape.star.play(); if (p && p.catch) p.catch(function () {}); return; } if (on && ctx && ctx.state === 'running') whoosh(ctx, ctx.destination, ctx.currentTime + .01); }
  if (tape) tapeLoad();
  track('synth.mp3').catch(function () {}); track('meadow.mp3').catch(function () {});
  // tells the page whether this browser lets sound start by itself
  function tryAlone(told) {
    function done(v) { asked = true; paint(); told(v); }
    if (!(window.AudioContext || window.webkitAudioContext)) return done(true);
    if (IOS) {  // ask with a throwaway context, so the real one is still created inside a tap where that is needed
      var P = new (window.AudioContext || window.webkitAudioContext)(), k = 0; P.resume().catch(function () {});
      (function ask() { if (P.state === 'running' || heard || ++k > 10) { var ok = P.state === 'running'; P.close(); if (ok) wake(); done(ok || heard); } else setTimeout(ask, 60); })(); return;
    }
    wake(); var n = 0; (function look() { if (heard) done(true); else if (++n > 10) done(false); else setTimeout(look, 60); })();
  }
  paint();
  return { wake: wake, tryAlone: tryAlone, star: star, glints: glints, whoosh: whoosh, playing: audible, onStart: function (f) { begun.push(f); if (heard) f(); }, on: function () { set(true); }, depth: function (d) { if (Math.abs(d - depth) > 0.004) { depth = d; apply(0.15); if (tape && tape.on) tapeSide(); } } };
})();
