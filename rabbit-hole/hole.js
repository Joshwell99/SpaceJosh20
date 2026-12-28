/* Below ground: the rabbit hole. Everything runs along -z; the camera falls that way. */
SJ.PORTALS = [
  { nav: 'Insta',   kicker: '@spacejosh20', title: 'Personal Instagram', note: "My chat in there is called the Cosmic Rabbit Hole.", href: 'https://www.instagram.com/spacejosh20/', c1: '#c77dff', c2: '#ff8af4', size: 1.2, icon: 'camera', pos: [-5.5, .6] },
  { nav: 'Cosmos',  kicker: '@cosmic_ambassadors', title: 'I also <span class="keep">co-made</span> this instagram...', href: 'https://www.instagram.com/cosmic_ambassadors/', c1: '#ff7ac4', c2: '#c94bff', size: .85, icon: 'rocket', pos: [5, -.8] },
  { nav: 'Steven',  kicker: 'spacepenguin.lovable.app', title: 'Steven the space penguin', note: 'A buddy that tells you how to get involved with space.', href: 'https://spacepenguin.lovable.app/', c1: '#5dff9f', c2: '#19e6c3', size: 1.1, icon: 'steven', pos: [-5, .4] },
  { nav: 'Words',   kicker: 'Substack', title: 'Substack if u prefer written stuff', href: 'https://spacejosh20.substack.com/', c1: '#ffab4a', c2: '#ffd23d', size: .95, icon: 'book', pos: [5.5, -.2] },
  { nav: 'Swag',    kicker: 'StupidSpaceStuff on Etsy', title: 'and ofc gotta love making swag!', href: 'https://www.etsy.com/shop/StupidSpaceStuff', c1: '#6fd6ff', c2: '#5a8dff', size: 1, icon: 'shirt', pos: [-5, .6] },
  { nav: 'Connect', kicker: 'The other side of the glass', title: 'Let’s connect!', href: '#connect', c1: '#fff0c8', c2: '#ffc56b', size: 1.25, icon: 'letter', pos: [0, .6] }
];

