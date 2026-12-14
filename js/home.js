/* Under the Tree — home: the countdown and the six ornaments */
(function () {
  'use strict';
  const A = window.App, $ = A.$, $$ = A.$$;
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  A.css(`
    #page.page-home .tree-area{min-height:min-content}
    #page.page-home{position:relative;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
    .home-tools{display:flex;gap:8px;margin:0 0 6px}
    .ht{position:relative;flex:1;display:flex;align-items:center;justify-content:center;gap:7px;min-width:0;min-height:38px;padding:0 8px;border-radius:13px;background:rgba(12,24,50,.74);border:1px solid var(--line2);color:#e8eefb;font-weight:600;font-size:13.5px;white-space:nowrap;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
    .home-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:0 8px}
    .ht span{min-width:0;overflow:hidden;text-overflow:ellipsis}
    @media (max-width:430px){.ht{gap:5px;padding:0 6px;font-size:12.5px}.ht svg{width:16px;height:16px;flex:none}}
    @media (max-width:340px){.home-tools{gap:6px}.ht{padding:0 4px;font-size:12px}.ht svg{display:none}}
    .ht:active{transform:scale(.97)}
    .ht[aria-pressed=true]{background:linear-gradient(#274a86,#16305f);border-color:var(--gold);color:#fff;box-shadow:0 0 0 1px rgba(245,208,122,.35),0 0 18px rgba(160,200,255,.35)}
    .ht[aria-pressed=true]::after{content:'On';font-size:11px;font-weight:700;color:var(--gold-ink);background:var(--gold);border-radius:999px;padding:1px 7px}
    @media (orientation:landscape) and (min-width:560px){.home-tools{position:absolute;right:18px;top:0;margin:0;z-index:2}.ht{flex:none;padding:0 14px}}
  `);

  /* a pine garland drawn to fit the space it gets. Needles are one static SVG; the lights are separate
     elements so their twinkle never repaints the needles. */
  function garland(seed, w, h) {
    const R = rng(91 + seed * 17), GW = 1000, GH = 1000 * h / w, f = v => v.toFixed(1);
    const swags = w > 620 ? 3 : 2, top = GH * .2, dip = GH * .3, yAt = x => top + dip * Math.abs(Math.sin(Math.PI * x / (GW / swags)));
    const greens = ['#0c3524', '#11492f', '#17603d', '#0a2a1c', '#1d7449'], step = w > 620 ? 3.4 : 5.5;
    let needles = '', extra = '', bulbs = '';
    for (let x = -6; x <= GW + 6; x += step) { const y = yAt(x); for (let k = 0; k < 3; k++) { const a = R() * 6.283, L = GH * (.12 + R() * .13); needles += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + Math.cos(a) * L)}" y2="${f(y + Math.sin(a) * L * .8)}" stroke="${greens[(R() * greens.length) | 0]}"/>`; } }
    for (let i = 1; i < swags; i++) { const x = GW * i / swags, k = GH / 96; extra += `<g transform="translate(${f(x)},${f(top)}) scale(${k.toFixed(2)})"><path d="M0 0C-22-16-30 6-4 4Z" fill="#c9243a"/><path d="M0 0C22-16 30 6 4 4Z" fill="#c9243a"/><path d="M-3 3L-12 27L-5 22L-2 8Z" fill="#9c1830"/><path d="M3 3L12 27L5 22L2 8Z" fill="#9c1830"/><circle cx="0" cy="2" r="4.6" fill="#e23a50"/></g>`; }
    const cols = ['#ff5a5a', '#ffd76a', '#6fe3a5', '#7cc4ff', '#ffffff', '#ff9ad1'], gap = w > 620 ? 46 : 78; let i = 0;
    for (let x = gap / 2; x < GW; x += gap) { const y = yAt(x) + GH * .1; bulbs += `<i class="gb" style="left:${(x / 10).toFixed(2)}%;top:${(y / GH * 100).toFixed(1)}%;--c:${cols[i++ % cols.length]};animation-delay:${(-R() * 2.6).toFixed(2)}s"></i>`; }
    return `<svg class="garland" viewBox="0 0 ${GW} ${f(GH)}" style="height:${f(h)}px" preserveAspectRatio="none" aria-hidden="true"><g stroke-width="${(GH / 56).toFixed(2)}" stroke-linecap="round">${needles}</g>${extra}</svg><div class="g-bulbs" style="height:${f(h)}px">${bulbs}</div>`;
  }
  function orn(name, len, j, size) {
    const p = A.person(name), n = A.data ? A.data.items(name).length : 0, me = name === A.me(), e = A.esc(name);
    /* long names are set a little smaller so they stay inside the ball */
    const fs = name.length > 6 ? `font-size:calc(var(--size)*${Math.max(.1, .19 * 6.4 / name.length).toFixed(3)})` : '';
    return `<button class="orn${me ? ' me' : ''}" data-name="${e}" aria-label="Open ${A.esc(A.poss(name))} wishlist" style="--size:${size};--c1:${p.c[0]};--c2:${p.c[1]};--c3:${p.c[2]};--len:${len.toFixed(0)}px;--dur:${(4.2 + (j * 37 % 17) / 10).toFixed(1)}s;--del:${(-j * .7).toFixed(1)}s">
      <span class="hang"><span class="thread"></span><span class="cap"></span><span class="ball"><span class="bname" style="${fs}">${e}</span></span>
      <span class="olabel">${me ? 'You' + (n ? ', ' + n : '') : (n ? n + (n === 1 ? ' wish' : ' wishes') : 'Empty')}</span></span></button>`;
  }
  /* the background picker, one tap from the home page (it used to be inside Settings, under your name) */
  function bgSheet() {
    const bgs = A.scene && A.scene.backgrounds ? A.scene.backgrounds() : []; if (!bgs.length) return;
    const cur = A.scene.background();
    A.ui.sheet({
      title: 'Background',
      html: '<div class="bg-grid">' + bgs.map(b => '<button class="bg-opt' + (b.id === cur ? ' on' : '') + '" data-bg="' + b.id + '" style="background-image:url(' + b.thumb + ')"><span>' + A.esc(b.name) + '</span></button>').join('') + '</div>',
      onMount(el) { $$('.bg-opt', el).forEach(b => b.onclick = () => { A.scene.setBackground(b.dataset.bg); $$('.bg-opt', el).forEach(x => x.classList.toggle('on', x === b)); }); }
    });
  }
  let timer = 0;
  function tick(first) {
    const el = $('.count'); if (!el) return;
    const now = A.now(), xmasDay = now.getMonth() === 11 && now.getDate() === 25;
    /* the screen is drawn one way for Christmas Day and another for every other day (and the Santa banner only on Christmas Eve):
       when midnight changes which one is right, draw it again so a screen left open does not freeze or show the wrong thing */
    if (!first && (el.dataset.xmas !== (xmasDay ? '1' : '0') || el.dataset.live !== (A.tracker && A.tracker.live() ? '1' : '0'))) { clearInterval(timer); A.refresh(); return; }
    if (xmasDay) return;
    const t = Math.max(0, A.xmas() - now), d = Math.floor(t / 864e5), v = [Math.floor(t / 36e5) % 24, Math.floor(t / 6e4) % 60, Math.floor(t / 1e3) % 60];
    const num = $('.count-num', el); if (num.textContent !== String(d)) { num.textContent = d; $('.count-unit', el).textContent = (d === 1 ? 'day' : 'days') + ' until Christmas'; }
    $$('.count-sub b', el).forEach((b, i) => { const s = String(v[i]).padStart(2, '0'); if (b.textContent !== s) b.textContent = s; });
  }
  A.pages.home = {
    /* what this screen shows: the names, how many wishes each has, the pictures and ornaments, and my own Advent things */
    sig() { return A.sig('pics', 'orns', 'reveal', 'thanks', 'plans', 'adventYear', 'reports', 'hidden') + '\u0001' + A.names.map(n => (A.data ? A.data.items(n).length : 0)).join(',') + '\u0001' + JSON.stringify(((A.store.get('advent', {}) || {})[A.me()]) || null); },
    render(root) {
      const land = matchMedia('(orientation:landscape) and (min-width:560px)').matches;
      /* room taken by the support button and, on Christmas Eve, the Santa banner: the ornaments shrink to fit what is left */
      const extra = (land ? 0 : 98) + (A.share ? 64 : 0) + (A.tracker ? (A.tracker.live() ? 100 : 52) : 0) + (A.prizes && A.prizes.hasCharms() ? 34 : 0);
      const w = root.clientWidth - (land ? 36 : 28), h = root.clientHeight - extra, now = A.now(), xmasDay = now.getMonth() === 11 && now.getDate() === 25;
      /* any number of people: one row of up to 7 on a wide screen, rows of 3 on a tall one */
      const N = A.names.length, per = land ? (N <= 7 ? Math.max(N, 1) : Math.ceil(N / 2)) : (N === 4 ? 2 : 3), rows = [];
      for (let i = 0; i < N; i += per) rows.push(A.names.slice(i, i + per));
      const R = Math.max(rows.length, 1), cols = Math.max(Math.min(per, N), land ? 4 : 3);
      const size = land ? `max(68px,min(${(74.4 / cols).toFixed(1)}cqw,calc((100cqh - ${extra}px) * ${(.36 / R).toFixed(4)}),170px))` : `max(68px,min(${(72 / cols).toFixed(1)}cqw,calc((100cqh - ${extra}px) * ${(.34 / R).toFixed(4)})))`;
      const gh = (land ? Math.min(w * .085, h * .16) : Math.min(w * .11, h * .07)) * Math.min(1, 2 / R + (land ? .5 : 0));
      const pat = land ? [.05, .105, .03, .12, .06, .09, .04] : [.02, .045, .012, .04, .016, .034];
      const lens = A.names.map((n, i) => pat[i % pat.length] * Math.min(1, (land ? 1 : 2) / R));
      root.innerHTML = `
        <div class="home-tools"><button class="ht" id="fxBg" type="button">${A.icon('photo', 18)}<span>Background</span></button><button class="ht" id="fxSet" type="button">${A.icon('sliders', 18)}<span>Settings</span></button><button class="ht" id="fxSnow" type="button" aria-pressed="${A.scene && A.scene.blizzardOn && A.scene.blizzardOn() ? 'true' : 'false'}">${A.icon('snow', 18)}<span>Blizzard</span></button></div>
        <div class="count${xmasDay ? ' merry' : ''}" data-xmas="${xmasDay ? 1 : 0}" data-live="${A.tracker && A.tracker.live() ? 1 : 0}">${xmasDay
          ? '<span class="count-num">Merry Christmas</span><span class="count-unit">Go open something.</span>'
          : '<span class="count-num">0</span><span class="count-unit">days until Christmas</span><span class="count-sub"><span><b>00</b> hr</span><span><b>00</b> min</span><span><b>00</b> sec</span></span>'}${A.tracker ? A.tracker.chipHTML() : ''}${A.reveal ? A.reveal.chipHTML() : ''}</div>
        ${A.prizes ? A.prizes.strip() : ''}<div class="tree-area">${rows.map((r, ri) => `<div class="g-row">${garland(ri, w, gh)}<div class="orns" style="margin-top:${(-gh * .5).toFixed(0)}px">${r.map((n, i) => orn(n, lens[ri * per + i] * h, ri * per + i, size)).join('')}</div></div>`).join('')}</div><div class="home-chips">${A.whatsnew ? A.whatsnew.chip() : ''}${A.share ? A.share.button() : ''}</div>`;
      tick(true); clearInterval(timer); timer = setInterval(tick, 1000);
      $$('.orn', root).forEach(b => b.onclick = () => A.go('#/list/' + encodeURIComponent(b.dataset.name)));
      if (A.reveal) A.reveal.wire(root);
      if (A.tracker) A.tracker.wire(root);
      const sup = $('#hmSup', root); if (sup) sup.onclick = () => A.share.support();
      const nw = $('#hmNew', root); if (nw) nw.onclick = () => A.whatsnew.show();
      $('#fxBg', root).onclick = bgSheet;
      $('#fxSet', root).onclick = () => A.ui.settings();
      $('#fxSnow', root).onclick = e => { const on = A.scene && A.scene.blizzard ? A.scene.blizzard() : false; e.currentTarget.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    },
    leave() { clearInterval(timer); if (A.scene && A.scene.blizzardStop) A.scene.blizzardStop(); }
  };
})();
