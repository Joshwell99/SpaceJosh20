/* Above ground: sunset grass and the magnifying glass. */
var SJ = window.SJ || {};
SJ.noise = [
  'float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
  'float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);',
  '  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),',
  '    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }',
  'float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.; a*=.5; } return s; }'
].join('\n');
SJ.canvas = function (w, h, draw) {
  var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  return new THREE.CanvasTexture(c);
};
/* matcap: a painted ball of light that makes metal, gems and bone look lit without lamps */
SJ.matcap = function (dark, mid, light, spot, rim) {
  return SJ.canvas(256, 256, function (g, s) {
    g.fillStyle = dark; g.fillRect(0, 0, s, s);
    var r = g.createRadialGradient(s * .42, s * .36, 0, s * .5, s * .5, s * .52);
    r.addColorStop(0, light); r.addColorStop(.42, mid); r.addColorStop(.86, dark); r.addColorStop(1, rim);
    g.fillStyle = r; g.fillRect(0, 0, s, s);
    r = g.createRadialGradient(s * .36, s * .24, 0, s * .36, s * .24, s * .17);
    r.addColorStop(0, spot); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s);
    r = g.createLinearGradient(0, s * .62, 0, s * .8); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(.5, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
};
/* the magnifying glass frame, shared by the meadow and Josh's portrait */
SJ.glassFrame = function (R, brass) {
  var g = new THREE.Group(), m = new THREE.MeshMatcapMaterial({ matcap: brass });
  var wood = new THREE.MeshMatcapMaterial({ matcap: SJ.matcap('#1c0a08', '#6b2f1a', '#b8683a', 'rgba(255,220,180,.9)', '#e0783a') });
  g.add(new THREE.Mesh(new THREE.TorusGeometry(R, R * .075, 20, 96), m));
  var t2 = new THREE.Mesh(new THREE.TorusGeometry(R * .985, R * .035, 12, 96), m); t2.position.z = R * .075; g.add(t2);
  var h = new THREE.Group();
  function turn(pts, mat) { h.add(new THREE.Mesh(new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0] * R, p[1] * R); }), 32), mat)); }
  turn([[.05, 1.03], [.07, 1.1], [.06, 1.16], [.11, 1.2], [.11, 1.26], [.07, 1.3], [.08, 1.42], [.12, 1.46], [.12, 1.52]], m);
  turn([[.1, 1.52], [.115, 1.7], [.15, 2.05], [.165, 2.4], [.15, 2.75], [.115, 2.95]], wood);
  turn([[.125, 2.95], [.13, 3.02], [.1, 3.1], [0, 3.13]], m);
  g.add(h); g.handle = h; return g;
};

