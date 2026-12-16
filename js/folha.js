/* Hero Bugss Ink: o card do feed impresso.
   A moldura de xilogravura (tirada dos cards dele) se imprime de cima para baixo, com a frente
   recortada pelo veio da madeira; depois a tatuagem. Cada troca de peça é uma nova impressão:
   uma frente de tinta preta com o veio avança e deixa a próxima foto.
   Celular: MP4 gravado deste mesmo shader (?rec=1); se o play() for recusado, cai no shader. */
(function () {
  var d = document, folha = d.getElementById('folha'), cv = d.getElementById('fGl'), vid = d.getElementById('fVideo');
  if (!folha) return;
  var PECAS = [
    ['h1', 'Oni com tantō'], ['h2', 'Fechamento de braço'], ['h3', 'Blackletter no pescoço'],
    ['h4', 'Polvo ornamental na mão'], ['h5', 'Gengar'], ['h6', 'Morcego no peito']
  ];
  var SEGURA = 4.0, TROCA = 1.1, PASSO = SEGURA + TROCA, INTRO = 1.6;
  var REC = /[?&]rec=1/.test(location.search);
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cel = matchMedia('(max-width:760px)').matches && !REC;

  function semGL() { folha.classList.add('sem-gl'); cv.hidden = true; }
  if (quieto) { semGL(); return; }

  function legenda(i) { folha.setAttribute('aria-label', PECAS[i][1] + ', tatuagem do Bugss Ink'); }
  legenda(0);

  if (cel && vid) {
    vid.hidden = false; cv.hidden = true;
    vid.src = 'img/hero/folha.mp4';
    var p = vid.play();
    if (p && p.catch) p.catch(function () { vid.hidden = true; cv.hidden = false; inicia(true); });
    return;
  }
  inicia(false);

  function inicia(semIntro) {
    var gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: REC });
    if (!gl) { semGL(); return; }
    var VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
    var FS = [
      'precision highp float;varying vec2 v;',
      'uniform sampler2D uA,uB,uF;uniform float uP,uI;uniform vec2 uR;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}',
      'float fbm(vec2 p){float s=0.,a=.5;for(int k=0;k<4;k++){s+=a*n(p);p*=2.03;a*=.5;}return s;}',
      /* veio: faixas onduladas como as barras entalhadas da moldura */
      'float veio(vec2 p){float w=p.y*24.+fbm(p*vec2(3.,7.))*7.+sin(p.x*8.)*.7;return .5+.5*sin(w*3.14159);}',
      'float frente(float c,float t,float g){return (1.-smoothstep(.0,.04,abs(c-t)))*smoothstep(.3,.6,g);}',
      'void main(){',
      ' vec2 uv=v;vec3 papel=vec3(1.),tinta=vec3(.051,.047,.051);',
      ' float g=veio(uv),g2=veio(uv*vec2(1.3,2.6)+.37);',
      ' float campo=uv.y*.74+g*.17+fbm(uv*5.)*.09;',
      ' float aa=10./uR.y;',
      ' float iF=clamp(uI*1.6,0.,1.),iA=clamp(uI*1.6-.6,0.,1.);',
      ' float tF=mix(-.14,1.14,iF),tA=mix(-.14,1.14,iA),tB=mix(-.14,1.14,uP);',
      ' vec2 q=(uv-vec2(.1,.0625))/vec2(.8,.875);',
      ' float den=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);',
      ' vec3 a=texture2D(uA,q).rgb,b=texture2D(uB,q).rgb;',
      ' float mA=1.-smoothstep(tA-aa,tA,campo),mB=1.-smoothstep(tB-aa,tB,campo);',
      ' vec3 c=mix(papel,a,mA*den);c=mix(c,b,mB*den);',
      ' float ink=0.;',
      ' if(iA>0.&&iA<1.)ink=max(ink,frente(campo,tA,g2));',
      ' if(uP>0.&&uP<1.)ink=max(ink,frente(campo,tB,g2));',
      ' c=mix(c,tinta,ink*den);',
      ' float f=texture2D(uF,uv).a,mF=1.-smoothstep(tF-aa,tF,campo);',
      ' c=mix(c,tinta,f*mF);',
      ' c*=1.-h(floor(uv*uR))*.025;',
      ' gl_FragColor=vec4(c,1.);}'
    ].join('\n');
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; }
    var pr;
    try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); }
    catch (e) { semGL(); return; }
    gl.useProgram(pr);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['uA', 'uB', 'uF', 'uP', 'uI', 'uR'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1); gl.uniform1i(U.uF, 2);

    function tex(fonte) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte); return t;
    }
    function carrega(src) {
      return new Promise(function (ok, erro) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = erro; im.src = src; });
    }
    var pequeno = innerWidth < 600 && !REC;
    var fotos = [], molde = null, texF = null, W = 0, H = 0;
    function foto(i) {
      if (!fotos[i]) fotos[i] = carrega('img/hero/' + PECAS[i][0] + (pequeno ? '-540' : '') + '.webp').then(tex);
      return fotos[i];
    }
    function mede() {
      var dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (!w || !h || (w === W && h === H)) return false;
      W = cv.width = w; H = cv.height = h; gl.viewport(0, 0, W, H); gl.uniform2f(U.uR, W, H);
      if (molde) {
        var c2 = d.createElement('canvas'); c2.width = W; c2.height = H;
        c2.getContext('2d').drawImage(molde, 0, 0, W, H);
        if (texF) gl.deleteTexture(texF);
        gl.activeTexture(gl.TEXTURE2); texF = tex(c2);
      }
      return true;
    }
    var atual = 0, tA = null, tB = null;
    function desenha(p, i) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tA);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tB || tA);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texF);
      gl.uniform1f(U.uP, p); gl.uniform1f(U.uI, i); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

    Promise.all([carrega('img/moldura.svg?v=2'), foto(0)]).then(function (r) {
      molde = r[0]; tA = r[1]; mede();
      foto(1);
      if (REC) {
        Promise.all(PECAS.map(function (_, i) { return foto(i); })).then(function (ts) {
          /* quadro determinístico do ciclo (para gravar o MP4 do celular) */
          window.__quadro = function (t) {
            mede();
            var k = Math.floor(t / PASSO) % PECAS.length, l = t - Math.floor(t / PASSO) * PASSO;
            tA = ts[k]; tB = ts[(k + 1) % PECAS.length];
            desenha(l < SEGURA ? 0 : ease(Math.min((l - SEGURA) / TROCA, 1)), 1);
          };
          window.__intro = function (t) { tA = ts[0]; tB = null; desenha(0, Math.min(t / INTRO, 1)); };
          window.__pronto = true;
        });
        return;
      }
      var t0 = performance.now(), fase = semIntro ? 'segura' : 'intro', tf = 0, naTela = true, raf = 0;
      function quadro(agora) {
        raf = 0;
        if (d.hidden || !naTela) return;
        mede();
        var s = (agora - t0) / 1000;
        if (fase === 'intro') {
          desenha(0, Math.min(s / INTRO, 1));
          if (s >= INTRO) { fase = 'segura'; t0 = agora; }
        } else if (fase === 'segura') {
          desenha(0, 1);
          if (s >= SEGURA) {
            var n = (atual + 1) % PECAS.length;
            foto(n).then(function (t) { tB = t; fase = 'troca'; t0 = performance.now(); foto((n + 1) % PECAS.length); });
            fase = 'espera';
          }
        } else if (fase === 'troca') {
          var x = Math.min(s / TROCA, 1); desenha(ease(x), 1);
          if (x >= 1) { atual = (atual + 1) % PECAS.length; tA = tB; tB = null; legenda(atual); fase = 'segura'; t0 = agora; }
        } else { desenha(0, 1); }
        pede();
      }
      function pede() { if (!raf) raf = requestAnimationFrame(quadro); }
      folha.classList.add('gl-on');
      pede();
      new IntersectionObserver(function (es) { naTela = es[0].isIntersecting; if (naTela) pede(); }).observe(folha);
      d.addEventListener('visibilitychange', function () { if (!d.hidden) pede(); });
      addEventListener('resize', function () { if (mede()) pede(); });
    }).catch(semGL);
  }
})();
