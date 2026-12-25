/* Above the sunset: the night sky seen up through the trees, and one blue butterfly resting on the title. */
var SJ = window.SJ || {};
SJ.UP = 68 * Math.PI / 180;  // how far back your head tilts

/* Branches reaching in from the edges of the frame. x runs -aspect to aspect and y -1 to 1 across the screen; d is the distance from your eye. */
SJ.Canopy = function (U, small) {
  var group = new THREE.Group(), made = 0;
  var leafTex = SJ.canvas(128, 256, function (g, w, h) {
    function shape() { g.beginPath(); g.moveTo(w / 2, h - 4); g.bezierCurveTo(w * .02, h * .78, w * .02, h * .34, w / 2, 6); g.bezierCurveTo(w * .98, h * .34, w * .98, h * .78, w / 2, h - 4); }
    shape(); var f = g.createLinearGradient(0, 0, w, 0); f.addColorStop(0, '#6a6a6a'); f.addColorStop(.49, '#8d8d8d'); f.addColorStop(.51, '#b4b4b4'); f.addColorStop(1, '#8a8a8a'); g.fillStyle = f; g.fill(); g.save(); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 8); g.stroke(); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,.28)';
    for (var i = 0; i < 8; i++) { var y = h * (.9 - i * .1); [-1, 1].forEach(function (k) { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + k * w * .25, y - h * .04, w / 2 + k * w * .48, y - h * .15); g.stroke(); }); } g.restore();
  });
  var light = 'vec3 lit(vec3 c, vec2 q, float k){ c += vec3(.62,.2,.2)*smoothstep(.1,-1.1,q.y)*.34*k; c += vec3(.16,.24,.5)*smoothstep(-.3,1.,q.y)*.2*k; return c; }';  // sunset from below, starlight from above
  var sway = 'vec3 sway(vec3 p, float t, float f){ float w=sin(t*.6+p.x*.8+p.y*.5)+.5*sin(t*1.13+p.y*1.3); return p+vec3(w*.028,w*.018,0.)*f; }';
  var wood = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime },
    vertexShader: 'attribute float aF; uniform float uTime; varying vec3 vN,vP; varying vec2 vQ; ' + sway + ' void main(){ vP=position; vN=normalize(normalMatrix*normal); vQ=position.xy/-position.z/UT; gl_Position=projectionMatrix*modelViewMatrix*vec4(sway(position,uTime,aF),1.); }'.replace('UT', '.65'),
    fragmentShader: 'varying vec3 vN,vP; varying vec2 vQ;' + SJ.noise + light + 'void main(){ float b=noise(vP*vec3(16.,16.,5.)); float rim=pow(1.-abs(vN.z),2.); vec3 c=vec3(.03,.022,.055)*(.6+.8*b); gl_FragColor=vec4(lit(c,vQ,.3+rim*.9*(.5+b)),1.); }' });
  var leaf = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uT: { value: leafTex } },
    vertexShader: 'attribute vec4 aP,aQ; attribute float aB; uniform float uTime; varying vec2 vU,vQ; varying float vB,vF; ' + sway + ' void main(){ vU=uv; vB=aB; float t=uTime*(1.1+aB*.8)+aB*40.; float a=aQ.x+sin(t)*.07; float r=aQ.y+sin(t*.7)*.16; vec2 p=vec2(position.x*.46,position.y); vec3 q=vec3(p.x*cos(r),p.y,p.x*sin(r)); q.yz=vec2(q.y*cos(aQ.z)-q.z*sin(aQ.z),q.y*sin(aQ.z)+q.z*cos(aQ.z)); q.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xy; vF=abs(cos(r)*cos(aQ.z)); vQ=aP.xy/-aP.z/.65; gl_Position=projectionMatrix*modelViewMatrix*vec4(sway(aP.xyz,uTime,1.2)+q*aP.w,1.); }',
    fragmentShader: 'varying vec2 vU,vQ; varying float vB,vF; uniform sampler2D uT;' + light + 'void main(){ vec4 t=texture2D(uT,vU); if(t.a<.5) discard; vec3 c=mix(vec3(.012,.035,.05),vec3(.03,.085,.075),vB)*(.5+t.r); gl_FragColor=vec4(lit(c,vQ,t.r*(.35+.65*vF)*(.5+.7*vB)),1.); }' });
  function build(aspect, tan) {
    while (group.children.length) { var o = group.children.pop(); o.geometry.dispose(); }
    var seed = 7; function R() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var pos = [], nor = [], fl = [], ix = [], lp = [], lq = [], lb = [], tall = aspect < 1;
    function at(x, y, d) { return new THREE.Vector3(x * tan * d, y * tan * d, -d); }
    function clear(x, y) { var a = x / (aspect * (tall ? .93 : .62)), b = (y - .02) / (tall ? .36 : .5), c = x / Math.min(.45, aspect * .7), e = (y + .82) / .3; return a * a * a * a + b * b * b * b < 1 || c * c + e * e < 1; }  // room for the title and the arrow
    function tube(pts, r0, r1, f0, f1) {
      var K = 7, base = pos.length / 3, n = pts.length - 1;
      pts.forEach(function (p, i) {
        var t = new THREE.Vector3().subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]).normalize(), a = new THREE.Vector3(0, 0, 1).cross(t).normalize(), b = t.clone().cross(a), r = r0 + (r1 - r0) * i / n;
        for (var k = 0; k <= K; k++) { var q = k / K * Math.PI * 2, v = a.clone().multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q)); pos.push(p.x + v.x * r, p.y + v.y * r, p.z + v.z * r); nor.push(v.x, v.y, v.z); fl.push(f0 + (f1 - f0) * i / n); }
        if (i < n) for (k = 0; k < K; k++) { var m = base + i * (K + 1) + k; ix.push(m, m + 1, m + K + 1, m + 1, m + K + 2, m + K + 1); }
      });
    }
    function leaves(x, y, d, ang) {
      if (y < -1.02 || clear(x, y)) return; var p = at(x, y, d), s = (.15 + R() * .13) * (tall ? .86 : 1);
      lp.push(p.x, p.y, p.z, s * d * .17 * 1.25); lq.push(ang - Math.PI / 2 + (R() - .5) * .5, (R() - .5) * 2.1, (R() - .5) * 1.2, 0); lb.push(R());
    }
    function grow(x, y, d, ang, len, r, lv) {
      var N = lv ? 7 : 11, pts = [at(x, y, d)], turn = (R() - .5) * .5, spots = [], st = len / N;
      for (var i = 1; i <= N; i++) { ang += turn / N + (R() - .5) * (lv ? .3 : .24); x += Math.cos(ang) * st; y += Math.sin(ang) * st; d += st * (lv ? .5 : 1.7) * (.6 + R() * .8); pts.push(at(x, y, d)); spots.push([x, y, d, ang, i / N]); if (lv && clear(x, y)) break; }
      tube(pts, r, r * (lv < 2 ? .34 : .3), [.05, .5, .9][lv], [.5, .9, 1.2][lv]);
      spots.forEach(function (q, i) {
        if (lv < 2 && q[4] > (lv ? .15 : .12)) { var k = lv ? (R() < .5 ? 1 : 0) : (R() < .8 ? 1 : 2); while (k--) { var sd = (i + k) % 2 ? 1 : -1; grow(q[0], q[1], q[2], q[3] + sd * (.45 + R() * .6), len * (lv ? .5 : .5) * (.65 + R() * .5) * (1.15 - q[4] * .45), r * (lv ? .42 : .34) * (1.1 - q[4] * .5), lv + 1); } }
        if (lv) { if (lv === 2 ? R() < .62 : R() < .3) leaves(q[0], q[1], q[2], q[3] + (i % 2 ? 1 : -1) * (.35 + R() * .7)); }
      });
      if (lv) { var e = spots[spots.length - 1]; leaves(e[0], e[1], e[2], e[3]); }
    }
    var a = aspect, w = tall ? 1 : 1.25;  // start x, start y, heading, length, thickness
    [[-a * 1.1, 1.0, -.5, .8 * w, .15], [a * 1.12, .92, Math.PI + .42, .85 * w, .17], [-a * .35, 1.2, -1.25, .5, .08], [a * .4, 1.22, -1.9, .5, .08],
     [-a * 1.14, -.42, tall ? -.95 : -.15, tall ? .5 : .75, .13], [a * 1.14, -.6, tall ? Math.PI - .5 : Math.PI + .1, tall ? .42 : .75, .12], [-a * 1.15, .45, .25, tall ? .3 : .6, .1], [a * 1.15, .3, Math.PI - .3, tall ? .3 : .6, .1]
    ].forEach(function (b) { grow(b[0], b[1], 3 + R(), b[2], b[3], b[4] * (tall ? .62 : 1), 0); });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(fl, 1)); g.setIndex(ix);
    var L = new THREE.InstancedBufferGeometry(); L.setIndex([0, 1, 2, 1, 3, 2]); L.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.5, 1, 0, .5, 1, 0], 3)); L.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
    L.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(lp), 4)); L.setAttribute('aQ', new THREE.InstancedBufferAttribute(new Float32Array(lq), 4)); L.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(lb), 1));
    [new THREE.Mesh(g, wood), new THREE.Mesh(L, leaf)].forEach(function (m) { m.frustumCulled = false; group.add(m); }); group.leaves = lb.length;
  }
  return { group: group, resize: function (aspect, fov) { if (Math.abs(aspect / made - 1) < .12) return; made = aspect; build(aspect, Math.tan(fov * Math.PI / 360)); } };
};

