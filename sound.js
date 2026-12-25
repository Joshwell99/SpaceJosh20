/* Two original loops: sunset meadow + film crackle, and a synth track.
   Above ground the synth is muffled, as if it plays inside the lens. Falling opens the filter. */
var SJSound = (function () {
  var btn = document.getElementById('sound'), label = btn.querySelector('span');
  var ctx, master, lowpass, synthGain, meadowGain, on = false, depth = 0, loading = false;
  function load(url, out) {
    return fetch(url).then(function (r) { return r.arrayBuffer(); })
      .then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); })
      .then(function (buf) {
        // each file has half a second of wrap-around at both ends, so the loop points avoid mp3 padding
        var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        src.loopStart = 0.3; src.loopEnd = 0.3 + (url === 'synth.mp3' ? 24 * 4 * 60 / 82 : 24);
        src.connect(out); src.start(0, 0.3);
      });
  }
  function start() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    lowpass = ctx.createBiquadFilter(); lowpass.type = 'lowpass'; lowpass.Q.value = 0.6;
    synthGain = ctx.createGain(); meadowGain = ctx.createGain();
    lowpass.connect(synthGain); synthGain.connect(master); meadowGain.connect(master);
    apply(0.01);
    loading = true;
    Promise.all([load('synth.mp3', lowpass), load('meadow.mp3', meadowGain)])
      .then(function () { loading = false; paint(); }, function () { loading = false; on = false; label.textContent = 'Sound unavailable'; btn.setAttribute('aria-pressed', 'false'); });
    return true;
  }
  function apply(t) {
    if (!ctx) return;
    var now = ctx.currentTime;
    lowpass.frequency.setTargetAtTime(380 * Math.pow(42, depth), now, t);
    synthGain.gain.setTargetAtTime(0.34 + 0.5 * depth, now, t);
    meadowGain.gain.setTargetAtTime(1.0 - 0.72 * depth, now, t); // a little film crackle always stays
  }
  function paint() {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    label.textContent = !on ? 'Sound off' : loading ? 'Loading' : 'Sound on';
  }
  function set(v) {
    if (v === on) return;
    if (v && !ctx && !start()) return;
    on = v;
    if (v) ctx.resume();
    master.gain.setTargetAtTime(v ? 0.8 : 0, ctx.currentTime, v ? 0.7 : 0.15);
    paint();
  }
  btn.addEventListener('click', function () { set(!on); });
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (on) ctx.resume();
  });
  return { on: function () { set(true); }, depth: function (d) { if (Math.abs(d - depth) > 0.004) { depth = d; apply(0.15); } } };
})();
