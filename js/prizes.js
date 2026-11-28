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
    .pz-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
    .pz-slot{display:grid;place-items:center;aspect-ratio:1;min-width:0;border-radius:16px;background:var(--surface2);border:1.5px dashed var(--line2);font-family:var(--display);font-size:20px;font-weight:600;color:var(--dim)}
    .pz-slot.got{border-style:solid;border-color:rgba(233,196,106,.75);background:radial-gradient(circle at 50% 40%,#fffbea,#ffe3a0 70%,#eec06a)}
    .pz-slot.got svg{width:76%;height:76%}
    .pz-slot.got svg:not(.illus){color:#7c2a12}
    .pz-year{margin:16px 0 8px;font-size:14px;font-weight:700;color:var(--muted)}.pz-year:first-child{margin-top:0}
    .pz-say{min-height:42px;margin:12px 0 0;text-align:center;font-size:14.5px;line-height:1.4;color:#e8eefa}
    .pz-say b{color:var(--gold)}
    .pz-strip{display:flex;justify-content:center;gap:4px;height:30px;margin:0 0 4px;overflow:hidden;white-space:nowrap}
    .pz-strip svg{flex:none;width:28px;height:28px;filter:drop-shadow(0 1px 3px rgba(0,0,0,.55))}
  `);

  function shelf() {
    const html = years().map(y => {
      const have = days(y);
      return '<h4 class="pz-year">' + y + ': ' + have.length + ' of 25</h4><div class="pz-grid">' +
        Array.from({ length: 25 }, (x, i) => i + 1).map(d => {
          const t = A.advThings[d], got = have.indexOf(d) >= 0;
          return '<button type="button" class="pz-slot' + (got ? ' got' : '') + '" data-d="' + d + '" aria-label="December ' + d + (got ? ': ' + esc(t[1]) : ', not opened yet') + '">' + (got ? art(t, 44) : d) + '</button>';
        }).join('') + '</div>';
    }).join('');
    A.ui.sheet({
      title: 'My things',
      html: html + '<p class="pz-say" aria-live="polite">Open a door to keep its thing. Tap one to see what it is.</p><button type="button" class="btn primary block" data-close style="margin-top:8px">Close</button>',
      onMount(el) {
        const say = el.querySelector('.pz-say');
        el.querySelectorAll('.pz-slot').forEach(b => b.onclick = () => {
          const d = +b.dataset.d, t = A.advThings[d];
          say.innerHTML = b.classList.contains('got') ? '<b>December ' + d + ': ' + esc(t[1]) + '.</b> ' + esc(t[2]) : 'Door ' + d + ' has not been opened.';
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

  A.prizes = { collect: collect, shelf: shelf, strip: strip, stamps: stamps, colors: () => [], count: () => days(yearNow()).length, hasCharms: () => days(yearNow()).length > 0 };
})();