SJ.Hole = function (small, DPR, reduce) {
  var P = SJ.PORTALS, GAP = 38, BIO = -168, THROAT = -138, END = BIO - GAP * P.length;
  var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 2000), loader = new THREE.TextureLoader();
  scene.add(camera);
  var T = { value: 0 }, LP = { value: new THREE.Vector3() }, LC = { value: new THREE.Color('#ffb878') }, PR = { value: DPR }, SQ = { value: 1 };
  var timed = [], rnd = Math.random, V3 = THREE.Vector3;
  var portalZ = function (i) { return BIO - (i + 1) * GAP; };
  function band(o, z, reach) { timed.push({ o: o, z: z, r: reach || 78 }); return o; }  // only drawn when the camera is near

  var glow = SJ.canvas(128, 128, function (g, s) {
    var r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
  function halo(color, size, o) { var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o })); s.scale.set(size, size, 1); return s; }
  var gold = SJ.matcap('#3a1a08', '#b9772a', '#ffe08f', 'rgba(255,255,235,1)', '#ff9a4a');
  var bone = SJ.matcap('#3a1a24', '#b98a70', '#ffe9c8', 'rgba(255,255,255,.9)', '#ff9a6a');
  var gemcap = SJ.matcap('#3c3a62', '#b9c3e2', '#ffffff', 'rgba(255,255,255,1)', '#ffffff');

  /* the same sunset as the meadow, seen looking straight down it: gold at the far end, coral, plum, then night at the edges */
  // each chapter has its own painted sky: glow, inner, middle, outer, edge. They blend as you fall.
  var SKIES = [
    [[1, .66, .3], [1, .44, .24], [.88, .25, .37], [.42, .14, .44], [.13, .06, .26]],    // the fall and Josh: the sunset from above
    [[1, .74, .55], [1, .36, .55], [.84, .16, .64], [.42, .1, .62], [.11, .04, .32]],    // Insta: hot pink and violet
    [[1, .86, .62], [1, .5, .5], [.5, .3, .72], [.07, .34, .66], [.03, .09, .32]],       // Cosmos: ocean twilight for the whale
    [[1, .95, .6], [.62, .9, .5], [.05, .68, .58], [.04, .33, .5], [.04, .08, .28]],     // Steven: aurora green
    [[1, .88, .48], [1, .56, .16], [.9, .24, .2], [.46, .08, .3], [.14, .04, .2]],       // Words: temple gold and red
    [[1, .8, .66], [1, .38, .66], [.56, .26, .92], [.2, .2, .78], [.05, .05, .32]],      // Swag: electric violet
    [[1, .82, .5], [1, .4, .4], [.7, .15, .6], [.24, .09, .56], [.05, .03, .22]]         // Connect: magenta into night
  ].map(function (k) { return k.map(function (c) { return new V3(c[0], c[1], c[2]); }); });
  var SKY = { value: SKIES[0].map(function (c) { return c.clone(); }) };
  var DUSK = 'uniform vec3 uSky[5]; vec3 dusk(vec3 d){ float t=acos(clamp(-d.z,-1.,1.)); t*=1.+.22*d.y; vec3 c=mix(uSky[0],uSky[1],smoothstep(0.,.15,t)); c=mix(c,uSky[2],smoothstep(.1,.34,t)); c=mix(c,uSky[3],smoothstep(.27,.6,t)); c=mix(c,uSky[4],smoothstep(.52,.95,t)); return mix(c,uSky[4]*.55,smoothstep(.95,1.5,t)); }\n';
  /* shared light: soft ambient, a lamp on the camera, and the colour of the nearest portal */
  // the mouth of the hole is a glowworm cave: blue and violet light that thins out as you fall, until the sunset below takes over
  var WORM = 'float wormZone(float z){ return smoothstep(-88.,-50.,z); } vec3 wormHue(vec3 w){ return mix(vec3(.17,.56,1.),vec3(.47,.27,1.),smoothstep(-.55,.55,sin(atan(w.y,w.x)*2.+w.z*.16)+.35*sin(w.z*.41))); }\n';
  var LIT = DUSK + WORM + 'uniform vec3 uLP,uLC; vec3 lit(vec3 alb, vec3 n, vec3 w){ vec3 v=cameraPosition-w; float d=length(v); v/=d; vec3 l=uLP-w; float ld=length(l); l/=ld;' +
    ' vec3 c=alb*mix(vec3(.26),uSky[2],.45)*.75; c+=alb*vec3(1.,.8,.62)*(max(dot(n,normalize(v+vec3(0.,.5,0.))),0.)*.62+.1)*(9./(9.+d*d*.07)); c+=alb*uLC*(max(dot(n,l),0.)*.7+.2)*(150./(150.+ld*ld))*.95;' +
    ' float back=pow(max(v.z,0.),2.); c+=mix(uSky[1],uSky[2],.35)*pow(1.-abs(dot(n,v)),2.6)*(.2+.3*back); float gz=wormZone(w.z); if(gz>0.){ vec3 h=wormHue(w); c=mix(c,dot(c,vec3(.36,.44,.2))*h*2.5+alb*h*.55,gz*.86); } return c; }\n' +
    'vec3 hz(vec3 c, vec3 w){ vec3 v=w-cameraPosition; float d=length(v); return mix(c, dusk(v/d)*.55, smoothstep(12.,54.,d)*.8); }\n';
  var FADE = 'float fade(vec3 w){ float d=length(cameraPosition-w); return smoothstep(58.,24.,d)*smoothstep(.4,2.2,d); }\n';
  var litU = function (x) { var u = { uTime: T, uLP: LP, uLC: LC, uSq: SQ, uSky: SKY }; for (var k in x) u[k] = x[k]; return u; };

  /* ---------- sky ---------- */
  var neb = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTime: T, uNeb: { value: loader.load('nebula.jpg') }, uSky: SKY },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vD; uniform float uTime; uniform sampler2D uNeb;\n' + SJ.noise + DUSK + [
      'void main(){ vec3 d=normalize(vD); vec3 c=dusk(d); vec2 q=d.xy/max(-d.z,.12); float t=acos(clamp(-d.z,-1.,1.));',
      ' vec2 u=q*.52+vec2(.51,.52); float in1=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.); u+=(vec2(fbm(vec3(q*5.,1.)),fbm(vec3(q*5.,7.)))-.47)*.05; vec3 nb=texture2D(uNeb,clamp(u,0.,1.),3.6).rgb; float l=dot(nb,vec3(.3,.45,.25)); float e=smoothstep(0.,.12,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));',
      ' l=smoothstep(.05,.62,l); c+=mix(uSky[2],uSky[0],l)*l*.62*in1*e*smoothstep(.04,.22,t);',           // his Tarantula Nebula, lit by the same sun
      ' float cl=fbm(vec3(q.x*1.5+uTime*.008,q.y*4.6,uTime*.012)); float cm=smoothstep(.5,.72,cl); float lit=smoothstep(.74,.5,cl);',
      ' c=mix(c,mix(uSky[3]*.62,mix(uSky[1],uSky[0],.35),lit*smoothstep(.8,.12,t)),cm*.62*smoothstep(1.35,.5,t));',
      ' c+=uSky[1]*exp(-t*9.)*.45; c=mix(c,vec3(1.,.95,.78),smoothstep(.05,.038,t)*.9);',
      ' vec3 sp=d*170.; float st=step(.9955,hash(floor(sp)))*smoothstep(.5,.1,length(fract(sp)-.5)); c+=st*vec3(1.,.93,.82)*smoothstep(.25,.6,t);',
      ' gl_FragColor=vec4(c,1.); }'].join('\n') }));
  neb.renderOrder = -5; neb.frustumCulled = false; scene.add(neb);
  (function () {
    var n = 900, p = new Float32Array(n * 3), c = new Float32Array(n * 3), tt = [[1, .95, .85], [1, .8, .6], [1, .85, .7], [.6, 1, .8]];
    for (var i = 0; i < n; i++) {
      var a = rnd() * 6.283, r = 14 + rnd() * 150; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = Math.sin(a) * r * .75; p[i * 3 + 2] = -30 - rnd() * (-END + 240);
      var t = tt[rnd() * 4 | 0], b = .35 + rnd() * .65; c[i * 3] = t[0] * b; c[i * 3 + 1] = t[1] * b; c[i * 3 + 2] = t[2] * b;
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    var s = new THREE.Points(g, new THREE.PointsMaterial({ size: .6, map: glow, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.renderOrder = -4; scene.add(s);
  })();

  /* ---------- throat: earth walls with glowing cave paintings ---------- */
  var paint = SJ.canvas(2048, 1024, function (g, w, h) {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
    function at(x, y, s, rot, f) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineWidth = 7; f(); g.restore(); }
    function poly(a, close, fill) { g.beginPath(); g.moveTo(a[0], a[1]); for (var i = 2; i < a.length; i += 2) { var nx = a[i], ny = a[i + 1]; g.lineTo(nx, ny); } if (close) g.closePath(); fill ? g.fill() : g.stroke(); }
    function curve(a, fill) { g.beginPath(); g.moveTo((a[0] + a[2]) / 2, (a[1] + a[3]) / 2); for (var i = 2, n = a.length; i <= n; i += 2) { var x = a[i % n], y = a[(i + 1) % n], x2 = a[(i + 2) % n], y2 = a[(i + 3) % n]; g.quadraticCurveTo(x, y, (x + x2) / 2, (y + y2) / 2); } g.closePath(); fill ? g.fill() : g.stroke(); }
    var A = {
      spiral: function () { g.beginPath(); for (var t = 0; t < 19; t += .2) g.lineTo(Math.cos(t) * t * 3.4, Math.sin(t) * t * 3.4); g.stroke(); },
      saturn: function () { g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 0, 64, 17, -.35, 0, 7); g.stroke(); },
      star: function () { for (var i = 0; i < 8; i++) { var a = i * .785, r = i % 2 ? 26 : 50; poly([Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a) * r, Math.sin(a) * r]); } },
      hand: function () { g.beginPath(); g.ellipse(0, 18, 24, 28, 0, 0, 7); g.fill(); g.lineWidth = 13; [[-30, 4, -48, -16], [-15, -4, -23, -50], [-2, -8, -3, -60], [11, -6, 17, -52], [22, 2, 34, -34]].forEach(function (f) { poly(f); }); },
      dino: function () { curve([-118, 26, -70, 6, -40, -16, 0, -22, 30, -14, 48, -44, 60, -84, 82, -96, 104, -84, 82, -78, 74, -50, 62, 0, 44, 22, 0, 30, -44, 24], true); g.lineWidth = 13; [[-28, 20, -32, 58], [-8, 24, -8, 60], [26, 22, 24, 58], [42, 14, 46, 56]].forEach(function (f) { poly(f); }); },
      rabbit: function () { curve([-50, 10, -36, -18, 0, -24, 26, -20, 44, -30, 60, -18, 54, -2, 36, 4, 20, 22, -10, 26, -40, 26], true); g.lineWidth = 12; poly([40, -26, 20, -62]); poly([48, -28, 38, -68]); g.lineWidth = 8; poly([30, 10, 58, 24]); poly([22, 16, 44, 36]); poly([-38, 18, -66, 36]); poly([-28, 22, -52, 46]); g.beginPath(); g.arc(-54, 2, 9, 0, 7); g.fill(); },
      whale: function () { curve([-92, -30, -72, -8, -30, -6, 20, -30, 70, -24, 88, 4, 60, 24, 0, 26, -50, 12, -78, 4], true); poly([-86, -14, -112, -40, -92, -34, -84, -52, -76, -12], true, true); g.lineWidth = 5; g.beginPath(); g.arc(44, -44, 14, 3.4, 6); g.stroke(); },
      eye: function () { g.beginPath(); g.moveTo(-56, 0); g.quadraticCurveTo(0, -52, 56, 0); g.quadraticCurveTo(0, 44, -56, 0); g.stroke(); g.beginPath(); g.arc(0, -3, 15, 0, 7); g.fill(); },
      people: function () { for (var i = -1; i < 2; i++) { var x = i * 44; g.beginPath(); g.arc(x, -40, 10, 0, 7); g.fill(); poly([x, -28, x, 10]); poly([x, 10, x - 13, 42]); poly([x, 10, x + 13, 42]); poly([x - 22, -36 + i * i * 14, x, -18, x + 22, -36 + i * i * 14]); } },
      moon: function () { g.beginPath(); g.arc(0, 0, 40, .6, 5.1); g.quadraticCurveTo(-22, -6, 33, 22); g.fill(); }
    }, names = Object.keys(A);
    for (var r = 0, k = 0; r < 4; r++) for (var c = 0; c < 8; c++, k++) at(c * 256 + 128 + (r % 2 ? 40 : -30) + Math.sin(k * 9) * 14, r * 256 + 128 + Math.cos(k * 5) * 16, .78 + .2 * Math.sin(k * 3.1), Math.sin(k * 7.7) * .3, A[names[(k * 3 + r) % names.length]]);
    g.globalCompositeOperation = 'destination-out';  // weather the paint
    for (var i = 0; i < 5200; i++) { g.globalAlpha = .3 + rnd() * .5; g.beginPath(); g.arc(rnd() * w, rnd() * h, rnd() * 3.2, 0, 7); g.fill(); }
  });
  paint.wrapS = paint.wrapT = THREE.RepeatWrapping; paint.anisotropy = 4;
  var LEN = 166, wg = new THREE.CylinderGeometry(8, 8, LEN, 72, 170, true); wg.rotateX(Math.PI / 2); wg.translate(0, 0, THROAT + LEN / 2);
  var wall = new THREE.Mesh(wg, new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, uniforms: litU({ uTex: { value: paint } }),
    vertexShader: 'varying vec3 vW; varying vec2 vU; ' + SJ.noise + 'void main(){ vU=uv; vec3 p=position; float n=fbm(p*vec3(.33,.33,.2))-.45; p.xy*=1.-n*.62; vW=(modelMatrix*vec4(p,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: 'varying vec3 vW; varying vec2 vU; uniform sampler2D uTex; uniform float uTime;\n' + SJ.noise + LIT + [
      'void main(){ vec3 q=vW; float n=fbm(q*1.1), m=fbm(q*4.3+9.); float roots=smoothstep(.47,.5,noise(vec3(vU.x*46.+fbm(q*.5)*7.,q.z*.12,2.)))*smoothstep(.56,.53,noise(vec3(vU.x*46.+fbm(q*.5)*7.,q.z*.12,2.)));',
      ' vec3 nn=normalize(vec3(-normalize(vW.xy),.25)); nn=normalize(nn+vec3(n-.5,m-.5,noise(q*2.7)-.5)*1.5);',
      ' vec3 alb=mix(vec3(.17,.06,.12),vec3(.5,.24,.2),n)*(.55+m*.85); alb=mix(alb,vec3(.42,.29,.17),roots*.55);',
      ' vec3 c=lit(alb,nn,vW)*1.15; float d=length(cameraPosition-vW); c=mix(c,vec3(.2,.06,.14),smoothstep(12.,56.,d)*.8);',
      ' float p=texture2D(uTex,vec2(vU.x*2.,vU.y*5.8)).r; float wake=smoothstep(46.,9.,d); float zz=vW.z*.07;',
      ' float gz=wormZone(vW.z); vec3 gc=mix(vec3(.49,1.,.7),mix(vec3(1.,.75,.38),vec3(1.,.5,.45),.5+.5*sin(zz*1.7+2.)),.5+.5*sin(zz+vU.x*6.283)); gc=mix(gc,mix(vec3(.45,.85,1.),vec3(.8,.6,1.),.5+.5*sin(zz*3.+vU.x*12.566)),gz);',
      ' float pool=smoothstep(.5,.72,fbm(q*.42+31.)); c+=wormHue(vW)*pool*gz*(.16+.3*m)*(.85+.15*sin(uTime*.7+q.z));',
      ' c+=gc*p*wake*(.62+.38*sin(uTime*1.2+vW.z*.35))*(.55+m)*1.1;',
      ' float a=smoothstep(' + (THROAT + 1).toFixed(1) + ',' + (THROAT + 15).toFixed(1) + ',vW.z+(n-.5)*30.); gl_FragColor=vec4(c,a); }'].join('\n')
  }));
  wall.renderOrder = -2; scene.add(band(wall, -58, 170));

  /* ---------- glowworms on the walls of the first stretch, some with silk threads hanging into the tunnel ---------- */
  (function () {
    var n = small ? 760 : 1350, p = [], r = [], lp = [], lr = [], i, a, z, clump = 0, ca = 0, cz = 0;
    for (i = 0; i < n; i++) {
      if (clump-- <= 0) { clump = 4 + rnd() * 12; ca = rnd() * 6.283; cz = 20 - Math.pow(rnd(), 1.12) * 104; }  // they gather in colonies all the way to the middle of the tunnel
      a = ca + (rnd() - .5) * .55; z = cz + (rnd() - .5) * 5; p.push(Math.cos(a) * 8, Math.sin(a) * 8, z); r.push(rnd(), rnd() * rnd());
      if (Math.sin(a) > .1 && rnd() < .4) { var L = .5 + rnd() * 1.5, sd = rnd(); for (var k = 0; k < 2; k++) { lp.push(Math.cos(a) * 8, Math.sin(a) * 8, z); lr.push(k * L, sd); } }
    }
    var place = SJ.noise + WORM + 'vec3 onWall(vec3 p){ float n=fbm(p*vec3(.33,.33,.2))-.45; p.xy*=(1.-n*.62)*.965; return p; }\n';
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 2));
    var worms = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: T, uPR: PR },
      vertexShader: 'attribute vec2 aR; uniform float uTime,uPR; varying vec3 vC; varying float vA; ' + place + 'void main(){ vec3 w=onWall(position); vec4 m=viewMatrix*vec4(w,1.); float d=-m.z; vC=mix(wormHue(w),vec3(.3,.8,1.),.35*step(.7,aR.x)); vA=(.72+.28*sin(uTime*(.5+aR.x)+aR.x*60.))*wormZone(w.z+8.)*smoothstep(.6,3.,d)*smoothstep(70.,40.,d); gl_PointSize=min((.5+aR.y*1.1)*800./max(d,.1),95.)*uPR; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float s=max(0.,1.-d); gl_FragColor=vec4((vC*(s*s*.4+pow(s,5.)*.8)+(vC*.35+.65)*smoothstep(.17,.05,d))*vA,1.); }' }));
    worms.frustumCulled = false; worms.renderOrder = 3; scene.add(band(worms, -40, 95));
    var h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); h.setAttribute('aR', new THREE.Float32BufferAttribute(lr, 2));
    var silk = new THREE.LineSegments(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: T },
      vertexShader: 'attribute vec2 aR; uniform float uTime; varying vec3 vC; varying float vY,vA; ' + place + 'void main(){ vec3 w=onWall(position); vC=wormHue(w); vA=wormZone(w.z+8.); w.y-=aR.x; w.x+=sin(uTime*.8+aR.y*40.)*.06*aR.x; vY=aR.x; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: 'varying vec3 vC; varying float vY,vA; void main(){ float bead=pow(.5+.5*sin(vY*46.),6.); gl_FragColor=vec4((vC*.6+.3)*(.22+.75*bead)*vA*smoothstep(2.1,.2,vY),1.); }' }));
    silk.frustumCulled = false; silk.renderOrder = 3; scene.add(band(silk, -40, 95));
  })();

  /* ---------- vines ---------- */
  var TOP = 12, BOT = END + 8, ANG = small ? [.62, 2.45, 3.85, 5.55] : [.5, .95, 2.2, 2.68, 3.72, 4.25, 5.2, 5.78];
  function vineAt(j, z, out) {
    var k = Math.min(1, Math.max(0, (-z - 120) / 42)); k = k * k * (3 - 2 * k);
    var a = ANG[j] + Math.sin(z * .045 + j * 2.1) * .2 + Math.sin(z * .013 + j) * .12, r = 6.1 + k * 6.4 + Math.sin(z * .11 + j * 1.7) * .75;
    return out.set(Math.cos(a) * r * 1.12, Math.sin(a) * r * .92, z);
  }
  var barkMat = new THREE.ShaderMaterial({
    transparent: true, uniforms: litU(), extensions: { derivatives: true },
    vertexShader: 'uniform float uSq; varying vec3 vW,vN,vP; varying vec2 vU; void main(){ vU=uv; vP=position; vec3 p=position; p.x*=uSq; vW=p; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: 'varying vec3 vW,vN,vP; varying vec2 vU; uniform float uTime;\n' + SJ.noise + LIT + FADE + [
      'void main(){ float fib=noise(vec3(vU.y*15.+vP.z*.9,vP.z*.7,1.)), f2=noise(vec3(vU.y*40.+vP.z*2.,vP.z*2.,5.)); float ms=smoothstep(.45,.68,fbm(vP*1.15));',
      ' float hgt=fib*.7+f2*.3; vec3 dx=dFdx(vW),dy=dFdy(vW); vec3 n=normalize(vN); vec3 g=dFdx(hgt)*cross(dy,n)+dFdy(hgt)*cross(n,dx); n=normalize(n-g/max(abs(dot(dx,cross(dy,n))),1e-6)*.09);',
      ' vec3 alb=mix(vec3(.15,.07,.06),vec3(.5,.29,.15),hgt); alb=mix(alb,vec3(.27,.27,.08)*(.6+f2),ms*.8);',
      ' vec3 c=hz(lit(alb,n,vW)*1.35,vW); gl_FragColor=vec4(c,fade(vW)); }'].join('\n')
  });
  ANG.forEach(function (_, j) {
    [0, 1, 2].forEach(function (strand) {
      var pts = [], z;
      for (z = TOP; z > BOT; z -= strand ? 1.5 : 3) {
        var p = vineAt(j, z, new V3());
        if (strand) { var a = z * (.85 + .12 * strand) + strand * 2.6 + j, rr = .3 + .2 * Math.sin(z * .21 + strand * 3); p.x += Math.cos(a) * rr; p.y += Math.sin(a) * rr; }
        pts.push(p);
      }
      var m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), small ? 640 : 1100, strand ? .085 + .03 * strand : .2 + .05 * Math.sin(j * 5), strand ? 6 : 9), barkMat);
      m.frustumCulled = false; scene.add(m);
    });
  });

  var lf = [];  // leaves for Gunther's branch
  /* leaves */
  var leafTex = SJ.canvas(256, 256, function (g, s) {
    g.translate(s / 2, s); g.scale(s, -s);
    function shape() { g.beginPath(); g.moveTo(0, .1); g.bezierCurveTo(-.12, -.02, -.46, .04, -.46, .34); g.bezierCurveTo(-.46, .62, -.16, .8, 0, .99); g.bezierCurveTo(.16, .8, .46, .62, .46, .34); g.bezierCurveTo(.46, .04, .12, -.02, 0, .1); }
    shape(); var gr = g.createRadialGradient(0, .3, 0, 0, .45, .62); gr.addColorStop(0, '#a9c766'); gr.addColorStop(.55, '#5d9148'); gr.addColorStop(1, '#2b5a35'); g.fillStyle = gr; g.fill(); g.save(); g.clip();
    g.strokeStyle = 'rgba(214,245,160,.75)'; g.lineWidth = .016; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, .97); g.stroke(); g.lineWidth = .008;
    for (var i = 0; i < 7; i++) [-1, 1].forEach(function (d) { var y = .13 + i * .1; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(d * .2, y + .01, d * .46, y + .2 - i * .008); g.stroke(); });
    g.fillStyle = 'rgba(10,40,20,.25)'; for (i = 0; i < 90; i++) { g.beginPath(); g.arc(rnd() - .5, rnd(), rnd() * .02, 0, 7); g.fill(); } g.restore();
  });
  leafTex.anisotropy = 4;
  var lg = new THREE.PlaneGeometry(1, 1, 4, 5); lg.translate(0, .5, 0);
  (function () { var a = lg.attributes.position; for (var i = 0; i < a.count; i++) { var x = a.getX(i), y = a.getY(i); a.setZ(i, -Math.abs(x) * .35 * -1 - y * y * .38); } lg.computeVertexNormals(); })();
  // most leaves are quiet greens and teals; now and then one pair blushes blue, violet or pink toward its tips
  var BLUSH = ['#2f6bff', '#37b6ff', '#8a5bff', '#8a5bff', '#ff5fbe'].map(function (c) { return new THREE.Color(c); }), PLAIN = new THREE.Color(0, 0, 0);
  function blush(f) { return BLUSH[f() * BLUSH.length | 0]; }
  var seed2 = 4711; function R() { seed2 = (seed2 * 16807) % 2147483647; return seed2 / 2147483647; }
  var LN = small ? 1400 : 3200, SN = small ? 2300 : 4200, leaves = new THREE.InstancedMesh(lg, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, uniforms: litU({ uTex: { value: leafTex } }),
    vertexShader: 'uniform float uTime,uSq; varying vec3 vW,vN; varying vec2 vU; varying vec3 vC; varying float vR; void main(){ vU=uv; vC=vec3(0.);\n#ifdef USE_INSTANCING_COLOR\n vC=instanceColor;\n#endif\n vec4 o=instanceMatrix*vec4(0.,0.,0.,1.); vR=fract(o.z*7.31+o.x*3.7); vec3 p=position; p.z+=sin(uTime*1.1+vR*30.)*.09*p.y; p.x+=sin(uTime*.8+vR*50.)*.05*p.y; vec4 w=instanceMatrix*vec4(p,1.); w.x+=o.x*(uSq-1.); vW=w.xyz; vN=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'varying vec3 vW,vN,vC; varying vec2 vU; varying float vR; uniform sampler2D uTex;\n' + LIT + FADE + 'void main(){ vec4 t=texture2D(uTex,vU); if(t.a<.5) discard; vec3 n=normalize(vN); vec3 v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n; float lm=dot(t.rgb,vec3(.3,.55,.15)); vec3 alb=mix(vec3(.05,.085,.03),mix(mix(vec3(.09,.4,.34),vec3(.17,.46,.15),smoothstep(.2,.5,vR)),vec3(.5,.54,.15),smoothstep(.55,1.,vR)),smoothstep(.15,.72,lm)); float bl=step(.01,dot(vC,vec3(1.)))*smoothstep(-.15,.75,vU.y); alb=mix(alb,vC*(.3+1.*lm),bl); vec3 c=lit(alb,n,vW)*1.3; c+=vC*bl*(.24+.42*lm); c+=alb*vec3(1.,.55,.2)*pow(max(-normalize(cameraPosition-vW).z*-1.,0.),2.)*.55; vec3 l=normalize(uLP-vW); float ld=length(uLP-vW); c+=alb*uLC*max(dot(-n,l),0.)*.7*(150./(150.+ld*ld)); c+=vec3(1.,.8,.55)*pow(max(dot(n,normalize(v+l)),0.),40.)*.22; gl_FragColor=vec4(hz(c,vW),fade(vW)); }'
  }), LN + SN);
  (function () {
    var m = new THREE.Matrix4(), X = new V3(), Y = new V3(), Z = new V3(), p = new V3(), s = new V3();
    for (var i = 0; i < LN * 9; i++) rnd();  // keeps everything placed after the leaves exactly where it was
    var n = 0;
    function put(at, dir, face, len, wide, col) {
      if (n >= LN + SN) return; Y.copy(dir).normalize(); Z.copy(face); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y);
      m.makeBasis(X, Y, Z); m.scale(s.set(len * wide, len, len)); m.setPosition(at); leaves.setMatrixAt(n, m); leaves.setColorAt(n, col); n++;
    }
    /* Order inside, chaos outside: along a stem the leaves come in opposite pairs, each pair turned a quarter from the last and sized by one smooth curve.
       Where a bunch starts, how long it is and which way it faces is left to chance. */
    var q = new V3(), d = new V3(), f = new V3();
    while (n < LN) {
      var j = R() * ANG.length | 0, z0 = TOP - R() * (TOP - BOT), pairs = 5 + (R() * 6 | 0), turn = R() * 6.283, big = .62 + R() * R() * .95, odd = 2 + (R() * pairs | 0), hue = blush(R);
      for (var k = 0; k < pairs && n < LN; k++) {
        var u = (k + .5) / pairs, len = big * (.42 + .78 * Math.sin(Math.pow(u, .7) * Math.PI)), z = z0 - k * .68 * (1 - .03 * k), a = turn + k * 1.5708;
        for (var e = 0; e < 2; e++) {
          var b = a + e * Math.PI; vineAt(j, z, p); p.x += Math.cos(b) * .2; p.y += Math.sin(b) * .2;
          d.set(Math.cos(b), Math.sin(b) - .42, -.42 + (R() - .5) * .3); f.set((R() - .5) * .5, .4 + (R() - .5) * .35, .85).normalize(); put(p, d, f, len, .86, k === odd || k === pairs - 1 ? hue : PLAIN);
        }
      }
    }
    /* willow strands: a stem that leaves the vine, bends under its own weight and ends in a small curl, with paired leaves shrinking toward the tip */
    var sp = [], sn = [], si = [], T0 = new V3(), side = new V3(), up = new V3(), w = new V3(), STR = small ? 64 : 110;
    for (i = 0; i < STR; i++) {
      j = i % ANG.length; z = TOP - 5 - (i + .2 + R() * .6) / STR * (TOP - BOT - 14); vineAt(j, z, p);
      var ang = Math.atan2(p.y, p.x), high = p.y > 0, L = (high ? 3.5 : 2.9) + R() * R() * 2.8, N = 11 + (R() * 4 | 0), st = L / N, curl = (R() < .5 ? -1 : 1) * (.05 + R() * .07), h1 = blush(R), h2 = blush(R), at1 = 3 + (R() * 3 | 0);
      T0.set(-Math.cos(ang) * .75 + (R() - .5) * .5, high ? .35 : 1.15, .25 + (R() - .5) * .5).normalize(); q.copy(p); var base = sp.length / 3;
      for (k = 0; k <= N; k++) {
        u = k / N; side.set(-T0.y, T0.x, 0).normalize(); up.crossVectors(side, T0).normalize(); var r = .034 * (1 - u) + .008;
        for (e = 0; e < 5; e++) { a = e / 5 * 6.283; w.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); sp.push(q.x + w.x * r, q.y + w.y * r, q.z + w.z * r); sn.push(w.x, w.y, w.z); if (k < N) { var g0 = base + k * 5 + e, g1 = base + k * 5 + (e + 1) % 5; si.push(g0, g1, g0 + 5, g1, g1 + 5, g0 + 5); } }
        if (k > 0) {
          len = (.4 + L * .05) * Math.pow(1 - u * .8, .8) * (.8 + .2 * Math.min(1, k / 2)); f.set(0, .22, 1).normalize(); var col = k === at1 || k === at1 + 5 ? h1 : k === N - 1 ? h2 : PLAIN;  // the odd pair, and the tip
          for (e = -1; e < 2; e += 2) { d.copy(T0).multiplyScalar(.72).addScaledVector(side, e * .8); d.z += .12; put(q, d, f, len, .44, col); }
          if (k === N) put(q, T0, f, len, .5, h2);
        }
        q.addScaledVector(T0, st); T0.y -= .2 + .1 * u; T0.x += curl * (1 + u * 4) * .5; T0.normalize();
      }
    }
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3)); sg.setIndex(si);
    var stems = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, uniforms: litU(),
      vertexShader: 'uniform float uSq; varying vec3 vW,vN; void main(){ vW=position; vW.x*=uSq; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: 'varying vec3 vW,vN;\n' + LIT + FADE + 'void main(){ vec3 c=lit(vec3(.13,.2,.13),normalize(vN),vW)*1.2; gl_FragColor=vec4(hz(c,vW),fade(vW)); }' }));
    stems.frustumCulled = false; scene.add(stems); leaves.count = n;
  })();
  leaves.frustumCulled = false; scene.add(leaves);

  /* glowing flowers and orbs along the vines */
  var orb = { p: [], c: [], s: [], r: [] };
  function pushOrb(p, col, size) { var c = new THREE.Color(col); orb.p.push(p.x, p.y, p.z); orb.c.push(c.r, c.g, c.b); orb.s.push(size); orb.r.push(rnd()); }
  (function () {
    var pos = [], uv = [], ix = [], n = 0;
    for (var ring = 0; ring < 2; ring++) for (var k = 0; k < 6; k++) {
      var a = k / 6 * 6.283 + ring * .52, L = ring ? .58 : 1, up = ring ? .5 : .18;
      for (var i = 0; i <= 5; i++) { var t = i / 5, w = Math.sin(Math.pow(t, .75) * Math.PI) * .3 * L + .02, r = t * L; for (var e = -1; e < 2; e += 2) { pos.push(Math.cos(a) * r - Math.sin(a) * w * e, Math.sin(a) * r + Math.cos(a) * w * e, up * Math.sin(t * 2.3) * L); uv.push(t, e); } if (i < 5) { ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } n += 2; }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    var FN = small ? 34 : 70, f = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, uniforms: litU(),
      vertexShader: 'uniform float uTime,uSq; varying vec2 vU; varying vec3 vC,vW; varying float vR; void main(){ vU=uv; vec4 o=instanceMatrix*vec4(0.,0.,0.,1.); vR=fract(o.z*3.17); vC=instanceColor; vec3 p=position; p.xy*=.94+.06*sin(uTime*.9+vR*20.); vec4 w=instanceMatrix*vec4(p,1.); w.x+=o.x*(uSq-1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'varying vec2 vU; varying vec3 vC,vW; varying float vR; uniform float uTime;' + FADE + 'void main(){ float e=abs(vU.y); vec3 c=mix(vec3(1.,.95,.7),vC,smoothstep(0.,.45,vU.x)); c*=.55+.5*vU.x+.35*smoothstep(.12,0.,e)+.3*smoothstep(.8,1.,e); c*=.8+.25*sin(uTime*1.3+vR*30.); gl_FragColor=vec4(c,fade(vW)*.95); }'
    }), FN), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new V3(), cols = ['#22e6c8', '#ff5fc0', '#a58bff', '#ffb04a'];
    for (var i2 = 0; i2 < FN; i2++) {
      vineAt(rnd() * ANG.length | 0, TOP - 6 - rnd() * (TOP - BOT - 10), p); var a2 = Math.atan2(p.y, p.x); p.x -= Math.cos(a2) * .45; p.y -= Math.sin(a2) * .45;
      q.setFromEuler(new THREE.Euler((rnd() - .5) * .9 + p.y * .05, (rnd() - .5) * .9 - p.x * .05, rnd() * 6)); var k2 = .42 + rnd() * .5, col = cols[i2 % 4];
      m.compose(p, q, new V3(k2, k2, k2)); f.setMatrixAt(i2, m); f.setColorAt(i2, new THREE.Color(col)); pushOrb(p, col, 2.6);
    }
    f.frustumCulled = false; scene.add(f);
    for (i2 = 0; i2 < (small ? 90 : 190); i2++) { vineAt(rnd() * ANG.length | 0, TOP - rnd() * (TOP - BOT), p); p.x += (rnd() - .5) * 2.4; p.y += (rnd() - .5) * 2.4; pushOrb(p, ['#7cffd9', '#a7ffb0', '#ffd98a', '#ffb0e0'][rnd() * 4 | 0], .7 + rnd() * 1.5); }
    for (i2 = 0; i2 < 420; i2++) { var aa = rnd() * 6.283, rr = 1.5 + rnd() * 11; p.set(Math.cos(aa) * rr, Math.sin(aa) * rr * .8, TOP - rnd() * (TOP - BOT)); pushOrb(p, '#ffe6bd', .16 + rnd() * .22); }
  })();
  var og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(orb.p, 3)); og.setAttribute('aC', new THREE.Float32BufferAttribute(orb.c, 3)); og.setAttribute('aS', new THREE.Float32BufferAttribute(orb.s, 1)); og.setAttribute('aR', new THREE.Float32BufferAttribute(orb.r, 1));
  var orbs = new THREE.Points(og, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: T, uPR: PR, uSq: SQ, uH: { value: 800 } },
    vertexShader: 'attribute vec3 aC; attribute float aS,aR; uniform float uTime,uPR,uSq,uH; varying vec3 vC; varying float vA; void main(){ vec3 p=position; p.x*=uSq; float t=uTime*(.3+aR*.5)+aR*40.; p+=vec3(sin(t),cos(t*1.3),sin(t*.7))*.22; vec4 m=viewMatrix*vec4(p,1.); float d=-m.z; vA=(.6+.4*sin(uTime*(.7+aR)+aR*50.))*smoothstep(62.,30.,d)*smoothstep(.5,3.,d); vC=aC; gl_PointSize=aS*uH*uPR/max(d,.1); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float s=max(0.,1.-d); gl_FragColor=vec4((vC*(s*s*.42)+(vC*.4+.6)*smoothstep(.22,.05,d)*.95)*vA,1.); }'
  })); orbs.frustumCulled = false; orbs.renderOrder = 4; scene.add(orbs);

  /* ---------- helpers for creatures ---------- */
  function merge(list, withU) {
    var pos = [], nor = [], ix = [], u = [], base = 0;
    list.forEach(function (it) { var g = it.g || it; g.computeVertexNormals(); var p = g.attributes.position, n = g.attributes.normal; for (var i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); u.push(it.k || 0); } var id = g.index; for (i = 0; i < id.count; i++) ix.push(id.getX(i) + base); base += p.count; });
    var o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (withU) o.setAttribute('aK', new THREE.Float32BufferAttribute(u, 1)); o.setIndex(ix); return o;
  }
  function loft(nu, nv, f) {
    var g = new THREE.BufferGeometry(), p = [], ix = []; for (var i = 0; i <= nu; i++) for (var j = 0; j <= nv; j++) { var q = f(i / nu, j / nv * Math.PI * 2); p.push(q[0], q[1], q[2]); }
    for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) { var a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
  }

  /* ---------- curiosities tumbling down the throat ---------- */
  var tumblers = [];
  var coinTex = SJ.canvas(256, 256, function (g, s) { g.fillStyle = '#9a8a70'; g.fillRect(0, 0, s, s); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = '#fff'; for (var i = 0; i < 28; i++) { g.beginPath(); g.arc(128 + Math.cos(i * .2244) * 98, 128 + Math.sin(i * .2244) * 98, 4, 0, 7); g.fill(); } g.beginPath(); g.arc(128, 128, 30, 0, 7); g.fill(); for (i = 0; i < 12; i++) { g.lineWidth = i % 2 ? 6 : 10; g.beginPath(); g.moveTo(128 + Math.cos(i * .5236) * 40, 128 + Math.sin(i * .5236) * 40); g.lineTo(128 + Math.cos(i * .5236) * (i % 2 ? 60 : 78), 128 + Math.sin(i * .5236) * (i % 2 ? 60 : 78)); g.stroke(); } });
  var goldM = new THREE.MeshMatcapMaterial({ matcap: gold }), boneM = new THREE.MeshMatcapMaterial({ matcap: bone }), coinM = new THREE.MeshMatcapMaterial({ matcap: gold, map: coinTex, bumpMap: coinTex, bumpScale: .03 });
  function coin(r) { var c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * .14, 40), [goldM, coinM, coinM]); var g = new THREE.Group(); c.rotation.x = Math.PI / 2; g.add(c); return g; }
  function ammonite(s) {
    var g = loft(320, 14, function (u, v) { var t = u * 6.283 * 4.4, r = .055 * Math.exp(.108 * t), w = r * .345 * (1 + .085 * Math.sin(t * 13)) * (u > .985 ? .92 : 1); var c = r + Math.cos(v) * w; return [Math.cos(t) * c, Math.sin(t) * c, Math.sin(v) * w * .9]; });
    g.computeVertexNormals(); var m = new THREE.Mesh(g, boneM); m.scale.setScalar(s); m.material.side = THREE.DoubleSide; var o = new THREE.Group(); o.add(m); o.userData.flat = true; return o;
  }
  function key(s) { var g = new THREE.Group(); function a(geo, x, y) { var m = new THREE.Mesh(geo, goldM); m.position.set(x, y, 0); g.add(m); } a(new THREE.TorusGeometry(.32, .075, 12, 32), 0, .95); a(new THREE.TorusGeometry(.13, .05, 10, 24), 0, 1.36); a(new THREE.CylinderGeometry(.07, .07, 1.7, 14), 0, -.2); a(new THREE.TorusGeometry(.1, .04, 8, 20), 0, .55); a(new THREE.BoxGeometry(.36, .12, .09), .2, -.98); a(new THREE.BoxGeometry(.26, .12, .09), .15, -.74); g.scale.setScalar(s); return g; }
  function watch(s) {
    var face = SJ.canvas(256, 256, function (g) { g.fillStyle = '#fff4d8'; g.fillRect(0, 0, 256, 256); g.fillStyle = g.strokeStyle = '#2a1a22'; g.font = '700 30px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; 'XII I II III IIII V VI VII VIII IX X XI'.split(' ').forEach(function (n, i) { g.save(); g.translate(128, 128); g.rotate(i * .5236); g.fillText(n, 0, -92); g.restore(); }); g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(92, 84); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(128, 128); g.lineTo(186, 78); g.stroke(); });
    var g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 18), goldM); b.scale.set(1, 1, .24); g.add(b); var f = new THREE.Mesh(new THREE.CircleGeometry(.88, 40), new THREE.MeshBasicMaterial({ map: face, color: 0xd8c8c0 })); f.position.z = .25; g.add(f);
    var r = new THREE.Mesh(new THREE.TorusGeometry(.93, .09, 12, 48), goldM); r.position.z = .16; g.add(r); var c = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .3, 12), goldM); c.position.y = 1.12; g.add(c); var l = new THREE.Mesh(new THREE.TorusGeometry(.2, .045, 8, 24), goldM); l.position.y = 1.4; g.add(l); g.scale.setScalar(s); return g;
  }
  var gemGeo = [new THREE.OctahedronGeometry(.6), new THREE.CylinderGeometry(.42, .42, 1.2, 6), new THREE.IcosahedronGeometry(.58)];
  gemGeo[0].scale(.8, 1.25, .8);
  (function () { var a = new THREE.CylinderGeometry(.32, .62, .3, 8), b = new THREE.CylinderGeometry(.62, 0, .72, 8); a.translate(0, .15, 0); b.translate(0, -.36, 0); gemGeo[2] = merge([a, b]).toNonIndexed(); gemGeo[2].computeVertexNormals(); var h = new THREE.CylinderGeometry(.36, .4, 1.1, 6), t = new THREE.CylinderGeometry(0, .36, .5, 6); t.translate(0, .8, 0); gemGeo[1] = merge([h, t]).toNonIndexed(); gemGeo[1].computeVertexNormals(); })();
  function gem(k, col, s) { var g = new THREE.Group(), m = new THREE.Mesh(gemGeo[k], new THREE.MeshMatcapMaterial({ matcap: gemcap, color: col, flatShading: true, transparent: true, opacity: .93 })); g.add(m); g.add(halo(col, 3, .38)); g.scale.setScalar(s); return g; }
  [[ammonite(1.15), -3.1, -1.3, -12], [coin(.75), .9, 3.4, -9], [watch(1.05), 2.9, 1.5, -22], [gem(0, '#7cffb2', 1), 3.1, -2.2, -31], [key(1), -2.3, 2.5, -36], [coin(.6), -3.6, .8, -43], [gem(2, '#ff5f9e', .9), 1.6, 2.7, -50], [ammonite(.9), 3.4, -.6, -57],
    [gem(1, '#c98bff', .85), -1.9, -3.1, -63], [coin(.8), 2.4, -3, -69], [key(.9), 3.2, 2.2, -76], [watch(.8), -3.2, 1.7, -83], [gem(0, '#ffc14a', .85), -1.2, 3.3, -89], [coin(.65), 3.5, .4, -95], [gem(2, '#4ac0ff', .85), -3.3, -1.6, -101], [ammonite(1), 1.8, -3, -107], [gem(1, '#ff8a5c', .8), 3, 2.6, -113], [coin(.75), -2.6, 2.8, -119], [gem(0, '#ff4f86', .75), -3, -2.4, -126], [key(.8), 3.3, -1.8, -134], [coin(.7), 2.2, 3.2, -141]].forEach(function (d, i) {
    d[0].position.set(d[1], d[2], d[3]); scene.add(band(d[0], d[3], 70)); tumblers.push({ o: d[0], x: d[1], y: d[2], z: d[3], i: i });
  });

  /* ---------- chapter 1: Josh in the looking glass ---------- */
  var bio = new THREE.Group(); scene.add(band(bio, BIO, 170));
  var bioGlow = halo('#ffc56b', 13, .5); bioGlow.position.z = -.6; bio.add(bioGlow);
  var face = new THREE.Mesh(new THREE.CircleGeometry(2.72, 72), new THREE.MeshBasicMaterial({ color: 0x111111 })); bio.add(face);
  loader.load('portrait.jpg', function (t) { var a = t.image.width / t.image.height; t.repeat.set(1, a); t.offset.set(0, (1 - a) * .55); face.material.map = t; face.material.color.set(0xffffff); face.material.needsUpdate = true; });
  var frame = SJ.glassFrame(2.8, gold); frame.handle.rotation.z = -2.45; bio.add(frame);

  /* ---------- relics: what each portal is for, made from the same brass, bone and glass as the treasure ---------- */
  function relic(kind, tint) {
    var g = new THREE.Group(), MC = function (m, c, map) { return new THREE.MeshMatcapMaterial({ matcap: m, color: c || 0xffffff, map: map || null }); };
    var leather = MC(SJ.matcap('#1a0b12', '#5a2a30', '#b0645a', 'rgba(255,220,200,.75)', tint)), brass = MC(gold), cream = MC(SJ.matcap('#5a4638', '#d9c09a', '#fff6de', 'rgba(255,255,255,.8)', tint));
    function add(geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; }
    function rr(w, h, r) { var s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
    function slab(sh, d, b) { var e = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 18 }); e.translate(0, 0, -d / 2); return e; }
    function star(r) { var s = new THREE.Shape(); for (var i = 0; i < 10; i++) { var a = i * .6283 + 1.5708, q = i % 2 ? r * .45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return s; }
    var glassTex = SJ.canvas(256, 256, function (c, s) { var q = c.createRadialGradient(100, 90, 6, 128, 128, 128); q.addColorStop(0, '#ffffff'); q.addColorStop(.16, tint); q.addColorStop(.6, '#6a2350'); q.addColorStop(1, '#1d0a2a'); c.fillStyle = q; c.fillRect(0, 0, s, s); for (var i = 0; i < 90; i++) { c.fillStyle = 'rgba(255,255,255,' + (.3 + rnd() * .7) + ')'; c.beginPath(); c.arc(rnd() * s, rnd() * s, rnd() * 2.2, 0, 7); c.fill(); } });
    if (kind === 'camera') {
      add(slab(rr(3, 1.75, .3), .75, .07), leather); add(slab(rr(3.02, .34, .12), .8, .06), brass, 0, .82); add(slab(rr(1, .36, .12), .6, .05), brass, 0, 1.14);
      add(new THREE.CylinderGeometry(.2, .2, .22, 24), brass, -1.1, 1.14); add(new THREE.CylinderGeometry(.14, .14, .16, 20), leather, 1.12, 1.12);
      var t = add(new THREE.CylinderGeometry(.8, .86, .55, 48, 1, true), brass, 0, -.08, .62); t.rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(.8, .1, 16, 56), brass, 0, -.08, .9); add(new THREE.TorusGeometry(.58, .06, 12, 48), brass, 0, -.08, .9);
      add(new THREE.CircleGeometry(.77, 48), MC(gold, 0x4a3040), 0, -.08, .82); var l = add(new THREE.SphereGeometry(.55, 36, 24), new THREE.MeshBasicMaterial({ map: glassTex }), 0, -.08, .72); l.scale.z = .5; l.rotation.y = -Math.PI / 2; l.scale.set(.5, 1, 1);
      add(new THREE.CircleGeometry(.16, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }), 1.1, .42, .47); add(new THREE.TorusGeometry(.18, .04, 10, 28), brass, 1.1, .42, .47);
    } else if (kind === 'rocket') {
      leather = MC(SJ.matcap('#4a0a1c', '#d8405a', '#ffb0a8', 'rgba(255,245,235,1)', tint)); var rk = new THREE.Group(), ad = function (geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); rk.add(m); return m; };
      var turn = function (pts, mat) { return ad(new THREE.LatheGeometry(pts.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 44), mat); };
      var hull = []; for (var i = 0; i <= 22; i++) { var u = i / 22; hull.push([.38 + .4 * Math.sin(Math.PI * (.12 + u * .72)), -1.05 + u * 1.75]); } turn(hull, cream);
      var nose = [], top = hull[22][0]; for (i = 0; i <= 14; i++) { u = i / 14; nose.push([top * Math.cos(u * 1.5708) * (1 - u * .12) + .001, .7 + Math.pow(u, .92) * 1.02]); } turn(nose, leather);
      ad(new THREE.TorusGeometry(top + .005, .06, 12, 48), brass, 0, .7, 0).rotation.x = Math.PI / 2; ad(new THREE.TorusGeometry(hull[2][0] + .02, .06, 12, 48), brass, 0, -.89, 0).rotation.x = Math.PI / 2; ad(new THREE.SphereGeometry(.075, 16, 12), brass, 0, 1.75, 0);
      var pz = hull[15][0]; ad(new THREE.TorusGeometry(.31, .085, 14, 44), brass, 0, .12, pz - .04); var gl2 = ad(new THREE.SphereGeometry(.29, 32, 24), new THREE.MeshBasicMaterial({ map: glassTex }), 0, .12, pz - .05); gl2.rotation.y = -Math.PI / 2; gl2.scale.set(.45, 1, 1);
      for (i = 0; i < 8; i++) ad(new THREE.SphereGeometry(.035, 10, 8), brass, Math.sin(i * .785) * .4, .12 + Math.cos(i * .785) * .4, pz - .03 - Math.abs(Math.sin(i * .785)) * .07);
      var fin = new THREE.Shape(); fin.moveTo(.42, -.15); fin.bezierCurveTo(1.02, -.42, 1.22, -.9, 1.16, -1.52); fin.bezierCurveTo(.98, -1.22, .74, -1.08, .42, -1.02); fin.lineTo(.42, -.15);
      for (i = 0; i < 3; i++) { var fm3 = ad(slab(fin, .09, .045), leather); fm3.rotation.y = i * 2.094 + (i === 0 ? 0 : 0) - .0 + Math.PI * (i === 0 ? 0 : 0); if (i === 1) fm3.rotation.y = Math.PI; if (i === 2) fm3.rotation.y = -Math.PI / 2; }
      turn([[.24, -1.05], [.3, -1.2], [.42, -1.42], [.36, -1.42], [.2, -1.15]], brass);
      var fl3 = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: T }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float uTime;' + SJ.noise + 'void main(){ vec2 p=vec2((vU.x-.5)*2.,1.-vU.y); float n=fbm(vec3(p.x*2.5,p.y*2.6-uTime*3.2,uTime*.6)); p.x+=(n-.47)*.9*p.y; float w=.36*pow(max(0.,1.-p.y),.7); float f=smoothstep(w+.08,w*.2,abs(p.x))*smoothstep(1.,.3,p.y+n*.4); vec3 c=mix(vec3(1.,.25,.12),vec3(1.,.75,.28),f); c=mix(c,vec3(1.),smoothstep(.75,1.,f*(1.25-p.y))); gl_FragColor=vec4(c*f*1.3,1.); }' })); fl3.position.y = -2.3; rk.add(fl3);
      rk.rotation.z = -.62; rk.position.set(-.12, -.05, 0); rk.scale.setScalar(1.1); g.add(rk);
    } else if (kind === 'book') {
      var text = SJ.canvas(256, 320, function (c) { c.fillStyle = '#fff3d6'; c.fillRect(0, 0, 256, 320); c.strokeStyle = 'rgba(70,35,30,.8)'; c.lineWidth = 5; c.lineCap = 'round'; for (var i = 0; i < 11; i++) { c.beginPath(); for (var x = 34; x < (i % 4 === 3 ? 150 : 222); x += 5) c.lineTo(x, 44 + i * 23 + Math.sin(x * .55 + i * 9) * 2.6 * Math.sin(x * .13 + i)); c.stroke(); } });
      [-1, 1].forEach(function (s) {
        var f = function (dz) { return function (x) { return .34 * Math.sin(Math.min(1, x / 1.7) * 2.5) + dz; }; }, pg = new THREE.PlaneGeometry(1.62, 2.1, 16, 1), a = pg.attributes.position; for (var i = 0; i < a.count; i++) { var x = a.getX(i) + .81; a.setZ(i, f(.12)(x)); a.setX(i, s * x); } if (s < 0) { var id = pg.index.array; for (i = 0; i < id.length; i += 3) { var q = id[i]; id[i] = id[i + 1]; id[i + 1] = q; } var uv = pg.attributes.uv; for (i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } pg.computeVertexNormals(); add(pg, MC(SJ.matcap('#a88a68', '#f2e0bc', '#ffffff', 'rgba(255,255,255,.6)', tint), 0xffffff, text));
        for (var k = 0; k < 3; k++) { var u = pg.clone(); u.scale(1 + .012 * k, 1.012 + .01 * k, 1); u.translate(0, -.015 * k, -.045 * (k + 1)); add(u, cream); }
        var cv = add(slab(rr(1.78, 2.34, .1), .06, .03), leather, s * .9, 0, -.12); cv.rotation.y = s * -.1; [-1, 1].forEach(function (yy) { add(slab(rr(.26, .26, .05), .1, .03), brass, s * 1.66, yy * 1.05, .02); });
      });
      // the quill
      var q = new THREE.Group(), fs = new THREE.Shape(); fs.moveTo(0, -.2); fs.bezierCurveTo(-.34, .3, -.42, 1.3, .06, 2.1); fs.bezierCurveTo(.5, 1.5, .36, .5, 0, -.2); var fg = new THREE.ShapeGeometry(fs, 20), fa = fg.attributes.position; for (i = 0; i < fa.count; i++) fa.setZ(i, -Math.abs(fa.getX(i)) * .3 + Math.pow(fa.getY(i), 2) * .05); fg.computeVertexNormals();
      var fm = MC(SJ.matcap('#5b2a6a', tint, '#ffffff', 'rgba(255,255,255,.9)', '#ffffff')); fm.side = THREE.DoubleSide; q.add(new THREE.Mesh(fg, fm)); var qs = new THREE.Mesh(new THREE.CylinderGeometry(.018, .045, 3, 10), cream); qs.position.set(0, .55, .03); q.add(qs); var nib = new THREE.Mesh(new THREE.ConeGeometry(.06, .3, 12), brass); nib.rotation.x = Math.PI; nib.position.y = -1.05; q.add(nib); q.position.set(.75, .62, .95); q.rotation.set(.35, .1, -.52); g.add(q);
      g.children.forEach(function (c) { c.position.y -= .1; }); var tilt = new THREE.Group(); while (g.children.length) tilt.add(g.children[0]); tilt.rotation.x = -.38; g.add(tilt);
    } else if (kind === 'shirt') {
      var ts = new THREE.Shape(); ts.moveTo(-.82, -1.45); ts.lineTo(.82, -1.45); ts.quadraticCurveTo(.76, -.4, .84, .42); ts.lineTo(1.3, .12); ts.quadraticCurveTo(1.6, .42, 1.78, .8); ts.quadraticCurveTo(1.2, 1.3, .62, 1.42); ts.quadraticCurveTo(0, .86, -.62, 1.42); ts.quadraticCurveTo(-1.2, 1.3, -1.78, .8); ts.quadraticCurveTo(-1.6, .42, -1.3, .12); ts.lineTo(-.84, .42); ts.quadraticCurveTo(-.76, -.4, -.82, -1.45);
      add(slab(ts, .16, .13), MC(SJ.matcap('#14205a', '#3f78dc', '#b4e2ff', 'rgba(255,255,255,.7)', tint)));
      var col = new THREE.CatmullRomCurve3([new V3(-.6, 1.42, .16), new V3(-.32, 1.14, .24), new V3(0, 1.04, .27), new V3(.32, 1.14, .24), new V3(.6, 1.42, .16)]); add(new THREE.TubeGeometry(col, 30, .06, 8), brass);
      add(slab(star(.42), .06, .03), brass, 0, 0, .27); var ring = add(new THREE.TorusGeometry(.66, .045, 10, 56), brass, 0, 0, .27); ring.scale.y = .3; ring.rotation.z = -.35;
      var hk = new THREE.CatmullRomCurve3([new V3(0, 1.1, 0), new V3(0, 1.62, 0), new V3(.2, 1.8, 0), new V3(.1, 2.04, 0), new V3(-.16, 1.95, 0)]); add(new THREE.TubeGeometry(hk, 30, .05, 8), brass);
      g.children.forEach(function (c) { c.position.y -= .15; });
    } else if (kind === 'letter') {
      add(slab(rr(3, 2, .1), .1, .05), cream); var fl = new THREE.Shape(); fl.moveTo(-1.48, 0); fl.lineTo(1.48, 0); fl.lineTo(.1, -1.18); fl.quadraticCurveTo(0, -1.26, -.1, -1.18); fl.lineTo(-1.48, 0); var hinge = new THREE.Group(); hinge.position.set(0, .98, .13); g.add(hinge); hinge.add(new THREE.Mesh(slab(fl, .04, .035), MC(SJ.matcap('#6a5040', '#e6cfa8', '#fffaf0', 'rgba(255,255,255,.8)', '#ffffff')))); g.userData.flap = hinge;
      [-1, 1].forEach(function (s) { var c = new THREE.LineCurve3(new V3(s * 1.46, -.95, .1), new V3(s * .28, .02, .1)); add(new THREE.TubeGeometry(c, 2, .022, 6), MC(gold, 0xc09070)); });
      var wax = MC(SJ.matcap('#4a0616', '#d22a4a', '#ff9aa6', 'rgba(255,255,255,1)', '#ff6a7a')), wg2 = new THREE.CylinderGeometry(.44, .5, .16, 40), wp = wg2.attributes.position; for (var w = 0; w < wp.count; w++) { var an = Math.atan2(wp.getZ(w), wp.getX(w)), f2 = 1 + .06 * Math.sin(an * 5 + 1) + .04 * Math.sin(an * 9); wp.setX(w, wp.getX(w) * f2); wp.setZ(w, wp.getZ(w) * f2); } wg2.computeVertexNormals(); var wm = new THREE.Mesh(wg2, wax); wm.position.set(0, -1.08, .14); wm.rotation.x = Math.PI / 2; hinge.add(wm); var ws = new THREE.Mesh(slab(star(.25), .04, .025), wax); ws.position.set(0, -1.08, .25); hinge.add(ws);
    } else {  // Steven keeps his own drawing, with a glow so his outline reads in the dark
      var sp = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 4), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 })), im = new Image();
      im.onload = function () { sp.material.map = SJ.canvas(620, 800, function (c, w, h) { var H = 660, W2 = H * im.width / im.height, x = (w - W2) / 2, y = 70; c.shadowColor = tint; [46, 24, 9, 5, 5, 5].forEach(function (b) { c.shadowBlur = b; c.drawImage(im, x, y, W2, H); }); c.shadowBlur = 0; c.drawImage(im, x, y, W2, H); }); sp.material.opacity = 1; sp.material.needsUpdate = true; };
      im.src = 'steven.png'; g.add(sp);
    }
    return g;
  }

  /* ---------- portals (the originals, with thicker sparks) ---------- */
  var pv = 'uniform float uTime,uScale,uBoost,uPR,uH; attribute float aAngle,aRadius,aSpeed,aOffset,aMix,aSize; varying float vAlpha,vMix; void main(){ float life=fract(aOffset+uTime*.07*aSpeed*uBoost); float r=aRadius*mix(1.,.56,life); float a=aAngle+life*9.+uTime*.3*uBoost; vec3 p=vec3(cos(a)*r,sin(a)*r,-life*.8)*uScale*4.; vAlpha=pow(sin(3.14159*life),.8); vMix=aMix; vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=aSize*uPR*uH*.09/-mv.z; gl_Position=projectionMatrix*mv; }';
  var pf = 'uniform vec3 uC1,uC2; varying float vAlpha,vMix; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; float s=smoothstep(.5,0.,d); gl_FragColor=vec4(mix(uC1,uC2,vMix)*(pow(s,4.)*1.2+.3*s*s)*vAlpha,1.); }';
  var hits = [], portals = P.map(function (p, i) {
    var R = p.size * 4, g = new THREE.Group(); g.position.set(p.pos[0], p.pos[1], portalZ(i)); scene.add(band(g, portalZ(i), 170));
    var gl = halo(p.c1, R * 3, .5); g.add(gl); var ring = SJ.glassFrame(R * .5, gold); ring.handle.visible = false; g.add(ring);
    var ht = SJ.canvas(256, 256, function (c, s) { var r = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, '#2c1038'); r.addColorStop(.55, '#1d0a2a'); r.addColorStop(.86, '#4a1c44'); r.addColorStop(1, p.c1); c.fillStyle = r; c.fillRect(0, 0, s, s); });
    var hole = new THREE.Mesh(new THREE.CircleGeometry(R * .55, 64), new THREE.MeshBasicMaterial({ map: ht })); hole.position.z = -R * .24; g.add(hole);
    var n = Math.round(260 + p.size * 220), geo = new THREE.BufferGeometry(), at = { aAngle: [], aRadius: [], aSpeed: [], aOffset: [], aMix: [], aSize: [] };
    for (var k = 0; k < n; k++) { at.aAngle.push(rnd() * 6.283); at.aRadius.push(.95 + rnd() * .5); at.aSpeed.push(.6 + rnd() * .9); at.aOffset.push(rnd()); at.aMix.push(rnd()); at.aSize.push(.7 + rnd() * rnd() * 3.4); }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); Object.keys(at).forEach(function (q) { geo.setAttribute(q, new THREE.Float32BufferAttribute(at[q], 1)); });
    var mat = new THREE.ShaderMaterial({ vertexShader: pv, fragmentShader: pf, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: T, uScale: { value: p.size }, uBoost: { value: 1 }, uPR: PR, uH: orbs.material.uniforms.uH, uC1: { value: new THREE.Color(p.c1) }, uC2: { value: new THREE.Color(p.c2) } } });
    var pts = new THREE.Points(geo, mat); pts.frustumCulled = false; g.add(pts);
    var icon = relic(p.icon, p.c1); icon.scale.setScalar(R * .178); icon.position.z = .5; g.add(icon);
    var hit = new THREE.Mesh(new THREE.CircleGeometry(R * 1.05, 32), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.index = i; g.add(hit); hits.push(hit);
    return { group: g, mat: mat, icon: icon, base: icon.scale.clone(), glow: gl, hover: 0, def: p };
  });

  /* ---------- ch 2: jellyfish ---------- */
  var jellies = [];
  (function () {
    var bell = loft(22, 40, function (u, v) { var a = u * 1.95, r = Math.sin(Math.min(a, 1.62)) * (1 + .05 * Math.cos(v * 8) * u * u); if (a > 1.62) r *= 1 - (a - 1.62) * .42; return [Math.cos(v) * r, Math.cos(a) * .82, Math.sin(v) * r]; }); bell.computeVertexNormals();
    var lp = [], lt = [], i, k; for (i = 0; i < 22; i++) { var a = i / 22 * 6.283, L = 2.6 + rnd() * 2.8; for (k = 0; k < 24; k++) [k, k + 1].forEach(function (q) { lp.push(Math.cos(a) * .9, -.22 - q / 24 * L, Math.sin(a) * .9); lt.push(q / 24, a); }); }
    var tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); tg.setAttribute('aT', new THREE.Float32BufferAttribute(lt, 2));
    var arms = []; for (i = 0; i < 5; i++) { var g = new THREE.PlaneGeometry(.42, 3.2, 3, 26); g.translate(0, -1.6, 0); var ap = g.attributes.position; for (k = 0; k < ap.count; k++) { var y = ap.getY(k), w = 1 + y * .24; ap.setX(k, ap.getX(k) * w); ap.setZ(k, Math.sin(y * 7 + i + ap.getX(k) * 9) * .11); } g.rotateY(i * 1.256); g.translate(Math.cos(i * 1.256) * .2, .05, Math.sin(i * 1.256) * .2); arms.push(g); } var ag = merge(arms);
    [[9.6, 6, -6, 1.5, '#ff9ae0']].forEach(function (d, n) {
      var U = { uTime: T, uC: { value: new THREE.Color(d[4]) }, uPh: { value: n * 1.7 } }, G = new THREE.Group();
      var PUL = 'uniform float uTime,uPh; float pul(){ return pow(.5+.5*sin(uTime*1.5+uPh),2.); }\n';
      var bm = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: PUL + 'varying vec3 vN,vV,vP; void main(){ vec3 p=position; float q=pul(); float low=smoothstep(.7,-.3,p.y); p.xz*=1.+(.16-q*.34)*low; p.y+=q*.14; vP=position; vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(p,1.); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
        fragmentShader: 'varying vec3 vN,vV,vP; uniform vec3 uC; uniform float uTime,uPh; void main(){ float f=pow(1.-abs(dot(normalize(vN),vV)),1.8); float a=atan(vP.z,vP.x); float rib=pow(.5+.5*cos(a*16.),14.)*smoothstep(.85,.1,vP.y); float core=smoothstep(.55,0.,length(vP-vec3(0.,.42,0.))); float rim=smoothstep(-.08,-.24,vP.y); vec3 c=uC*(f*.75+.07+rib*.2+rim*.35)+mix(uC,vec3(1.),.5)*core*.28; gl_FragColor=vec4(c,1.); }' });
      G.add(new THREE.Mesh(bell, bm));
      var WAVE = 'float q=pul(); vec3 p=position; float t=-p.y*.34; p.x+=sin(uTime*1.2+uPh-t*4.5+p.z*2.)*.34*t; p.z+=cos(uTime*.95+uPh-t*3.8+p.x*2.)*.34*t; p.xz*=1.+(.16-q*.34)*(1.-min(t,1.)); p.y+=q*.14*(1.-t*.4);';
      G.add(new THREE.LineSegments(tg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: PUL + 'attribute vec2 aT; varying float vT; void main(){ ' + WAVE + ' vT=aT.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }', fragmentShader: 'varying float vT; uniform vec3 uC; uniform float uTime,uPh; void main(){ float b=smoothstep(.93,1.,sin(vT*9.-uTime*1.7+uPh)); gl_FragColor=vec4(mix(uC,vec3(1.),b*.6)*(1.-vT)*(.5+b),1.); }' })));
      G.add(new THREE.Mesh(ag, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: PUL + 'varying float vT; varying vec3 vN,vV; void main(){ ' + WAVE + ' vT=-position.y/3.2; vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(p,1.); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float vT; varying vec3 vN,vV; uniform vec3 uC; void main(){ float f=pow(1.-abs(dot(normalize(vN),vV)),1.4); gl_FragColor=vec4(uC*(f*.42+.05)*(1.-vT),1.); }' })));
      G.add(halo(d[4], 5.4, .26)); G.scale.setScalar(d[3]); G.userData = { x: d[0], y: d[1], z: portalZ(0) + d[2], n: n }; G.position.set(d[0], d[1], G.userData.z); G.rotation.z = (n % 2 ? -1 : 1) * .22; scene.add(band(G, G.userData.z, 70)); jellies.push(G);
    });
  })();

  /* ---------- ch 3: the whale ---------- */
  var whale = new THREE.Group();
  (function () {
    var prof = function (u) { return Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, .5) * .86 + .02)), .72) * (1 - .62 * u * u) + .055; };
    var body = loft(90, 44, function (u, v) { var r = 2.15 * prof(u), y = Math.sin(v), z = Math.cos(v), x = 8.6 - u * 17.2, ry = r * (y < 0 ? .98 + .16 * Math.sin(Math.min(1, u * 2.2) * Math.PI) : .86), cy = .25 - Math.pow(u, 2) * .1 + (u < .2 ? (.2 - u) * -1.1 : 0); return [x, y * ry * (u > .8 ? 1 : 1) + cy, z * r * (u > .75 ? 1 - (u - .75) * 1.6 : 1)]; });
    var dorsal = loft(10, 16, function (u, v) { var c = .85 * (1 - u) + .05; return [-3.1 - u * .85 + Math.cos(v) * c, 1.15 + u * .75, Math.sin(v) * .13 * (1 - u)]; });
    function blade(L, chord, sweep, thick, bend) { return function (u, v) { var c = chord * Math.pow(Math.sin(Math.PI * (.2 + .8 * u)), .7) * (1 - .35 * u); return [-sweep * u * u - u * sweep * .5 + Math.cos(v) * c * (1 + .06 * Math.sin(u * 40)), Math.sin(v) * thick * (1 - u * .8) + bend * u * u, u * L]; }; }
    function fin(side) { var g = loft(34, 16, blade(5, .62, 2.2, .16, -1.1)); g.scale(1, 1, side); g.translate(4.3, -.75, side * 1.45); return { g: g, k: side * 1 }; }
    function fluke(side) { var g = loft(26, 16, function (u, v) { var c = .95 * (1 - Math.pow(u, 1.7)) + .06; return [-8.35 - Math.pow(u, 1.5) * 1.55 + Math.cos(v) * c * .8, .12 + Math.sin(v) * .13 * (1 - u) + u * .12, side * u * 3.1]; }); return { g: g, k: 0 }; }
    var g = merge([body, dorsal, fin(1), fin(-1), fluke(1), fluke(-1)], true);
    var mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: T },
      vertexShader: 'attribute float aK; uniform float uTime; varying vec3 vP,vN,vV; void main(){ vec3 p=position; vP=position; float t=(8.6-p.x)/17.2; float am=.08+1.5*t*t; p.y+=sin(uTime*1.05-t*2.9)*am; if(abs(aK)>.5){ float s=max(0.,abs(p.z)-1.4); p.y+=sin(uTime*1.05+.6)*s*.22; } vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(p,1.); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec3 vP,vN,vV; uniform float uTime;' + SJ.noise + [
        'float dots(vec3 p,float s,float th){ p*=s; vec3 i=floor(p); float h=hash(i); vec3 o=vec3(hash(i+3.1),hash(i+5.7),hash(i+9.2))*.5+.25; float d=length(fract(p)-o); return step(th,h)*(smoothstep(.17,.02,d)+.3*smoothstep(.36,0.,d))*(.45+.55*sin(uTime*1.6+h*80.)); }',
        'void main(){ vec3 n=normalize(vN); if(dot(n,vV)<0.) n=-n; float fr=pow(1.-max(dot(n,vV),0.),2.6); float belly=smoothstep(.25,-1.1,vP.y)*step(-6.,vP.x);',
        ' float mott=fbm(vP*1.3); vec3 c=mix(vec3(.03,.07,.24),vec3(.06,.2,.44),mott)*(.75+.6*max(n.y,0.)); c=mix(c,vec3(.2,.42,.62),belly*.75);',
        ' float gr=smoothstep(.72,1.,sin(vP.z*13.))*belly*smoothstep(.8,3.2,vP.x); c+=vec3(.3,.95,.85)*gr*.35;',
        ' c+=vec3(.35,.8,1.)*fr*.6+vec3(.9,.35,.55)*pow(max(-n.y,0.),2.)*.16; float side=smoothstep(1.25,.1,abs(vP.y-.35-.25*sin(vP.x*.7)));',
        ' c+=vec3(.4,1.,.9)*(dots(vP,2.1,.45)*side*1.25+dots(vP+4.,4.3,.6)*.8); c+=vec3(1.,.6,.85)*dots(vP+9.,1.35,.76)*.95;',
        ' float ey=length(vP-vec3(5.9,-.32,sign(vP.z)*1.62)); c=mix(c,vec3(0.),smoothstep(.17,.13,ey)); c+=vec3(1.)*smoothstep(.05,.02,length(vP-vec3(5.96,-.25,sign(vP.z)*1.7)));',
        ' gl_FragColor=vec4(c,1.); }'].join('\n') });
    var m = new THREE.Mesh(g, mat); m.frustumCulled = false; whale.add(m); var h = halo('#4ab8ff', 30, .12); h.position.z = -3; h.scale.y = 14; whale.add(h);
    scene.add(band(whale, portalZ(1) - 14, 80));
  })();

  /* ---------- ch 4: a dinosaur drawn in stars ---------- */
  var dino = new THREE.Group();
  (function () {
    // a long-necked sauropod, nose to tail and back along the belly
    var S = [[8.6, 6.1], [7.7, 6.75], [6.7, 6.5], [5.9, 5.1], [5, 3.2], [3.9, 1.75], [2.1, 1.75], [0, 1.95], [-2, 1.5], [-3.9, .5], [-6, -.45], [-8.4, -.85], [-10.8, -.5], [-8.2, -1.3], [-5.6, -1.35], [-3.5, -.95], [-3.5, -2.7], [-3.8, -4.4], [-2.6, -4.4], [-2.3, -2.6], [-1.4, -1.1], [1, -1.2], [2.2, -1], [2.3, -2.7], [2.1, -4.4], [3.3, -4.4], [3.5, -2.5], [4, -.6], [5, .9], [6.2, 3], [7, 4.9], [7.7, 5.6]];
    var lp = [], sp = [], sz = [], i; for (i = 0; i < S.length; i++) { var a = S[i], b = S[(i + 1) % S.length]; lp.push(a[0], a[1], 0, b[0], b[1], 0); sp.push(a[0], a[1], 0); sz.push(i % 3 ? 1.1 : 1.9); for (var k = 1; k < 9; k++) { var t = k / 9; sp.push(a[0] + (b[0] - a[0]) * t + (rnd() - .5) * .12, a[1] + (b[1] - a[1]) * t + (rnd() - .5) * .12, (rnd() - .5) * .4); sz.push(.22 + rnd() * .3); } }
    sp.push(7.75, 6.3, 0); sz.push(1.4);
    // bones, faintly: spine and ribs
    var spine = [[7.4, 6.2], [6.3, 5.6], [5.4, 3.9], [4.4, 2.1], [2.5, 1], [0, 1.15], [-2, .75], [-4, -.1], [-6.4, -.85], [-9.4, -.9]]; for (i = 0; i < spine.length - 1; i++) for (k = 0; k < 12; k++) { t = k / 12; sp.push(spine[i][0] + (spine[i + 1][0] - spine[i][0]) * t, spine[i][1] + (spine[i + 1][1] - spine[i][1]) * t, 0); sz.push(.26); }
    for (i = 0; i < 8; i++) for (k = 0; k < 9; k++) { t = k / 9; sp.push(3 - i * .75 - Math.sin(t * 3.1) * .3, 1 - t * 1.75, 0); sz.push(.17); }
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); dino.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffe0a8, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending })));
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('aS', new THREE.Float32BufferAttribute(sz, 1));
    dino.add(new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: T, uPR: PR, uH: orbs.material.uniforms.uH }, vertexShader: 'attribute float aS; uniform float uTime,uPR,uH; varying float vA; void main(){ vA=.65+.35*sin(uTime*2.+position.x*7.+position.y*5.); vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=aS*uH*uPR*.9/-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float vA; void main(){ vec2 q=abs(gl_PointCoord-.5)*2.; float d=length(q); float s=max(0.,1.-d); float cr=max(0.,1.-q.x*14.)*(1.-q.y)+max(0.,1.-q.y*14.)*(1.-q.x); gl_FragColor=vec4((vec3(1.,.75,.4)*s*s*.45+vec3(1.,.96,.86)*smoothstep(.22,.04,d)+vec3(1.,.88,.65)*cr*.55)*vA,1.); }' })));
    dino.position.set(6.8, 2.8, portalZ(2) - 16); dino.scale.setScalar(1.15); scene.add(band(dino, portalZ(2) - 16, 70));
  })();

  /* ---------- ch 5: temple stones and torches ---------- */
  var flames = [];
  (function () {
    var gt = loader.load('glyphs.png'); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.anisotropy = 4;
    var stone = new THREE.ShaderMaterial({ uniforms: litU({ uG: { value: gt } }), vertexShader: 'varying vec3 vW,vN,vP; varying vec2 vU; void main(){ vU=uv; vP=position; vN=normalize(mat3(modelMatrix)*normal); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: 'varying vec3 vW,vN,vP; varying vec2 vU; uniform sampler2D uG; uniform float uTime;' + SJ.noise + LIT + 'void main(){ float n=fbm(vP*1.7), m=fbm(vP*3.7+5.)*1.1; vec3 nn=normalize(vN+(vec3(n,m,noise(vP*5.))-.5)*.55); vec3 alb=mix(vec3(.27,.12,.14),vec3(.62,.36,.27),n)*(.7+.45*m); float moss=smoothstep(.5,.72,fbm(vP*.9+3.))*smoothstep(2.,-6.,vP.y); alb=mix(alb,vec3(.26,.26,.08),moss*.8); float fx=fract(vU.x*4.); vec2 g=vec2(.02+fx*.96,vP.y/4.1+.13); float t=abs(vN.y)>.5?0.:texture2D(uG,vec2(g.x,g.y)).r; float edge=min(fx,1.-fx); t*=smoothstep(.02,.05,edge); vec3 c=lit(alb,nn,vW)*1.25; c+=vec3(1.,.62,.2)*t*(.95+.35*sin(uTime*1.4+vP.y*.8)); gl_FragColor=vec4(c,smoothstep(70.,44.,length(cameraPosition-vW))); gl_FragColor.rgb=hz(gl_FragColor.rgb,vW); }', transparent: true });
    var P5 = portalZ(3);
    [[-.4, -1.2, -3.4, .1], [11.4, -.6, -2.6, -.14], [-13, 0, -17, .3], [17.5, 1, -20, -.3]].forEach(function (d, i) {
      var g = new THREE.CylinderGeometry(.72, 1.02, 13, 4, 14); g.rotateY(Math.PI / 4); var p = g.attributes.position; for (var k = 0; k < p.count; k++) { p.setX(k, p.getX(k) * 1.35); p.setZ(k, p.getZ(k) * 1.1); }
      var cap = new THREE.ConeGeometry(.74, 1.1, 4); cap.rotateY(Math.PI / 4); cap.scale(1.35, 1, 1.1); cap.translate(0, 7.05, 0);
      var o = new THREE.Group(); o.add(new THREE.Mesh(g, stone)); o.add(new THREE.Mesh(cap, stone)); o.position.set(d[0], d[1], P5 + d[2]); o.rotation.y = d[3]; o.rotation.z = (i % 2 ? -1 : 1) * .035; scene.add(band(o, P5 + d[2], 75));
    });
    var wood = new THREE.MeshMatcapMaterial({ matcap: SJ.matcap('#170a08', '#5c3018', '#c07a40', 'rgba(255,220,170,.7)', '#ff9040') }), wrap = new THREE.MeshMatcapMaterial({ matcap: SJ.matcap('#120806', '#4a3426', '#ffb060', 'rgba(255,230,170,.9)', '#ff7a20') });
    var fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: T, uPh: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); m.xy+=position.xy*1.; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec2 vU; uniform float uTime,uPh;' + SJ.noise + 'void main(){ vec2 p=vec2((vU.x-.5)*2.,vU.y); float n=fbm(vec3(p.x*2.2+uPh,p.y*2.6-uTime*1.9,uTime*.5+uPh)); p.x+=(n-.47)*1.5*p.y; float w=.36*pow(max(0.,1.-p.y),.8)*smoothstep(-.02,.16,p.y); float f=smoothstep(w+.1,w*.25,abs(p.x))*smoothstep(1.,.35,p.y+n*.45); vec3 c=mix(vec3(1.,.22,.03),vec3(1.,.72,.2),f); c=mix(c,vec3(1.,.96,.75),smoothstep(.72,1.,f*(1.25-p.y))); gl_FragColor=vec4(c*f*1.25,1.); }' });
    [[1.7, 1.2, 1.4, -.24], [10.4, 2.4, 1.2, .26]].forEach(function (d, i) {
      var g = new THREE.Group(), h = new THREE.Mesh(new THREE.CylinderGeometry(.17, .1, 3.6, 12, 8), wood); h.position.y = -1.8; var hp = h.geometry.attributes.position; for (var k = 0; k < hp.count; k++) hp.setX(k, hp.getX(k) + Math.sin(hp.getY(k) * 2.2 + i) * .035); h.geometry.computeVertexNormals(); g.add(h);
      for (k = 0; k < 6; k++) { var t = new THREE.Mesh(new THREE.TorusGeometry(.25 + Math.sin(k * .6) * .05, .085, 8, 20), wrap); t.rotation.x = Math.PI / 2 + (k % 2 ? .14 : -.14); t.position.y = -.42 + k * .12; g.add(t); }
      var f = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2), fm.clone()); f.material.uniforms = { uTime: T, uPh: { value: i * 7 } }; f.geometry.translate(0, 1.25, 0); f.position.y = .1; f.frustumCulled = false; f.renderOrder = 5; g.add(f); var hl = halo('#ff8a2e', 8, .5); hl.position.y = .9; g.add(hl); flames.push(hl);
      g.position.set(d[0], d[1], P5 + d[2]); g.rotation.z = d[3]; g.userData.side = i; scene.add(band(g, P5 + d[2]));
    });
  })();

  /* ---------- ch 6: a lost treasure in orbit ---------- */
  var hoard = [];
  (function () {
    var cols = ['#ff4f86', '#3df0c0', '#ffc14a', '#b08bff', '#4ac0ff', '#8cff7a'], P6 = P[4];
    for (var i = 0; i < (small ? 14 : 24); i++) { var o = i % 4 === 0 ? gem(0, cols[i / 4 % 6 | 0], .8 + rnd() * .5) : i % 4 === 1 ? coin(.42 + rnd() * .34) : i % 4 === 2 ? gem(1 + (i % 8 > 4 ? 1 : 0), cols[(i + 1) % 6], .6 + rnd() * .5) : coin(.36 + rnd() * .3); if (i === 7) o = ammonite(.75); if (i === 15) o = key(.7); scene.add(band(o, portalZ(4), 70)); hoard.push({ o: o, a: i / 24 * 6.283 * (small ? 24 / 14 : 1), r: 5.6 + (i % 3) * 1.15 + rnd() * .5, t: rnd() * 6, cx: P6.pos[0], cy: P6.pos[1], z: portalZ(4) }); }
  })();

  /* ---------- the black hole behind the last portal ---------- */
  var bh = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: T },
    vertexShader: 'varying vec2 vU; void main(){ vU=(uv-.5)*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vU; uniform float uTime;' + SJ.noise + [
      'vec3 hot(float t){ return mix(vec3(.75,.16,.05),mix(vec3(1.,.55,.18),vec3(1.,.93,.78),smoothstep(.5,1.,t)),smoothstep(0.,.5,t)); }',
      'void main(){ vec2 p=vU; float c=cos(-.38),s=sin(-.38); p=mat2(c,-s,s,c)*p; float r=length(p); float rs=.17; float a=0.; vec3 col=vec3(0.);',
      ' float shadow=smoothstep(rs*1.02,rs*.96,r);',
      // lensed far side of the disk: a bright halo hugging the shadow
      ' float ang=atan(p.y,p.x); float sw=fbm(vec3(cos(ang)*3.,sin(ang)*3.,r*16.-uTime*.35)); float h=smoothstep(rs*1.0,rs*1.1,r)*smoothstep(rs*2.2,rs*1.15,r); float dop=1.-.62*p.x/max(r,.001); float b=h*(.45+.8*sw)*dop; col+=hot(b)*b; a=max(a,b);',
      ' float ring=smoothstep(.012,0.,abs(r-rs*1.05)); col+=vec3(1.,.9,.72)*ring*dop*.9; a=max(a,ring);',
      // near side of the disk crosses in front
      ' vec2 q=vec2(p.x,p.y*7.5); float d=length(q); float da=atan(q.y,q.x); float st=fbm(vec3(cos(da+uTime*.12+3./d)*2.5,sin(da+uTime*.12+3./d)*2.5,d*13.)); float disk=smoothstep(rs*1.35,rs*1.9,d)*smoothstep(.86,.28,d); float front=p.y<0.?1.:smoothstep(rs*.9,rs*1.2,r); float k=disk*(.3+1.1*st)*(1.-.62*p.x/max(d,.001))*front; col=mix(col*(1.-shadow),hot(k)*k*1.1,clamp(k,0.,1.)*.85)+hot(k)*k*.25; a=max(max(a,shadow),clamp(k,0.,1.));',
      ' col+=vec3(1.,.42,.16)*.1*smoothstep(.9,.1,r)*(1.-shadow); a=max(a,.16*smoothstep(.95,.1,r)); gl_FragColor=vec4(col,a); }'].join('\n') }));
  bh.position.set(17, 13, portalZ(5) - 34); bh.renderOrder = -1; scene.add(band(bh, portalZ(5) - 34, 125));

  /* ---------- Gunther the cosmic panther: asleep on a branch, then the run to the letter ---------- */
  var gt2 = loader.load('nebula.jpg'); gt2.wrapS = gt2.wrapT = THREE.MirroredRepeatWrapping;
  var gun = SJ.Gunther(gt2, T); scene.add(gun.g);
  var perch = new THREE.Group(); scene.add(band(perch, BIO, 110));
  (function () {
    var bm = barkMat.clone(); bm.uniforms = barkMat.uniforms; bm.fragmentShader = bm.fragmentShader.replace('lit(alb,n,vW)*1.35', 'lit(alb*vec3(1.15,.85,.7),n,vW)*1.1'); bm.vertexShader = 'varying vec3 vW,vN,vP; varying vec2 vU; void main(){ vU=uv; vP=position; vW=(modelMatrix*vec4(position,1.)).xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }';
    function limb(pts, r0, r1, n) { var c = new THREE.CatmullRomCurve3(pts.map(function (q) { return new V3(q[0], q[1], q[2]); })), geo = new THREE.TubeGeometry(c, n, 1, 10), a = geo.attributes.position, N = geo.attributes.normal; for (var i = 0; i < a.count; i++) { var u = geo.attributes.uv.getX(i), r = r0 + (r1 - r0) * u, q = c.getPointAt(Math.min(1, u)); r *= 1 + .12 * Math.sin(u * 23) + .07 * Math.sin(u * 51 + 1); a.setXYZ(i, q.x + N.getX(i) * r, q.y + N.getY(i) * r, q.z + N.getZ(i) * r); } var m = new THREE.Mesh(geo, bm); m.frustumCulled = false; perch.add(m); return c; }
    var main = limb([[-5.4, -1.35, -.3], [-3.4, -.86, -.1], [-1.4, -.7, -.05], [.6, -.72, -.05], [2.2, -.62, -.05], [3.5, -.25, 0], [4.6, .1, .1]], .36, .07, 90);
    var tw = [limb([[2, -.64, 0], [2.7, -.95, .2], [3.4, -1.05, .3], [4, -1.35, .35]], .11, .03, 24), limb([[-2.6, -.75, 0], [-2.9, -.1, -.3], [-3.3, .5, -.5], [-3.2, 1.1, -.6]], .13, .04, 24), limb([[3.2, -.35, 0], [3.6, .3, -.1], [3.7, .8, -.2]], .07, .025, 18)];
    var wind = []; for (var k = 0; k <= 60; k++) { var u = .04 + k / 60 * .74, q = main.getPointAt(u), an = k * .62; wind.push([q.x, q.y + Math.sin(an) * .36, q.z + Math.cos(an) * .36]); } limb(wind, .055, .04, 260);
    [[-3.9, -1.2, 2.2], [-2.1, -.85, 1.3], [2.5, -.8, 1.7]].forEach(function (h) { limb([[h[0], h[1], .1], [h[0] + .12, h[1] - h[2] * .4, .22], [h[0] - .08, h[1] - h[2] * .75, .2], [h[0] + .1, h[1] - h[2], .25]], .045, .02, 24); for (var i = 0; i < 6; i++) lf.push([h[0] + (rnd() - .5) * .25, h[1] - h[2] * (i + .6) / 6, .25, rnd() * 6.3, .34 + rnd() * .2]); });
    tw.forEach(function (c) { for (var i = 0; i < 7; i++) { var q = c.getPointAt(.35 + rnd() * .65); lf.push([q.x, q.y, q.z, rnd() * 6.3, .4 + rnd() * .35]); } });
    for (k = 0; k < 16; k++) { u = k < 8 ? rnd() * .2 : .72 + rnd() * .28; q = main.getPointAt(u); lf.push([q.x, q.y - .1, q.z + .2, rnd() * 6.3, .42 + rnd() * .35]); }
    var lm = leaves.material.clone(); lm.uniforms = leaves.material.uniforms; lm.vertexShader = leaves.material.vertexShader.replace('w.x+=o.x*(uSq-1.);', 'w=modelMatrix*w;').replace('vN=normalize(mat3(instanceMatrix)*normal)', 'vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal)');
    var L = new THREE.InstancedMesh(lg, lm, lf.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); lf.forEach(function (d, i) { Q.setFromEuler(new THREE.Euler(.35 + rnd() * .4, (rnd() - .5) * .8, Math.PI + (d[3] - 3.14) * .5)); M.compose(new V3(d[0], d[1], d[2]), Q, new V3(d[4], d[4] * 1.1, d[4])); L.setMatrixAt(i, M); L.setColorAt(i, i % 9 === 4 ? BLUSH[(i / 9 | 0) * 2 % 5] : PLAIN); }); L.frustumCulled = false; perch.add(L);
    [[-3.3, 1.15, -.5, '#ff7a8a'], [4.6, .15, .2, '#7cffb2'], [2.6, -2.5, .3, '#ffc56b']].forEach(function (f) { var h = halo(f[3], .9, .55); h.position.set(f[0], f[1], f[2]); perch.add(h); });
  })();
  // the run: he is already part-way across the sky when you turn to the letter, comes round and down to it, and is there in RUNT seconds at the pace of a real gallop
  var RUNT = 2.9, RUN = [[13, 12.5, -27], [2, 10.5, -19.5], [-8.5, 6.6, -10], [-11.6, 2, -1.6], [-8.6, -.1, 1.9], [-4.75, -.2, 1.3]], RUNP = [[8, 13, -27], [2.5, 11.5, -20], [-3.4, 8, -11], [-6.4, 3, -2.6], [-5.6, .2, 1.8], [-3.45, 0, 1.3]];
  var track3 = function (R) { return new THREE.CatmullRomCurve3(R.map(function (q) { return new V3(q[0], q[1], q[2]); })); }, runW = track3(RUN), runT = track3(RUNP);
  function along(r) { var k = .55, m = 2 * k / (1 + k); if (r < k) return r / k * m; r = (r - k) / (1 - k); return m + (1 - m) * (1 - (1 - r) * (1 - r)); }  // a steady run, then slowing smoothly to a stop
  var act = { run: 0, ph: 0, press: 0 }, dA = new V3(), dB = new V3();
  function gunther(q, time, dt) {
    var ic = portals[portals.length - 1].icon, press = 0, open = 0;
    if (q < 2.4) {  // napping
      gun.g.visible = perch.visible && q < 2; act.run = 0; if (!gun.g.visible) return;
      var bs = perch.scale.x; gun.pose('branch', 0, time); gun.g.scale.setScalar(bs); gun.g.rotation.set(0, 0, 0); gun.g.position.set(perch.position.x - .1 * bs, perch.position.y + .1 * bs, perch.position.z + .05); gun.fade.value = 1 - sm(46, 72, camera.position.z - BIO); gun.sync(camera); return;
    }
    var go = q > 6.42 ? 1 : 0; if (dt > 0) { act.run = q < 6.3 ? 0 : go ? Math.min(1, act.run + dt / RUNT) : act.run; } else { act.run = sm(6.42, 6.97, q); act.ph = time; }
    var j = sm(7.03, 7.5, q); if (j > 0 && act.run < 1) act.run = Math.min(1, act.run + dt * 1.6);
    gun.fade.value = sm(0, .13, act.run); gun.g.visible = q > 6.35 && act.run > 0 && j < .985; 
    var curve = wide ? runW : runT, e = along(act.run), slow = sm(.6, .95, act.run), S = (wide ? 1.5 : 1.02);
    act.ph += dt * (2.2 - slow * 1.2);
    if (gun.g.visible) {
      curve.getPointAt(e, dA); curve.getTangentAt(Math.min(e, .999), dB); var yaw = Math.atan2(-dB.z, dB.x), end = sm(.85, 1, act.run); yaw *= 1 - end; 
      gun.pose('gallop', act.ph, time); gun.blend('walk', act.ph, time, sm(.66, .84, act.run));
      // at the letter: two head rubs, then a look back at you
      var cy = (time * .19) % 1, rub = Math.pow(Math.max(0, Math.sin(cy * 6.283 * 2)), 1.5) * (cy < .5 ? 1 : 0), look = sm(.56, .64, cy) * (1 - sm(.86, .94, cy)); press = rub * end * (1 - sm(0, .12, j));
      gun.blend('stand', press, time, end); gun.head.y += look * 1.05 * end * (1 - j); gun.head.x += look * .1 * end;
      gun.g.rotation.set(0, yaw, Math.asin(Math.max(-1, Math.min(1, dB.y))) * .55 * (1 - end)); 
      if (j > 0) { gun.blend('leap', 0, time, sm(.02, .3, j)); var k = sm(.05, 1, j); dA.x += (.0 - dA.x) * k; dA.y += (1.15 - dA.y) * k + Math.sin(k * Math.PI) * 2.1; dA.z += (.9 - dA.z) * k; gun.g.rotation.z = Math.cos(k * Math.PI) * .75 * Math.min(1, j * 5); S *= 1 - .93 * sm(.35, 1, k); }
      gun.g.position.set(dA.x, dA.y, dA.z + portalZ(5)); gun.g.scale.setScalar(S); gun.sync(camera);
    }
    open = sm(.12, .4, j) * (1 - sm(.93, 1, j)); ic.userData.flap.rotation.x = -open * 2.7; act.press += (press - act.press) * (dt > 0 ? .25 : 1);
    ic.position.x = act.press * .22; ic.rotation.z += act.press * -.16; portals[portals.length - 1].glow.material.opacity += open * .5;
  }

  /* ---------- glowing spiders ---------- */
  var spiders = [];
  function spider(x, y, z, s, col) {
    var g = new THREE.Group(), U = { uTime: T, uC: { value: new THREE.Color(col) } };
    var skin = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vN,vV,vP; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 vN,vV,vP; uniform vec3 uC; uniform float uTime;' + SJ.noise + 'void main(){ float f=pow(1.-max(dot(normalize(vN),vV),0.),1.7); float v=fbm(vP*7.); float vein=smoothstep(.06,0.,abs(v-.47)); vec3 c=uC*(.1+f*1.05)+mix(uC,vec3(1.),.45)*vein*(.6+.4*sin(uTime*2.+vP.y*5.))*.85+vec3(1.)*pow(max(dot(normalize(vN),normalize(vV+vec3(-.5,.8,0.))),0.),50.)*.5; gl_FragColor=vec4(c,1.); }' });
    var ab = new THREE.Mesh(new THREE.SphereGeometry(.52, 28, 22), skin); ab.scale.set(.9, 1.18, .9); ab.position.y = .5; g.add(ab); var hd = new THREE.Mesh(new THREE.SphereGeometry(.3, 22, 18), skin); hd.position.y = -.22; g.add(hd);
    var em = new THREE.MeshBasicMaterial({ color: 0xffffff }); [[-.1, -.38, .22, .045], [.1, -.38, .22, .045], [-.05, -.46, .16, .03], [.05, -.46, .16, .03]].forEach(function (e) { var m = new THREE.Mesh(new THREE.SphereGeometry(e[3], 10, 8), em); m.position.set(e[0], e[1], e[2]); g.add(m); });
    var legs = []; [-1, 1].forEach(function (sd) { for (var i = 0; i < 4; i++) { var a = [.95, .35, -.3, -.95][i], L = [1.55, 1.25, 1.2, 1.6][i], dx = Math.cos(a) * sd, dy = Math.sin(a); var c = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(dx * L * .42, dy * L * .42 + .1, .42), new V3(dx * L * .8, dy * L * .85, .22), new V3(dx * L * 1.02, dy * L * 1.25, -.28)]); var geo = new THREE.TubeGeometry(c, 22, .042, 7), p = geo.attributes.position; var l = new THREE.Mesh(geo, skin); l.position.set(sd * .16, -.14 + (1.5 - i) * .06, 0); g.add(l); legs.push({ m: l, s: sd, i: i }); } });
    var tl = new THREE.BufferGeometry(); tl.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.1, 0, 0, 34, 0], 3)); g.add(new THREE.Line(tl, new THREE.LineBasicMaterial({ color: 0xdffff4, transparent: true, opacity: .5 }))); g.add(halo(col, 3.6, .42));
    var hit = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.spider = spiders.length; g.add(hit); hits.push(hit);
    g.scale.setScalar(s); g.position.set(x, y, z); scene.add(band(g, z, 60)); spiders.push({ g: g, legs: legs, x: x, y: y, up: 0, goal: 0 });
  }
  spider(-3.4, 2.6, -72, .62, '#7cffb2'); spider(3, 3, -128, .62, '#ffc56b'); spider(4.4, 3.4, portalZ(0) + 13, .62, '#2ff5c8'); spider(-3.2, 3.6, portalZ(3) + 5, .6, '#ff7ac4');

  /* ---------- camera path ---------- */
  var W = [], L = [], wide = true;
  function resize(w, h) {
    camera.aspect = w / h; wide = w / h > 1; camera.userData.fov = w / h < .8 ? 72 : 60; SQ.value = wide ? Math.min(1.15, Math.max(.8, w / h / 1.6)) : .56;
    orbs.material.uniforms.uH.value = h * .9; W.length = L.length = 0;
    var hh = Math.tan(camera.userData.fov * Math.PI / 360) * (wide ? 13 : 17), hw = hh * camera.aspect, ps = wide ? 1.02 : .8; perch.scale.setScalar(ps); perch.position.set(-hw + (wide ? 4.3 : 3.1), hh * (wide ? .655 : .7), BIO);
    bio.position.set(wide ? 4 : 0, wide ? .5 : 3.1, BIO); bio.scale.setScalar(wide ? 1 : .82);
    W.push(new V3(0, 0, 2), new V3(0, 0, BIO + (wide ? 13 : 17))); L.push(new V3(0, 0, -30), new V3(0, 0, BIO));
    portals.forEach(function (pt) {
      var p = pt.group.position, sx = Math.sign(p.x), R = pt.def.size * 4, d = (wide ? 12 : 15) + R * .9;
      W.push(new V3(p.x * .5, p.y * .6 - (wide ? 0 : 1.5), p.z + d)); L.push(wide ? new V3(p.x - sx * R * .9, p.y - (sx ? 0 : R * .55), p.z) : new V3(p.x, p.y - 2.4, p.z));
    });
    var q = portals[P.length - 1].group.position; W.push(new V3(q.x, q.y, q.z - 1.5)); L.push(new V3(q.x, q.y, q.z - 40));
  }
  var sm = function (a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  var a3 = new V3(), b3 = new V3(), cA = new THREE.Color(), cB = new THREE.Color(), lastZ = 2, speed = 0;
  var lampC = ['#ffb878', '#ffb878'].concat(SKIES.slice(1).map(function (k) { return '#' + new THREE.Color(k[1].x, k[1].y, k[1].z).getHexString(); })); lampC.push('#ffe0a8');

  /* q: 0 at the lens, 1 at Josh, 2..7 at the portals, 8 inside the white one */
  function update(q, time, dt, px, py, hovered) {
    T.value = time;
    var i = Math.min(Math.floor(q), W.length - 2), f = q - i, e = i === 0 ? f * (.267 + f * (2.466 - 1.733 * f)) : i === W.length - 2 ? sm(.3, 1, f) : f, pos = i + (i === 0 ? f : e);
    a3.copy(W[i]).lerp(W[i + 1], e); b3.copy(L[i]).lerp(L[i + 1], e);
    var free = 1 - sm(W.length - 2.4, W.length - 1.6, q);
    var sway = i === 0 ? Math.sin(e * 7) * (1 - e) * e * 3 : 0;
    camera.position.set(a3.x + px * .9 * free + sway, a3.y + py * .5 * free + sway * .6, a3.z); if (i === 0) b3.z = Math.min(b3.z, a3.z - 13);
    camera.up.set(0, 1, 0); camera.lookAt(b3); if (i === 0 && !reduce) camera.rotateZ(Math.sin(e * Math.PI) * 1.15 * (1 - e * .4));
    if (dt > 0) speed += (Math.min(1, Math.abs(a3.z - lastZ) / dt / 60) - speed) * (1 - Math.exp(-dt * 3.2)); lastZ = a3.z;
    camera.fov = camera.userData.fov + (reduce ? 0 : speed * 20); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
neb.position.copy(camera.position); var sk = Math.min(6, Math.max(0, (i === 0 ? 0 : i + e) - 1)), k0 = Math.min(5, Math.floor(sk)); SKY.value.forEach(function (c, n) { c.lerpVectors(SKIES[k0][n], SKIES[k0 + 1][n], sk - k0); });

    var n = Math.min(Math.round(pos), portals.length + 1), near = n <= 1 ? bio.position : portals[Math.min(n - 2, portals.length - 1)].group.position;
    var kk = dt > 0 ? Math.min(1, dt * 3) : 1; if (i === 0 && f < .8) { a3.set(0, 0, camera.position.z - 9); LP.value.lerp(a3, dt > 0 ? .5 : 1); } else LP.value.lerp(near, kk); LP.value.z += 0; cA.set(lampC[Math.min(n, lampC.length - 1)]); LC.value.lerp(cA, kk);

    timed.forEach(function (b) { var d = camera.position.z - b.z; b.o.visible = d > -12 - (b.r > 90 ? 40 : 0) && d < b.r; });
    portals.forEach(function (pt, k) {
      if (!pt.group.visible) return; pt.hover += ((hovered === k ? 1 : 0) - pt.hover) * .1;
      pt.mat.uniforms.uBoost.value = 1 + pt.hover * .5; pt.glow.material.opacity = .45 + pt.hover * .35 + Math.sin(time * 1.6 + k) * .06;
      pt.icon.position.y = reduce ? 0 : Math.sin(time * 1.3 + k * 1.3) * .12 * pt.def.size; if (!reduce) pt.icon.rotation.set(Math.sin(time * .7 + k) * .1, Math.sin(time * .6 + k * 2) * (.38 + pt.hover * .3), Math.sin(time * .9 + k) * .06); var s = 1 + pt.hover * .12; pt.icon.scale.set(pt.base.x * s, pt.base.y * s, 1);
    });
    var sq = wide ? 1 : .55;
    tumblers.forEach(function (o) { if (!o.o.visible) return; o.o.position.set(o.x * (wide ? 1 : .7), o.y + Math.sin(time * .6 + o.i) * .25, o.z + Math.sin(time * .3 + o.i * 2) * .8); o.o.rotation.set(Math.sin(time * .5 + o.i * 1.7) * .7, o.o.userData.flat ? Math.sin(time * .4 + o.i) * .8 : time * .55 + o.i, Math.sin(time * .37 + o.i) * .6); });
    jellies.forEach(function (j) { var u = j.userData; j.position.set((wide ? u.x : -2.2) + Math.sin(time * .22 + u.n) * .7, u.y + (wide ? 0 : 5) + Math.sin(time * .35 + u.n * 2) * .9, u.z); });
    var wt = Math.sin(time * .1); whale.position.set((wide ? -5.5 : -1) + wt * 3, (wide ? 4.6 : 6.5) + Math.sin(time * .3) * .5, portalZ(1) - 15); whale.rotation.set(.12, -.42 + wt * .05, .1 + Math.sin(time * .3 + 1) * .05); whale.scale.setScalar(wide ? 1.12 : .7);
    dino.position.x = wide ? 9.5 : -4.4; dino.position.y = wide ? 9.6 : 12.5; dino.scale.setScalar(wide ? 1.08 : .56);
    hoard.forEach(function (h) { if (!h.o.visible) return; var a = h.a + time * .09; h.o.position.set(h.cx + Math.cos(a) * h.r * (wide ? 1.05 : .8), h.cy + Math.sin(a) * h.r * .86, h.z + Math.sin(a * 2 + h.t) * 1.6); h.o.rotation.set(Math.sin(time * .4 + h.t) * .6 + .2, h.o.userData.flat ? Math.sin(time * .4 + h.t) * .8 : time * .7 + h.t * 3, Math.cos(time * .3 + h.t) * .5); });
    flames.forEach(function (h, k) { var v = Math.sin(time * 11 + k * 3) * .06 + Math.sin(time * 17.3 + k) * .05; h.material.opacity = .5 + v; });
gunther(q, time, dt);
    bh.position.x = wide ? 17 : 3; bh.position.y = wide ? 13 : 21; bh.lookAt(camera.position);
    bioGlow.material.opacity = .6 + Math.sin(time * 1.3) * .14; bio.rotation.y = px * .12; bio.rotation.x = -py * .08; bio.position.y = (wide ? .5 : 3.1) + (reduce ? 0 : Math.sin(time * .9) * .12);
    spiders.forEach(function (s, k) { if (!s.g.visible) return; s.up += (s.goal - s.up) * .05; if (s.up > 8.5) s.goal = 0; s.g.position.x = s.x * (wide ? 1 : .6) + Math.sin(time * .5 + k) * .22; s.g.position.y = s.y + Math.sin(time * .42 + k * 2) * .55 + s.up; s.g.rotation.z = Math.sin(time * .5 + k) * .06; s.g.rotation.y = Math.sin(time * .3 + k) * .4; var v = 2.2 + (s.goal ? 14 : 0); s.legs.forEach(function (l) { l.m.rotation.z = Math.sin(time * v + l.i * 1.5 + (l.s > 0 ? 0 : 1.6)) * .13 * l.s; l.m.rotation.y = Math.cos(time * v * .8 + l.i * 1.9) * .13; }); });
    return pos;
  }
  return { act: act, scene: scene, camera: camera, resize: resize, update: update, hits: hits, spiders: spiders, stops: W, PR: PR };
};
