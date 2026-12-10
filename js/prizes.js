/* Under the Tree: "My things".
   Every advent door has one thing that belongs to its day (App.advThings, in advent.js). Opening the door keeps it:
   it hangs on the home tree, shows on the My things page, and can be stamped onto an ornament in the studio.
   What a device has collected is kept on that device, plus whatever doors are open right now. */
(function () {
  'use strict';
  const A = window.App, esc = A.esc;
  const KEY = 'prizes';
  const get = () => { const v = A.store.raw.get(KEY, null); return v && typeof v === 'object' && v.got ? v : { got: {} }; };
  const yearNow = () => { const n = A.now(); return n.getMonth() === 11 && n.getDate() > 25 ? n.getFullYear() : A.xmas().getFullYear(); };

  function collect(year, day) {
    const g = get(), me = A.me() || '', key = year + '-' + me + '-t' + day;
    if (!g.got[key]) { g.got[key] = { k: 'thing', y: year, d: day, n: me }; A.store.raw.set(KEY, g); }
  }
  /* the days collected in one year, in order */
  function days(year) {
    const set = new Set();
    const g = get().got;
    Object.keys(g).forEach(k => { const p = g[k]; if (p.k === 'thing' && p.y === year && p.n === (A.me() || '')) set.add(p.d); });
    if (A.store.get('adventYear', null) === year) {
      const mine = (A.store.get('advent', {}) || {})[A.me()];
      if (Array.isArray(mine)) mine.forEach(d => set.add(d));
    }
    return Array.from(set).filter(d => d >= 1 && d <= 25).sort((a, b) => a - b);
  }
  const years = () => { const s = new Set([yearNow()]); const g = get().got; Object.keys(g).forEach(k => { if (g[k].k === 'thing' && g[k].n === (A.me() || '')) s.add(g[k].y); }); return Array.from(s).sort().reverse(); };
  const art = (t, size) => (A.illus ? A.illus(t[0], size) : A.icon(t[0], size));

  A.css(`
    /* the shelf: your pictures stand on red shelves with a gold edge; the ones you have not opened are just numbers */
    .pz-top{display:flex;align-items:center;gap:14px;margin:0 0 12px}
    .pz-count{flex:none;font-family:var(--display);font-weight:600;font-size:38px;line-height:1;color:var(--gold);text-shadow:0 2px 10px rgba(255,200,80,.35)}
    .pz-count small{margin-left:5px;font-size:16px;font-weight:500;color:var(--muted);text-shadow:none}
    .pz-bar{flex:1;height:10px;border-radius:999px;background:rgba(255,255,255,.12);box-shadow:inset 0 1px 2px rgba(0,0,0,.4);overflow:hidden}
    .pz-bar b{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#b9790f,#ffe27a);box-shadow:0 0 10px rgba(255,214,110,.8)}
    .pz-say{min-height:46px;margin:0 0 14px;padding:10px 14px;border-radius:16px;font-size:15px;line-height:1.4;text-align:left;color:#e8eefa;background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.03));border:1.5px solid rgba(233,196,106,.4)}
    .pz-say b{color:var(--gold)}
    .pz-year{margin:18px 0 8px;font-family:var(--display);font-size:18px;font-weight:600;color:#fff}.pz-year:first-of-type{margin-top:0}
    .pz-year small{margin-left:6px;font-family:var(--font,inherit);font-size:13px;font-weight:700;color:var(--muted)}
    .pz-case{display:flex;flex-direction:column;gap:6px;padding:14px 10px 0;border-radius:18px;overflow:hidden;background:radial-gradient(120% 60% at 50% 0,rgba(66,104,178,.38),rgba(10,29,56,0) 70%),linear-gradient(#0f2447,#0a1a35);box-shadow:inset 0 0 0 1px rgba(233,196,106,.32),inset 0 10px 22px rgba(0,0,0,.35)}
    .pz-row{position:relative;display:grid;grid-template-columns:repeat(var(--per,5),1fr);gap:4px;padding:0 4px 12px}
    .pz-row::after{content:"";position:absolute;left:-10px;right:-10px;bottom:0;height:12px;background:linear-gradient(#f2d37a 0,#b8860b 3px,#b2263a 3px,#6e0f1c 100%);box-shadow:0 5px 8px rgba(0,0,0,.45)}
    .pz-slot{position:relative;z-index:1;display:grid;place-items:center;aspect-ratio:1;min-width:0;border-radius:14px;color:rgba(255,255,255,.3);font-family:var(--display);font-size:18px;font-weight:600;background:none;border:0}
    .pz-slot:not(.got){margin:12%;aspect-ratio:1;border-radius:50%;border:1.5px dashed rgba(255,255,255,.22)}
    .pz-slot.got svg{width:88%;height:88%;filter:drop-shadow(0 5px 4px rgba(0,0,0,.5));transform-origin:50% 100%;animation:pz-in .5s cubic-bezier(.2,1.5,.4,1) calc(var(--i)*45ms) both}
    .pz-slot.got::before{content:"";position:absolute;inset:6%;border-radius:50%;background:radial-gradient(circle,rgba(255,226,140,.5) 0,rgba(255,200,80,.18) 55%,transparent 72%)}
    .pz-slot.got svg:not(.illus){color:#ffe9a8}
    .pz-slot.sel svg{animation:pz-jig .5s ease-out}
    .pz-slot:active svg{transform:scale(.94)}
    @keyframes pz-in{from{transform:translateY(-14px) scale(.4);opacity:0}to{transform:none;opacity:1}}
    @keyframes pz-jig{0%{transform:none}30%{transform:translateY(-7px) rotate(-6deg) scale(1.08)}60%{transform:rotate(4deg)}100%{transform:none}}
    @media (orientation:landscape) and (max-height:480px){.pz-slot{font-size:15px}}
    @media (prefers-reduced-motion:reduce){.pz-slot.got svg,.pz-slot.sel svg{animation:none}}
    .pz-strip{display:flex;justify-content:center;gap:4px;height:30px;margin:0 0 4px;overflow:hidden;white-space:nowrap}
    .pz-strip svg{flex:none;width:28px;height:28px;filter:drop-shadow(0 1px 3px rgba(0,0,0,.55))}
  `);

  function shelf() {
    const per = matchMedia('(orientation:landscape) and (max-height:480px)').matches ? 9 : 5;
    const now = days(yearNow()).length;
    let idx = 0;
    const html = '<div class="pz-top"><b class="pz-count">' + now + '<small>of 25</small></b><i class="pz-bar"><b style="width:' + (now * 4) + '%"></b></i></div>' +
      '<p class="pz-say" aria-live="polite">' + (now ? 'Tap a picture.' : 'Open a door to keep its picture here.') + '</p>' +
      years().map(y => {
        const have = days(y);
        let rows = '';
        for (let from = 1; from <= 25; from += per) {
          rows += '<div class="pz-row" style="--per:' + per + '">' + Array.from({ length: Math.min(per, 26 - from) }, (x, i) => from + i).map(d => {
            const t = A.advThings[d], got = have.indexOf(d) >= 0;
            return '<button type="button" class="pz-slot' + (got ? ' got' : '') + '" data-d="' + d + '" style="--i:' + (idx++) + '" aria-label="December ' + d + (got ? ': ' + esc(t[1]) : ', not opened yet') + '">' + (got ? art(t, 56) : d) + '</button>';
          }).join('') + '</div>';
        }
        return '<h4 class="pz-year">' + y + '<small>' + have.length + ' of 25</small></h4><div class="pz-case">' + rows + '</div>';
      }).join('');
    A.ui.sheet({
      title: 'My things', cls: 'pz-sheet',
      html: html + '<button type="button" class="btn primary block" data-close style="margin-top:16px">Close</button>',
      onMount(el) {
        const say = el.querySelector('.pz-say');
        el.querySelectorAll('.pz-slot').forEach(b => b.onclick = () => {
          const d = +b.dataset.d, t = A.advThings[d];
          el.querySelectorAll('.pz-slot.sel').forEach(x => x.classList.remove('sel'));
          if (b.classList.contains('got')) { void b.offsetWidth; b.classList.add('sel'); }
          say.innerHTML = b.classList.contains('got') ? '<b>' + esc(t[1]) + '</b> from December ' + d + '. ' + esc(t[2]) : 'Door ' + d + ' is still shut.';
        });
      }
    });
  }

  /* this year's things, hanging over the home tree */
  function strip() {
    const list = days(yearNow()).slice(-11);
    return list.length ? '<div class="pz-strip" aria-label="Things from your advent calendar">' + list.map(d => art(A.advThings[d], 28)).join('') + '</div>' : '';
  }
  /* the things are stamps too, in the ornament studio */
  const stamps = () => { const out = []; years().forEach(y => days(y).forEach(d => { const i = A.advThings[d][0]; if (out.indexOf(i) < 0) out.push(i); })); return out; };

  A.prizes = { collect: collect, shelf: shelf, days: days, strip: strip, stamps: stamps, colors: () => [], count: () => days(yearNow()).length, hasCharms: () => days(yearNow()).length > 0 };
})();
