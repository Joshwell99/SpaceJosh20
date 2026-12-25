/* Two original loops: sunset meadow + film crackle, and a synth track.
   Above ground the synth is muffled, as if it plays inside the lens. Falling opens the filter. */
var SJSound = (function () {
  var btn = document.getElementById('sound'), label = btn.querySelector('span');
  var LOW = Math.min(innerWidth, innerHeight) < 600 ? 750 : 380;  // phone speakers can't play very deep sound
  var heard = false, begun = [];
  var ctx, master, lowpass, synthGain, meadowGain, on = true, depth = 0, loading = false;
  // Sound is on by default. Browsers stay silent until the first touch, so the files are fetched early and that touch starts them.
  var files = {};
  function get(url) { return files[url] || (files[url] = fetch(url).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(function (e) { delete files[url]; throw e; })); }
  addEventListener('load', function () { try { wake(); } catch (e) {} });  // plays straight away where the browser allows it, and is loaded and waiting where it doesn't
  function load(url, out) {
    return get(url)
      .then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); })
      .then(function (buf) {
        // each file has half a second of wrap-around at both ends, so the loop points avoid mp3 padding
        var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        src.loopStart = 0.3; src.loopEnd = 0.3 + (url === 'synth.mp3' ? 24 * 4 * 60 / 82 : 24);
        src.connect(out); src.start(0, 0.3);
      });
  }
  /* iPhones mute web audio when the phone is on silent, unless the page says it is playing music.
     Newer iOS has a setting for that. Older iOS switches over when an ordinary audio element is playing, so a silent one does the job. */
  var quiet;
  function asMusic() {
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch (e) {}
    if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return;
    if (!quiet) {
      var n = 8000, b = new DataView(new ArrayBuffer(44 + n)), w = function (o, t) { for (var i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
      w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true);
      for (var i = 0; i < n; i++) b.setUint8(44 + i, 128);
      quiet = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); quiet.loop = true; quiet.setAttribute('playsinline', '');
    }
    var p = quiet.play(); if (p && p.catch) p.catch(function () {});
  }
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
      .then(function () { loading = false; paint(); }, function () { loading = false; on = false; label.textContent = 'Sound unavailable'; btn.setAttribute('aria-pressed', 'false'); ctx.onstatechange = null; });
    return true;
  }
  function apply(t) {
    if (!ctx) return;
    var now = ctx.currentTime;
    lowpass.frequency.setTargetAtTime(LOW * Math.pow(16000 / LOW, depth), now, t);
    synthGain.gain.setTargetAtTime(0.34 + 0.5 * depth, now, t);
    meadowGain.gain.setTargetAtTime(1.0 - 0.72 * depth, now, t); // a little film crackle always stays
  }
  function paint() {
    if (on && ctx && ctx.state === 'running' && !heard) { heard = true; begun.forEach(function (f) { f(); }); }
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    label.textContent = !on ? 'Sound off' : !heard || ctx.state === 'running' ? 'Sound on' : 'Tap for sound';
  }
  function wake() {  // only works inside a real tap, click or key press
    if (!on || (ctx && ctx.state === 'running')) return;
    asMusic(); if (!ctx && !start()) return;
    ctx.resume().then(paint, paint); master.gain.setTargetAtTime(0.8, ctx.currentTime, 0.7); paint();
  }
  function set(v) {
    if (v === on && ctx) return; on = v;
    if (v) { if (ctx) master.gain.setTargetAtTime(0.8, ctx.currentTime, 0.7); wake(); }
    else if (ctx) { master.gain.setTargetAtTime(0, ctx.currentTime, 0.15); if (quiet) quiet.pause(); }
    paint();
  }
  btn.addEventListener('click', function () { if (on && heard && ctx.state !== 'running') wake(); else set(!on); });
  // the first touch anywhere starts it, and a later one brings it back after a call, Siri or app switching
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (e) { addEventListener(e, function (ev) { if (!(ev.target && btn.contains(ev.target))) wake(); }, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) { ctx.suspend(); if (quiet) quiet.pause(); } else if (on) { asMusic(); ctx.resume().then(paint, paint); }
  });
  /* the shooting star: a faint glassy shimmer that falls in pitch and drifts left to right */
  function star() {
    if (!on || !ctx || ctx.state !== 'running') return;
    var t = ctx.currentTime + .02, out = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); out.gain.value = .05; out.connect(pan); pan.connect(ctx.destination);
    if (pan.pan) { pan.pan.setValueAtTime(-.7, t); pan.pan.linearRampToValueAtTime(.7, t + 1.3); }
    [2637, 3520, 3951, 5274].forEach(function (f, i) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.12, t); o.frequency.exponentialRampToValueAtTime(f * .84, t + 1.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5 / (i + 1), t + .12 + i * .05); g.gain.exponentialRampToValueAtTime(.0005, t + 1.5 + i * .12); o.connect(g); g.connect(out); o.start(t); o.stop(t + 2.1); });
    var n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * 1.4, ctx.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b;
    var q = ctx.createBiquadFilter(), e = ctx.createGain(); q.type = 'bandpass'; q.Q.value = 2.2; q.frequency.setValueAtTime(7200, t); q.frequency.exponentialRampToValueAtTime(2200, t + 1.3); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.55, t + .25); e.gain.exponentialRampToValueAtTime(.001, t + 1.35); n.connect(q); q.connect(e); e.connect(out); n.start(t);
  }
  paint();
  return { star: star, playing: function () { return !!(on && ctx && ctx.state === 'running'); }, onStart: function (f) { begun.push(f); if (heard) f(); }, on: function () { set(true); }, depth: function (d) { if (Math.abs(d - depth) > 0.004) { depth = d; apply(0.15); } } };
})();
