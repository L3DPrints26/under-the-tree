/* Under the Tree: 8-bit look. Draws every ornament as a hand-shaded pixel sprite instead of a smooth ball.
   One ornament design is saved once (a style number and the person's color, or a picture made in the ornament studio); nothing about it changes
   in this look. Here the same saved design is read and redrawn dot by dot: an outline, five tones of its own colors (dithered where two meet),
   a name band, the pattern or finish of its style as real pixel art (stripes, snow cap, flakes, stars, zigzag, glitter), a gold band, a shine.
   A picture design is shrunk to the same grid, squeezed into a short palette with ordered dithering and given the same shading and shine.
   The sprite is blown up by a whole number of screen pixels so every dot stays a perfect square. Turn the look off and the page reloads with the smooth ball. */
(function () {
  'use strict';
  const A = window.App || {};
  const OUT = [27, 16, 48], GOLD = [242, 201, 76], GOLD_D = [185, 138, 31], WHITE = [255, 255, 255], BLACK = [0, 0, 0];
  const dpr = () => Math.max(1, Math.min(4, window.devicePixelRatio || 1));
  const tmp = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  /* any CSS color as [r, g, b] */
  const rgbOf = col => {
    col = String(col || '').trim();
    let m = /^#([0-9a-f]{6})$/i.exec(col); if (m) { const v = parseInt(m[1], 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
    m = /^#([0-9a-f]{3})$/i.exec(col); if (m) return m[1].split('').map(h => parseInt(h + h, 16));
    tmp.clearRect(0, 0, 1, 1); tmp.fillStyle = '#000'; tmp.fillStyle = col; tmp.fillRect(0, 0, 1, 1);
    const d = tmp.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]];
  };
  const mix = (a, b, t) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t));
  /* the same dot always gets the same luck, so a glitter ornament never shimmers into a different one */
  const hash = (x, y, s) => { let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(s + 7, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  /* little pictures (X = the color, O = a brighter middle dot) */
  const SH = {
    flake3: ['...X...', '.X.X.X.', '..XXX..', 'XXXOXXX', '..XXX..', '.X.X.X.', '...X...'],
    flake2: ['..X..', 'X.X.X', '.XOX.', 'X.X.X', '..X..'],
    flake1: ['.X.', 'XOX', '.X.'],
    star3: ['...X...', '...X...', '..XXX..', 'XXXOXXX', '..XXX..', '...X...', '...X...'],
    star2: ['..X..', '.XXX.', 'XXOXX', '.XXX.', '..X..'],
    star1: ['.X.', 'XOX', '.X.']
  };
  const GOLDL = [246, 220, 140], GOLDW = [255, 248, 216], SNOW = [244, 249, 255], FROST = [188, 211, 238], FROSTL = [220, 233, 250];

  /* ---------- one ornament, n x n dots ----------
     d = { st: style number (0 to 7), or -1 for a picture, c: [light, mid, dark] colors, band: show the name band, photo: (n) => n*n*4 rgba samples, key: names that picture, nocache: do not keep it } */
  let active = false;                                     /* the look is on (App.pixel.enable / disable at the bottom of this file) */
  const cache = new Map(), Q = { lev: 8, amp: .12 };
  function sprite(n, d) {
    const key = n + '|' + d.st + '|' + d.c.join(',') + '|' + (d.band === false ? 0 : 1) + '|' + (d.key || '');
    let hit = d.nocache ? null : cache.get(key); if (hit) return hit;
    const R = n / 2 - .6, c = (n - 1) / 2, u = R / 19.4, N = n * n;
    const C1 = rgbOf(d.c[0]), C2 = rgbOf(d.c[1]), C3 = rgbOf(d.c[2]);
    const cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'), im = g.createImageData(n, n), D = im.data;
    const ti = new Int8Array(N).fill(-3);                      /* -3 outside, -2 outline, 0..4 body (0 is the lightest tone) */
    const BANDC = mix(C2, C3, .5);
    const tones = [mix(C1, WHITE, .42), mix(C1, WHITE, .06), C2, C3, mix(C3, BLACK, .38)];
    const cuts = [.66, .3, -.1, -.5];                          /* where one tone gives way to the next */
    const photo = d.st < 0 && d.photo ? d.photo(n) : null;
    const body = (x, y) => x >= 0 && y >= 0 && x < n && y < n && ti[y * n + x] >= 0;
    const put = (x, y, col, a) => { if (x < 0 || y < 0 || x >= n || y >= n) return; const o = (y * n + x) * 4; D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = a == null ? 255 : a; };
    const get = (x, y) => { const o = (y * n + x) * 4; return [D[o], D[o + 1], D[o + 2]]; };
    const over = (x, y, col, a) => { if (!body(x, y)) return; const o = (y * n + x) * 4; D[o] += (col[0] - D[o]) * a; D[o + 1] += (col[1] - D[o + 1]) * a; D[o + 2] += (col[2] - D[o + 2]) * a; };
    const nameHalf = d.band === false ? 0 : 4.7 * u;           /* the name band: this many dots above and below the middle */

    /* 1. the ball: outline, then tones (or the picture) lit from the top left */
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x - c, dy = y - c, dd = Math.hypot(dx, dy);
      if (dd > R + .45) continue;
      if (dd > R - .8) { ti[y * n + x] = -2; put(x, y, OUT); continue; }
      const l = -(dx * .55 + dy * .8) / R * (1 - .25 * (dd / R));          /* how much this dot faces the light */
      let t = 0; while (t < 4 && l < cuts[t]) t++;
      if (t > 0 && l - cuts[t - 1] > -.07 && (x + y) % 2) t--;             /* dither with the tone above */
      ti[y * n + x] = t;
      /* the band the name sits on is a little darker, with a dithered edge, so white letters always read */
      const dark = nameHalf && Math.abs(dy) <= nameHalf && (Math.abs(Math.abs(dy) - nameHalf) >= 1 || (x + y) % 2);
      if (photo) {
        const o = (y * n + x) * 4, a = photo[o + 3] / 255;
        let f = 1 + .3 * l - .16 * Math.pow(dd / R, 3);
        if (dark) f *= .8;
        const st = 255 / (Q.lev - 1), th = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - .47) * Q.amp * st;      /* a short palette (a few steps per color), ordered dither nudging by a 4 x 4 pattern */
        const q = v => Math.max(0, Math.min(255, Math.round((v * f + th) / st) * st));
        put(x, y, a < .5 ? tones[t] : [q(photo[o]), q(photo[o + 1]), q(photo[o + 2])]);
      } else put(x, y, dark ? (t <= 2 ? mix(tones[t], BANDC, .45) : mix(tones[t], BLACK, .2)) : tones[t]);
    }

    /* 2. the pattern or finish of this style, as pixel art. set() paints one dot (only inside the ball) a little darker where the ball turns away from the light */
    const shade = [.1, .03, .1, .24, .42];
    const set = (x, y, col, k) => { if (!body(x, y)) return; const t = ti[y * n + x]; put(x, y, k === true ? col : mix(col, BLACK, shade[t] * (k == null ? 1 : k))); };    /* k: how much of the shading to take (1 all, 0 none) */
    const rowsOf = (cx, cy, rows, col, hi, k) => { const h = (rows.length - 1) / 2; for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const ch = rows[j][i]; if (ch !== 'X' && ch !== 'O') continue; set(Math.round(cx + i - (rows[j].length - 1) / 2), Math.round(cy + j - h), ch === 'O' && hi ? hi : col, k); } };
    const P = { n, R, c, u, set, body, rowsOf, ti, nameHalf, at: (s, t) => [Math.round(c + s * R), Math.round(c + t * R)] };
    if (d.st >= 0) { const pat = PATS[((d.st | 0) % PATS.length + PATS.length) % PATS.length]; if (pat) pat(P); }

    /* 3. a gold band round the lower middle (ornaments with a style only; a picture keeps all of its dots) */
    if (d.st >= 0) {
      const by = Math.round(c + R * .22);
      for (let x = 0; x < n; x++) {
        const dx = x - c;
        if (Math.hypot(dx, by - c) < R - .8) { put(x, by, GOLD); put(x, by + 1, GOLD); }
        if (Math.hypot(dx, by + 2 - c) < R - .8) put(x, by + 2, GOLD_D);
      }
    }
    /* 4. a thin rim light along the lower right, inside the outline */
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x - c, dy = y - c, dd = Math.hypot(dx, dy);
      if (dd <= R - .8 && dd > R - 1.8 && dx * .6 + dy * .8 > R * .55) { const o = (y * n + x) * 4; put(x, y, mix([D[o], D[o + 1], D[o + 2]], WHITE, .22)); }
    }
    /* 5. the shine: an arc hugging the top left, and a bright block with a smaller one under it */
    for (let a = 198; a <= 262; a += 4) { const r = R * .72; put(Math.round(c + r * Math.cos(a * Math.PI / 180)), Math.round(c + r * Math.sin(a * Math.PI / 180)), WHITE); }
    const sx = Math.round(c - R * .42), sy = Math.round(c - R * .3);
    [[0, 0], [1, 0], [0, 1], [1, 1], [3, -1], [0, 3]].forEach(p => put(sx + p[0], sy + p[1], WHITE));
    /* a little twinkle low on the right */
    const tx = Math.round(c + R * .46), ty = Math.round(c + R * .46) - 4;
    put(tx, ty, WHITE); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(p => { if (body(tx + p[0], ty + p[1])) put(tx + p[0], ty + p[1], mix(get(tx + p[0], ty + p[1]), WHITE, .55)); });

    g.putImageData(im, 0, 0);
    hit = { cv, get url() { return this.u || (this.u = this.cv.toDataURL()); } };      /* the picture as a data address is only made when someone asks for it */
    if (!d.nocache) { if (cache.size > 300) cache.clear(); cache.set(key, hit); }
    return hit;
  }

  /* ---------- the eight styles (same order and names as the smooth ones in js/core.js) ---------- */
  const STRIPE = [247, 208, 92], GLP = [255, 243, 196], GL = [226, 187, 82], GLD = [188, 140, 38];
  const PATS = [
    null,                                                             /* 0 Glass: just the ball */
    P => {                                                            /* 1 Pinstripe: two sets of three gold rings, sagging the way rings do seen from above */
      const thick = P.n >= 32 ? 2 : 1;
      const group = (tc, sag) => {
        for (let x = 0; x < P.n; x++) {
          const s = (x - P.c) / P.R, y = Math.round(P.c + (tc - sag * s * s) * P.R);
          P.set(x, y - 2, STRIPE, .5);
          for (let k = 0; k < thick; k++) P.set(x, y + k, STRIPE, .5);
          P.set(x, y + 1 + thick, STRIPE, .5);
        }
      };
      group(-.6, .1); group(.7, .1);
    },
    P => {                                                            /* 2 Frosted: a white snow cap with drips, a few specks of ice, snow dots below */
      const per = 11 * P.u, amp = 1.5 * P.u;
      for (let x = 0; x < P.n; x++) {
        const edge = Math.round(P.c - .46 * P.R - amp + 2 * amp * Math.abs(Math.sin(Math.PI * (x - P.c + per / 2) / per)));
        for (let y = 0; y <= edge; y++) {
          if (!P.body(x, y)) continue;
          const r = hash(x, y, 2);
          P.set(x, y, y === edge ? FROST : r < .05 ? GOLDW : r < .16 ? FROSTL : SNOW, .6);
        }
      }
      [[-.63, .5], [-.11, .5], [.51, .5], [-.33, .66], [.16, .66], [.51, .66], [-.09, .8], [.2, .8]].forEach(p => { const q = P.at(p[0], p[1]); P.set(q[0], q[1], SNOW, .5); });
    },
    P => {                                                            /* 3 Snowflakes: six white flakes, big and small */
      [[-.5, -.54, .15], [.08, -.7, .11], [.56, -.46, .13], [-.54, .58, .12], [.04, .72, .15], [.58, .5, .11]].forEach(f => {
        const q = P.at(f[0], f[1]), rr = f[2] * P.R;
        P.rowsOf(q[0], q[1], rr >= 2.4 ? SH.flake3 : rr >= 1.5 ? SH.flake2 : SH.flake1, SNOW, WHITE, .5);
      });
    },
    P => {                                                            /* 4 Gold stars: four-point stars and little white dots */
      [[-.48, -.58, .13], [.12, -.72, .08], [.56, -.48, .1], [-.56, .56, .09], [.02, .72, .13], [.58, .5, .08]].forEach(f => {
        const q = P.at(f[0], f[1]), rr = f[2] * P.R;
        P.rowsOf(q[0], q[1], rr >= 2.4 ? SH.star3 : rr >= 1.4 ? SH.star2 : SH.star1, GOLDL, GOLDW, .3);
      });
      [[-.44, -.4], [.06, -.4], [.52, -.4], [-.2, .5], [.3, .5]].forEach(p => { const q = P.at(p[0], p[1]); P.set(q[0], q[1], WHITE, .3); });
    },
    P => {                                                            /* 5 Nordic: a zigzag, a gold line and a row of dots at the top and bottom */
      const big = P.n >= 32, row = (y0, sag, col, zig) => {
        for (let x = 0; x < P.n; x++) {
          const s = (x - P.c) / P.R, y = Math.round(P.c + (y0 - sag * s * s) * P.R);
          P.set(x, zig ? y + (big ? [-1, 0, 1, 0][x & 3] : (x & 1 ? 0 : -1)) : y, col, .5);
        }
      };
      const dots = t => { [-62, -42, -22, 0, 22, 42, 62].forEach(lon => { const cy = Math.sqrt(Math.max(0, 1 - Math.pow(t / .94, 2))), s = .94 * cy * Math.sin(lon * Math.PI / 180), q = P.at(s, t - .06 * s * s); P.set(q[0], q[1], WHITE, .5); }); };
      row(-.7, .1, SNOW, true); if (big) row(-.56, .1, STRIPE); dots(-.45);
      row(.7, .1, SNOW, true); if (big) row(.86, .1, STRIPE); dots(.5);
    },
    P => {                                                            /* 6 Glitter dip: the bottom dipped in gold glitter, with a wavy edge that dithers into the fill */
      const per = 20 * P.u, amp = 1.3 * P.u;
      for (let x = 0; x < P.n; x++) {
        const edge = Math.round(P.c + .42 * P.R + amp * Math.sin(2 * Math.PI * (x - P.c) / per));
        for (let y = edge; y < P.n; y++) {
          if (!P.body(x, y)) continue;
          if (y === edge) { P.set(x, y, GLP, .5); continue; }
          const r = hash(x, y, 6);
          if (y === edge + 1) { P.set(x, y, (x + y) % 2 ? GL : mix(GL, GLP, .45), .7); continue; }
          P.set(x, y, r < .1 ? GLP : r < .14 ? WHITE : r < .24 ? GLD : GL, r < .14 ? .3 : .7);
        }
      }
    },
    P => {                                                            /* 7 Sparkle: glitter speckled all over, four bright stars */
      for (let y = 0; y < P.n; y++) for (let x = 0; x < P.n; x++) {
        if (!P.body(x, y)) continue;
        const r = hash(x, y, 7), keep = Math.abs(y - P.c) <= P.nameHalf ? .3 : 1;
        if (r < .05 * keep) P.set(x, y, GLP, .3); else if (r < .075 * keep) P.set(x, y, WHITE, .3); else if (r < .1 * keep) P.set(x, y, GOLDL, .4);
      }
      [[-.52, -.5, .09], [.5, -.6, .07], [-.4, .6, .07], [.46, .58, .09]].forEach(f => { const q = P.at(f[0], f[1]), rr = f[2] * P.R; P.rowsOf(q[0], q[1], rr >= 1.4 ? SH.star2 : SH.star1, WHITE, WHITE, .15); });
    }
  ];

  /* ---------- a picture design, shrunk to n x n dots ----------
     The picture is drawn at four times that size, so every dot covers a 4 x 4 block of samples. A plain average would smear a thin pen line into a
     blurry in-between color, so a dot takes the real color that most of its block has instead (no blends). A thin line that never covers half of any
     dot would vanish that way, so when a dot's second color covers at least a quarter of it and none of the four dots around it is mostly that
     color, that color wins: lines and spots stay whole, and a plain edge between two big areas stays where it is. */
  const scratch = {};
  function samples(src, n) {
    const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height, sq = Math.min(sw, sh), S = n * 4;
    if (!sq) return null;
    const w = scratch[S] || (scratch[S] = document.createElement('canvas'));
    w.width = w.height = S;
    const g = w.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.clearRect(0, 0, S, S); g.drawImage(src, (sw - sq) / 2, (sh - sq) / 2, sq, sq, 0, 0, S, S);       /* the middle square, like background-size: cover */
    const q = g.getImageData(0, 0, S, S).data, K = n * n;
    const k1 = new Int32Array(K).fill(-1), k2 = new Int32Array(K).fill(-1), n2 = new Uint8Array(K), c1 = new Float32Array(K * 4), c2 = new Float32Array(K * 4);
    const keys = new Int32Array(16), acc = new Float32Array(16 * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const o = y * n + x; let m = 0, tot = [0, 0, 0, 0];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const p = ((y * 4 + j) * S + x * 4 + i) * 4, r = q[p], gg = q[p + 1], b = q[p + 2], a = q[p + 3], key = (r >> 5) << 6 | (gg >> 5) << 3 | (b >> 5);
        let f = 0; while (f < m && keys[f] !== key) f++;
        if (f === m) { keys[m] = key; acc.fill(0, m * 4, m * 4 + 4); acc[m * 4 + 3] = 0; m++; }       /* acc: r, g, b, count */
        acc[f * 4] += r; acc[f * 4 + 1] += gg; acc[f * 4 + 2] += b; acc[f * 4 + 3]++;
        tot[3] += a;
      }
      let a1 = 0, a2 = -1;
      for (let f = 1; f < m; f++) if (acc[f * 4 + 3] > acc[a1 * 4 + 3]) a1 = f;
      for (let f = 0; f < m; f++) if (f !== a1 && (a2 < 0 || acc[f * 4 + 3] > acc[a2 * 4 + 3])) a2 = f;
      k1[o] = keys[a1]; for (let t = 0; t < 3; t++) c1[o * 4 + t] = acc[a1 * 4 + t] / acc[a1 * 4 + 3]; c1[o * 4 + 3] = tot[3] / 16;
      if (a2 >= 0 && acc[a2 * 4 + 3] >= 4) { k2[o] = keys[a2]; n2[o] = acc[a2 * 4 + 3]; for (let t = 0; t < 3; t++) c2[o * 4 + t] = acc[a2 * 4 + t] / acc[a2 * 4 + 3]; }
    }
    const out = new Uint8ClampedArray(K * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const o = y * n + x; let use = c1, kk = k1[o];
      if (k2[o] >= 0) {
        const nb = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].map(p => p[0] >= 0 && p[1] >= 0 && p[0] < n && p[1] < n ? k1[p[1] * n + p[0]] : -1);
        if (nb.indexOf(k2[o]) < 0) use = c2;
      }
      out[o * 4] = use[o * 4]; out[o * 4 + 1] = use[o * 4 + 1]; out[o * 4 + 2] = use[o * 4 + 2]; out[o * 4 + 3] = c1[o * 4 + 3];
    }
    return out;
  }
  const decoded = new Map(), decoding = new Map();
  const loadImg = src => {
    if (decoded.has(src)) return Promise.resolve(decoded.get(src));
    if (!decoding.has(src)) decoding.set(src, new Promise(res => { const im = new Image(); im.onload = () => { decoding.delete(src); if (decoded.size > 40) decoded.clear(); decoded.set(src, im); res(im); }; im.onerror = () => { decoding.delete(src); res(null); }; im.src = src; }));
    return decoding.get(src);
  };

  /* ---------- which design does this ornament hold? Read from what the app saved, never changed here ---------- */
  /* Every smooth ornament picture the app asks for (the lock screen, the front page) goes through App.ornArt. It now also writes the style number and
     colors into the picture's own markup, so a ball that was painted that way can be read back into a style. */
  if (A.ornArt && !A.ornArt.px) {
    const base = A.ornArt, PRE = 'url("data:image/svg+xml,';
    A.ornArt = (style, c) => {
      const out = base(style, c);
      if (out.indexOf(PRE) !== 0) return out;
      try { return PRE + encodeURIComponent(decodeURIComponent(out.slice(PRE.length, -2)).replace('<svg ', '<svg data-utt="' + style + '|' + c.join(',') + '" ')) + '")'; } catch (e) { return out; }
    };
    A.ornArt.px = 1;
  }
  const marker = bg => {
    const i = bg.indexOf('data-utt%3D%22'); if (i < 0) return null;
    const j = bg.indexOf('%22', i + 14); if (j < 0) return null;
    try { const v = decodeURIComponent(bg.slice(i + 14, j)).split('|'); return { st: +v[0] | 0, c: v[1].split(',') }; } catch (e) { return null; }
  };
  const designFor = name => {
    if (!name || !A.ornOf || !A.person || A.names.indexOf(name) < 0) return null;
    const o = A.ornOf(name), p = A.person(name);
    if (o.img) { const src = A.photos && A.photos.src({ id: o.img }); if (src) return { st: -1, c: p.c, id: o.img, src }; }
    return { st: o.st | 0, c: p.c };
  };
  const designOf = ball => {
    const orn = ball.closest('.orn'), name = ball.classList.contains('who-orn-b') ? (A.me && A.me()) : (orn && orn.dataset.name);
    const d = designFor(name) || marker(ball.style.backgroundImage || '');
    if (d) return d;
    const cs = getComputedStyle(orn || ball), c = [1, 2, 3].map(i => cs.getPropertyValue('--c' + i).trim());
    return c[0] && c[1] && c[2] ? { st: 0, c } : null;
  };
  const keyOf = d => d.st + '|' + d.c.join(',') + '|' + (d.id || '');

  /* ---------- every ornament on the page: size it to whole dots and give it its sprite ---------- */
  const pend = new ResizeObserver(es => es.forEach(e => { if (e.contentRect.width >= 24) { pend.unobserve(e.target); if (e.target.isConnected) convert(e.target, true); } }));
  const origs = new WeakMap();
  function convert(ball, force) {
    if (!active) return;
    const d = designOf(ball); if (!d) return;
    const dk = keyOf(d);
    if (!force && ball.dataset.dk === dk && ball.classList.contains('px')) return;
    if (!origs.has(ball)) origs.set(ball, { w: ball.style.width, h: ball.style.height, bg: ball.style.backgroundImage });     /* what the page gave it, kept for when the look goes off */
    ball.classList.remove('px'); ball.style.width = ball.style.height = '';                  /* measure it the way the page sized it */
    const w = ball.getBoundingClientRect().width;
    if (w < 24) { delete ball.dataset.dk; pend.observe(ball); return; }                       /* not showing yet (or tiny): try again when it has a size */
    const D = dpr(), wd = w * D, kd = Math.max(2, Math.round(wd / 44)), n = Math.round(wd / kd), css = Math.round(n * kd / D * 1e4) / 1e4;
    const finish = spr => {
      if (!active || !ball.isConnected || keyOf(designOf(ball) || d) !== dk) return;
      ball.style.width = ball.style.height = css + 'px';
      ball.style.backgroundImage = 'url("' + spr.url + '")';
      ball.classList.remove('pxw'); ball.classList.add('px'); ball.dataset.dk = dk; ball.dataset.px = n + ':' + kd + ':' + dk;
      /* the name on the ornament: 16 px letters if they fit inside the ball, otherwise 8 px (both keep every dot sharp) */
      const nm = ball.querySelector('.bname');
      if (nm) nm.style.setProperty('font-size', (nm.textContent.trim().length * 12 <= css * .86 ? '16px' : '8px'), 'important');
    };
    if (d.st >= 0) { finish(sprite(n, d)); return; }
    ball.classList.add('pxw');                                                                /* the picture is still being read: show nothing rather than the smooth ball */
    setTimeout(() => ball.classList.remove('pxw'), 1500);
    loadImg(d.src).then(im => finish(im ? sprite(n, { st: -1, c: d.c, key: d.id, photo: m => samples(im, m) }) : sprite(n, { st: 0, c: d.c })));
  }
  const SEL = '.orn .ball,.st-ball,.who-orn-b';
  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches && root.matches(SEL)) convert(root);
    root.querySelectorAll && root.querySelectorAll(SEL).forEach(b => convert(b));
  }
  let queue = [], timer = 0;
  const flush = () => { timer = 0; const q = queue; queue = []; q.forEach(n => { if (n.isConnected) scan(n); }); };
  const mo1 = new MutationObserver(ms => {
    ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) queue.push(n); }));
    if (!timer && queue.length) timer = requestAnimationFrame(flush);
  });
  const go = () => { if (active) scan(document.body); };

  /* a design was saved, a photo arrived, a color changed (here or from the group): redraw only the ornaments whose design is not what they show */
  let again = 0;
  const recheck = () => { if (again || !active) return; again = requestAnimationFrame(() => { again = 0; document.querySelectorAll('.px[data-dk]').forEach(b => convert(b)); }); };
  if (A.on) { ['photo', 'people', 'sync', 'me'].forEach(ev => A.on(ev, recheck)); A.on('store', e => { if (e && /^(orns|people|pics)$/.test(e.k)) recheck(); }); }
  let rt = 0;
  window.addEventListener('resize', () => { if (!active) return; clearTimeout(rt); rt = setTimeout(() => document.querySelectorAll('.px[data-dk]').forEach(b => convert(b, true)), 120); });

  /* ---------- the ornament studio (js/ornament.js calls this every time something changes) ----------
     The preview becomes the same sprite shown at a big whole-number scale, redrawn at once for every change, a style thumbnail is a small sprite,
     and what is drawn or stamped is shrunk to dots as it is made. The real canvas stays underneath (invisible) so drawing, photos and saving work exactly as before. */
  const eds = new WeakMap(), edRoots = new Set(), FONTS = [48, 32, 24, 16, 8];
  function drawEditor(root, e) {
    const s = e.s, ball = root.querySelector('.oe2-ball'), stage = root.querySelector('.oe2-stage'), nm = root.querySelector('.oe2-name');
    if (!ball || !stage) return;
    const sr = stage.getBoundingClientRect(), box = Math.min(sr.width - 12, sr.height - 64, 620), D = dpr();      /* 52 px at the bottom of the stage belong to the zoom bar */
    /* 44 dots across, each a whole number of screen pixels, leaving room round it for the plate behind (3 dots and a frame) */
    const dots = a => { const wd = a * D, kd = Math.max(2, Math.floor(wd / 44)); return { kd, n: Math.min(44, Math.floor(wd / kd)) }; };
    let f = dots(Math.max(120, box)); f = dots(Math.max(120, box - 2 * (3 * f.kd / D + 12)));
    const kd = f.kd, n = f.n, css = Math.round(n * kd / D * 1e4) / 1e4;
    ball.style.width = ball.style.height = css + 'px'; ball.style.setProperty('--dot', Math.round(kd / D * 1e4) / 1e4 + 'px');
    if (e.zoom) e.zoom.geometry(css, kd, D);
    const band = !ball.classList.contains('bare');
    let spr;
    if (s.custom && s.cv) spr = sprite(n, { st: -1, c: s.c, band, nocache: true, photo: m => samples(s.cv, m) });
    else spr = sprite(n, { st: s.st, c: s.c, band });
    if (e.cv.width !== n) e.cv.width = e.cv.height = n;
    const g = e.cv.getContext('2d'); g.clearRect(0, 0, n, n); g.drawImage(spr.cv, 0, 0);
    /* the name: the biggest stepped size that fits inside the ball */
    if (nm) {
      const len = nm.textContent.trim().length, fs = FONTS.filter(f => len * f * .75 <= css * .8)[0] || 8;
      nm.style.setProperty('font-size', fs + 'px', 'important'); nm.style.setProperty('text-shadow', fs / 8 + 'px ' + fs / 8 + 'px 0 rgba(0,0,0,.7)', 'important');
    }
    /* the style choices: small sprites, in the color picked right now */
    const tk = Math.max(2, Math.floor(2 * D)), tn = 28, tc = Math.round(tn * tk / D * 1e4) / 1e4;
    root.querySelectorAll('.oe2-st').forEach((b, i) => {
      b.style.setProperty('background', 'url("' + sprite(tn, { st: i, c: s.c, band: false }).url + '") center/100% 100% no-repeat', 'important');
      b.style.width = b.style.height = tc + 'px';
    });
  }
  /* ---------- zoom and pan for drawing in the studio ----------
     Two fingers pinch: the part of the drawing between the fingers stays between the fingers, and dragging both pans. The wheel (or ctrl and wheel,
     which is how a trackpad pinch arrives) zooms toward the pointer; the right or middle mouse button drags to pan. The bar at the bottom has a slider,
     + and - and FIT. A double tap zooms in on the tapped spot, or goes back to fit. While fingers move the zoom is smooth; when they lift it settles
     on a whole number of screen pixels per dot, so every dot is a crisp square. From fit up to 8 times, and the picture can never be panned away.
     One finger still draws or stamps as before: when a second finger lands, js/ornament.js already takes the first finger's half-made stroke back,
     and the moves of a pinch are kept from reaching it. On the Photo tab with a photo, two fingers keep moving the photo (as before). */
  const MAXZ = 8, STEPS = [1, 2, 3, 4, 6, 8];
  function zoomer(root, e) {
    const stage = root.querySelector('.oe2-stage'), ball = root.querySelector('.oe2-ball');
    const on = (t, n, f, o) => { t.addEventListener(n, f, o); e.offs.push(() => t.removeEventListener(n, f, o)); };
    const v = e.view = { z: 1, tx: 0, ty: 0, ax: 0, ay: 0, css: 0, kd: 2, D: 1 };      /* tx, ty: wanted shift; ax, ay: the shift that is on the screen now */
    const bar = document.createElement('div'); bar.className = 'px-zoom';
    bar.innerHTML = '<button type="button" data-z="out" aria-label="Zoom out">-</button><input type="range" min="1" max="' + MAXZ + '" step="0.01" value="1" aria-label="Zoom"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="fit" aria-label="Fit the whole ornament">FIT</button><b aria-live="polite">1X</b>';
    stage.appendChild(bar);
    const slider = bar.querySelector('input'), label = bar.querySelector('b');
    const note = root.querySelector('.oe2-pane[data-p="photo"] .muted');
    if (note) note.textContent = 'One finger slides the photo. Two fingers zoom and turn it. On the other tabs, two fingers zoom in on your drawing.';
    const paneNow = () => { const b = root.querySelector('.oe2-tabs button.on'); return b ? b.dataset.t : 'style'; };
    const mine = () => !(e.s && e.s.photo && paneNow() === 'photo');         /* on the Photo tab with a photo, two fingers belong to the photo */
    /* where the picture would sit with no zoom (the transform keeps its top left corner as the origin, so this is exact) */
    const L = () => { const b = ball.getBoundingClientRect(), r = stage.getBoundingClientRect(); return [b.left - r.left - v.ax, b.top - r.top - v.ay]; };
    const loc = (cx, cy) => { const r = stage.getBoundingClientRect(); return [cx - r.left, cy - r.top]; };
    /* the part of the stage the picture lives in (not the zoom bar's strip) */
    const box = () => { const cs = getComputedStyle(stage), pl = parseFloat(cs.paddingLeft) || 0, pt = parseFloat(cs.paddingTop) || 0; const r = stage.getBoundingClientRect(); return { x: pl, y: pt, w: r.width - pl - (parseFloat(cs.paddingRight) || 0), h: r.height - pt - (parseFloat(cs.paddingBottom) || 0) }; };
    const center = () => { const b = box(); return [b.x + b.w / 2, b.y + b.h / 2]; };
    const snapZ = z => Math.max(1, Math.min(MAXZ, Math.round(z * v.kd) / v.kd));          /* a whole number of screen pixels per dot */
    /* keep the picture in reach: when it is bigger than the stage it must cover it (a little slack for the frame), when smaller it sits in the middle */
    const clamp = () => {
      const W = v.css * v.z, b = box(), o = L(), slack = 24;
      v.tx = W <= b.w ? b.x + (b.w - W) / 2 - o[0] : Math.min(b.x - o[0] + slack, Math.max(b.x + b.w - W - o[0] - slack, v.tx));
      v.ty = W <= b.h ? b.y + (b.h - W) / 2 - o[1] : Math.min(b.y - o[1] + slack, Math.max(b.y + b.h - W - o[1] - slack, v.ty));
    };
    const apply = () => {
      if (e.dead) return;
      clamp();
      ball.style.transformOrigin = '0 0';
      ball.style.transform = v.z === 1 && Math.abs(v.tx) < .01 && Math.abs(v.ty) < .01 ? '' : 'translate(' + v.tx + 'px,' + v.ty + 'px) scale(' + v.z + ')';
      v.ax = v.tx; v.ay = v.ty;
      slider.value = v.z; label.textContent = (Math.round(v.z * 10) / 10) + 'X';
      bar.querySelector('[data-z="out"]').disabled = v.z <= 1.001; bar.querySelector('[data-z="in"]').disabled = v.z >= MAXZ - .001;
    };
    /* zoom to z1 so that the spot of the drawing that is under stage point m stays under m (m2: where that spot should end up, for a pan too) */
    const zoomAt = (z1, m, m2) => {
      z1 = Math.max(1, Math.min(MAXZ, z1)); m2 = m2 || m;
      const o = L(), ux = (m[0] - o[0] - v.tx) / v.z, uy = (m[1] - o[1] - v.ty) / v.z;
      v.z = z1; v.tx = m2[0] - o[0] - z1 * ux; v.ty = m2[1] - o[1] - z1 * uy; apply();
    };
    /* let go: settle on whole dots, and put the picture on whole screen pixels */
    const settle = m => {
      zoomAt(snapZ(v.z), m);
      v.tx = Math.round(v.tx * v.D) / v.D; v.ty = Math.round(v.ty * v.D) / v.D; apply();
    };
    const fitView = () => { v.z = 1; v.tx = v.ty = 0; apply(); };
    e.zoom = { geometry(css, kd, D) { v.css = css; v.kd = kd; v.D = D; apply(); }, view: v, zoomAt, settle, fitView, loc, snapZ };

    /* the bar */
    bar.addEventListener('click', ev => {
      const b = ev.target.closest('[data-z]'); if (!b) return;
      if (b.dataset.z === 'fit') return fitView();
      const up = b.dataset.z === 'in', next = up ? STEPS.filter(s => s > v.z + .01)[0] : STEPS.filter(s => s < v.z - .01).pop();
      zoomAt(snapZ(next || (up ? MAXZ : 1)), center()); settle(center());
    });
    slider.addEventListener('input', () => zoomAt(+slider.value, center()));
    slider.addEventListener('change', () => settle(center()));

    /* touch, pen and mouse on the stage. These listeners run first (capture), so a pinch never reaches the drawing code. */
    const pts = new Map(), fwd = new Set(), swallow = new Set();
    let g = null, last = null, tap = null, pan = null, wt = 0;
    const mid = () => { const a = Array.from(pts.values()); return [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2, Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]) || 1]; };
    const inCanvas = ev => { const r = e.s.cv.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; };
    on(stage, 'pointerdown', ev => {
      if (ev.target.closest('.px-zoom')) return;
      if (ev.pointerType === 'mouse') {
        if (ev.button === 1 || ev.button === 2) { ev.preventDefault(); ev.stopPropagation(); pan = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, tx: v.tx, ty: v.ty }; try { stage.setPointerCapture(ev.pointerId); } catch (x) {} }
        else if (ev.button === 0 && !inCanvas(ev)) ev.stopPropagation();          /* a stroke starts on the drawing, not beside it */
        return;
      }
      if (!mine()) return;
      pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (pts.size === 1) {
        const m = loc(ev.clientX, ev.clientY);
        if (last && ev.timeStamp - last.t < 320 && Math.hypot(ev.clientX - last.x, ev.clientY - last.y) < 36) {      /* double tap: zoom in here, or back to fit */
          swallow.add(ev.pointerId); ev.stopPropagation(); ev.preventDefault();
          if (last.drew) { const u = root.querySelector('#oeUndo'); if (u) u.click(); }                                /* the first tap left a dot: take it back */
          last = null; tap = null;
          if (v.z > 1.05) { fitView(); } else { zoomAt(snapZ(3), m); settle(m); }
          return;
        }
        if (e.s.custom && !inCanvas(ev)) { swallow.add(ev.pointerId); ev.stopPropagation(); }
        else { fwd.add(ev.pointerId); tap = { id: ev.pointerId, t: ev.timeStamp, x: ev.clientX, y: ev.clientY, moved: false, drew: !!e.s.custom && paneNow() !== 'photo' }; }
      } else if (pts.size === 2) {
        last = null; tap = null;
        const c = mid(), m = loc(c[0], c[1]);
        const o = L(); g = { d0: c[2], z0: v.z, m0: m, o: o, ux: (m[0] - o[0] - v.tx) / v.z, uy: (m[1] - o[1] - v.ty) / v.z };
        if (fwd.size === 0) { swallow.add(ev.pointerId); ev.stopPropagation(); }     /* the drawing code never heard of the first finger: it must not start a stroke with this one */
        else fwd.add(ev.pointerId);                                                    /* it did: it takes the first finger's half-made stroke back */
      } else { swallow.add(ev.pointerId); ev.stopPropagation(); }
    }, true);
    on(stage, 'pointermove', ev => {
      if (pan && ev.pointerId === pan.id) { v.tx = pan.tx + ev.clientX - pan.x; v.ty = pan.ty + ev.clientY - pan.y; apply(); ev.stopPropagation(); return; }
      if (!pts.has(ev.pointerId)) return;
      pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (tap && tap.id === ev.pointerId && Math.hypot(ev.clientX - tap.x, ev.clientY - tap.y) > 8) tap.moved = true;
      if (g && pts.size >= 2) {
        const c = mid(), m = loc(c[0], c[1]), z1 = Math.max(1, Math.min(MAXZ, g.z0 * c[2] / g.d0));
        v.z = z1; v.tx = m[0] - g.o[0] - z1 * g.ux; v.ty = m[1] - g.o[1] - z1 * g.uy; apply();      /* the spot that was between the fingers is between them now */
        ev.stopPropagation(); ev.preventDefault();
      } else if (swallow.has(ev.pointerId)) ev.stopPropagation();
    }, true);
    const lift = ev => {
      if (pan && ev.pointerId === pan.id) { pan = null; v.tx = Math.round(v.tx * v.D) / v.D; v.ty = Math.round(v.ty * v.D) / v.D; apply(); ev.stopPropagation(); return; }
      if (!pts.has(ev.pointerId)) return;
      if (g) { const c = mid(); settle(loc(c[0], c[1])); g = null; }
      if (tap && tap.id === ev.pointerId && !tap.moved && ev.type === 'pointerup' && ev.timeStamp - tap.t < 300) last = { t: ev.timeStamp, x: tap.x, y: tap.y, drew: tap.drew };
      else if (!tap || tap.id === ev.pointerId) last = null;
      if (tap && tap.id === ev.pointerId) tap = null;
      pts.delete(ev.pointerId); fwd.delete(ev.pointerId);
      if (swallow.delete(ev.pointerId)) ev.stopPropagation();
    };
    on(stage, 'pointerup', lift, true); on(stage, 'pointercancel', lift, true);
    on(stage, 'contextmenu', ev => ev.preventDefault());
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(n => on(stage, n, ev => ev.preventDefault()));
    on(stage, 'wheel', ev => {
      if (ev.target.closest('.px-zoom') || !mine()) return;
      ev.preventDefault(); ev.stopPropagation();
      const dy = ev.deltaY * (ev.deltaMode === 1 ? 16 : 1), m = loc(ev.clientX, ev.clientY);
      zoomAt(v.z * Math.exp(-dy * (ev.ctrlKey ? .01 : .002)), m);
      clearTimeout(wt); wt = setTimeout(() => settle(m), 180);
    }, { passive: false, capture: true });
  }

  const px8 = {
    edit(root, s) {
      let e = eds.get(root);
      if (!e) {
        const ball = root.querySelector('.oe2-ball'); if (!ball) return;
        const nmEl = root.querySelector('.oe2-name'), keep = new Map();
        [ball, nmEl].concat(Array.prototype.slice.call(root.querySelectorAll('.oe2-st'))).forEach(x => { if (x) keep.set(x, x.getAttribute('style')); });     /* the page's own inline styles, put back when the look goes off */
        e = { cv: document.createElement('canvas'), raf: 0, s, offs: [], keep, dead: false };
        e.cv.className = 'px-live'; ball.insertBefore(e.cv, ball.firstChild);
        root.classList.add('px8'); eds.set(root, e); edRoots.add(root);
        e.s = s; zoomer(root, e);
      }
      e.s = s;
      if (!e.raf) e.raf = requestAnimationFrame(() => { e.raf = 0; if (root.isConnected) drawEditor(root, e); });
    }
  };
  /* put an ornament studio back the way the page made it */
  function undoEditor(root) {
    const e = eds.get(root); if (!e) return;
    e.dead = true; cancelAnimationFrame(e.raf); e.raf = 0;
    e.offs.forEach(f => f()); e.offs = [];
    const bar = root.querySelector('.px-zoom'); if (bar) bar.remove();
    if (e.cv.parentNode) e.cv.remove();
    root.classList.remove('px8');
    e.keep.forEach((st, el) => { if (st === null) el.removeAttribute('style'); else el.setAttribute('style', st); });
    eds.delete(root); edRoots.delete(root);
  }
  const mod1 = {
    on() {
      if (active) return; active = true; A.ornPx = px8;
      mo1.observe(document.documentElement, { childList: true, subtree: true });
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    },
    off() {
      if (!active) return; active = false; delete A.ornPx;
      mo1.disconnect(); queue = []; cancelAnimationFrame(timer); timer = 0; pend.disconnect(); clearTimeout(rt); cancelAnimationFrame(again); again = 0;
      document.querySelectorAll(SEL).forEach(b => {
        const o = origs.get(b);
        if (o) {
          const cur = b.style.backgroundImage, ours = b.classList.contains('px');
          b.style.width = o.w; b.style.height = o.h;
          if (ours) b.style.backgroundImage = o.bg;
          origs.delete(b);
        }
        b.classList.remove('px', 'pxw'); delete b.dataset.dk; delete b.dataset.px;
        const nm = b.querySelector('.bname'); if (nm) nm.style.removeProperty('font-size');
        if (!b.getAttribute('style')) b.removeAttribute('style');
      });
      Array.from(edRoots).forEach(undoEditor);
    }
  };
  (window.UTTPixel = window.UTTPixel || {}).mods = [mod1];

  window.UTTPixel.sprite = sprite; window.UTTPixel.Q = Q; window.UTTPixel.SH = SH; window.UTTPixel.samples = samples; window.UTTPixel.designOf = designOf; window.UTTPixel.convert = convert;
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
  let state = new WeakMap(); const done = new Map(), busy = new Map(), ser = new XMLSerializer();
  const dpr = () => Math.max(1, Math.min(4, window.devicePixelRatio || 1));
  const num = (v, d) => { const n = parseFloat(v); return isNaN(n) ? (d === undefined ? 0 : d) : n; };
  const rgbaOf = s => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: p[0] + ',' + p[1] + ',' + p[2], a: p.length > 3 ? p[3] : 1 }; };
  const list = (svg) => [svg].concat(Array.prototype.slice.call(svg.querySelectorAll('*')));

  /* how big a dot is, in real screen pixels: never under 2, and big enough that a one-color icon is still about 14 to 20 dots across
     (a logo 16 and up, a shaded drawing about 32). Counting in screen pixels keeps every dot a whole number of them on any phone or monitor. */
  const dotDev = (sd, mono, illus, photo) => Math.max(2, Math.floor(sd / (photo ? 52 : illus ? 28 : mono ? 20 : 26)));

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
      let sw = num(s.strokeWidth); if (r.sa >= .8) sw = Math.max(sw, perDot * (which === 'all' ? 1.02 : 1.2));              /* a line is never thinner than one dot */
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

  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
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
      else if (main.A[o] >= .46) {
        const t = j.photo ? (BAY[((o / nx | 0) & 3) * 4 + (o % nx & 3)] / 16 - .47) * 46 : 0;     /* a picture gets ordered dithering so its soft light turns into crisp pixel-art shading */
        d[p] = post(main.R[o] + t); d[p + 1] = post(main.G[o] + t); d[p + 2] = post(main.B[o] + t); d[p + 3] = 255; }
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
    const a = analyze(svg, cs), mono = a.mono, illus = svg.classList.contains('illus'), photo = svg.classList.contains('sa'), D = dpr(), wd = w * D, hd = h * D;
    const k = dotDev(Math.min(wd, hd), mono, illus, photo);                                      /* screen pixels per dot */
    let nx = Math.max(2, Math.round(wd / k)), ny = Math.max(2, Math.round(hd / k));
    while (nx * k > wd + .5 && nx > 2) nx--; while (ny * k > hd + .5 && ny > 2) ny--;
    const S = Math.max(2, Math.min(mono ? 6 : 4, Math.floor(1100 / Math.max(nx, ny)))), P = k;
    const job = { nx, ny, S, P, mono, photo };
    if (mono) { const s1 = build(svg, a, 'strong', nx, ny, S, k, w, h); job.strong = s1.markup; job.weak = s1.soft ? build(svg, a, 'weak', nx, ny, S, k, w, h).markup : ''; }
    else job.all = build(svg, a, 'all', nx, ny, S, k, w, h).markup;
    const key = (mono ? 'm' : photo ? 'p' : 'c') + nx + 'x' + ny + '@' + P + '|' + (job.strong || job.all || '') + '|' + (job.weak || '');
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
  let act2 = false;
  const mo2 = new MutationObserver(ms => {
    const again = new Set();
    ms.forEach(m => {
      if (!m.addedNodes.length) return;
      m.addedNodes.forEach(n => scan(n));
      const t = m.target, s = t && t.nodeType === 1 ? (t.localName === 'svg' ? t : t.closest && t.closest('svg')) : null;
      if (s && state.has(s)) again.add(s);                                     /* the drawing inside an icon was swapped */
    });
    again.forEach(redo);
  });
  const go2 = () => { if (act2) scan(document.body); };
  const mod2 = {
    on() {
      if (act2) return; act2 = true;
      mo2.observe(document.documentElement, { childList: true, subtree: true });
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go2); else go2();
    },
    off() {
      if (!act2) return; act2 = false;
      mo2.disconnect(); ro.disconnect(); busy.clear();
      document.querySelectorAll('svg').forEach(svg => {
        const st = state.get(svg); if (st) clearTimeout(st.t);
        svg.classList.remove('pxw', 'pxm', 'pxc');
        ['--pxi', '--pxs', '--pxo'].forEach(n => svg.style.removeProperty(n));
        if (svg.getAttribute('style') === '') svg.removeAttribute('style');
      });
      state = new WeakMap(); done.clear();
    }
  };
  window.UTTPixel.mods.push(mod2);
  window.UTTPixel.scan = () => scan(document.body);
})();


