/* Gunther, the cosmic panther. A smooth body built from joints, so he can walk, gallop, nudge, leap, lie down and sleep.
   Joints: 0-3, 4-7 front legs, 8-11, 12-15 hind legs (hip, knee, ankle, paw), 16-19 tail, 20 head, 21 pelvis, 22 chest. */
SJ.Gunther = function (tex, T, bendy) {
  var V3 = THREE.Vector3, GY = -1.24;
  function blank() { var j = []; for (var i = 0; i < 23; i++) j.push(new V3()); return { j: j, h: new V3(0, 0, 1) }; }  // h: head pitch, head turn, eyes open
  var cur = blank(), tmp = blank(), U = { uTime: T, uJ: { value: cur.j }, uH: { value: cur.h }, uNeb: { value: tex }, uCam: { value: new V3() }, uPM: { value: new THREE.Matrix4() }, uFade: { value: 1 }, uBend: { value: 0 } };
  var box = new THREE.BoxGeometry(6.6, 4, bendy ? 4 : 1.9); if (bendy) box.translate(0, 0, 1);  // room for him to curl into
  var mesh = new THREE.Mesh(box, new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, uniforms: U, extensions: { fragDepth: true },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vP; uniform vec3 uJ[23]; uniform vec3 uCam,uH; uniform float uTime,uFade,uBend; uniform mat4 uPM; uniform sampler2D uNeb;\n' + SJ.noise + [
      'float sm(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }',
      'float el(vec3 p,vec3 r){ float k=length(p/r); return k*(k-1.)/length(p/(r*r)); }',
      'float cp(vec3 p,vec3 a,vec3 b,float r,float s){ vec3 q=p-a,d=b-a; float h=clamp(dot(q,d)/max(dot(d,d),1e-4),0.,1.); return length(q-d*h)-mix(r,s,h); }',
      'float leg(vec3 p,vec3 a,vec3 b,vec3 c,vec3 d,float r){ float f=cp(p,a,b,r,r*.52); f=sm(f,cp(p,b,c,r*.5,r*.36),.07); f=sm(f,cp(p,c,d,r*.36,r*.34),.05); return sm(f,el(p-d-vec3(.075,-.01,0.),vec3(.155,.075,.095)),.05); }',
      'vec3 hd(vec3 p){ vec3 q=(p-uJ[20])/1.16; float c=cos(uH.y),s=sin(uH.y); q=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z); c=cos(uH.x); s=sin(uH.x); return vec3(c*q.x+s*q.y,-s*q.x+c*q.y,q.z); }',
      // the spine: bends the straight body around a circle on his inner side. w: how much that squeezes distances
      'vec3 bend(vec3 p,out float w){ w=1.; if(uBend<.004) return p; float R=1./uBend, z=R-p.z, q=length(vec2(p.x,z)); w=clamp(q*uBend,.22,1.); return vec3(atan(p.x,z)*R,p.y,R-q); }',
      'float body(vec3 p){ vec3 P=uJ[21],C=uJ[22]; float f=el(p-C,vec3(.8,.44,.33)); f=sm(f,el(p-P,vec3(.52,.4,.3)),.35); f=sm(f,cp(p,P+vec3(.15,.02,0.),C+vec3(-.08,.04,0.),.3,.34),.2);',
      ' f=sm(f,el(p-C-vec3(.28,.25,0.),vec3(.27,.23,.24)),.18); f=sm(f,cp(p,C+vec3(.42,.1,0.),uJ[20]+vec3(-.12,-.03,0.),.29,.2),.2);',
      ' vec3 q=hd(p); q.z=abs(q.z); float d=el(q,vec3(.29,.235,.215)); d=sm(d,el(q-vec3(.23,-.085,0.),vec3(.17,.115,.115)),.09); d=sm(d,el(q-vec3(.12,-.12,.07),vec3(.17,.1,.1)),.07); d=sm(d,cp(q,vec3(.08,.09,.03),vec3(.3,-.01,.0),.07,.055),.06);',
      ' d=sm(d,el(q-vec3(-.09,.235,.135),vec3(.055,.115,.075)),.045); f=sm(f,d*1.16,.12);',
      ' f=sm(f,leg(p,uJ[0],uJ[1],uJ[2],uJ[3],.2),.1); f=sm(f,leg(p,uJ[4],uJ[5],uJ[6],uJ[7],.2),.1); f=sm(f,leg(p,uJ[8],uJ[9],uJ[10],uJ[11],.27),.1); f=sm(f,leg(p,uJ[12],uJ[13],uJ[14],uJ[15],.27),.1);',
      ' float t=cp(p,P+vec3(-.37,.1,0.),uJ[16],.1,.075); t=sm(t,cp(p,uJ[16],uJ[17],.07,.062),.09); t=sm(t,cp(p,uJ[17],uJ[18],.062,.06),.09); t=sm(t,cp(p,uJ[18],uJ[19],.06,.052),.09); return sm(f,t,.08); }',
      'float map(vec3 p){ float w; vec3 q=bend(p,w); return body(q)*w; }',
      'vec3 gal(vec2 p,vec2 c,float s,float a,float k,vec3 col){ p=(p-c)/s; float ca=cos(a),sa=sin(a); p=mat2(ca,-sa,sa,ca)*p; p.y/=k; float r=length(p); float th=atan(p.y,p.x); float arm=pow(.5+.5*cos(2.*th-5.5*log(r+.06)+uTime*.35),2.); return (col*arm*exp(-r*2.6)*1.7+vec3(1.,.92,.78)*exp(-r*r*34.)*1.4)*smoothstep(1.3,.5,r); }',
      'float stars(vec2 p,float s,float th){ p*=s; vec2 i=floor(p); float h=hash(vec3(i,s)); vec2 o=vec2(hash(vec3(i,s+3.)),hash(vec3(i,s+7.)))*.6+.2; float d=length(fract(p)-o); return step(th,h)*(smoothstep(.13,.0,d)+.22*smoothstep(.4,0.,d))*(.55+.45*sin(uTime*1.7+h*90.)); }',
      'void depth(vec3 p){ vec4 c=uPM*vec4(p,1.); gl_FragDepthEXT=clamp(c.z/c.w*.5+.5,0.,1.); }',
      'void main(){ vec3 rd=normalize(vP-uCam), ro=vP; float t=0.,d=1.,mn=9.,tc=0.; bool hit=false; for(int i=0;i<72;i++){ d=map(ro+rd*t); if(d<mn){mn=d;tc=t;} if(d<.004){hit=true;break;} t+=min(d*.88,.5); if(t>7.) break; }',
      ' if(!hit){ float g=exp(-max(mn,0.)*15.)*.34*smoothstep(1.98,1.6,abs(vP.y))*smoothstep(3.28,2.8,abs(vP.x))*uFade*(uBend>.004?.7:1.); if(g<.012) discard; vec3 c=mix(vec3(.25,.4,1.),vec3(.8,.35,1.),.5+.5*sin(vP.x*1.4)); depth(ro+rd*(tc+.5)); gl_FragColor=vec4(c,g); return; }',
      ' vec3 p=ro+rd*t; depth(p); vec2 e=vec2(.006,-.006); vec3 n=normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); float nv=max(dot(n,-rd),0.);',
      ' float bw; vec3 pw=p; p=bend(p,bw); vec2 b=p.xy, w=b+vec2(sin(uTime*.05)*.3,0.); vec3 c=vec3(.018,.012,.06); vec3 nb=texture2D(uNeb,w*.17+vec2(.52,.5)).rgb; c+=pow(nb,vec3(.8))*vec3(.85,.75,1.25); float cl=fbm(vec3(w*1.7,uTime*.04)); c+=mix(vec3(.38,.08,.62),vec3(.05,.32,.72),smoothstep(-1.4,1.6,w.x+cl))*pow(cl,1.7)*1.15;',
      ' c+=gal(b,uJ[22].xy+vec2(.04,.03),.52,.5,.62,vec3(.45,.65,1.)); c+=gal(b,uJ[21].xy+vec2(-.03,.02),.4,-.6,.55,vec3(1.,.5,.85)); c+=gal(b,mix(uJ[21].xy,uJ[22].xy,.5)+vec2(0.,.08),.24,.2,.4,vec3(1.,.75,.45));',
      ' c+=vec3(.9,.95,1.)*(stars(w,9.,.5)*1.1+stars(w+3.,19.,.55)*.8+stars(w+8.,4.6,.72)*1.2); c+=vec3(.1,.14,.42)*smoothstep(.75,.3,length(p-uJ[20])); c*=.42+.75*nv;',
      ' float rim=pow(1.-nv,2.4); c+=mix(vec3(.3,.75,1.),vec3(.95,.45,1.),smoothstep(-1.5,2.,p.x))*rim*1.05+vec3(1.,.75,.5)*pow(1.-nv,4.)*max(n.x+n.y*.5,0.)*.5;',
      ' vec3 q=hd(p); q.z=abs(q.z); vec3 eo=q-vec3(.2,.055,.135); float op=max(uH.z,.12); float ey=length(eo*vec3(1.,1.35/op,1.)); float on=smoothstep(.2,.7,uH.z);',
      ' c=mix(c,mix(vec3(.02,.02,.08),vec3(.35,1.,.72),on),smoothstep(.05,.03,ey)); c+=vec3(.2,1.,.65)*exp(-length(eo)*17.)*.65*on; c=mix(c,vec3(0.),on*smoothstep(.014,.006,length((q-vec3(.215,.055,.16)).xy*vec2(1.7,.6)))); c=mix(c,vec3(.02,.01,.05),smoothstep(.05,.03,length(q-vec3(.395,-.055,0.))));',
      ' float er=length((q-vec3(-.06,.27,.135))*vec3(1.,.62,1.1)); c=mix(c,vec3(1.,.58,.88),smoothstep(.085,.04,er)*.6); gl_FragColor=vec4(c,uFade); }'].join('\n')
  }));
  mesh.renderOrder = 6; mesh.frustumCulled = false;
  var g = new THREE.Group(); g.add(mesh);

  function ik(o, a, tx, ty, l1, l2, dir) { var dx = tx - a.x, dy = ty - a.y, D = Math.max(.12, Math.min(Math.sqrt(dx * dx + dy * dy), (l1 + l2) * .998)), an = Math.atan2(dy, dx), c = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D)))); o.set(a.x + Math.cos(an + dir * c) * l1, a.y + Math.sin(an + dir * c) * l1, a.z); }
  function front(J, j, z, sx, sy, fx, fy, curl) { J[j].set(sx, sy, z); J[j + 3].set(fx, fy, z); J[j + 2].set(fx - .05 - curl * .13, fy + .2 + curl * .03, z); ik(J[j + 1], J[j], J[j + 2].x, J[j + 2].y, .56, .56, -1); }
  function hind(J, j, z, sx, sy, fx, fy, curl) { J[j].set(sx, sy, z); J[j + 3].set(fx, fy, z); J[j + 2].set(fx - .2 - curl * .06, fy + .34 - curl * .06, z); ik(J[j + 1], J[j], J[j + 2].x, J[j + 2].y, .52, .54, 1); }
  function step(ph, stride, lift) { ph -= Math.floor(ph); if (ph < .62) return [stride * (.5 - ph / .62), 0]; var s = (ph - .62) / .38; return [stride * (-.5 + s * s * (3 - 2 * s)), Math.sin(s * Math.PI) * lift]; }
  function set(J, a) { for (var i = 0; i < a.length; i += 4) J[a[i]].set(a[i + 1], a[i + 2], a[i + 3]); }
  var sin = Math.sin, cos = Math.cos;
  var POSE = {
    walk: function (o, c, t) {
      var J = o.j, b = sin(c * 12.566) * .018; J[21].set(-1.05, .06 + b, 0); J[22].set(.58, .02 + b, 0);
      [[0, .17, .75], [4, -.17, .25]].forEach(function (L) { var s = step(c + L[2], .95, .24); front(J, L[0], L[1], .86 + s[0] * .1, -.05 + b, .92 + s[0], GY + s[1] + .07, s[1] / .24); });
      [[8, .16, .5], [12, -.16, 0]].forEach(function (L) { var s = step(c + L[2], 1, .2); hind(J, L[0], L[1], -1.12 + s[0] * .06, -.02 + b, -1.12 + s[0], GY + s[1] + .07, s[1] / .2); });
      var w = t * 1.5; set(J, [16, -1.84, -.06 + sin(w) * .05, sin(w * .6) * .08, 17, -2.22, -.27 + sin(w - .6) * .1, sin(w * .6 - .5) * .14, 18, -2.6, -.29 + sin(w - 1.2) * .15, sin(w * .6 - 1) * .18, 19, -2.92, -.1 + sin(w - 1.8) * .2, sin(w * .6 - 1.5) * .2]);
      J[20].set(1.86, .36 + b * 1.4 + sin(t * .5) * .03, 0); o.h.set(0, 0, 1);
    },
    gallop: function (o, c, t) {
      var J = o.j, a = c * 6.283, f = cos(a), y = sin(a + .6) * .1; J[21].set(-.98 + f * .14, .06 + y - f * .08, 0); J[22].set(.56 - f * .1, .06 + y + f * .06, 0);
      [[0, .17, 0], [4, -.17, .55]].forEach(function (L) { var k = a - L[2]; front(J, L[0], L[1], J[22].x + .28, J[22].y - .07, .98 + cos(k) * .92, GY + .45 - sin(k) * .4 + y, Math.max(0, -sin(k)) * 1.6); });
      [[8, .16, 2.7], [12, -.16, 3.15]].forEach(function (L) { var k = a - L[2]; hind(J, L[0], L[1], J[21].x - .07, J[21].y - .08, -1.1 + cos(k) * .95, GY + .42 - sin(k) * .36 + y, Math.max(0, -sin(k)) * 1.4); });
      var P = J[21]; set(J, [16, P.x - .78, P.y + .16, 0, 17, P.x - 1.18, P.y + .2 - y, .03, 18, P.x - 1.56, P.y + .12 + y * 1.5, .06, 19, P.x - 1.9, P.y + .2 + y * 2.4, .06]);
      J[20].set(1.9 - f * .06, .32 + y * .5, 0); o.h.set(-.08, 0, 1);
    },
    stand: function (o, n, t) {  // n: how hard he is pressing his head forward
      var J = o.j, b = sin(t * 1.7) * .012, l = n * .1; J[21].set(-1.05 + l, .06 + b, 0); J[22].set(.58 + l, .03 + b - n * .05, 0);
      front(J, 0, .17, .86 + l, -.05, 1.0, GY + .07, 0); front(J, 4, -.17, .86 + l, -.05, .72, GY + .07, 0); hind(J, 8, .16, -1.12 + l, -.02, -1.02, GY + .07, 0); hind(J, 12, -.16, -1.12 + l, -.02, -1.38, GY + .07, 0);
      var w = t * 1.3; set(J, [16, -1.72, .42, sin(w) * .05, 17, -1.84, .84, sin(w - .5) * .12, 18, -1.78 + sin(w) * .05, 1.24, sin(w - 1) * .18, 19, -1.52 + sin(w - .6) * .12, 1.5, sin(w - 1.5) * .2]);  // tail up: happy cat
      J[20].set(1.82 + n * .26, .36 - n * .06 + b, 0); o.h.set(n * .42, 0, 1 - n * .85);
    },
    leap: function (o, c, t) {
      var J = o.j; J[21].set(-1.1, -.02, 0); J[22].set(.6, .08, 0); front(J, 0, .15, .9, 0, 1.86, .02, 0); front(J, 4, -.15, .9, 0, 1.78, -.16, 0);
      J[2].set(1.62, .03, .15); J[6].set(1.54, -.13, -.15); set(J, [8, -1.18, -.1, .16, 9, -1.5, -.48, .16, 10, -2.02, -.5, .16, 11, -2.3, -.62, .16, 12, -1.18, -.1, -.16, 13, -1.42, -.55, -.16, 14, -1.92, -.68, -.16, 15, -2.18, -.84, -.16]);
      set(J, [16, -1.86, .2, 0, 17, -2.24, .34, 0, 18, -2.6, .38, 0, 19, -2.95, .3, 0]); J[20].set(1.86, .38, 0); o.h.set(.05, 0, 1);
    },
    lie: function (o, c, t) {  // curled down with his chin on his paws, tail over the edge
      var J = o.j, b = sin(t * 1.15) * .022; J[21].set(-1, -.8 + b, 0); J[22].set(.45, -.83 + b, 0);
      set(J, [0, .78, -.9, .2, 1, .66, -1.1, .3, 2, 1.2, -1.15, .26, 3, 1.62, -1.17, .2, 4, .78, -.9, -.18, 5, .7, -1.1, -.26, 6, 1.2, -1.15, -.22, 7, 1.68, -1.17, -.14,
        8, -1.05, -.86, .2, 9, -.52, -.92, .36, 10, -.98, -1.12, .4, 11, -.5, -1.17, .42, 12, -1.05, -.86, -.18, 13, -.55, -.95, -.32, 14, -1, -1.12, -.34, 15, -.6, -1.17, -.34]);
      var w = t * .9, s = sin(w) * .1; set(J, [16, -1.7, -1.02, .06, 17, -2.02, -1.22, .22, 18, -2.12 + s * .4, -1.52, .32, 19, -2 + s, -1.8, .34]);
      J[20].set(1.5, -.9 + b * .5, .06); o.h.set(-.1, .3, 0);
    },
    circle: function (o, c, t) {  // walking the ring: head low, nose turned in toward his own tail
      POSE.walk(o, c, t); var J = o.j; J[20].x = 1.8; J[20].y -= .3; J[20].z = .1; o.h.set(-.32, .5, 1); var w = t * 1.4;
      set(J, [16, -1.78, .02, .04, 17, -2.08, -.18, .12, 18, -2.34 , -.26 + sin(w) * .08, .2, 19, -2.56, -.16 + sin(w - .7) * .12, .26]);
    },
    curl: function (o, c, t) {  // the ball: chin down, paws tucked, tail round to the nose
      var J = o.j, b = sin(t * 1.1) * .024; J[21].set(-1, -.8 + b, 0); J[22].set(.45, -.82 + b, 0);
      set(J, [0, .78, -.9, .16, 1, .62, -1.08, .24, 2, 1.1, -1.12, .44, 3, 1.5, -1.14, .42, 4, .78, -.9, -.14, 5, .64, -1.08, -.12, 6, 1.1, -1.14, .02, 7, 1.42, -1.17, .06,
        8, -1.02, -.86, .18, 9, -.5, -.92, .3, 10, -.92, -1.1, .46, 11, -.4, -1.14, .5, 12, -1.02, -.86, -.16, 13, -.52, -.92, -.18, 14, -.96, -1.12, -.14, 15, -.5, -1.17, -.1]);
      var f = Math.pow(Math.max(0, sin(t * .5)), 12) * sin(t * 7) * .05; set(J, [16, -1.6, -1, -.16, 17, -1.82, -1.12, -.22, 18, -2, -1.13, -.2, 19, -2.15, -1.1 + Math.abs(f), -.12 + f]);
      J[20].set(1.72, -.56 + b * .6, -.1); o.h.set(-.5, -.3, 0);
    },
    branch: function (o, c, t) {  // draped over a branch, legs and tail hanging
      var J = o.j, b = sin(t * 1.05) * .02, s = sin(t * .8) * .05, s2 = sin(t * .7 + 1) * .05; J[21].set(-1.02, -.06 + b, 0); J[22].set(.56, -.1 + b, 0);
      set(J, [0, .82, -.22, .2, 1, .92, -.66, .38, 2, .9 + s, -1.08, .4, 3, .96 + s * 1.6, -1.3, .4, 4, .82, -.2, -.16, 5, 1.1, -.42, -.2, 6, 1.6, -.46, -.12, 7, 1.98, -.5, -.06,
        8, -1.08, -.16, .2, 9, -.84, -.6, .38, 10, -1.1 + s2, -1.02, .4, 11, -1.02 + s2 * 1.6, -1.26, .4, 12, -1.08, -.16, -.16, 13, -.7, -.34, -.28, 14, -1, -.42, -.3, 15, -.7, -.46, -.3]);
      var w = t * .75; set(J, [16, -1.62, -.26, .1, 17, -1.78, -.72, .2, 18, -1.76 + sin(w) * .1, -1.22, .22, 19, -1.58 + sin(w - .5) * .22, -1.62, .22]);
      J[20].set(1.66, -.2 + b * .6, .1); o.h.set(-.16, .42, 0);
    }
  };
  var inv = new THREE.Matrix4(), vm = new THREE.Matrix4();
  return {
    g: g, mesh: mesh, head: cur.h, fade: U.uFade, spine: U.uBend, ground: GY,
    pose: function (name, phase, t) { POSE[name](cur, phase, t); },
    blend: function (name, phase, t, k) { if (k <= 0) return; POSE[name](tmp, phase, t); for (var i = 0; i < 23; i++) cur.j[i].lerp(tmp.j[i], k); cur.h.lerp(tmp.h, k); },
    sync: function (camera) { g.updateMatrixWorld(true); inv.copy(mesh.matrixWorld).invert(); U.uCam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv); vm.copy(camera.matrixWorld).invert(); U.uPM.value.multiplyMatrices(camera.projectionMatrix, vm).multiply(mesh.matrixWorld); }
  };
};

