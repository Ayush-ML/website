(function () {
  var r = document.getElementById('readout');
  if (!r) return;
  var links = [].slice.call(document.querySelectorAll('#stations a')), n = links.length;
  var label = r.querySelector('span'), bar = r.querySelector('i');
  function pad(x) { return (x < 10 ? '0' : '') + x; }
  function update() {
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    var p = Math.min(1, scrollY / max), k = Math.round(p * (n - 1));
    label.textContent = pad(k + 1) + ' / ' + pad(n) + '  ' + links[k].getAttribute('aria-label');
    bar.style.transform = 'scaleX(' + p + ')';
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();
