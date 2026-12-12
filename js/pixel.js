/* Under the Tree: 8-bit test (index-8bit.html only). Draws the home-screen ornaments as hand-shaded pixel sprites instead of smooth balls.
   Each ornament is a small picture drawn dot by dot (outline, three tones of its own colors, a shine, a gold band), blown up by a whole
   number so every dot stays a perfect square. Ornaments made in the ornament studio (they hold a picture) are left alone. */
(function () {
  'use strict';
  const OUT = '#1b1030', GOLD = '#f2c94c', GOLD_D = '#b98a1f';
  const cache = {};
  /* colors: read any CSS color as r, g, b, and mix two of them */
  const tmp = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = col => { tmp.clearRect(0, 0, 1, 1); tmp.fillStyle = '#000'; tmp.fillStyle = col; tmp.fillRect(0, 0, 1, 1); const d = tmp.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
  const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';
  /* one ornament: n x n dots. Five flat tones from its own colors, dithered where two tones meet, a curved shine, a gold band. */
  function sprite(n, c1, c2, c3) {
    const key = n + c1 + c2 + c3;
    if (cache[key]) return cache[key];
    const A = rgb(c1), B = rgb(c2), C = rgb(c3), W = [255, 255, 255], K = [0, 0, 0];
    const tones = [mix(A, W, .42), mix(A, W, .06), mix(B, W, 0), mix(C, K, 0), mix(C, K, .38)];     /* light to dark */
    const cuts = [.66, .3, -.1, -.5];                                                                  /* where one tone gives way to the next */
    const cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'), c = (n - 1) / 2, R = n / 2 - .6;
    const dot = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x - c, dy = y - c, d = Math.hypot(dx, dy);
      if (d > R + .45) continue;
      if (d > R - .8) { dot(x, y, OUT); continue; }                                                    /* the outline */
      const l = -(dx * .55 + dy * .8) / R * (1 - .25 * (d / R));                                       /* how much this dot faces the light */
      let t = 0; while (t < 4 && l < cuts[t]) t++;
      if (t > 0 && l - cuts[t - 1] > -.07 && (x + y) % 2) t--;                                         /* dither with the tone above */
      dot(x, y, tones[t]);
    }
    /* a thin rim light along the lower right, inside the outline */
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x - c, dy = y - c, d = Math.hypot(dx, dy);
      if (d <= R - .8 && d > R - 1.8 && dx * .6 + dy * .8 > R * .55) dot(x, y, mix(B, W, .22));
    }
    /* a gold band round the middle: two bright rows, one dark row, white dots above it */
    const by = Math.round(c + R * .22);
    for (let x = 0; x < n; x++) {
      const dx = x - c;
      if (Math.hypot(dx, by - c) < R - .8) { dot(x, by, GOLD); dot(x, by + 1, GOLD); }
      if (Math.hypot(dx, by + 2 - c) < R - .8) dot(x, by + 2, GOLD_D);
      if (Math.hypot(dx, by - 3 - c) < R - .8 && x % 4 === 1) dot(x, by - 3, 'rgba(255,255,255,.7)');
    }
    /* the shine: an arc hugging the top left, and a bright block with a smaller one under it */
    g.fillStyle = '#fff';
    for (let a = 198; a <= 262; a += 4) { const r = R * .72, x = Math.round(c + r * Math.cos(a * Math.PI / 180)), y = Math.round(c + r * Math.sin(a * Math.PI / 180)); g.fillRect(x, y, 1, 1); }
    const sx = Math.round(c - R * .42), sy = Math.round(c - R * .3);
    g.fillRect(sx, sy, 2, 2); g.fillRect(sx + 3, sy - 1, 1, 1); g.fillRect(sx, sy + 3, 1, 1);
    /* a little twinkle low on the right */
    const tx = Math.round(c + R * .46), ty = Math.round(c + R * .46) - 4;
    dot(tx, ty, '#fff'); dot(tx - 1, ty, 'rgba(255,255,255,.55)'); dot(tx + 1, ty, 'rgba(255,255,255,.55)'); dot(tx, ty - 1, 'rgba(255,255,255,.55)'); dot(tx, ty + 1, 'rgba(255,255,255,.55)');
    return (cache[key] = cv.toDataURL());
  }
  function ornament(orn) {
    const ball = orn.querySelector('.ball');
    if (!ball || ball.querySelector('img,canvas,video') || ball.dataset.px) return;
    const w = ball.getBoundingClientRect().width;
    if (w < 24) return;
    const cs = getComputedStyle(orn), c1 = cs.getPropertyValue('--c1').trim(), c2 = cs.getPropertyValue('--c2').trim(), c3 = cs.getPropertyValue('--c3').trim();
    if (!c1 || !c2 || !c3) return;
    const k = Math.max(2, Math.round(w / 44)), n = Math.round(w / k);          /* k screen pixels per dot, n dots across: about 44 */
    ball.style.width = ball.style.height = n * k + 'px';
    ball.style.backgroundImage = 'url(' + sprite(n, c1, c2, c3) + ')';
    ball.classList.add('px'); ball.dataset.px = n + ':' + k + ':' + c1;
    /* the name on the ornament: 16 px letters if they fit inside the ball, otherwise 8 px (both keep every dot sharp) */
    const nm = ball.querySelector('.bname');
    if (nm) nm.style.setProperty('font-size', (nm.textContent.trim().length * 12 <= n * k * .86 ? '16px' : '8px'), 'important');
  }
  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches && root.matches('.orn')) ornament(root);
    root.querySelectorAll && root.querySelectorAll('.orn').forEach(ornament);
  }
  let queue = [], timer = 0;
  const flush = () => { timer = 0; const q = queue; queue = []; q.forEach(n => { if (n.isConnected) scan(n); }); };
  new MutationObserver(ms => {
    ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) queue.push(n); }));
    if (!timer && queue.length) timer = requestAnimationFrame(flush);
  }).observe(document.documentElement, { childList: true, subtree: true });
  const go = () => scan(document.body);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  window.addEventListener('resize', () => { document.querySelectorAll('.ball.px').forEach(b => { b.classList.remove('px'); b.style.width = b.style.height = ''; delete b.dataset.px; }); setTimeout(go, 120); });
})();