/* His spot on the Connect card: walk in, turn round and round into a tighter ring, fold down into a curl, sleep. A small canvas so he can sit on top of the page. */
SJ.Nap = function (canvas, reduce) {
  var R, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24.6, 1, .1, 60), T = { value: 0 }, tex, G, tau = 0, on = false, ph = 0;
  function init() {
    try { R = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, premultipliedAlpha: false }); } catch (e) { return false; }
    R.setClearColor(0, 0); tex = new THREE.TextureLoader().load('nebula.jpg'); tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping; G = SJ.Gunther(tex, T, true); scene.add(G.g); size(); return true;
  }
  function size() { if (!R) return; var w = canvas.clientWidth || 380, h = canvas.clientHeight || 260; R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  addEventListener('resize', size);
  var sm = function (a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function draw(dt, time) {
    T.value = time; tau += dt; var t = reduce ? 99 : tau, X = .25, W = 2.6, C = 7, r0 = 1.2, rate = 1;
    var u = Math.min(1, Math.max(0, (t - W) / C)), a = (u - .12 * u * u * u) / .88 * (Math.PI * 3 + .4);       // one and a half laps, slowing at the end
    var k = sm(W - .5, W + 1.1, t) / r0, tight = sm(W + C * .66, W + C + .9, t); k += (1.42 - 1 / r0) * tight;  // the ring tightens as he settles
    var r = 1 / Math.max(k, .001), x, z, yaw;
    if (t < W) { x = X + (W - t) * 1.65; z = r0; yaw = Math.PI; }
    else { r = r0 + (1 / 1.42 - r0) * tight; x = X - r * Math.sin(a); z = r * Math.cos(a); yaw = Math.atan2(Math.sin(a), -Math.cos(a)); }
    if (t > W + C + .2) rate = 0; else if (u > .7) rate = .75; ph += dt * rate * 1.05;
    var down = sm(W + C * .74, W + C + 1.3, t);
    G.spine.value = Math.max(0, k); G.pose('walk', ph, time); G.blend('circle', ph, time, sm(W - .4, W + 1, t)); G.blend('curl', 0, time, down); G.head.z = 1 - sm(W + C + 1.4, W + C + 3, t);
    G.fade.value = sm(0, .8, t); G.g.position.set(x, 0, z); G.g.rotation.y = yaw; cam.position.set(0, .06 + 4.88, 10.96); cam.lookAt(0, .06, 0); cam.updateMatrixWorld(); G.sync(cam); R.render(scene, cam);
    canvas.parentNode.classList.toggle('asleep', t > W + C + 3);
  }
  return {
    warm: function () { if (!R && init()) { on = true; tau = 0; draw(0, 0); on = false; } },  // get him ready before he is needed
    show: function (v) { if (v === on) return; on = v; if (v) { tau = 0; if (!R && !init()) { on = false; return; } size(); } else canvas.parentNode.classList.remove('asleep'); },
    tick: function (dt, time) { if (on) draw(dt, time); },
    still: function (t, time) { if (!R) init(); on = true; tau = t; ph = t * 1.05; draw(0, time); }
  };
};
