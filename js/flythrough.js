(function () {
  var root = document.documentElement, rail = document.getElementById('rail');
  var panels = [].slice.call(rail.children), n = panels.length;
  var links = [].slice.call(document.querySelectorAll('#stations a'));
  var mark = document.querySelector('.mark'), hint = document.getElementById('hint');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  root.classList.add('fly');
  var world = document.getElementById('world'); world.appendChild(rail);
  document.getElementById('spacer').style.height = (n * 90) + 'vh';
  var cur = 0, tgt = 0, px = 0, py = 0, mode = 'css', gl, glc, GL;

  function maxScroll() { return Math.max(1, root.scrollHeight - innerHeight); }
  function go(i) { scrollTo({ top: maxScroll() * i / (n - 1), behavior: 'smooth' }); }
  links.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); go(i); }); });
  if (mark) mark.addEventListener('click', function (e) { e.preventDefault(); go(0); });
  panels.forEach(function (p, i) { p.addEventListener('focusin', function () { if (Math.abs(cur - i) > .5) go(i); }); });
  addEventListener('pointermove', function (e) { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; });
  var start = links.map(function (a) { return a.getAttribute('href'); }).indexOf(location.hash);
  if (start > 0) setTimeout(function () { scrollTo(0, maxScroll() * start / (n - 1)); }, 0);

  /* A panel you have passed clears away quickly so it never covers the next one. An approaching panel fades in gently. */
  function alpha(d) { return d > 0 ? Math.max(0, 1 - d * 3) : Math.max(0, 1 + d * 1.1); }

  /* Default and fallback: CSS 3D transforms */
  function css(f) {
    panels.forEach(function (p, i) {
      var d = f - i, a = alpha(d), s = i % 2 ? 1 : -1;
      p.style.opacity = a;
      p.style.visibility = a > 0 ? 'visible' : 'hidden';
      p.style.pointerEvents = a > .6 ? 'auto' : 'none';
      p.style.transform = 'translate(-50%,-50%) translate3d(' + (s * 6) + 'vw,0,' + (d * 640) + 'px) rotateY(' + (-s * 5 - d * 3) + 'deg)';
    });
    rail.style.transform = 'rotateX(' + (-py * 3) + 'deg) rotateY(' + (px * 4) + 'deg)';
  }

  /* Enhancement: HTML-in-Canvas. Each panel becomes a WebGL texture. Needs Chrome with the origin trial or the flag. */
  function persp(f, a, nr, fr) { var t = 1 / Math.tan(f / 2), q = 1 / (nr - fr); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + nr) * q, -1, 0, 0, 2 * fr * nr * q, 0]); }
  function trs(x, y, z, sx, sy) { return new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }

  function fallback() {
    mode = 'css'; root.classList.remove('gl');
    if (glc && glc.parentNode) glc.remove();
    panels.forEach(function (p) { rail.appendChild(p); p.style.transform = ''; });
  }
  function tryGL() {
    if (!matchMedia('(min-width: 900px)').matches) return;
    try {
      glc = document.createElement('canvas'); glc.id = 'gl';
      var modern = 'content' in HTMLCanvasElement.prototype;
      glc.setAttribute(modern ? 'content' : 'layoutsubtree', modern ? 'drawable' : '');
      gl = glc.getContext('webgl2');
      if (!gl || !gl.texElementImage2D || !glc.getElementTransform) { glc = null; return; }
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;uniform mat4 m;out vec2 v;void main(){v=vec2(a.x+.5,.5-a.y);gl_Position=m*vec4(a,0.,1.);}'));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;in vec2 v;uniform sampler2D t;uniform float o;out vec4 c;void main(){vec4 x=texture(t,v);c=vec4(x.rgb*o,x.a*o);}'));
      gl.linkProgram(pr); gl.useProgram(pr);
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      GL = { m: gl.getUniformLocation(pr, 'm'), o: gl.getUniformLocation(pr, 'o'), tex: [] };
      document.body.appendChild(glc);
      panels.forEach(function (p) {
        glc.appendChild(p);
        var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        GL.tex.push(t);
      });
      root.classList.add('gl'); mode = 'gl';
      glc.addEventListener('paint', function () {
        try {
          panels.forEach(function (p, i) {
            gl.bindTexture(gl.TEXTURE_2D, GL.tex[i]);
            try { gl.texElementImage2D(gl.TEXTURE_2D, gl.RGBA8, p); }
            catch (e) { gl.texElementImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p); }
          });
        } catch (e) { fallback(); }
      });
      if (glc.requestPaint) glc.requestPaint();
    } catch (e) { fallback(); }
  }

  function draw(f) {
    var dpr = devicePixelRatio || 1, W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    if (glc.width !== W) { glc.width = W; glc.height = H; if (glc.requestPaint) glc.requestPaint(); }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    var asp = W / H, fov = 50 * Math.PI / 180, D0 = 2.4, GAP = 3;
    var sw = Math.min(2.0, asp * 2 * D0 * Math.tan(fov / 2) * .9), shh = sw * 560 / 900, P = persp(fov, asp, .1, 60);
    for (var i = n - 1; i >= 0; i--) {
      var d = f - i, a = alpha(d), p = panels[i];
      p.style.pointerEvents = a > .6 ? 'auto' : 'none';
      if (a <= 0) continue;
      var M = mul(P, trs((i % 2 ? .4 : -.4) - px * .3, py * .2, d * GAP - D0, sw, shh));
      gl.bindTexture(gl.TEXTURE_2D, GL.tex[i]); gl.uniformMatrix4fv(GL.m, false, M); gl.uniform1f(GL.o, a);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      var w = p.offsetWidth, h = p.offsetHeight;
      var norm = new DOMMatrix().scale(1 / w, -1 / h, 1).translate(-w / 2, -h / 2);
      var vp = new DOMMatrix().translate(W / 2, H / 2).scale(W / 2, -H / 2, 1);
      var t = glc.getElementTransform(p, vp.multiply(new DOMMatrix(Array.from(M))).multiply(norm));
      if (t) p.style.transform = t.toString();
    }
  }

  tryGL();
  (function loop() {
    var max = maxScroll();
    tgt = scrollY / max * (n - 1);
    cur += (tgt - cur) * .08;
    try { mode === 'gl' ? draw(cur) : css(cur); } catch (e) { if (mode === 'gl') fallback(); }
    panels.forEach(function (p, i) { p.classList.toggle('here', Math.abs(cur - i) < .5); });
    links.forEach(function (a, i) { a.setAttribute('aria-current', Math.abs(cur - i) < .5 ? 'true' : 'false'); });
    if (hint && scrollY > 40) hint.style.opacity = 0;
    requestAnimationFrame(loop);
  })();
})();
