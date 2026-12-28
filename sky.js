/* Above the sunset: the night sky seen up through the trees, and one ghostly glasswing resting on the title. */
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
    vertexShader: 'attribute vec4 aP,aQ; attribute float aB; attribute vec4 aH; uniform float uTime; varying vec2 vU,vQ; varying vec3 vH; varying float vB,vF; ' + sway + ' void main(){ vU=uv; vB=aB; vH=aH.rgb; float t=uTime*(1.1+aB*.8)+aB*40.; float a=aQ.x+sin(t)*.07; float r=aQ.y+sin(t*.7)*.16; vec2 p=vec2(position.x*aH.w,position.y); vec3 q=vec3(p.x*cos(r),p.y,p.x*sin(r)); q.yz=vec2(q.y*cos(aQ.z)-q.z*sin(aQ.z),q.y*sin(aQ.z)+q.z*cos(aQ.z)); q.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xy; vF=abs(cos(r)*cos(aQ.z)); vQ=aP.xy/-aP.z/.65; gl_Position=projectionMatrix*modelViewMatrix*vec4(sway(aP.xyz,uTime,aQ.w)+q*aP.w,1.); }',
    fragmentShader: 'varying vec2 vU,vQ; varying vec3 vH; varying float vB,vF; uniform sampler2D uT;' + light + 'void main(){ vec4 t=texture2D(uT,vU); if(t.a<.5) discard; vec3 c=mix(vec3(.014,.05,.066),vec3(.035,.115,.105),vB)*(.5+t.r); c=mix(c,vH*(.17+.72*t.r),step(.01,dot(vH,vec3(1.)))*smoothstep(-.2,.8,vU.y)*.8); gl_FragColor=vec4(lit(c,vQ,t.r*(.35+.65*vF)*(.5+.7*vB)),1.); }' });
  // five glowing berries: where they should hang (x as a share of the screen's half width, y), colour, size
  var BERRIES = [[-.52, .72, [1, .3, .78], 1], [.6, .5, [.62, .3, 1], .92], [-.66, -.5, [.66, .34, 1], 1], [.7, -.34, [1, .16, .2], 1.06], [.2, .8, [1, .42, .84], .9]];
  var berry = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime },
    vertexShader: 'attribute vec4 aP; attribute vec4 aC; uniform float uTime; varying vec2 vU; varying vec3 vC; varying float vB; ' + sway + ' void main(){ vU=uv*2.-1.; vC=aC.rgb; float t=uTime*.9+aP.x*7.+aP.y*3.; vB=.82+.18*sin(t); vec3 p=sway(aP.xyz,uTime,aC.w); float a=sin(uTime*.8+aP.x*5.)*.1; vec2 q=position.xy*aP.w; q.y-=aP.w*.13; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(q,0.),1.); }',
    fragmentShader: 'varying vec2 vU; varying vec3 vC; varying float vB; void main(){ vec2 q=vU/.125; float r=length(q); float core=smoothstep(1.,.72,r); float z=sqrt(max(0.,1.-r*r)); vec3 n=vec3(q,z); float l=.62+.38*max(0.,dot(n,normalize(vec3(-.4,.6,.7)))); vec3 c=vC*(l+.35*pow(z,2.))*vB+vec3(1.)*(pow(max(0.,dot(n,normalize(vec3(-.42,.55,.72)))),26.)*.3+.3*z*z*z*vB); float g=max(0.,1.-length(vU)); vec3 glow=vC*(pow(g,3.)*.6+pow(g,8.)*.9)*vB; float stem=smoothstep(.014,.005,abs(vU.x))*step(.1,vU.y)*step(vU.y,.26); gl_FragColor=vec4(mix(glow*(1.-.7*stem)+vec3(.05,.035,.06)*stem,c,core),max(core,stem)); }' });
  function build(aspect, tan) {
    while (group.children.length) { var o = group.children.pop(); o.geometry.dispose(); }
    var seed = 7; function R() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var pos = [], nor = [], fl = [], ix = [], lp = [], lq = [], lb = [], lh = [], tall = aspect < 1, twigs = [];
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
    // colour and pairing have their own dice, so the branches keep the shape they had
    var s2 = 99; function R2() { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; }
    var HUES = [[.16, .36, 1], [.14, .66, .95], [.48, .3, 1], [.48, .3, 1], [1, .32, .72]], NONE = [0, 0, 0];
    function leafAt(x, y, d, ang, size, f, hue, wide) { if (y < -1.07 || clear(x, y)) return; var p = at(x, y, d); lp.push(p.x, p.y, p.z, size * d * .17 * 1.25); lq.push(ang - Math.PI / 2, (R2() - .5) * .9, (R2() - .5) * .5, f); lb.push(wide < .4 ? .75 + R2() * .25 : R2()); lh.push(hue[0], hue[1], hue[2], wide); }
    function pair(x, y, d, ang, size, f, hue, wide) { leafAt(x, y, d, ang + .72, size, f, hue, wide); leafAt(x, y, d, ang - .72, size, f, hue, wide); }  // opposite each other, the same size and colour
    // a willow strand: arcs out of the branch, bends down, and its paired leaves shrink evenly to the tip
    function willow(x, y, d, ang, len, f0) {
      var N = tall ? 14 : 17, st = len / N, pts = [at(x, y, d)], h1 = HUES[R2() * 5 | 0], h2 = HUES[R2() * 5 | 0], odd = 3 + (R2() * 4 | 0), drift = (R2() - .5) * .05, big = tall ? .19 : .2;
      for (var i = 1; i <= N; i++) {
        var u = i / N, to = -Math.PI / 2 + drift * i, dif = Math.atan2(Math.sin(to - ang), Math.cos(to - ang)); ang += dif * .2; x += Math.cos(ang) * st; y += Math.sin(ang) * st; if (clear(x, y)) break;
        pts.push(at(x, y, d)); var f = f0 + u * 1.5; pair(x, y, d, ang, big * (1 - .68 * u), f, i === odd ? h1 : i === N - 1 ? h2 : NONE, .32);
      }
      if (pts.length > 2) { leafAt(x, y, d, ang, big * .42, f0 + 1.5, h2, .32); tube(pts, .02 * d * .3, .006 * d * .3, f0, f0 + 1.5 * (pts.length - 1) / N); }
    }
    function leaves(x, y, d, ang, f, along, u) {
      if (y < -1.07 || clear(x, y)) return; for (var i = 0; i < 5; i++) R();  // the old dice, still rolled so nothing else moves
      var s = (.205 - .095 * u) * (tall ? .86 : 1), hue = R2() < .1 ? HUES[R2() * 5 | 0] : NONE;
      if (u === 1) leafAt(x, y, d, along, s, f, hue, .44); else pair(x, y, d, along, s, f, hue, .44);
    }
    function grow(x, y, d, ang, len, r, lv, f0, root) {
      var N = lv ? 7 : 11, pts = [at(x, y, d)], turn = (R() - .5) * .5, spots = [], st = len / N, f1 = f0 + [.5, .35, .25][lv];
      for (var i = 1; i <= N; i++) { ang += turn / N + (R() - .5) * (lv ? .3 : .24); x += Math.cos(ang) * st; y += Math.sin(ang) * st; d += st * (lv ? .5 : 1.7) * (.6 + R() * .8); pts.push(at(x, y, d)); spots.push([x, y, d, ang, i / N, f0 + (f1 - f0) * i / N]); if (lv && clear(x, y)) break; }
      tube(pts, r, r * (lv ? .1 : .3), f0, f0 + (f1 - f0) * (pts.length - 1) / N);
      if (root) tube([3, 2, 1, 0].map(function (q) { return at(root[0] + root[2] * q, root[1] + root[3] * q, root[4]); }), r * 1.5, r, 0, f0);
      spots.forEach(function (q, i) {
        if (lv < 2 && q[4] > (lv ? .15 : .12)) { var k = lv ? (R() < .5 ? 1 : 0) : (R() < .8 ? 1 : 2); while (k--) { var sd = (i + k) % 2 ? 1 : -1; grow(q[0], q[1], q[2], q[3] + sd * (.45 + R() * .6), len * (lv ? .5 : .5) * (.65 + R() * .5) * (1.15 - q[4] * .45), r * (lv ? .42 : .34) * (1.1 - q[4] * .5), lv + 1, q[5]); } }
        if (lv && !clear(q[0], q[1] - .06)) twigs.push(q);
        if (lv) { if (lv === 2 ? R() < .62 : R() < .3) leaves(q[0], q[1], q[2], q[3] + (i % 2 ? 1 : -1) * (.35 + R() * .7), q[5], q[3], q[4] * .95); }
      });
      if (lv) { var e = spots[spots.length - 1]; leaves(e[0], e[1], e[2], e[3], e[5], e[3], 1); }
    }
    var a = aspect, w = tall ? 1 : 1.25;  // start x, start y, heading, length, thickness
    [[-a * 1.1, 1.0, -.5, .8 * w, .15], [a * 1.12, .92, Math.PI + .42, .85 * w, .17], [-a * .35, 1.2, -1.25, .5, .08], [a * .4, 1.22, -1.9, .5, .08],
     [-a * 1.14, -.42, tall ? -.95 : -.15, tall ? .5 : .75, .13], [a * 1.14, -.6, tall ? Math.PI - .5 : Math.PI + .1, tall ? .42 : .75, .12], [-a * 1.15, .45, .25, tall ? .3 : .6, .1], [a * 1.15, .3, Math.PI - .3, tall ? .3 : .6, .1]
    ].forEach(function (b) { var d = 3 + R(), side = Math.abs(b[0]) > a, k = b[0] < 0 ? -1 : 1; grow(b[0], b[1], d, b[2], b[3], b[4] * (tall ? .62 : 1), 0, 0, [b[0], b[1], side ? k * .55 : k * .06, side ? -Math.sin(b[2]) * .16 : .5, d]); });
    // strands hang from real twigs near these places: a loose left and right rhythm, never an exact mirror
    (tall ? [[-.8, .95, .5], [-.38, .98, .42], [.3, 1, .4], [.74, .9, .5], [.92, .3, .3], [-.9, -.42, .34]] : [[-.86, .8, .7], [-.66, .92, .55], [-.4, .97, .42], [.36, .98, .4], [.62, .9, .6], [.84, .78, .75], [-.92, -.1, .5], [.93, -.2, .5]]).forEach(function (w) {
      var best = null, bd = 9; twigs.forEach(function (q) { var d = Math.hypot((q[0] - w[0] * a) / Math.max(.6, a), q[1] - w[1]); if (d < bd) { bd = d; best = q; } });
      if (best) willow(best[0], best[1], best[2], best[3], w[2] * (.85 + R2() * .3), best[5]);
    });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(fl, 1)); g.setIndex(ix);
    var L = new THREE.InstancedBufferGeometry(); L.setIndex([0, 1, 2, 1, 3, 2]); L.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.5, 1, 0, .5, 1, 0], 3)); L.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
    L.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(lp), 4)); L.setAttribute('aQ', new THREE.InstancedBufferAttribute(new Float32Array(lq), 4)); L.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(lb), 1));
    L.setAttribute('aH', new THREE.InstancedBufferAttribute(new Float32Array(lh), 4));
    var bp = [], bc = []; BERRIES.forEach(function (b) {  // each hangs from the real twig nearest to its spot
      var best = null, bd = 9; twigs.forEach(function (q) { var d = Math.hypot((q[0] - b[0] * a) / Math.max(.6, a), q[1] - b[1]); if (d < bd && Math.abs(q[0]) < a * .84) { bd = d; best = q; } }); if (!best) return;
      var p = at(best[0], best[1], best[2]).multiplyScalar(.93), s = best[2] * .93 * tan * (tall ? .22 : .32) * b[3]; bp.push(p.x, p.y, p.z, s); bc.push(b[2][0], b[2][1], b[2][2], best[5]); });
    var B = new THREE.InstancedBufferGeometry(); B.setIndex([0, 1, 2, 1, 3, 2]); B.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, -.5, .5, 0, .5, .5, 0], 3)); B.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); B.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(bp), 4)); B.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(bc), 4));
    [new THREE.Mesh(g, wood), new THREE.Mesh(L, leaf), new THREE.Mesh(B, berry)].forEach(function (m) { m.frustumCulled = false; group.add(m); }); group.leaves = lb.length;
  }
  return { group: group, resize: function (aspect, fov) { if (Math.abs(aspect / made - 1) < .12) return; made = aspect; build(aspect, Math.tan(fov * Math.PI / 360)); } };
};

