/* Backdrop: lines stream outward from the vanishing point as you scroll, so the page reads as travelling forward.
   Cobalt lines for most of the flight, orange lines hand over near the last station. Nothing moves on its own. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var c = document.createElement('canvas');
  c.id = 'backdrop'; c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
  document.body.insertBefore(c, document.body.firstChild);
  document.body.style.background = 'transparent';
  var g = c.getContext('2d'), W = 0, H = 0, N = 40, rays = [], px = 0, py = 0, queued = false;
  for (var i = 0; i < N; i++) {
    rays.push({ a: (i / N) * Math.PI * 2 + (((i * 53) % 7) / 7) * .08, w: i % 6 === 0 ? 3 : 1.2, o: ((i * 37) % 100) / 100, k: .6 + ((i * 29) % 10) / 14 });
  }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function size() {
    var d = devicePixelRatio || 1;
    W = innerWidth; H = innerHeight; c.width = Math.round(W * d); c.height = Math.round(H * d);
    g.setTransform(d, 0, 0, d, 0, 0); draw();
  }
  function draw() {
    queued = false;
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    var p = Math.min(1, scrollY / max), warm = ease((p - .75) / .25);
    var mid = Math.sin(Math.PI * p), b = Math.round(7 + mid * 14), gg = Math.round(18 + mid * 20);
    g.fillStyle = 'rgb(4,' + gg + ',' + (15 + Math.round(mid * 36)) + ')'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(4,7,15,.55)'; g.fillRect(0, 0, W, H);
    var cx = W / 2 + px * 40, cy = H / 2 - 20 + py * 24, R = Math.hypot(W, H) / 2;
    g.lineCap = 'round';
    rays.forEach(function (r) {
      var s = (p * 5 * r.k + r.o) % 1, r0 = R * s * s, r1 = r0 + R * (.1 + .32 * s);
      var dx = Math.cos(r.a), dy = Math.sin(r.a);
      [['47,91,255', 1 - warm], ['255,91,46', warm]].forEach(function (col) {
        if (col[1] <= 0.01) return;
        g.strokeStyle = 'rgba(' + col[0] + ',' + (.18 + .6 * s) * col[1] + ')';
        g.lineWidth = r.w * (.5 + s);
        g.beginPath(); g.moveTo(cx + dx * r0, cy + dy * r0); g.lineTo(cx + dx * r1, cy + dy * r1); g.stroke();
      });
    });
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  addEventListener('resize', size);
  if (!reduce) {
    addEventListener('scroll', ask, { passive: true });
    addEventListener('pointermove', function (e) { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; ask(); });
  }
  size();
})();