SJ.Meadow = function (small) {
  var scene = new THREE.Scene(), U = { uTime: { value: 0 }, uM: { value: -1 }, uMA: { value: 1 }, uOpen: { value: 0 }, uPull: { value: 0 }, uBloom: { value: 0 } };  // uBloom: how brightly the flower's anthers glow
   // uOpen: 0 plain glass, 1 the rabbit hole shows in it; uPull: how hard the glass draws things in
   // uM: seconds since the star touched the castle; uMA fades the magic when you leave
  var RUNS = 3.3;  // how long the energy takes to reach the glass
  var sun = new THREE.Vector3(.3, .085, -1).normalize();
  var camera = new THREE.PerspectiveCamera(60, 1, .02, 400);

  /* sky */
  var sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime, uSun: { value: sun } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 vD; uniform float uTime; uniform vec3 uSun;\n' + SJ.noise + [
      'void main(){ vec3 d = normalize(vD); float h = max(d.y, 0.); float s = max(dot(d,uSun),0.);',
      ' vec3 c = mix(vec3(1.,.5,.2), vec3(.93,.3,.36), smoothstep(0.,.2,h));',
      ' c = mix(c, vec3(.36,.16,.45), smoothstep(.13,.42,h)); c = mix(c, vec3(.07,.05,.2), smoothstep(.34,.85,h));',
      ' vec2 q = d.xz / (h + .16);',
      ' float cl = fbm(vec3(q.x*.75 + uTime*.008, q.y*1.9, uTime*.012)); float cm = smoothstep(.5,.74,cl) * smoothstep(.02,.12,h);',
      ' float lit = smoothstep(.75,.5,cl);',
      ' c = mix(c, mix(vec3(.4,.13,.33), vec3(1.,.56,.34), lit*(.35+.65*pow(s,3.))), cm*.8);',
      ' c += vec3(1.,.55,.22)*pow(s,14.)*.55 + vec3(1.,.8,.5)*pow(s,220.)*.9; c = mix(c, vec3(1.,.95,.78), smoothstep(.99935,.9996,s));',
      ' vec3 sp = d*210.; float st = step(.9965, hash(floor(sp))) * smoothstep(.5,.1,length(fract(sp)-.5)); c += st*smoothstep(.3,.7,h)*(1.-cm)*1.1;',
      ' float a = atan(d.x,-d.z);',
      ' float hill = .05 + .03*sin(a*3.1+1.) + .018*sin(a*7.3) ; c = mix(c, vec3(.5,.18,.27)*(.75+.5*pow(s,6.)), smoothstep(hill+.003,hill-.003,d.y));',
      ' float tr = .012 + .03*noise(vec3(a*13.,1.,0.)) + .013*noise(vec3(a*60.,4.,0.)) + .006*noise(vec3(a*190.,9.,0.));',
      ' c = mix(c, vec3(.13,.05,.12) + vec3(.35,.13,.05)*pow(s,8.) + vec3(.1,.035,.0)*smoothstep(.02,0.,d.y), smoothstep(tr+.002,tr-.002,d.y));',
      ' gl_FragColor = vec4(c,1.); }'].join('\n')
  }));
  scene.add(sky);

  /* ground */
  var haze = 'vec3 hz(vec3 c, float d){ return mix(c, vec3(.24,.09,.12), smoothstep(10.,60.,d)*.96); }';
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: 'varying vec3 vW;' + SJ.noise + haze + 'void main(){ float n=fbm(vW*2.3); vec3 c=mix(vec3(.022,.03,.018),vec3(.09,.095,.03),n); gl_FragColor=vec4(hz(c,length(vW.xz-vec2(0.,6.))),1.); }'
  }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);

  /* where the energy runs across the grass: a snake that keeps its shape as it comes toward you */
  var view = { value: new THREE.Vector2(1, 1) };
  // [L, sideways direction]: crosses the far grass, swings out past the left of the glass and curls in to touch its rim
  var KEYS = [[0, -.212], [.17, -.288], [.5, .1], [.68, -.07], [.86, .17], [1, .118]], D0 = 4.65, SPAN = Math.log(76 / D0);
  var PATH = 'float pathX(float d,float L){ float s=' + KEYS[0][1].toFixed(3) + ';' + KEYS.slice(1).map(function (k, i) { return 's+=(' + (k[1] - KEYS[i][1]).toFixed(4) + ')*smoothstep(' + KEYS[i][0].toFixed(3) + ',' + k[0].toFixed(3) + ',L);'; }).join('') + ' return d*s; }\nfloat alive(float a){ return a<0.?0.:smoothstep(0.,.06,a)*(1.-smoothstep(.9,2.7,a))+1.6*exp(-a*7.); }\n';
  function pathX(d, L) { var v = KEYS[0][1]; for (var i = 1; i < KEYS.length; i++) { var x = Math.min(1, Math.max(0, (L - KEYS[i - 1][0]) / (KEYS[i][0] - KEYS[i - 1][0]))); v += (KEYS[i][1] - KEYS[i - 1][1]) * x * x * (3 - 2 * x); } return d * v; }

  /* the lens */
  var R = .98, TILT = 50 * Math.PI / 180, C = new THREE.Vector3(0, .7, 1.1);
  var N = new THREE.Vector3(0, Math.sin(TILT), Math.cos(TILT));
  var glass = new THREE.Group(); glass.position.copy(C); glass.rotation.x = -TILT; scene.add(glass);
  var brass = SJ.matcap('#2a1208', '#a8642a', '#ffd98a', 'rgba(255,250,225,1)', '#ff8a3c');
  var frame = SJ.glassFrame(R, brass); frame.handle.rotation.z = -1.98; glass.add(frame);
  var lens = new THREE.Mesh(new THREE.CircleGeometry(R * .97, 96), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uHole: { value: null }, uPlain: { value: null }, uOpen: U.uOpen, uRes: { value: new THREE.Vector2(1, 1) }, uC: { value: new THREE.Vector2(.5, .5) }, uMix: { value: 0 }, uM: U.uM, uMA: U.uMA, uWarp: { value: 1 }, uZoom: { value: 1 }, uTime: U.uTime },
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xy/' + (R * .97).toFixed(4) + '; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vP; uniform sampler2D uHole,uPlain; uniform float uOpen; uniform vec2 uRes,uC; uniform float uMix,uWarp,uTime,uZoom,uM,uMA;\n' + SJ.noise + [
      'void main(){ vec2 uv=gl_FragCoord.xy/uRes; float r=length(vP); vec2 d=uv-uC;',
      ' float b=pow(r,5.)*.55*uWarp; vec2 o=mix(uv,vec2(.5)+d*uZoom*(1.+b*.12),uWarp);',
      ' vec3 h=vec3(texture2D(uHole,o+d*b*.05).r,texture2D(uHole,o).g,texture2D(uHole,o-d*b*.05).b);',
      // plain glass first: it only magnifies the grass behind it. The hole then opens from the middle, with a thin golden edge.
      ' float sw=noise(vec3(vP*2.6,uTime*.5)), ro=uOpen*1.75-.3, q=r+(sw-.5)*.42; float cover=max(uMix,smoothstep(ro+.1,ro-.16,q)); if(uOpen>=1.) cover=1.;',
      ' h*=mix(1.18,1.,uMix)*(1.-.35*smoothstep(.72,1.,r)*uWarp);',
      ' if(cover<1.){ vec3 g=texture2D(uPlain,uC+d*(.6+.2*r*r)).rgb*1.35; h=mix(g,h,cover); }',
      ' h+=vec3(1.,.62,.24)*exp(-pow((q-ro)*9.,2.))*.75*step(.001,uOpen)*(1.-smoothstep(.75,1.,uOpen));',
      ' float edge=smoothstep(.8,1.,r)*uWarp; h=mix(h,vec3(1.,.62,.36),edge*.4);',
      ' float gl=smoothstep(.09,0.,abs(vP.x*.7+vP.y-.72+.12*vP.x*vP.x))*.26+smoothstep(.03,0.,abs(vP.x*.7+vP.y-.95))*.22; gl*=uWarp*smoothstep(1.,.9,r);',
      ' float z=uM-'+RUNS.toFixed(2)+'; float sh=0.; if(z>0.){ float w=z*1.9-1.3; sh=exp(-pow((vP.x*.8-vP.y*.35-w)*5.,2.))*.4+exp(-z*2.6)*.16*smoothstep(.3,1.,r); sh*=uMA*(1.-smoothstep(1.4,2.,z)); }',
      ' gl_FragColor=vec4(h+vec3(1.,.8,.62)*gl+vec3(1.,.66,.28)*sh, 1.); }'].join('\n')
  }));
  lens.renderOrder = 2; glass.add(lens);

  var FX = -.66, FZ = 2.9, FH = .5;  // where the red flower stands, and how tall it is
  /* grass */
  var count = small ? 26000 : 70000, SEG = 4, vp = [], ix = [];
  for (var i = 0; i <= SEG; i++) { var y = i / SEG; if (i < SEG) vp.push(-1, y, 0, 1, y, 0); else vp.push(0, 1, 0); }
  for (i = 0; i < SEG - 1; i++) { var k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } ix.push(SEG * 2 - 2, SEG * 2 - 1, SEG * 2);
  var geo = new THREE.InstancedBufferGeometry(); geo.setIndex(ix); geo.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3));
  var off = new Float32Array(count * 4), rnd = new Float32Array(count * 4);
  for (i = 0; i < count; i++) {
    var u = Math.random(), z = 6.6 - Math.pow(u, 2.1) * 72, spread = 4.5 + (6.6 - z) * 1.05, x = (Math.random() * 2 - 1) * spread;
    var hgt = .3 + Math.random() * .42 + (Math.random() < .05 ? .3 : 0);
    // under and in front of the lens the grass is short, so the glass reads clearly
    var dx = x / 1.12, dz = (z - 1.15) / 1.0, dd = Math.sqrt(dx * dx + dz * dz);
    if (dd < 1.05) hgt *= .22; else if (z > 1.6 && Math.abs(x) < 1.5) hgt *= .3 + .3 * Math.min(1, Math.abs(x) / 1.5);
    if (x > .7 && x < 3.1 && Math.abs(z - 1.45) < .5) hgt *= .5;
    if (z > 4.6) hgt *= .8;
    if (Math.hypot(x - FX, (z - FZ) * .8) < .34 || (z > FZ && z < FZ + 1.6 && Math.abs(x - FX) < .3)) hgt *= .4;  // room for the flower
    off[i * 4] = x; off[i * 4 + 1] = z; off[i * 4 + 2] = hgt; off[i * 4 + 3] = .008 + Math.random() * .011 + Math.max(0, 1 - z) * .0011;
    rnd[i * 4] = Math.random(); rnd[i * 4 + 1] = Math.random(); rnd[i * 4 + 2] = Math.random(); rnd[i * 4 + 3] = Math.random();
  }
  geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 4));
  var grass = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uSun: { value: sun }, uC: { value: C }, uM: U.uM, uMA: U.uMA, uOpen: U.uOpen, uPull: U.uPull },
    vertexShader: 'attribute vec4 aOff,aRnd; uniform float uTime,uPull; uniform vec3 uC; varying float vY; varying vec4 vR; varying vec3 vW,vN;\n' + SJ.noise + [
      'void main(){ float y=position.y; float a=aRnd.x*6.2831; vec2 f=vec2(cos(a),sin(a)); float w=aOff.w*(1.-y*.55);',
      ' vec3 p=vec3(aOff.x,0.,aOff.y); float g=noise(vec3(aOff.xy*.35+vec2(uTime*.55,uTime*.2),uTime*.12));',
      ' float bend=(aRnd.y*.55+.1+(g-.35)*.75+.05*sin(uTime*2.6+aRnd.z*30.))*aOff.z;',
      ' vec2 dir=normalize(vec2(-f.y,f.x)+vec2(.75,.2)*g*2.);',
      // the blades right around the glass lean into it, trembling, as if it were gently breathing in
      ' vec2 to=uC.xz-p.xz; float dd=length(to*vec2(1.,1.15)); float k=uPull*smoothstep(2.05,1.1,dd)*smoothstep(.5,.95,dd); k*=.8+.2*sin(uTime*(3.+aRnd.w*3.)+aRnd.z*30.);',
      ' bend*=1.-.75*k; p.xz+=normalize(to+.0001)*k*aOff.z*y*y*1.15; p.y-=k*aOff.z*y*y*.12;',
      ' p.xz+=dir*bend*y*y; p.y+=aOff.z*y*(1.-.32*y*aRnd.y); p.xz+=f*position.x*w;',
      ' vN=normalize(vec3(-f.y,.35,f.x)); vY=y; vR=aRnd; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }'].join('\n'),
    fragmentShader: 'varying float vY; varying vec4 vR; varying vec3 vW,vN; uniform vec3 uSun,uC; uniform float uM,uMA,uOpen;' + haze + PATH + [
      'void main(){ vec3 base=vec3(.018,.035,.016), tip=mix(vec3(.17,.26,.06),vec3(.36,.31,.09),vR.z*vR.z);',
      ' vec3 c=mix(base,tip,pow(vY,1.35)); vec3 v=normalize(vW-cameraPosition);',
      ' float back=pow(max(dot(v,uSun),0.),3.5); c+=vec3(1.,.46,.12)*back*pow(vY,1.6)*(.45+.4*vR.w);',
      ' c+=vec3(.75,.27,.2)*pow(vY,3.)*.16*abs(dot(vN,uSun));',
      ' float gl=1./(1.+7.*dot(vW-uC,vW-uC)); c+=vec3(.1,.95,.75)*gl*.42*uOpen*(.3+vY);',   // the hole lights the grass around it
      ' c=hz(c,length(vW.xz-vec2(0.,6.)));',
      ' if(uM>=0.){ float d=max(5.7-vW.z,4.65), L=log(d/4.65)/log(76./4.65); if(L<=1.&&vW.z<1.15){ float q=(vW.x-pathX(d,L))/(.05+d*.014); float al=alive(uM-RUNS*(.3+.7*(1.-L))); c+=vec3(1.,.56,.17)*exp(-q*q)*al*(.12+.5*vY)*.5*uMA; } }'.replace('RUNS', RUNS.toFixed(2)),
      ' gl_FragColor=vec4(c,1.); }'].join('\n')
  }));
  grass.frustumCulled = false; scene.add(grass);

  /* the line of energy itself: down the hill, behind the trees, out across the grass, up to the rim of the glass */
  (function () {
    var pts = [], n = 260, i, t;
    for (i = 0; i <= n; i++) {
      t = i / n; var v = new THREE.Vector3();
      if (t < .3) { var h = t / .3, az = .128 + .012 * h + .062 * Math.sin(h * 7.6) * Math.sin(Math.min(1, h * 1.15) * Math.PI), el = .0885 - .066 * h; v.set(Math.sin(az), el, -Math.cos(az)).multiplyScalar(284); }
      else { var L = 1 - (t - .3) / .7, d = D0 * Math.exp(SPAN * L), up = Math.max(0, 1 - L / .12); v.set(pathX(d, L), .42 + .28 * up * up, 5.7 - d); }
      pts.push(v);
    }
    function ribbon(pts, from, run, whole) {
    var n = pts.length - 1, i, t;
    var pos = [], nxt = [], sd = [], ix = [];
    for (i = 0; i <= n; i++) { t = i / n; var a = pts[i], hill = whole && t < .3, b = (i < n && (pts[i + 1].z < -200) === hill) ? pts[i + 1] : a.clone().multiplyScalar(2).sub(pts[i - 1]); for (var k = -1; k < 2; k += 2) { pos.push(a.x, a.y, a.z); nxt.push(b.x, b.y, b.z); sd.push(k, t); } if (i < n && !(hill && (i + 1) / n >= .3)) { var q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(nxt, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(sd, 2)); g.setIndex(ix);
    var m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uM: U.uM, uMA: U.uMA, uView: view },
      vertexShader: 'attribute vec3 aN; attribute vec2 aS; uniform vec2 uView; varying vec2 vS; void main(){ vS=aS; mat4 M=projectionMatrix*viewMatrix; vec4 a=M*vec4(position,1.), b=M*vec4(aN,1.); vec2 d=(b.xy/b.w-a.xy/a.w)*uView; d=normalize(d+vec2(1e-6,0.)); float w=' + (whole ? 'mix(3.6,9.,smoothstep(.3,1.,aS.y))' : '6.5') + '; a.xy+=vec2(-d.y,d.x)*aS.x*w*2./uView*a.w; gl_Position=a; }',
      fragmentShader: 'varying vec2 vS; uniform float uTime,uM,uMA;' + SJ.noise + PATH + 'void main(){ if(uM<0.) discard; float a=alive(uM-' + from.toFixed(2) + '-' + run.toFixed(2) + '*vS.y); float x=abs(vS.x); float fl=.72+.5*noise(vec3(vS.y*70.-uTime*5.,uTime*1.3,2.)); float core=smoothstep(.2,.05,x), halo=pow(1.-x,2.6); vec3 c=vec3(1.,.8,.4)*core*.85+vec3(1.,.5,.12)*halo*.5; float end=' + (whole ? 'smoothstep(0.,.02,vS.y)*(1.-smoothstep(.2,.245,vS.y)*step(vS.y,.3001))*smoothstep(.3,.33,vS.y+step(vS.y,.3001))' : 'smoothstep(0.,.04,vS.y)*smoothstep(1.,.97,vS.y)*.8') + '; gl_FragColor=vec4(c*a*fl*end*.62*uMA,1.); }' }));
    m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
    }
    ribbon(pts, 0, RUNS, true);
    // a thin strand runs on round the front of the glass to the flower and up its stem
    var way = new THREE.CatmullRomCurve3([[-1, .7, 1.06], [-1.3, .42, 1.5], [-1.3, .3, 2.05], [-.95, .2, 2.5], [FX - .1, .1, FZ - .02], [FX + .01, .12, FZ + .02], [FX + .025, FH * .55, FZ + .02], [FX, FH - .03, FZ + .03]].map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    ribbon(way.getPoints(90), RUNS - .1, .95, false);
    // and round the brass: it starts where the line touches, runs both ways and meets on the far side
    var ring = new THREE.Mesh(new THREE.TorusGeometry(R, R * .105, 14, 120), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uM: U.uM, uMA: U.uMA },
      vertexShader: 'varying vec3 vP,vN,vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec3 vP,vN,vV; uniform float uTime,uM,uMA;' + SJ.noise + 'void main(){ float t=uM-' + (RUNS - .05).toFixed(2) + '; if(t<0.) discard; float g=abs(atan(vP.y,-vP.x))/3.1416; float a=t-g*.85; float i=smoothstep(-.02,.22,a)*(exp(-a*3.5)*.85+.32*(1.-smoothstep(.7,1.9,a))); float f=pow(max(dot(normalize(vN),vV),0.),1.6); float tw=smoothstep(.78,.95,noise(vP*34.+uTime*3.))*smoothstep(0.,.2,a)*(1.-smoothstep(.8,1.9,a)); gl_FragColor=vec4((vec3(1.,.66,.26)*i*f+vec3(1.,.92,.7)*tw*f*.7)*uMA,1.); }' }));
    ring.renderOrder = 3; glass.add(ring);
  })();

  /* a small red flower in front of the glass. Its anthers wake up blue when the energy reaches it, and it leans to the glass like the grass */
  var flowerPR = { value: 1 };
  var flower = new THREE.Group(); scene.add(flower);
  (function () {
    var pos = [], kind = [], ix = [], n = new THREE.Vector3(.16, .5, .85).normalize(), t1 = new THREE.Vector3(0, 1, 0).cross(n).normalize(), t2 = n.clone().cross(t1);
    function head(a, b, c) { return [t1.x * a + t2.x * b + n.x * c, FH + t1.y * a + t2.y * b + n.y * c, t1.z * a + t2.z * b + n.z * c]; }
    function sheet(nu, nv, k, f) { var o = pos.length / 3; for (var i = 0; i <= nu; i++) for (var j = 0; j <= nv; j++) { var u = i / nu, v = j / nv * 2 - 1, p = f(u, v); pos.push(p[0], p[1], p[2]); kind.push(k, u, v); if (i < nu && j < nv) { var q = o + i * (nv + 1) + j; ix.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } } }
    function tube(k, r, nu, f) { sheet(nu, 7, k, function (u, v) { var c = f(u), d = f(Math.min(1, u + .02)), e = f(Math.max(0, u - .02)), T = new THREE.Vector3(d[0] - e[0], d[1] - e[1], d[2] - e[2]).normalize(), A = new THREE.Vector3(1, .01, .02).cross(T).normalize(), B = T.clone().cross(A), w = r * (1 - .35 * u), x = Math.cos(v * Math.PI) * w, y = Math.sin(v * Math.PI) * w; return [c[0] + A.x * x + B.x * y, c[1] + A.y * x + B.y * y, c[2] + A.z * x + B.z * y]; }); }
    tube(0, .012, 14, function (u) { return [.028 * Math.sin(u * 3.1), u * (FH - .004), -.012 * Math.sin(u * 3.1) - .012 * u]; });
    [[1, .2, .19, .05], [-1, .13, .17, .07]].forEach(function (l) { sheet(10, 4, 0, function (u, v) { var w = .03 * Math.sin(Math.PI * Math.pow(u, .7)); return [l[0] * l[2] * u, l[1] + .13 * u - .12 * u * u + Math.abs(v) * w * .5, l[3] * u + v * w]; }); });
    for (var ring = 0; ring < 2; ring++) for (var i = 0; i < 5; i++) (function (th, big, lift) {  // two layers of soft, ruffled petals
      sheet(12, 10, 1, function (u, v) {
        var w = .108 * big * Math.sqrt(Math.sin(Math.PI * (.04 + .8 * Math.pow(u, .85)))) * (.3 + .7 * u), rr = .185 * big * (u - .13 * u * v * v + .012 * u * Math.sin(v * 9 + i)), c = lift + .075 * Math.sin(u * 2.35) * (1 + lift * 8) + .02 * v * u + .022 * v * v * u + .009 * u * u * Math.sin(v * 7 + i * 2.1), x = Math.cos(th) * rr - Math.sin(th) * w * v, y = Math.sin(th) * rr + Math.cos(th) * w * v;
        return head(x, y, c);
      });
    })(i * Math.PI * .4 + ring * .63 + .3, ring ? .74 : 1, ring * .022);
    var tips = [];
    for (i = 0; i < 8; i++) (function (i) {  // the stamens, each with its anther
      var th = i * Math.PI / 4 + .2, sp = i % 2 ? .072 : .05, len = i % 2 ? .125 : .15; function f(u) { return head(Math.cos(th) * sp * u * u, Math.sin(th) * sp * u * u, .02 + len * u); }
      tube(2, .0032, 6, f); var e = f(1); tips.push(e[0], e[1], e[2]);
      sheet(7, 8, 3, function (u, v) { var a = u * Math.PI, b = v * Math.PI, x = Math.sin(a) * Math.cos(b) * .0098, y = Math.cos(a) * .0165, z = Math.sin(a) * Math.sin(b) * .0098, cs = Math.cos(th), sn = Math.sin(th); return [e[0] + t1.x * (x * cs - y * sn) + t2.x * (x * sn + y * cs) + n.x * z, e[1] + t1.y * (x * cs - y * sn) + t2.y * (x * sn + y * cs) + n.y * z, e[2] + t1.z * (x * cs - y * sn) + t2.z * (x * sn + y * cs) + n.z * z]; });
    })(i);
    var g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(kind, 3)); g.computeVertexNormals();
    var to = C.clone().sub(new THREE.Vector3(FX, 0, FZ)); to.y = 0; to.normalize();
    var sway = 'uniform float uTime,uPull; vec3 sway(vec3 p){ float h=p.y/' + FH.toFixed(2) + '; float q=h<1.?h*h:1.+(h-1.)*.55; p.xz+=vec2(sin(uTime*.9),.5*sin(uTime*1.2+1.))*.012*q; float k=uPull*(.86+.14*sin(uTime*3.4)); p.xz+=vec2(' + to.x.toFixed(3) + ',' + to.z.toFixed(3) + ')*k*.13*q; p.y-=k*.02*q; return p; }\n';
    var un = { uTime: U.uTime, uPull: U.uPull, uBloom: U.uBloom, uSun: { value: sun }, uH: { value: new THREE.Vector3(0, FH, 0).addScaledVector(n, .1) } };
    flower.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: un,
      vertexShader: sway + 'attribute vec3 aK; varying vec3 vK,vN,vL,vW; void main(){ vK=aK; vN=normal; vL=position; vec4 w=modelMatrix*vec4(sway(position),1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'varying vec3 vK,vN,vL,vW; uniform float uTime,uBloom; uniform vec3 uSun,uH;' + SJ.noise + [
        'void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N; float k=vK.x,u=vK.y,v=vK.z; vec3 c; float sky=.5+.5*N.y, rim=pow(1.-max(dot(N,V),0.),2.5), back=max(dot(-N,uSun),0.);',
        ' if(k<.5){ c=mix(vec3(.03,.075,.025),vec3(.2,.29,.07),sky*.8+.2*u); c+=vec3(1.,.5,.18)*rim*.35; }',
        ' else if(k<1.5){ float vein=noise(vec3(v*9.,u*2.2,1.))*.6+noise(vec3(v*24.,u*3.,5.))*.4; float up=clamp((vL.y-'+(FH-.17).toFixed(3)+')/.36,0.,1.), side=.5+.5*dot(N,normalize(vec3(.55,.75,.25))); c=mix(vec3(.07,.002,.02),vec3(.46,.018,.035),smoothstep(.05,.75,u)); c*=.45+.85*vein; c*=.28+.95*pow(side,1.6); c*=.55+.65*up; c*=1.-.35*smoothstep(.75,1.,abs(v)); c+=vec3(.95,.24,.09)*(pow(up,2.2)*smoothstep(.55,1.,u)*(.2+.4*vein)+rim*.22*up); }',
        ' else if(k<2.5){ c=mix(vec3(.55,.05,.08),vec3(1.,.62,.5),u)*(.6+.5*sky); c=mix(c,vec3(.4,.75,1.),uBloom*u*u); }',
        ' else { c=mix(vec3(.2,.1,.07),vec3(.62,.36,.14),sky); c=mix(c,mix(vec3(.2,.58,1.),vec3(.9,.98,1.),pow(max(dot(N,V),0.),2.)),uBloom); }',
        ' if(k<2.5){ float d=distance(vL,uH); c+=vec3(.12,.42,1.)*exp(-d*d*130.)*uBloom*(.62+.08*sin(uTime*2.1)); }',
        ' gl_FragColor=vec4(c,1.); }'].join('\n') })));
    var hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(tips, 3));
    var halo = new THREE.Points(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uPull: U.uPull, uBloom: U.uBloom, uView: view, uPR: flowerPR },
      vertexShader: sway + 'uniform vec2 uView; uniform float uPR,uBloom; varying float vB; void main(){ vB=uBloom*(.8+.2*sin(uTime*2.6+position.x*90.)); vec4 m=viewMatrix*modelMatrix*vec4(sway(position),1.); m.z+=.03; gl_Position=projectionMatrix*m; gl_PointSize=.15*projectionMatrix[1][1]*uView.y*.5*uPR/-m.z; }',
      fragmentShader: 'varying float vB; void main(){ float r=length(gl_PointCoord-.5)*2.; float g=max(0.,1.-r); gl_FragColor=vec4((vec3(.16,.5,1.)*g*g*.5+vec3(.7,.9,1.)*pow(g,9.)*.6)*vB,1.); }' }));
    halo.renderOrder = 4; flower.add(halo); flower.position.set(FX, 0, FZ);
    flower.children.forEach(function (o) { o.frustumCulled = false; });
  })();

  /* fireflies and pollen */
  var fn = 150, fp = [], fr = [];
  for (i = 0; i < fn; i++) { fp.push((Math.random() - .5) * 15, .25 + Math.random() * 2.6, 5 - Math.random() * 14); fr.push(Math.random()); }
  var fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('aR', new THREE.Float32BufferAttribute(fr, 1));
  var fly = new THREE.Points(fg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uPR: { value: 1 } },
    vertexShader: 'attribute float aR; uniform float uTime,uPR; varying float vA; varying float vR; void main(){ vec3 p=position; float t=uTime*(.25+aR*.4)+aR*60.; p+=vec3(sin(t),sin(t*1.7)*.4,cos(t*.8))*.5; vA=pow(.5+.5*sin(uTime*(.8+aR)+aR*90.),2.); vR=aR; vec4 m=viewMatrix*vec4(p,1.); gl_PointSize=min(uPR*(36.+aR*40.)/-m.z,60.*uPR); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying float vA,vR; void main(){ float d=length(gl_PointCoord-.5); float s=smoothstep(.5,0.,d); gl_FragColor=vec4(mix(vec3(1.,.72,.3),vec3(.4,1.,.75),step(.72,vR))*(pow(s,4.)+.25*s*s)*vA,1.); }'
  }));
  fly.frustumCulled = false; fly.renderOrder = 3; scene.add(fly);

  var tip = new THREE.Vector3();
  /* a tiny domed castle on the hill, left of the sun */
  (function () {
    var t = SJ.canvas(512, 384, function (g, w, h) {
      var B = 330; g.fillStyle = '#fff';
      function box(x, y, ww) { g.fillRect(x, y, ww, h - y); }
      function dome(x, y, r) {  // onion dome with a finial
        g.beginPath(); g.moveTo(x - r * .86, y); g.bezierCurveTo(x - r * 1.35, y - r * .75, x - r * .5, y - r * 1.25, x, y - r * 1.95); g.bezierCurveTo(x + r * .5, y - r * 1.25, x + r * 1.35, y - r * .75, x + r * .86, y); g.fill();
        g.fillRect(x - 1.5, y - r * 2.5, 3, r * .7); g.beginPath(); g.arc(x, y - r * 2.15, Math.max(2, r * .09), 0, 7); g.fill();
      }
      function minaret(x, y, ww) { g.beginPath(); g.moveTo(x - ww * .5, y); g.lineTo(x + ww * .5, y); g.lineTo(x + ww * .68, h); g.lineTo(x - ww * .68, h); g.fill(); g.fillRect(x - ww * .95, y + 26, ww * 1.9, 5); g.fillRect(x - ww * .8, y - 3, ww * 1.6, 5); dome(x, y - 2, ww * .62); }
      box(120, 236, 272); box(196, 188, 120); box(60, 276, 400); dome(256, 188, 50); dome(158, 236, 25); dome(354, 236, 25);
      minaret(100, 150, 18); minaret(412, 150, 18); minaret(196, 120, 14); minaret(316, 120, 14); minaret(48, 214, 14); minaret(464, 214, 14);
      for (var x = 60; x < 456; x += 15) g.fillRect(x, 268, 8, 9); for (x = 124; x < 390; x += 13) if (x < 190 || x > 318) g.fillRect(x, 230, 7, 7);
      g.globalCompositeOperation = 'destination-out';
      function arch(x, y, r, l) { g.beginPath(); g.moveTo(x - r, y + l); g.lineTo(x - r, y); g.quadraticCurveTo(x - r, y - r, x, y - r * 1.7); g.quadraticCurveTo(x + r, y - r, x + r, y); g.lineTo(x + r, y + l); g.fill(); }
      g.globalAlpha = .75; arch(256, 246, 17, 40); [214, 298].forEach(function (x) { arch(x, 226, 6, 14); }); [146, 170, 342, 366].forEach(function (x) { arch(x, 258, 5, 12); });
      g.globalAlpha = 1; var f = g.createLinearGradient(0, B - 26, 0, h - 8); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = f; g.fillRect(0, B - 26, w, h);
    });
    var win = SJ.canvas(512, 384, function (g) {  // the same windows, as light
      g.fillStyle = '#fff'; g.shadowColor = '#fff';
      function pane(x, y, r, l) { [15, 6, 0].forEach(function (b) { g.shadowBlur = b; g.globalAlpha = b ? .6 : 1; g.beginPath(); g.moveTo(x - r, y + l); g.lineTo(x - r, y); g.quadraticCurveTo(x - r, y - r, x, y - r * 1.7); g.quadraticCurveTo(x + r, y - r, x + r, y); g.lineTo(x + r, y + l); g.fill(); }); }
      pane(256, 246, 16, 40); [214, 298].forEach(function (x) { pane(x, 226, 7, 14); }); [146, 170, 342, 366].forEach(function (x) { pane(x, 258, 6, 13); }); [100, 412].forEach(function (x) { pane(x, 202, 4.5, 12); }); [196, 316].forEach(function (x) { pane(x, 168, 4, 11); });
    });
    var az = .128, D = 285, m = new THREE.Mesh(new THREE.PlaneGeometry(27, 20.25), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: t }, uW: { value: win }, uSun: { value: sun }, uM: U.uM, uMA: U.uMA },
      vertexShader: 'varying vec2 vU; varying vec3 vD; void main(){ vU=uv; vD=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vU; varying vec3 vD; uniform sampler2D uT,uW; uniform vec3 uSun; uniform float uM,uMA; void main(){ float a=texture2D(uT,vU).a; float s=max(dot(normalize(vD),uSun),0.); vec3 c=vec3(.5,.18,.27)*(.75+.5*pow(s,6.)); if(uM>=0.){ float y=mix(.84,.16,smoothstep(0.,.5,uM)); vec2 q=(vU-vec2(.5,y))*vec2(1.33,1.); c+=vec3(1.,.62,.24)*exp(-dot(q,q)*26.)*exp(-uM*1.9)*.42*uMA; float w=texture2D(uW,vU).a*smoothstep(.12,.5,uM)*(1.-smoothstep(1.7,2.9,uM))*uMA; c=mix(c,mix(vec3(1.,.55,.16),vec3(1.,.86,.5),w*w),w); a=max(a,w*.9); } gl_FragColor=vec4(c,a); }' }));
    m.position.set(Math.sin(az) * D, D * .0935 + 5.6, -Math.cos(az) * D); m.lookAt(0, m.position.y, 0); m.renderOrder = -1; scene.add(m); tip.copy(m.position); tip.y += 6.8;
  })();

  /* manta rays gliding across the sunset, as silhouettes */
  var mantas = [];
  (function () {
    var p = [], ix = [], NU = 48, NV = 10, i, j;
    for (i = 0; i <= NU; i++) for (j = 0; j <= NV; j++) {  // wings and body: x is forward, z is out along the wing
      var u = i / NU * 2 - 1, a = Math.abs(u), lead = .52 - .16 * a - .74 * Math.pow(a, 2.3), trail = -.62 + .27 * Math.sin(Math.PI * Math.pow(a, .62)) + .2 * a;
      p.push(trail + (Math.max(lead, trail) - trail) * j / NV, 0, u * 1.3);
    }
    for (i = 0; i < NU; i++) for (j = 0; j < NV; j++) { var q = i * (NV + 1) + j; ix.push(q, q + 1, q + NV + 1, q + 1, q + NV + 2, q + NV + 1); }
    function strip(f, n) { var o = p.length / 3; for (var k = 0; k <= n; k++) { var r = f(k / n); p.push(r[0], 0, r[1] - r[2], r[0], 0, r[1] + r[2]); if (k < n) { var m = o + k * 2; ix.push(m, m + 1, m + 2, m + 1, m + 3, m + 2); } } }
    [-1, 1].forEach(function (d) { strip(function (t) { return [.42 + t * .36, d * (.17 - .05 * t * t), .062 * (1 - t * .6)]; }, 6); });  // head fins
    strip(function (t) { return [-.55 - t * 1.35, 0, .032 * (1 - t * .8)]; }, 16);  // tail
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    // dir, seconds to cross, starting point, base height, climb, depth, size
    [[1, 80, .24, 13.2, 4.5, -84, 6.4], [1, 80, .12, 13.5, 6, -106, 4.8]].forEach(function (d, k) {
      var m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uPh: { value: k * 2.3 } },
        vertexShader: 'uniform float uTime,uPh; varying float vS; void main(){ vec3 p=position; float a=abs(p.z)/1.3; float w=uTime*.85+uPh; p.y+=sin(w-a*1.3+p.x*.9)*.34*pow(a,1.6)+.06*a; if(p.x<-.55){ float t=(-.55-p.x); p.y+=sin(w*.8-t*2.6)*.13*t; p.z+=sin(w*.5-t*2.)*.12*t; } vS=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
        fragmentShader: 'varying float vS; void main(){ gl_FragColor=vec4(mix(vec3(.15,.05,.17),vec3(.3,.1,.22),vS),.9); }' }));
      m.frustumCulled = false; m.renderOrder = 1; scene.add(m); mantas.push({ m: m, d: d, k: k });
    });
  })();
  function glide(time) {
    mantas.forEach(function (o) {
      var d = o.d, t = (time / d[1] + d[2]) % 1, half = Math.tan(camera.fov * Math.PI / 360) * Math.min(camera.aspect, 2.4) * (6 - d[5]) + d[6] * 2, up = Math.sin(t * Math.PI);
      o.m.position.set(d[0] * (t * 2 - 1) * half, d[3] + d[4] * up + Math.sin(time * .4 + o.k * 2) * .8, d[5]);
      o.m.scale.setScalar(d[6] * (camera.aspect < 1 ? .72 : 1));
      o.m.rotation.set(0, 0, 0); o.m.rotation.order = 'YZX';
      o.m.rotation.y = d[0] > 0 ? .12 : Math.PI - .12; o.m.rotation.z = .1 + Math.cos(t * Math.PI) * .24 + Math.sin(time * .19 + o.k * 2) * .07; o.m.rotation.x = d[0] * (1.12 + Math.sin(time * .23 + o.k) * .16);  // banked so the wings read from the ground
    });
  }

  var tp = new THREE.Vector3();
  var P0 = new THREE.Vector3(), P1 = C.clone().addScaledVector(N, 3.4), P2 = C.clone().addScaledVector(N, .2);
  var L0 = new THREE.Vector3(), look = new THREE.Vector3(), proj = new THREE.Vector3();
  return {
    bloom: U.uBloom, flower: flower, flowerPR: flowerPR, open: U.uOpen, pull: U.uPull, glass: glass,
    magic: U.uM, magicFade: U.uMA, RUNS: RUNS, tip: function () { tp.copy(tip).project(camera); return [(tp.x * .5 + .5) * innerWidth, (.5 - tp.y * .5) * innerHeight]; },
    scene: scene, camera: camera, lens: lens, fly: fly, wide: true,
    resize: function (w, h) { view.value.set(w, h);
      camera.aspect = w / h; this.wide = w / h > 1; camera.fov = this.wide ? 60 : 72; camera.updateProjectionMatrix();
      if (this.wide) { P0.set(0, 1.62, 5.7); L0.set(0, 1.42, 0); } else { P0.set(0, 1.9, 6.2); L0.set(0, 1.15, 0); }
    },
    /* t: 0 standing in the grass, 1 at the surface of the lens */
    update: function (t, time, px, py) {
      U.uTime.value = time; glide(time);
      var e = t * t * (1.9 - .9 * t), k = 1 - e;
      camera.position.set(0, 0, 0).addScaledVector(P0, k * k).addScaledVector(P1, 2 * k * e).addScaledVector(P2, e * e);
      camera.position.x += px * .28 * k; camera.position.y += py * .1 * k + Math.sin(time * .7) * .012 * k;
      look.copy(L0).lerp(C, Math.min(1, t * 1.7 * (1.6 - .6 * Math.min(1, t * 1.7)))); camera.lookAt(look); camera.updateMatrixWorld();
      var d = camera.position.distanceTo(C), m = lens.material.uniforms;
      proj.copy(C).project(camera); m.uC.value.set(proj.x * .5 + .5, proj.y * .5 + .5);
      m.uZoom.value = Math.min(2.4, .44 * 2 * Math.tan(camera.fov * Math.PI / 360) * Math.min(1, camera.aspect) * d / R);
      m.uWarp.value = Math.min(1, Math.max(0, (d - .35) / 2.2));
      var q = Math.min(1, Math.max(0, (t - .12) / .4)); m.uMix.value = q * q * (3 - 2 * q);
      return d < .42;  // the lens now covers the whole screen
    }
  };
};