/* The butterfly: two clear, glowing wings hinged on a body and turned in real 3D, drawn on its own small canvas. */
SJ.Butterfly = function (el, seat, reduce) {
  var S = 260, k = Math.min(devicePixelRatio || 1, 3), P = .9, g; el.width = el.height = S * k; g = el.getContext('2d');
  // a glasswing: long clear wings, so nearly all you see is the light in the veins and along the edges
  function wingShape(c, hind) {
    c.beginPath();
    if (!hind) { c.moveTo(0, -10); c.bezierCurveTo(34, -78, 100, -150, 176, -172); c.bezierCurveTo(212, -180, 226, -158, 218, -128); c.bezierCurveTo(212, -98, 198, -62, 172, -30); c.bezierCurveTo(140, 2, 60, 18, 0, 6); }
    else { c.moveTo(0, -4); c.bezierCurveTo(46, -18, 118, -14, 146, 18); c.bezierCurveTo(166, 46, 150, 92, 118, 118); c.bezierCurveTo(90, 138, 58, 126, 40, 98); c.bezierCurveTo(22, 68, 8, 34, 0, 10); }
    c.closePath();
  }
  var VEINS = [  // from, bend, to
    [[0, -4, 64, -90, 188, -168], [0, -3, 80, -74, 212, -146], [66, -54, 134, -94, 215, -114], [66, -54, 128, -70, 204, -82], [56, -30, 118, -46, 188, -52], [0, 0, 70, -20, 164, -22], [0, 2, 50, 4, 104, 6]],
    [[0, 0, 60, -10, 148, 22], [0, 1, 66, 6, 156, 56], [46, 8, 96, 34, 144, 90], [46, 8, 78, 52, 112, 120], [30, 14, 52, 62, 76, 128], [0, 4, 22, 48, 42, 100]]];
  function paint(hind) {
    var c = document.createElement('canvas'); c.width = 260 * P; c.height = 360 * P; var x = c.getContext('2d'); x.scale(P, P); x.translate(14, 194); x.lineCap = x.lineJoin = 'round';
    // the clear part: barely there, a little brighter toward the rim, with a drift of violet and aqua like light on a soap bubble
    x.save(); wingShape(x, hind); x.clip();
    var f = x.createRadialGradient(10, 0, 6, 40, -20, hind ? 150 : 230); f.addColorStop(0, 'rgba(215,246,255,.75)'); f.addColorStop(.35, 'rgba(130,210,255,.42)'); f.addColorStop(.75, 'rgba(135,190,255,.34)'); f.addColorStop(1, 'rgba(170,230,255,.5)'); x.fillStyle = f; x.fillRect(-14, -194, 260, 360);
    [[hind ? 92 : 150, hind ? 30 : -96, 60, '150,120,255'], [hind ? 60 : 92, hind ? 70 : -46, 46, '90,255,225']].forEach(function (b) { var r = x.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]); r.addColorStop(0, 'rgba(' + b[3] + ',.3)'); r.addColorStop(1, 'rgba(' + b[3] + ',0)'); x.fillStyle = r; x.fillRect(-14, -194, 260, 360); });
    x.shadowColor = 'rgba(110,205,255,1)'; x.shadowBlur = 42; x.strokeStyle = 'rgba(120,205,255,.5)'; x.lineWidth = 9; wingShape(x, hind); x.stroke(); x.stroke(); x.restore();
    function vein(w, col, blur) {
      x.strokeStyle = col; x.shadowColor = 'rgba(80,185,255,1)'; x.shadowBlur = blur;
      VEINS[hind ? 1 : 0].forEach(function (v) { x.lineWidth = w; x.beginPath(); x.moveTo(v[0], v[1]); x.quadraticCurveTo(v[2], v[3], v[4], v[5]); x.stroke(); });
      x.lineWidth = w * 1.7; wingShape(x, hind); x.stroke();
    }
    x.globalCompositeOperation = 'lighter'; vein(6, 'rgba(70,165,255,.15)', 38); vein(2.2, 'rgba(165,226,255,.3)', 12);
    x.globalCompositeOperation = 'destination-out'; x.shadowBlur = 0; var z = x.createRadialGradient(0, 0, 0, 0, 0, 105); z.addColorStop(0, 'rgba(0,0,0,.93)'); z.addColorStop(.4, 'rgba(0,0,0,.72)'); z.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = z; x.fillRect(-14, -194, 260, 360);
    var e = hind ? [0, -4, 70, -14, 150, 16] : [0, 6, 90, 14, 176, -28]; [[44, .3], [26, .4], [12, .5]].forEach(function (q) { x.lineWidth = q[0]; x.strokeStyle = 'rgba(0,0,0,' + q[1] + ')'; x.beginPath(); x.moveTo(e[0], e[1]); x.quadraticCurveTo(e[2], e[3], e[4], e[5]); x.stroke(); });
    return c;
  }
  var fore = paint(false), hind = paint(true);
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  var q = 0, flap = 0, clock = 0, up = true, cx = 0, cy = 0, x0 = null;
  function draw(size, tilt, open, bright, ghost) {
    // b: along the body (screen y up), n: the butterfly's back, toward you. Flat projection makes each wing a simple skew of its painting.
    var b = norm([Math.sin(tilt) * .92, Math.cos(tilt) * .92, .34]), n = norm([.34, -.2, .9]), r = norm(cross(b, n)), z = size / 400; n = cross(r, b);
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, S, S);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    var G = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); [[0, .34], [.07, .27], [.16, .19], [.32, .1], [.58, .035], [1, 0]].forEach(function (p) { G.addColorStop(p[0], 'rgba(90,185,255,' + p[1] * bright + ')'); }); g.fillStyle = G; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'lighter';
    function wings(open, alpha) {
      [[hind, .9], [fore, 1]].forEach(function (w) {
        var a = open * w[1] + (w[1] < 1 ? .05 : 0);
        [-1, 1].forEach(function (sd) {
          var ux = sd * Math.cos(a) * r[0] + Math.sin(a) * n[0], uy = sd * Math.cos(a) * r[1] + Math.sin(a) * n[1];
          g.setTransform(k * z * ux, -k * z * uy, -k * z * b[0], k * z * b[1], k * S / 2, k * S / 2); g.globalAlpha = alpha * bright; g.drawImage(w[0], -14, -194, 260, 360);
        });
      });
    }
    wings(open, 1); if (ghost) { wings(open - ghost, .3); wings(open - ghost * 2, .14); }  // in flight each beat leaves a fading echo
    g.setTransform(k * z, 0, 0, k * z, k * S / 2, k * S / 2); g.rotate(tilt); g.lineCap = 'round'; g.globalAlpha = bright;
    [[0, 42, 6, 46], [0, -8, 8, 24], [0, -33, 6.5, 9]].forEach(function (e) {  // the body is only a thread of light
      [[3.4, '80,185,255', .75], [1, '225,248,255', 1], [.55, '255,255,255', .9]].forEach(function (q) { g.save(); g.translate(e[0], e[1]); g.scale(e[2] * q[0], e[3] * (q[0] > 1 ? 1.15 : 1)); var B = g.createRadialGradient(0, 0, 0, 0, 0, 1); B.addColorStop(0, 'rgba(' + q[1] + ',' + q[2] + ')'); B.addColorStop(.5, 'rgba(' + q[1] + ',' + q[2] * .6 + ')'); B.addColorStop(1, 'rgba(' + q[1] + ',0)'); g.fillStyle = B; g.fillRect(-1, -1, 2, 2); g.restore(); });
    });
    g.strokeStyle = 'rgba(170,230,255,.5)'; g.fillStyle = '#e8fbff'; g.lineWidth = 4; [-1, 1].forEach(function (d) { g.beginPath(); g.moveTo(d * 2, -36); g.quadraticCurveTo(d * 9, -74, d * 36, -98); g.stroke(); g.beginPath(); g.arc(d * 36, -98, 5, 0, 7); g.fill(); });
  }
  return {
    /* resting: it sits on the letter, slowly opening and closing its wings. Not resting: it lifts off and flutters up out of the frame. Coming back plays the flight the other way. */
    tick: function (dt, rest, s) {
      if (rest) q = Math.max(0, q - dt / 2.2); else q = Math.min(1, q + dt / 2.5); if (reduce) q = rest ? 0 : 1;
      var gone = q >= 1 || s > .2; if (gone !== up) { up = gone; el.style.visibility = gone ? 'hidden' : 'visible'; } if (gone) return;
      clock += dt; var p = seat(), H = innerHeight, W = innerWidth, e = Math.min(1, q / .1), fly = e * e * (3 - 2 * e);
      flap += dt * (1.15 + fly * (30 + 9 * Math.sin(clock * 5.3)));
      var restA = .3 + .62 * Math.pow(.5 + .5 * Math.sin(clock * 1.15), 1.6), flyA = .5 + .85 * Math.sin(flap), a = restA * (1 - fly) + flyA * fly;
      var y = -H * (.1 * q + 1.05 * Math.pow(q, 1.9)) - Math.sin(flap) * 4 * fly + Math.sin(q * 21) * H * .018 * fly, x = -Math.min(W * .3, 260) * (Math.sin(q * 7.2) * .42 * q + q * q * .35) + Math.sin(q * 17) * 13 * fly;
      if (x0 === null) x0 = p[0] + x; var tx = p[0] + x, vx = dt ? (tx - x0) / dt : 0; x0 = tx;
      cx = tx; cy = p[1] + y; var tilt = -.62 * (1 - fly) + Math.max(-.75, Math.min(.75, vx / 330)) * fly;
      draw(p[2] * (1 + .5 * q), tilt, a, .84 + .16 * Math.sin(clock * 1.3), .3 * Math.cos(flap) * fly);
      el.style.transform = 'translate3d(' + (cx - S / 2).toFixed(1) + 'px,' + (cy - S / 2).toFixed(1) + 'px,0)';
    }
  };
};