/* The butterfly: two painted wings hinged on a body and turned in real 3D, drawn on its own small canvas. */
SJ.Butterfly = function (el, seat, reduce) {
  var S = 300, k = Math.min(devicePixelRatio || 1, 2), g; el.width = el.height = S * k; g = el.getContext('2d');
  function wingShape(c, hind) {
    c.beginPath();
    if (!hind) { c.moveTo(0, -14); c.bezierCurveTo(40, -92, 120, -164, 196, -176); c.bezierCurveTo(220, -178, 226, -160, 216, -136); c.bezierCurveTo(202, -104, 190, -70, 178, -34); c.bezierCurveTo(166, -4, 120, 14, 62, 18); c.bezierCurveTo(30, 20, 8, 14, 0, 6); }
    else { c.moveTo(0, -8); c.bezierCurveTo(50, -26, 128, -18, 156, 14); c.bezierCurveTo(168, 32, 152, 44, 154, 62); c.bezierCurveTo(154, 80, 134, 86, 128, 104); c.bezierCurveTo(120, 124, 98, 118, 84, 134); c.bezierCurveTo(68, 148, 48, 132, 36, 112); c.bezierCurveTo(18, 80, 6, 40, 0, 12); }
    c.closePath();
  }
  function paint(hind) {
    var c = document.createElement('canvas'); c.width = 480; c.height = 680; var x = c.getContext('2d'); x.scale(2, 2); x.translate(4, 184);
    x.save(); wingShape(x, hind); x.clip(); x.fillStyle = '#050a1c'; x.fillRect(-10, -200, 260, 360);
    // the blue sits inside a dark, soft-edged border
    x.save(); x.filter = 'blur(5px)'; x.translate(hind ? 6 : 8, hind ? 2 : -4); x.scale(hind ? .84 : .82, hind ? .82 : .8); wingShape(x, hind);
    var f = x.createRadialGradient(20, 0, 4, 60, -20, hind ? 150 : 215); f.addColorStop(0, '#0b3fb0'); f.addColorStop(.25, '#1183f2'); f.addColorStop(.5, '#41c6ff'); f.addColorStop(.72, '#1f8cf5'); f.addColorStop(1, '#1240b8'); x.fillStyle = f; x.fill(); x.restore();
    var sh = x.createLinearGradient(0, -150, 160, 60); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.42, 'rgba(190,245,255,.34)'); sh.addColorStop(.6, 'rgba(255,255,255,0)'); x.fillStyle = sh; x.fillRect(-10, -200, 260, 360);
    x.strokeStyle = 'rgba(3,14,48,.62)'; x.lineCap = 'round';
    (hind ? [[150, 20], [150, 62], [126, 104], [86, 130], [44, 118]] : [[196, -172], [214, -140], [202, -104], [190, -70], [176, -34], [124, 8]]).forEach(function (e, i) { x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(e[0] * .45, e[1] * .55 + (hind ? -8 : -16 + i * 4), e[0], e[1]); x.stroke(); });
    if (!hind) { x.lineWidth = 4; x.strokeStyle = 'rgba(3,8,28,.85)'; x.beginPath(); x.moveTo(0, -14); x.bezierCurveTo(40, -92, 120, -164, 196, -176); x.stroke(); }
    x.fillStyle = 'rgba(222,244,255,.85)'; (hind ? [[146, 36], [143, 66], [121, 98], [86, 122]] : [[203, -160], [207, -141], [198, -116], [189, -89], [180, -62], [170, -36]]).forEach(function (p, i) { x.beginPath(); x.arc(p[0] - 3, p[1], hind ? 2.2 : 2.6 - i * .2, 0, 7); x.fill(); });
    x.restore(); return c;
  }
  var fore = paint(false), hind = paint(true);
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  var q = 0, flap = 0, clock = 0, up = true, cx = 0, cy = 0, x0 = null;
  function draw(size, tilt, open, bright) {
    // b: along the body (screen y up), n: the butterfly's back, toward you. Flat projection makes each wing a simple skew of its painting.
    var b = norm([Math.sin(tilt) * .92, Math.cos(tilt) * .92, .34]), n = norm([-.34, -.2, .9]), r = norm(cross(b, n)), z = size / 400; n = cross(r, b);
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, S, S);
    var G = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, size * 1.05); G.addColorStop(0, 'rgba(70,170,255,' + .72 * bright + ')'); G.addColorStop(.3, 'rgba(40,125,255,' + .34 * bright + ')'); G.addColorStop(.65, 'rgba(30,80,255,' + .1 * bright + ')'); G.addColorStop(1, 'rgba(20,60,255,0)'); g.fillStyle = G; g.fillRect(0, 0, S, S);
    [[hind, .9], [fore, 1]].forEach(function (w) {
      var a = open * w[1] + (w[1] < 1 ? .05 : 0), order = r[2] > 0 ? [-1, 1] : [1, -1];
      order.forEach(function (sd) {
        var ux = sd * Math.cos(a) * r[0] + Math.sin(a) * n[0], uy = sd * Math.cos(a) * r[1] + Math.sin(a) * n[1];
        g.setTransform(k * z * ux, -k * z * uy, -k * z * b[0], k * z * b[1], k * S / 2, k * S / 2);
        g.drawImage(w[0], -4, -184, 240, 340);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = (.12 + .3 * Math.cos(a)) * bright; g.drawImage(w[0], -4, -184, 240, 340); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      });
    });
    g.setTransform(k * z, 0, 0, k * z, k * S / 2, k * S / 2); g.rotate(tilt); g.lineCap = 'round';
    var B = g.createLinearGradient(-9, 0, 9, 0); B.addColorStop(0, '#060a18'); B.addColorStop(.45, '#33507f'); B.addColorStop(1, '#050814'); g.fillStyle = B;
    [[0, 48, 6.5, 48], [0, -8, 9.5, 24], [0, -38, 7, 9]].forEach(function (e) { g.beginPath(); g.ellipse(e[0], e[1], e[2], e[3], 0, 0, 7); g.fill(); });
    g.strokeStyle = '#16264c'; g.fillStyle = '#2c4a86'; g.lineWidth = 2.4; [-1, 1].forEach(function (d) { g.beginPath(); g.moveTo(d * 3, -44); g.quadraticCurveTo(d * 10, -80, d * 34, -104); g.stroke(); g.beginPath(); g.arc(d * 34, -104, 3.4, 0, 7); g.fill(); });
  }
  return {
    /* resting: it sits on the letter, slowly opening and closing its wings. Not resting: it lifts off and flutters up out of the frame. Coming back plays the flight the other way. */
    tick: function (dt, rest, s) {
      if (rest) q = Math.max(0, q - dt / 2.2); else q = Math.min(1, q + dt / 2.5); if (reduce) q = rest ? 0 : 1;
      var gone = q >= 1 || s > .2; if (gone !== up) { up = gone; el.style.visibility = gone ? 'hidden' : 'visible'; } if (gone) return;
      clock += dt; var p = seat(), H = innerHeight, W = innerWidth, e = Math.min(1, q / .1), fly = e * e * (3 - 2 * e);
      flap += dt * (1.15 + fly * (30 + 9 * Math.sin(clock * 5.3)));
      var restA = .3 + .62 * Math.pow(.5 + .5 * Math.sin(clock * 1.15), 1.6), flyA = .5 + .85 * Math.sin(flap), a = restA * (1 - fly) + flyA * fly;
      var y = -H * (.1 * q + 1.05 * Math.pow(q, 1.9)) - Math.sin(flap) * 4 * fly + Math.sin(q * 21) * H * .018 * fly, x = Math.min(W * .3, 260) * (Math.sin(q * 7.2) * .42 * q + q * q * .35) + Math.sin(q * 17) * 13 * fly;
      if (x0 === null) x0 = p[0] + x; var tx = p[0] + x, vx = dt ? (tx - x0) / dt : 0; x0 = tx;
      cx = tx; cy = p[1] + y; var tilt = .42 * (1 - fly) + Math.max(-.75, Math.min(.75, vx / 330)) * fly;
      draw(p[2] * (1 + .35 * q), tilt, a, .82 + .18 * Math.sin(clock * 1.7));
      el.style.transform = 'translate3d(' + (cx - S / 2).toFixed(1) + 'px,' + (cy - S / 2).toFixed(1) + 'px,0)';
    }
  };
};
