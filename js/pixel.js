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

/* ================= icons and logos =================
   Every inline <svg> (the icon set, the logos in the pop-ups, the little drawings behind the advent doors) is redrawn as a small bitmap:
   the svg is drawn big on a hidden canvas, shrunk to a grid of whole dots (2 to 6 screen pixels each), every dot is either on or off
   (no soft edges), and the grid is shown back at a whole-number size with image-rendering:pixelated.
   - One-color icons (they use currentColor) become a mask: the dots are painted in whatever color the icon's text has right now, so hover,
     "on" and "off" colors keep working with nothing to redraw. A soft fill (like the 20% tint behind a wish icon) becomes a lighter dot.
   - Logos and drawings (own colors, gradients) become a background picture with a short palette (6 steps per color), so a gradient turns into bands.
   The real <svg> stays in the page (same size, label and click target); it only stops showing its smooth drawing. */
(function () {
  'use strict';
  const SKIP = '.px-heart,.ss-ring,#santa svg,.gm-santa-art,[data-px="off"]';
  const SHAPES = { path: 1, circle: 1, rect: 1, ellipse: 1, line: 1, polyline: 1, polygon: 1 };
  const state = new WeakMap(), done = new Map(), busy = new Map(), ser = new XMLSerializer();
  const dpr = () => Math.max(1, Math.min(4, window.devicePixelRatio || 1));
  const num = (v, d) => { const n = parseFloat(v); return isNaN(n) ? (d === undefined ? 0 : d) : n; };
  const rgbaOf = s => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: p[0] + ',' + p[1] + ',' + p[2], a: p.length > 3 ? p[3] : 1 }; };
  const list = (svg) => [svg].concat(Array.prototype.slice.call(svg.querySelectorAll('*')));

  /* how big a dot is, in real screen pixels: never under 2, and big enough that a one-color icon is still about 14 to 20 dots across
     (a logo 16 and up, a shaded drawing about 32). Counting in screen pixels keeps every dot a whole number of them on any phone or monitor. */
  const dotDev = (sd, mono, illus) => Math.max(2, Math.floor(sd / (illus ? 28 : mono ? 14 : 16)));

  /* read the colors every shape has right now (CSS rules included) */
  function analyze(svg, cs) {
    const all = list(svg), col = rgbaOf(cs.color) || { c: '0,0,0', a: 1 }, eff = new Map(), info = [];
    let mono = true;
    all.forEach(el => {
      const st = getComputedStyle(el), o = el === svg ? 1 : num(st.opacity, 1);            /* the svg's own opacity stays CSS (it may be animating) */
      eff.set(el, o * (eff.has(el.parentNode) ? eff.get(el.parentNode) : 1));
      if (!SHAPES[el.localName]) { info.push(null); return; }
      const r = { st, own: o, fa: 0, sa: 0 };
      [['fill', 'fillOpacity', 'fa'], ['stroke', 'strokeOpacity', 'sa']].forEach(q => {
        const v = st[q[0]]; if (v === 'none') return;
        r[q[2]] = num(st[q[1]], 1) * eff.get(el);
        if (!r[q[2]]) return;
        const c = /^url\(/.test(v) ? null : rgbaOf(v);
        if (!c) { mono = false; return; }
        r[q[2]] *= c.a; if (c.c !== col.c) mono = false;
      });
      info.push(r);
    });
    return { all, info, mono, eff };
  }

  /* a stand-alone copy of the svg, nx by ny dots at S times that size, ready to be drawn on a canvas.
     which: 'strong' / 'weak' (the solid and the soft parts of a one-color icon, both in black) or 'all' (its own colors) */
  function build(svg, a, which, nx, ny, S, k, w, h) {
    const vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : null;
    const kc = k / dpr(), perDot = vb ? kc * Math.max(vb.width / w, vb.height / h) : kc;           /* svg units that fit in one dot */
    const c = svg.cloneNode(true), cp = list(c);
    let used = 0, soft = 0;
    cp.forEach((el, i) => {
      const r = a.info[i];
      if (!r) { if (i) el.setAttribute('style', (el.getAttribute('style') || '') + ';opacity:' + (which === 'all' ? a.all[i] && num(getComputedStyle(a.all[i]).opacity, 1) : 1)); return; }
      const s = r.st;
      let sw = num(s.strokeWidth); if (r.sa >= .8) sw = Math.max(sw, perDot * 1.02);              /* a line is never thinner than one dot */
      let css = 'stroke-linecap:' + s.strokeLinecap + ';stroke-linejoin:' + s.strokeLinejoin + ';stroke-dasharray:' + s.strokeDasharray + ';stroke-dashoffset:' + s.strokeDashoffset + ';stroke-width:' + sw + ';stroke-miterlimit:' + s.strokeMiterlimit + ';fill-rule:' + s.fillRule + ';clip-rule:' + s.clipRule + ';';
      if (which === 'all') { css += 'fill:' + s.fill + ';stroke:' + s.stroke + ';fill-opacity:' + s.fillOpacity + ';stroke-opacity:' + s.strokeOpacity + ';opacity:' + r.own + ';'; used++; }
      else {
        const weak = which === 'weak', ok = v => weak ? (v >= .06 && v < .6) : v >= .6;
        const f = r.fa && ok(r.fa), t = r.sa && ok(r.sa);
        css += 'fill:' + (f ? '#000' : 'none') + ';stroke:' + (t ? '#000' : 'none') + ';fill-opacity:1;stroke-opacity:1;opacity:1;';
        if (f || t) used++;
        if (!weak && ((r.fa >= .06 && r.fa < .6) || (r.sa >= .06 && r.sa < .6))) soft++;
      }
      el.setAttribute('style', (el.getAttribute('style') || '').replace(/(^|;)\s*(fill|stroke|opacity)[a-z-]*:[^;]*/g, '$1') + ';' + css);
    });
    ['class', 'style', 'width', 'height', 'id', 'aria-hidden', 'aria-label', 'role', 'focusable', 'stroke-width', 'fill', 'stroke', 'color', 'opacity'].forEach(n => c.removeAttribute(n));
    if (!c.getAttribute('viewBox')) c.setAttribute('viewBox', '0 0 ' + (num(svg.getAttribute('width')) || w) + ' ' + (num(svg.getAttribute('height')) || h));
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', nx * S); c.setAttribute('height', ny * S);
    let m = used ? ser.serializeToString(c) : '';
    /* gradients and clip paths that live somewhere else on the page (the drawings share one hidden set) travel along */
    if (m && which === 'all') {
      const ids = {}, have = {}; let q; const re = /url\(\s*(?:&quot;|["'])?#([^)"'&\s]+)/g, hv = /\sid="([^"]+)"/g;
      while ((q = re.exec(m))) ids[q[1]] = 1; while ((q = hv.exec(m))) have[q[1]] = 1;
      let add = ''; Object.keys(ids).forEach(id => { if (have[id]) return; const e = document.getElementById(id); if (e) add += ser.serializeToString(e.cloneNode(true)); });
      if (add) m = m.replace(/^(<svg[^>]*>)/, '$1<defs>' + add + '</defs>');
    }
    return { markup: m, soft };
  }

  /* draw one svg big, then average it down to nx by ny dots: for each dot, how much of it is covered and in what color */
  function raster(markup, nx, ny, S) {
    return new Promise(res => {
      const img = new Image();
      img.onload = () => {
        try {
          const cv = document.createElement('canvas'); cv.width = nx * S; cv.height = ny * S;
          const g = cv.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0, cv.width, cv.height);
          const d = g.getImageData(0, 0, cv.width, cv.height).data, W = cv.width, N = nx * ny, n2 = S * S;
          const A = new Float32Array(N), R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N);
          for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
            let a = 0, r = 0, gg = 0, b = 0;
            for (let j = 0; j < S; j++) { let p = ((y * S + j) * W + x * S) * 4; for (let i = 0; i < S; i++, p += 4) { const al = d[p + 3]; a += al; r += d[p] * al; gg += d[p + 1] * al; b += d[p + 2] * al; } }
            const o = y * nx + x; A[o] = a / (255 * n2); if (a) { R[o] = r / a; G[o] = gg / a; B[o] = b / a; }
          }
          res({ A, R, G, B });
        } catch (e) { res(null); }
      };
      img.onerror = () => res(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
    });
  }

  const post = v => Math.max(0, Math.min(255, Math.round(v / 51) * 51));
  /* one dot per cell: on or off. The picture is stored already blown up to whole device pixels, so even a browser that smooths still shows square dots. */
  async function bitmap(j) {
    const { nx, ny, S, P } = j, main = await raster(j.mono ? j.strong : j.all, nx, ny, S);
    if (!main) return null;
    const soft = j.weak ? await raster(j.weak, nx, ny, S) : null;
    const cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
    const g = cv.getContext('2d'), im = g.createImageData(nx, ny), d = im.data;
    for (let o = 0; o < nx * ny; o++) {
      const p = o * 4;
      if (j.mono) { if (main.A[o] >= .48) d[p + 3] = 255; else if (soft && soft.A[o] >= .5) d[p + 3] = 84; }
      else if (main.A[o] >= .46) { d[p] = post(main.R[o]); d[p + 1] = post(main.G[o]); d[p + 2] = post(main.B[o]); d[p + 3] = 255; }
    }
    g.putImageData(im, 0, 0);
    const big = document.createElement('canvas'); big.width = nx * P; big.height = ny * P;
    const bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(cv, 0, 0, big.width, big.height);
    return big.toDataURL('image/png');
  }

  function show(svg, st, url) {
    const D = dpr(), gw = st.nx * st.k, gh = st.ny * st.k, f = v => (Math.round(v * 1e4) / 1e4) + 'px';
    svg.style.setProperty('--pxi', 'url("' + url + '")');
    svg.style.setProperty('--pxs', f(gw / D) + ' ' + f(gh / D));
    svg.style.setProperty('--pxo', f(Math.floor((st.w * D - gw) / 2) / D) + ' ' + f(Math.floor((st.h * D - gh) / 2) / D));
    clearTimeout(st.t); svg.classList.remove('pxw', 'pxm', 'pxc'); svg.classList.add(st.mono ? 'pxm' : 'pxc');
  }
  /* hidden while its bitmap is being made; on a slow device it shows its normal drawing after a moment rather than staying blank */
  const wait = svg => { const st = state.get(svg); if (!st) return; svg.classList.add('pxw'); clearTimeout(st.t); st.t = setTimeout(() => svg.classList.remove('pxw'), 1200); };
  const giveUp = (svg, why) => { const g = state.get(svg); if (g) clearTimeout(g.t); svg.classList.remove('pxw', 'pxm', 'pxc'); svg.style.removeProperty('--pxi'); };

  function convert(svg) {
    const st = state.get(svg); if (!st) return;
    const cs = getComputedStyle(svg), w = num(cs.width), h = num(cs.height);
    if (cs.display === 'none' || !(w > 0 && h > 0)) return;
    if (w < 6 || h < 6) { giveUp(svg, 'small ' + w + 'x' + h); return; }
    const a = analyze(svg, cs), mono = a.mono, illus = svg.classList.contains('illus'), D = dpr(), wd = w * D, hd = h * D;
    const k = dotDev(Math.min(wd, hd), mono, illus);                                      /* screen pixels per dot */
    let nx = Math.max(2, Math.round(wd / k)), ny = Math.max(2, Math.round(hd / k));
    while (nx * k > wd + .5 && nx > 2) nx--; while (ny * k > hd + .5 && ny > 2) ny--;
    const S = Math.max(2, Math.min(mono ? 6 : 4, Math.floor(1100 / Math.max(nx, ny)))), P = k;
    const job = { nx, ny, S, P, mono };
    if (mono) { const s1 = build(svg, a, 'strong', nx, ny, S, k, w, h); job.strong = s1.markup; job.weak = s1.soft ? build(svg, a, 'weak', nx, ny, S, k, w, h).markup : ''; }
    else job.all = build(svg, a, 'all', nx, ny, S, k, w, h).markup;
    const key = (mono ? 'm' : 'c') + nx + 'x' + ny + '@' + P + '|' + (job.strong || job.all || '') + '|' + (job.weak || '');
    Object.assign(st, { nx, ny, k, w, h, mono, key });
    if (!(job.strong || job.all)) { giveUp(svg, 'empty'); return; }
    const hit = done.get(key);
    if (hit) { show(svg, st, hit); return; }
    let pr = busy.get(key);
    if (!pr) { pr = bitmap(job).catch(() => null).then(u => { busy.delete(key); if (u) { if (done.size > 500) done.clear(); done.set(key, u); } return u; }); busy.set(key, pr); }
    pr.then(u => { const cur = state.get(svg); if (!cur || cur.key !== key || !svg.isConnected) return; if (u) show(svg, cur, u); else giveUp(svg, 'nobitmap'); });
  }

  const ro = new ResizeObserver(es => {
    es.forEach(e => {
      const svg = e.target, st = state.get(svg);
      try {
        if (!st || !svg.isConnected) { ro.unobserve(svg); state.delete(svg); return; }
        const cs = getComputedStyle(svg);
        if (st.key && Math.abs(num(cs.width) - st.w) < .5 && Math.abs(num(cs.height) - st.h) < .5) return;
        convert(svg);
      } catch (err) { giveUp(svg, 'error ' + err.message); }                 /* one odd svg must never leave the others hidden */
    });
  });
  function adopt(svg) {
    if (state.has(svg) || svg.matches(SKIP)) return;
    if (svg.getAttribute('width') === '0' || svg.getAttribute('height') === '0') return;
    state.set(svg, {});
    wait(svg);
    ro.observe(svg);
  }
  function redo(svg) { const st = state.get(svg); if (!st) return; st.key = ''; wait(svg); ro.unobserve(svg); ro.observe(svg); }
  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.localName === 'svg') adopt(root); else if (root.querySelectorAll) root.querySelectorAll('svg').forEach(adopt);
  }
  new MutationObserver(ms => {
    const again = new Set();
    ms.forEach(m => {
      if (!m.addedNodes.length) return;
      m.addedNodes.forEach(n => scan(n));
      const t = m.target, s = t && t.nodeType === 1 ? (t.localName === 'svg' ? t : t.closest && t.closest('svg')) : null;
      if (s && state.has(s)) again.add(s);                                     /* the drawing inside an icon was swapped */
    });
    again.forEach(redo);
  }).observe(document.documentElement, { childList: true, subtree: true });
  const go = () => scan(document.body);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  window.UTTPixel = { scan: () => scan(document.body) };
})();