/* ================= the background photo =================
   The one scenery photo (#bgPhoto, every screen sits on it) is redrawn as pixel art. The photo itself is never touched: a canvas (#bgPx) is laid
   right on top of it, under the dark shade, so ornaments and text stay as readable as before. The photo is shrunk to dots (about 230 across a phone,
   each a whole number of device pixels, 3 to 5), squeezed to a 32 color palette picked from that very picture (median cut) and ordered-dithered
   lightly so skies stay smooth and snow and trees stay recognisable. It is made once per picture and size, in small slices so a phone never stalls,
   and faded in over the smooth photo when ready. Changing the background, resizing or turning the look off all follow live; off removes the canvas and the cache. */
(function () {
  'use strict';
  const COLORS = 24, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], AMP = 16;
  let act = false, ph = null, ov = null, mo = null, cur = '', shown = '', token = 0, rt = 0, cache = new Map();
  const dpr = () => Math.max(1, Math.min(4, window.devicePixelRatio || 1));
  const tick = () => new Promise(r => setTimeout(r, 0));
  const urlOf = el => { const m = /url\((['"]?)(.*?)\1\)/.exec(el.style.backgroundImage || ''); return m ? m[2] : ''; };
  const posOf = s => { const t = String(s || 'center').split(/\s+/).map(v => v === 'center' ? 50 : v === 'left' || v === 'top' ? 0 : v === 'right' || v === 'bottom' ? 100 : parseFloat(v)); return [isNaN(t[0]) ? 50 : t[0], t.length > 1 && !isNaN(t[1]) ? t[1] : 50]; };
  const imgs = new Map();
  const load = src => {
    if (imgs.has(src)) return imgs.get(src);
    const p = new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    imgs.set(src, p); if (imgs.size > 3) imgs.delete(imgs.keys().next().value);
    return p;
  };
  /* median cut on a 5 bit per channel histogram: split the box with the widest spread at its weighted middle until there are COLORS boxes */
  function palette(d, n) {
    const hist = new Map();
    for (let i = 0; i < n; i += 2) { const k = (d[i * 4] >> 3) << 10 | (d[i * 4 + 1] >> 3) << 5 | (d[i * 4 + 2] >> 3); hist.set(k, (hist.get(k) || 0) + 1); }
    const mk = list => { let lo = [31, 31, 31], hi = [0, 0, 0], tot = 0; list.forEach(e => { const c = [e[0] >> 10, e[0] >> 5 & 31, e[0] & 31]; for (let j = 0; j < 3; j++) { if (c[j] < lo[j]) lo[j] = c[j]; if (c[j] > hi[j]) hi[j] = c[j]; } tot += e[1]; }); return { list, lo, hi, tot }; };
    const boxes = [mk(Array.from(hist))];
    while (boxes.length < COLORS) {
      let bi = -1, bs = 0; boxes.forEach((b, i) => { const s = Math.max(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) * Math.sqrt(b.tot); if (b.list.length > 1 && s > bs) { bs = s; bi = i; } });
      if (bi < 0) break;
      const b = boxes[bi], sp = [b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]], ch = sp.indexOf(Math.max.apply(null, sp)), sh = 10 - 5 * ch;
      b.list.sort((x, y) => (x[0] >> sh & 31) - (y[0] >> sh & 31));
      let acc = 0, cut = 0; for (; cut < b.list.length - 1; cut++) { acc += b.list[cut][1]; if (acc >= b.tot / 2) break; }
      boxes.splice(bi, 1, mk(b.list.slice(0, cut + 1)), mk(b.list.slice(cut + 1)));
    }
    return boxes.map(b => { let r = 0, g = 0, bl = 0; b.list.forEach(e => { r += (e[0] >> 10) * e[1]; g += (e[0] >> 5 & 31) * e[1]; bl += (e[0] & 31) * e[1]; }); const t = b.tot || 1; return [Math.round(r / t * 8 + 4), Math.round(g / t * 8 + 4), Math.round(bl / t * 8 + 4)]; });
  }
  /* the picture, shrunk to nx x ny dots (cover, same crop as the photo), palette and dither, done a slice of rows at a time */
  async function render(img, nx, ny, kd, pos, my) {
    const cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
    const g = cv.getContext('2d', { willReadFrequently: true }), iw = img.naturalWidth, ih = img.naturalHeight;
    const s = Math.max(nx * kd / iw, ny * kd / ih), dw = iw * s / kd, dh = ih * s / kd;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, (nx - dw) * pos[0] / 100, (ny - dh) * pos[1] / 100, dw, dh);
    await tick(); if (my !== token) return null;
    const im = g.getImageData(0, 0, nx, ny), d = im.data, N = nx * ny, pal = palette(d, N);
    await tick(); if (my !== token) return null;
    const look = new Int16Array(32768).fill(-1);
    const near = (r, gg, b) => {
      const k = (r >> 3) << 10 | (gg >> 3) << 5 | (b >> 3); let v = look[k]; if (v >= 0) return v;
      let best = 1e9; v = 0; for (let i = 0; i < pal.length; i++) { const q = pal[i], e = (r - q[0]) * (r - q[0]) * .9 + (gg - q[1]) * (gg - q[1]) * 1.2 + (b - q[2]) * (b - q[2]) * .8; if (e < best) { best = e; v = i; } }
      return (look[k] = v);
    };
    const clip = v => v < 0 ? 0 : v > 255 ? 255 : v;
    for (let y0 = 0; y0 < ny; y0 += 48) {
      for (let y = y0; y < Math.min(ny, y0 + 48); y++) for (let x = 0; x < nx; x++) {
        const p = (y * nx + x) * 4, t = (BAY[(y & 3) * 4 + (x & 3)] / 16 - .47) * AMP, c = pal[near(clip(d[p] + t), clip(d[p + 1] + t), clip(d[p + 2] + t))];
        d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255;
      }
      await tick(); if (my !== token) return null;
    }
    g.putImageData(im, 0, 0);
    return cv;
  }
  const geom = () => {
    const r = document.getElementById('scene').getBoundingClientRect(), D = dpr(), wd = Math.round(r.width * D), hd = Math.round(r.height * D);
    const kd = Math.max(4, Math.min(8, Math.round(wd / 150)));
    return { D, kd, nx: Math.ceil(wd / kd), ny: Math.ceil(hd / kd) };
  };
  function sync() {
    if (!act || !ph) return;
    const src = urlOf(ph), on = ph.classList.contains('on'), my = ++token, G = geom();
    if (!src) { if (ov) ov.classList.remove('on'); cur = ''; return; }
    if (!on) { if (ov) ov.classList.remove('on'); }                                   /* the photo is fading out: so does the pixel copy */
    const pos = ph.style.backgroundPosition, key = src + '|' + G.nx + 'x' + G.ny + '|' + G.kd + '|' + pos;
    const show = cv => {
      if (!act || my !== token || !cv) return;
      if (!ov) { ov = document.createElement('canvas'); ov.id = 'bgPx'; ov.setAttribute('aria-hidden', 'true'); ph.parentNode.insertBefore(ov, ph.nextSibling); }
      if (ov.width !== cv.width || ov.height !== cv.height) { ov.width = cv.width; ov.height = cv.height; }
      if (shown !== key) { ov.getContext('2d').drawImage(cv, 0, 0); shown = key; }
      ov.style.width = cv.width * G.kd / G.D + 'px'; ov.style.height = cv.height * G.kd / G.D + 'px';
      void ov.offsetWidth; ov.classList.toggle('on', ph.classList.contains('on') && urlOf(ph) === src);
    };
    const hit = cache.get(key); if (hit) { show(hit); return; }
    load(src).then(img => {
      if (!img || my !== token || !act) return;
      return render(img, G.nx, G.ny, G.kd, posOf(pos), my).then(cv => {
        if (!cv) return;
        cache.set(key, cv); if (cache.size > 3) cache.delete(cache.keys().next().value);
        show(cv);
      });
    }).catch(() => {});
  }
  const mod3 = {
    on() {
      if (act) return; act = true; ph = document.getElementById('bgPhoto'); if (!ph) { act = false; return; }
      mo = new MutationObserver(() => sync()); mo.observe(ph, { attributes: true, attributeFilter: ['style', 'class'] });
      window.addEventListener('resize', mod3.rs); sync();
    },
    rs() { clearTimeout(rt); rt = setTimeout(sync, 200); },
    off() {
      if (!act) return; act = false; token++; clearTimeout(rt);
      window.removeEventListener('resize', mod3.rs);
      if (mo) mo.disconnect(); mo = null;
      if (ov) { ov.width = ov.height = 0; ov.remove(); } ov = null; ph = null; cur = shown = '';
      cache.forEach(c => { c.width = c.height = 0; }); cache.clear(); imgs.clear();
    }
  };
  (window.UTTPixel = window.UTTPixel || {}).mods.push(mod3);
  window.UTTPixel.bg = { get on() { return act; }, get canvases() { return document.querySelectorAll('#bgPx').length + cache.size; } };
})();


/* ================= the switch =================
   App.pixel.enable() and App.pixel.disable() turn the whole 8-bit look on and off without reloading the page (so music, a game or a half-typed form
   keep going). On: the pixel.css file, the html.eightbit class, then the ornaments and every icon are redrawn as dots. Off: the class and the file
   go away, and every ornament, icon, logo and picture goes back to the smooth drawing the page made (the real elements never left the page). */
(function () {
  'use strict';
  const A = window.App = window.App || {}, H = document.documentElement, me = document.currentScript;
  const src = (me && me.src) || '', cssHref = src ? src.replace(/js\/pixel\.js/, 'pixel.css') : 'pixel.css';
  const links = () => Array.prototype.slice.call(document.querySelectorAll('link[rel="stylesheet"][href*="pixel.css"]'));
  let on = false, token = 0;
  const studio = () => !!document.getElementById('ornEd');
  const mods = () => window.UTTPixel.mods || [];
  function enable() {
    if (on) return Promise.resolve();
    on = true; const my = ++token;
    return new Promise(res => {
      const start = () => {
        if (!on || my !== token) { res(); return; }
        H.classList.add('eightbit'); mods().forEach(m => m.on());
        if (studio()) window.dispatchEvent(new Event('resize'));          /* an open ornament studio redraws itself in dots */
        res();
      };
      if (links().length) { start(); return; }
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = cssHref; let fired = false;
      const fin = () => { if (fired) return; fired = true; start(); };
      l.onload = l.onerror = fin; setTimeout(fin, 1500); document.head.appendChild(l);
    });
  }
  function disable() {
    if (!on) return Promise.resolve();
    on = false; token++;
    mods().forEach(m => m.off());
    H.classList.remove('eightbit'); links().forEach(l => l.remove());
    if (studio()) window.dispatchEvent(new Event('resize'));
    return Promise.resolve();
  }
  A.pixel = { enable, disable, get on() { return on; } };
  if (H.classList.contains('eightbit')) { on = true; mods().forEach(m => m.on()); }       /* a page loaded with the look already on */
})();
