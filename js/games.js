/* Under the Tree: mini games: hub, leaderboards, Present Catch, Memory Match, Gift Tower.
   Present Catch, Memory Match and Gift Tower are drawn with the CC0 pixel pack in assets/games/pixel/ (Holiday Expansion Set
   by ZomBCool, https://opengameart.org/content/holiday-expansion-set). Tap Santa (js/scene.js) uses the same pack.
   A few extra pictures are drawn by hand in the same style (HAND below): snowman, candy cane, gingerbread man, stocking, bell,
   star, bauble, wreath, a lump of coal, and the pixel hearts.
   Scores live in App.store under 'games':
     { catch: { Name: 42 }, memory: { Name: { moves: 18, time: 41 } }, stack: { Name: 17 } }
   Test hooks (still frames, sample scores, nothing is saved):
     ?gmdemo=play | over | pause | count | board | sim      ?gmdebug=1 exposes live game state */
(function () {
  'use strict';
  const A = window.App;
  if (!A) return;
  const $ = A.$, $$ = A.$$, esc = A.esc;
  const DEMO = (A.qs && A.qs.get('gmdemo')) || '';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const clock = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };

  A.icons.gmstack = '<rect x="5.5" y="14.5" width="13" height="6" rx="1.3"/><rect x="4" y="9" width="12" height="5.5" rx="1.3"/><rect x="8" y="3.5" width="11.5" height="5.5" rx="1.3"/>';
  A.icons.gmcards = '<rect x="3.5" y="7" width="10.5" height="13.5" rx="2"/><path d="M8.5 7V5.5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2H14"/>';

  /* ================= styles ================= */
  A.css(`
/* ---------- games: hub ---------- */
.gm-hub{position:relative;flex:1;min-height:0;min-width:0;width:100%;max-width:1228px;margin:0 auto;display:flex;flex-direction:column;gap:10px;padding-bottom:6px}
.gm-top{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px}
.gm-top .btn{flex:none;padding:0 12px;font-size:14px}
.gm-ttl{min-width:0}
.gm-btns{flex:none;display:flex;gap:8px}
.gm-ttl p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* four cards: flat navy, the name, one plain line, and the two scores that matter. Present Catch has a strip of its own pixel art on top. */
.gm-tiles{flex:1;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(2,minmax(268px,1fr));grid-auto-rows:minmax(268px,1fr);gap:10px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.gm-tiles::-webkit-scrollbar{display:none}
.gm-tile{min-width:0;min-height:0;position:relative;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;text-align:left;
  background:#0b1630;border:1px solid var(--line2);border-radius:16px;transition:transform .12s}
.gm-tile:active{transform:scale(.985)}
.gm-tile:focus-visible{outline-offset:-4px;border-radius:16px}
.gm-art{position:relative;flex:1 1 0;min-height:60px;overflow:hidden;background:#3a4466;border-bottom:1px solid var(--line2)}
.gm-pix{position:absolute;left:0;top:0;width:100%;height:100%;display:block;image-rendering:crisp-edges;image-rendering:pixelated}
.gm-credit{flex:none;display:flex;align-items:center;justify-content:center;min-height:44px;font-size:12.5px;line-height:1.3;color:var(--dim);text-align:center}
.gm-credit a{display:inline-flex;align-items:center;min-height:44px;padding:0 4px;color:var(--muted);text-decoration:underline;text-underline-offset:3px}
.gm-go{position:absolute;top:10px;right:10px;display:inline-flex;align-items:center;height:30px;padding:0 14px;border-radius:999px;background:var(--gold);color:var(--gold-ink);font-size:13px;font-weight:600}
.gm-info{position:relative;display:flex;flex-direction:column;gap:3px;padding:10px 12px 12px}
.gm-name{font-family:var(--display);font-weight:600;font-size:20px;line-height:1.1;color:#fff}
.gm-how{font-size:13px;line-height:1.35;color:#d4deec;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.gm-rows{display:flex;flex-direction:column;margin-top:6px;border-top:1px solid rgba(255,255,255,.2)}
.gm-cell{display:flex;flex-direction:column;gap:1px;min-width:0;padding-top:6px}
.gm-cell+.gm-cell{margin-top:6px;border-top:1px solid rgba(255,255,255,.12)}
.gm-lab{font-size:12px;line-height:16px;font-weight:500;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gm-val{font-family:var(--display);font-weight:600;font-size:20px;line-height:24px;color:#fff;font-variant-numeric:tabular-nums lining-nums;white-space:nowrap}
.gm-val i{font-style:normal;font-family:var(--font);font-weight:500;font-size:12.5px;color:var(--muted);margin:0 6px 0 3px}
.gm-val.none{font-family:var(--font);font-weight:500;font-size:14px;color:var(--dim)}
@container (max-aspect-ratio:1/1) and (max-height:640px){
  .gm-ttl p{display:none}
  .gm-how{display:none}
  .gm-tiles{grid-template-rows:repeat(2,minmax(232px,1fr));grid-auto-rows:minmax(232px,1fr)}
}
@container (min-aspect-ratio:1/1){
  .gm-tiles{grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:none;grid-auto-rows:minmax(0,1fr);align-content:center;gap:14px;overflow:visible}
  .gm-tile{height:100%;max-height:520px}
  .gm-credit{position:absolute;top:0;left:50%;transform:translateX(-50%);white-space:nowrap}
  .gm-name{font-size:21px}
}
@container (min-width:700px) and (max-aspect-ratio:1/1){
  .gm-info{padding:14px 18px 18px}
  .gm-name{font-size:28px}
  .gm-how{font-size:14.5px}
  .gm-val{font-size:24px;line-height:28px}
  .gm-lab{font-size:13px;line-height:18px}
}
@container (min-aspect-ratio:1/1) and (max-height:330px){
  .gm-hub{gap:6px;padding-bottom:0}
  .gm-top{min-height:38px}
  .gm-ttl p{display:none}
  .gm-tiles{gap:10px}
  .gm-info{padding:6px 10px 8px;gap:1px}
  .gm-name{font-size:17px}
  .gm-how{font-size:12px;line-height:1.3;-webkit-line-clamp:2}
  .gm-go{top:8px;right:8px;height:26px;padding:0 11px;font-size:12px}
  .gm-rows{margin-top:4px}
  .gm-cell{padding-top:3px}
  .gm-cell+.gm-cell{margin-top:3px}
  .gm-lab{font-size:11.5px;line-height:14px}
  .gm-val{font-size:17px;line-height:20px}
}

/* ---------- leaderboards ---------- */
.gm-lb{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px 26px;align-items:start}
.sb{padding:8px;border-radius:16px;background:linear-gradient(180deg,#3d4f7a,#1f2e4e 55%,#16223c);box-shadow:0 8px 22px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.25)}
.sb-in{position:relative;border-radius:10px;overflow:hidden;background:#05080f;border:2px solid #0a1020;box-shadow:inset 0 0 28px rgba(0,0,0,.9)}
.sb-h{position:relative;text-align:center;padding:12px 10px 18px;background:linear-gradient(180deg,#b3182e,#7d1020);border-bottom:3px solid var(--gold)}
.sb-t{font:16px/1.25 'Pixel 5x7',var(--font);letter-spacing:1px;color:#ffe9a8;text-transform:uppercase;text-shadow:2px 2px 0 #3c0a14}
.sb-s{margin-top:5px;font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#ffc9d0}
.sb-bulbs{position:absolute;left:10px;right:10px;bottom:5px;height:7px;background:radial-gradient(circle at 3.5px 3.5px,#ff7a8a 0 2.4px,transparent 3px) 0 0/24px 7px repeat-x,radial-gradient(circle at 3.5px 3.5px,#ffd34d 0 2.4px,transparent 3px) 8px 0/24px 7px repeat-x,radial-gradient(circle at 3.5px 3.5px,#5af0a4 0 2.4px,transparent 3px) 16px 0/24px 7px repeat-x;animation:sb-bulb 1.2s steps(1) infinite}
@keyframes sb-bulb{50%{filter:brightness(.55)}}
.sb ol{list-style:none;padding:8px 8px 10px;display:flex;flex-direction:column;gap:5px}
.sb li{display:grid;grid-template-columns:30px minmax(0,1fr) auto;align-items:center;gap:10px;min-height:46px;padding:4px 8px 4px 6px;border-radius:6px;background:rgba(255,255,255,.04)}
.sb li.me{background:rgba(90,240,164,.1);box-shadow:inset 0 0 0 2px rgba(90,240,164,.6)}
.sb-rk{display:grid;place-items:center;width:30px;height:30px;border-radius:5px;background:#0e1830;border:2px solid #27396a;font:16px/1 'Pixel 5x7',var(--font);color:#8fa3c7}
.sb li.m-g .sb-rk{background:#f6d155;border-color:#fff3bb;color:#4a3300;box-shadow:0 0 12px rgba(246,209,85,.65)}
.sb li.m-s .sb-rk{background:#d5dbe8;border-color:#fff;color:#27324e}
.sb li.m-b .sb-rk{background:#d08a4a;border-color:#f3c397;color:#3a1f08}
.sb-n{font:16px/1 'Pixel 5x7',var(--font);letter-spacing:1px;text-transform:uppercase;color:#e4e9f6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sb li.m-g .sb-n{color:#ffe9a8;text-shadow:0 0 8px rgba(255,200,90,.55)}
.sb-v{display:flex;align-items:center;gap:10px}
.sb-c{display:flex;align-items:center;gap:3px}
.sb-c u{display:grid;place-items:center;min-width:22px;height:34px;padding:0 1px;text-decoration:none;background:#1a1206;border:2px solid #3d2c0c;border-radius:4px;font:24px/1 'Pixel 5x7',var(--font);color:#ffbf3c;text-shadow:0 0 9px rgba(255,185,60,.8)}
.sb li.m-g .sb-c u{color:#ffe08a;border-color:#7a5a14;text-shadow:0 0 11px rgba(255,210,100,.95)}
.sb-c s{text-decoration:none;font:24px/1 'Pixel 5x7',var(--font);color:#ffbf3c;text-shadow:0 0 9px rgba(255,185,60,.8)}
.sb-c i{font-style:normal;font-size:10px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#7d8db0;margin-left:3px}
.sb li.none{background:none}
.sb li.none .sb-n{opacity:.4}
.sb li.none .sb-v i{font-style:normal;font-size:10px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#53628a}
@media (prefers-reduced-motion:reduce){.sb-bulbs{animation:none}}

/* ---------- game frame + HUD ---------- */
.gm-frame{flex:1;min-height:0;min-width:0;width:100%;margin:0 auto;display:flex;flex-direction:column;gap:8px;padding-bottom:6px}
.gm-hud{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:50px}
.gm-hud-a,.gm-hud-b,.gm-hud-g{display:flex;align-items:center;gap:12px;min-width:0}
.gm-meter{display:flex;flex-direction:column;gap:3px;line-height:1;min-width:0}
.gm-meter>span{font-size:12px;font-weight:500;line-height:1;color:var(--muted)}
.gm-meter>b{font-family:var(--display);font-weight:600;font-size:34px;line-height:1;color:#fff;font-variant-numeric:tabular-nums lining-nums;white-space:nowrap;transform-origin:0 60%}
.gm-meter>b i{font-family:var(--font);font-style:normal;font-weight:500;font-size:12.5px;color:var(--muted);margin-left:5px}
.gm-meter>b em{font-family:var(--font);font-style:normal;font-weight:500;font-size:14px;color:var(--dim)}
.gm-meter>b.gm-gold{color:var(--gold)}
.gm-meter.gm-right{align-items:flex-end;text-align:right}
.gm-meter.gm-right>b{font-size:22px;color:#d9e1ee;transform-origin:100% 60%}
.gm-meter.gm-right>b.gm-gold{color:var(--gold)}
.gm-lives{display:flex;gap:4px}
.gm-lives span{display:grid;place-items:center;color:var(--red)}
.gm-lives svg{fill:currentColor}
.gm-lives .px-heart{display:block;width:27px;height:27px}
.gm-lives span.off{color:#3b4b6a}
.gm-lives span.off svg{fill:none}
.gm-lives span.gm-lost{animation:gm-lost .45s ease-out}
.gm-lives span.gm-gain{animation:gm-gain .55s cubic-bezier(.2,.8,.3,1.2)}
.gm-stage{flex:1;min-height:0;min-width:0;position:relative;overflow:hidden;border-radius:16px;border:1px solid var(--line2);background:#0b1630 center/cover no-repeat}
.gm-stage canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.gm-stage.gm-hit::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 4px rgba(215,38,61,.9);animation:gm-flash .4s ease-out both;pointer-events:none}

/* overlays inside a stage or board: no cards, the text sits straight on the dimmed game */
.gm-layer{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;padding:10px;pointer-events:none;border-radius:inherit}
.gm-layer.dim{background:rgba(5,11,26,.86);pointer-events:auto;animation:gm-fade .2s ease both}
.gm-layer.gm-soft{background:rgba(5,11,26,.5)}
.gm-count{display:flex;flex-direction:column;align-items:center;gap:clamp(8px,2.4cqh,16px);text-align:center;margin-bottom:clamp(30px,16cqh,90px)}
.gm-count b{font-family:var(--display);font-weight:600;font-size:clamp(72px,28cqh,132px);line-height:1;color:#fff;font-variant-numeric:lining-nums;animation:gm-tick .55s cubic-bezier(.2,.8,.2,1) both}
.gm-count span,.gm-tip{max-width:21em;font-size:14px;font-weight:500;line-height:1.45;color:#e6ecf6;text-align:center}
.gm-layer.gm-up{align-items:flex-start;padding-top:clamp(14px,5cqh,34px);background:linear-gradient(180deg,rgba(5,11,26,.78),rgba(5,11,26,0) 46%)}
.gm-panel{width:min(100%,320px);max-height:100%;display:flex;flex-direction:column;align-items:center;gap:clamp(4px,1.4cqh,8px);text-align:center;animation:gm-pop .3s cubic-bezier(.2,.9,.3,1) both}
.gm-ptitle{font-family:var(--display);font-weight:600;font-size:22px;line-height:1.15;color:#fff}
.gm-big{font-family:var(--display);font-weight:600;font-size:clamp(64px,24cqh,112px);line-height:.95;color:#fff;font-variant-numeric:tabular-nums lining-nums}
.gm-unit{font-size:14px;font-weight:500;color:var(--muted)}
.gm-notes{display:flex;flex-direction:column;gap:2px;margin-top:2px}
.gm-note{font-size:14px;font-weight:600;line-height:1.35;color:var(--gold)}
.gm-note.dim{font-weight:500;color:var(--muted)}
.gm-acts{display:flex;gap:8px;width:100%;margin-top:clamp(6px,2cqh,12px)}
.gm-acts .btn{flex:1 1 0;min-width:0;padding:0 8px}
.gm-acts.gm-stack{flex-wrap:wrap}
.gm-acts.gm-stack .btn.primary{flex:1 1 100%}
.gm-layer .gm-ptitle+.gm-acts{margin-top:10px}

/* ---------- Present Catch ---------- */
.gm-arc{max-width:calc((100cqh - 68px)*1.2);touch-action:none}
.gm-catch .gm-stage{background:#3a4466}
.gm-catch .gm-stage canvas{image-rendering:crisp-edges;image-rendering:pixelated}
.gm-catch .btn.primary{background:var(--gold);box-shadow:none}
@container (max-height:460px) and (min-aspect-ratio:3/2){
  .gm-arc{flex-direction:row;gap:12px;padding-bottom:0;max-width:calc(100cqh*1.5 + 224px)}
  .gm-arc .gm-hud{display:contents}
  .gm-arc .gm-hud-a,.gm-arc .gm-hud-b{flex:0 0 100px;flex-direction:column;justify-content:space-between;padding-bottom:4px}
  .gm-arc .gm-hud-a{order:0;align-items:flex-start}
  .gm-arc .gm-stage{order:1}
  .gm-arc .gm-hud-b{order:2;align-items:flex-end;flex-direction:column-reverse}
  .gm-arc .gm-hud-g{flex-direction:column;align-items:flex-end;gap:8px}
  .gm-arc .gm-meter>b{font-size:34px}
  .gm-arc .gm-meter.gm-right>b{font-size:22px}
}

/* ---------- Gift Tower ---------- */
.gm-stack .gm-stage{background:#3a4466}
.gm-stack .gm-stage canvas{image-rendering:crisp-edges;image-rendering:pixelated}

/* ---------- Memory Match ---------- */
.gm-mem{max-width:1290px;position:relative}
.gm-mem .gm-layer.dim{background:rgba(5,11,26,.96)}
.gm-mem .gm-meter>b{font-size:28px}
.gm-mem .gm-meter.gm-right>b{font-size:19px}
/* the table and every card are one pixel picture (a canvas); the buttons sit on top of it, invisible,
   so a card can be tapped and reached with the keyboard */
.gm-board{flex:1;min-height:0;min-width:0;position:relative;overflow:hidden;border-radius:16px;border:1px solid var(--line2);background:#12244a}
.gm-board canvas{position:absolute;left:0;top:0;display:block;image-rendering:crisp-edges;image-rendering:pixelated}
.gm-grid{position:absolute;display:grid;grid-template-columns:repeat(var(--cols,4),var(--cw,60px));grid-auto-rows:var(--ch,80px);gap:var(--gap,8px)}
.gm-card{display:block;width:100%;height:100%;padding:0;background:none}
.gm-card:focus-visible{border-radius:0;outline-offset:1px}
@container (max-height:330px){
  .gm-mem{gap:6px;padding-bottom:0}
  .gm-mem .gm-hud{min-height:44px}
}

/* ---------- Tap Santa: the score pill and the result card live in scene.js; this is only their paint ---------- */
body #chase{height:46px;gap:12px;padding:0 6px 0 16px;background:var(--surface);color:#fff;border:1px solid var(--line2);box-shadow:none}
body #chase svg{color:var(--gold)}
body #chase b{font-family:var(--display);font-weight:600;font-size:26px;min-width:1.5em;color:#fff}
body #chase small{font-weight:500;font-size:13px;color:var(--muted)}
body #chase i{background:rgba(255,255,255,.7)}
body #chase.gold i{background:var(--gold)}
body #chase.gold small{font-weight:600;color:var(--gold)}
body #chaseDone{height:36px;padding:0 16px;background:rgba(255,255,255,.12);color:#fff;border:1px solid var(--line2);font-weight:600;font-size:14px}
.sb-list li{min-height:44px;border-radius:10px}
.sb-list .avatar{display:none}
.sb-list li b{font-size:17px;font-variant-numeric:tabular-nums}
.sb-rank{width:22px;flex:none;font-weight:600;font-size:14px;color:var(--dim);font-variant-numeric:tabular-nums}
.sb-list li:first-child .sb-rank{color:var(--gold)}

.gm-demo *,.gm-demo *::after{animation:none!important}
@keyframes gm-tick{from{opacity:0;transform:scale(1.4)}to{opacity:1;transform:none}}
@keyframes gm-pop{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes gm-fade{from{opacity:0}to{opacity:1}}
@keyframes gm-flash{from{opacity:1}to{opacity:0}}
@keyframes gm-lost{0%{transform:scale(1.7)}100%{transform:none}}
@keyframes gm-gain{0%{transform:scale(.3)}55%{transform:scale(1.5)}100%{transform:none}}
`);

  /* ================= scores ================= */
  /* sample scores for the screenshot hooks only, spread over whoever is in the group. Never saved. */
  const SAMPLE = { catch: [34, 41, 58, 47, 26, 0], memory: [[15, 52], [12, 44], [14, 39], [13, 41], 0, [19, 77]], stack: [21, 0, 14, 17, 9, 11] };
  function readAll() {
    if (DEMO) {
      const out = {};
      Object.keys(SAMPLE).forEach(k => { out[k] = {}; A.names.forEach((n, i) => { const v = SAMPLE[k][i % 6]; if (v) out[k][n] = v.length ? { moves: v[0], time: v[1] } : v; }); });
      return out;
    }
    const s = A.store.get('games', null);
    return s && typeof s === 'object' ? s : {};
  }
  function bestOf(g, name) { const t = readAll()[g.id], v = t && t[name]; return g.valid(v) ? v : null; }
  function ranked(g) {
    const me = A.me(), hid = n => n !== me && A.privacy && A.privacy.hidesScores(n);
    return A.names.filter(n => !hid(n)).map(n => ({ name: n, v: bestOf(g, n) })).filter(r => r.v != null)
      .sort((a, b) => g.better(a.v, b.v) ? -1 : g.better(b.v, a.v) ? 1 : 0);
  }
  /* record a result for the current person. returns { isBest, leads } */
  function submit(g, v) {
    const me = A.me(), prev = bestOf(g, me), others = ranked(g).filter(r => r.name !== me);
    if (g.boards && g.valid(v)) {
      /* each board keeps its own record: your fewest moves and your fastest time can come from different rounds */
      const won = g.boards.filter(b => !prev || b.val(v) < b.val(prev)), leads = won.some(b => others.length > 0 && others.every(r => b.val(v) < b.val(r.v)));
      if (won.length && !DEMO) {
        const all = readAll(), t = all[g.id] && typeof all[g.id] === 'object' ? all[g.id] : {}, rec = Object.assign({}, prev || v);
        won.forEach(b => { rec[b.key] = b.val(v); }); t[me] = rec; all[g.id] = t; A.store.set('games', all);
      }
      return { isBest: won.length > 0, leads, label: won.length > 1 ? 'New best moves and time' : won.length ? won[0].won : '' };
    }
    const isBest = g.valid(v) && (prev == null || g.better(v, prev));
    const leads = isBest && others.length > 0 && g.better(v, others[0].v);
    if (isBest && !DEMO) {
      const all = readAll(), t = all[g.id] && typeof all[g.id] === 'object' ? all[g.id] : {};
      t[me] = v; all[g.id] = t; A.store.set('games', all);
    }
    return { isBest, leads };
  }

  /* ================= pixel art (Holiday Expansion Set by ZomBCool, CC0) ================= */
  /* Present Catch and its card on the Games list use only these four pictures: assets/games/pixel/.
     SPR: where each sprite sits on the sheet, as [x, y, width, height] in the sheet's own pixels. */
  const SKY = '#3a4466';
  const PIX = { path: 'assets/games/pixel/', im: null, wait: [], busy: false };
  function pixLoad(cb) {
    if (PIX.im) { cb(PIX.im.bad ? null : PIX.im); return; }
    PIX.wait.push(cb);
    if (PIX.busy) return;
    PIX.busy = true;
    const files = { sheet: 'sprite_sheet', sky: 'sky_background', city: 'city_midground', houses: 'houses_foreground' }, im = {}; let left = 0;
    Object.keys(files).forEach(key => {
      const i = new Image(); left++;
      i.onload = i.onerror = () => {
        if (!i.naturalWidth) im.bad = true;
        if (--left === 0) { PIX.im = im; PIX.wait.splice(0).forEach(f => f(im.bad ? null : im)); }
      };
      im[key] = i; i.src = PIX.path + files[key] + '.png';
    });
  }
  const R = (x, y, w, h) => [x, y, w, h];
  const SPR = {
    gift: [0, 1, 2, 3, 4, 5, 6].map(i => R(67 + 16 * i, 4, 10, 12)),                 /* seven wrapped presents */
    dud: R(3, 100, 10, 12), flash: R(19, 100, 10, 12),                                   /* the brown present, and its white flash */
    boom: [32, 48, 64, 80, 96].map(x => R(x, 96, 16, 16)),                               /* the fireball and its sparks */
    smoke: [0, 16, 32, 48, 64].map(x => R(x, 80, 16, 16)),
    santa: [0, 16, 32, 48].map(x => R(x, 64, 16, 16)),                                   /* Santa with his sack */
    tree: [112, 128, 144, 160].map(x => R(x, 96, 16, 16)),
    sleigh: [28, 60].reduce((a, y) => a.concat([0, 1, 2, 3].map(g => R(64 + 48 * g, y, 48, 20))), []),    /* Santa's sleigh with Rudolph, 8 frames */
    spark: [R(264, 64, 8, 8), R(256, 72, 8, 8), R(264, 72, 8, 8), R(264, 88, 8, 8), R(264, 80, 8, 8), R(264, 96, 8, 8)],
    twinkle: [R(264, 72, 8, 8), R(264, 88, 8, 8)],
    brick: [R(176, 0, 16, 16), R(192, 0, 16, 16)]
  };
  /* ---- pictures drawn by hand in the pack's style. Each row is a string, one letter per pixel, colors in HP. ---- */
  const HP = {"K":"#2a1a33","W":"#ffffff","w":"#c9d8f0","R":"#d7263d","r":"#8e1426","G":"#2f9e5f","g":"#1b6a40","Y":"#f6d155","y":"#b98a1f","O":"#ee8a3a","B":"#7a4a2a","b":"#a8703f","P":"#f6a9bb","N":"#4a86e8","n":"#2a56a8","S":"#bfe3ff","T":"#e8b87a","t":"#b9824a","k":"#12131a","c":"#3b3f50","C":"#6d7389","L":"#a9b2cc","e":"#16233f","E":"#46577d"};
  const HAND = {
    snowman: ["................",".....KKKKKK.....","....KRRRRRRK....","....KRrRRRRK....","...KKKKKKKKKK...","....KWWWWWwK....","....KWKWWKwK....","....KWWOOWwK....","....KWWWWWwK....","...KGGGGGGGGK...","..KWWWWWWWWWwK..","BBKWWWWKKWWWwKBB","..KWWWWWWWWWwK..","..KWWWWKKWWWwK..","...KWWWWWWWwK...","....KKKKKKKK...."],
    candycane: ["........KK......","......KKRWKK....",".....KRRWWRRK...","....KRRWWRRWWK..","....KRWWKKWWRK..","...KRWWK..KRRWK.","...KWWRK..KRWWK.","...KWRRK.KRWWK..","...KRRWKKRWWRK..","...KRWWK.KKKK...","...KWWRK........","...KWRRK........","...KRRWK........","...KRWWK........","...KWWRK........","....KKK........."],
    gingerbread: ["................","....KKKKKKKK....","...KTTTTTTTTK...","...KTTKTTKTTK...","...KTTTTTTTTK...","...KTTTRRTTTK...","....KTTTTTTK....","..KKKKTTTTKKKK..",".KTTTTWTTWTTTTK.",".KTTTTTTTTTTTTK.","..KKKKTTTTKKKK..","....KTTWWTTK....","...KTTTKKTTTK...","...KTTK..KTTK...","...KTTK..KTTK...","....KK....KK...."],
    stocking: ["................","...KKKKKKKKK....","...KWWWWWWWK....","...KWwWwWwWK....","...KKKKKKKKK....","...KRRRRRRRK....","...KRRRRRRrK....","...KRRRRRRrK....","...KRRRRRRrK....","...KRRRRRRrK....","...KRRRRRRrKKKK.",".KKKRRRRRRrGGRK.",".KRRGGRRRRRGGrK.",".KRRGGRRRRRGGrK.","..KRRRRRRRRrrK..","...KKKKKKKKKK..."],
    bell: ["................",".......KK.......","......KYYK......",".....KYYYYK.....","....KYWYYYyK....","....KYWYYYyK....","....KYWYYYyK....","...KYYWYYYYyK...","...KYYYYYYYyK...","..KYYYYYYYYyyK..","..KYYYYYYYYyyK..",".KKKKKKKKKKKKKK.",".KyyyyyyyyyyyyK.","..KKKKKKKKKKKK..",".......KKK......",".......RRK......"],
    star: [".......K........","......KWK.......","......KYK.......",".....KYYYK......",".....KYYYK......",".KKKKKYYYKKKKK..","KYWYYYYYYYYYyyK.",".KYYYYYYYYYyyK..","..KKYYYYYYyKK...","...KYYYYYyyK....","...KYYYYyyyK....","...KYYYKyyyK....","...KYYK.KyyK....","..KYKK...KKyK...","...K.......K....","................"],
    ornament: ["................",".......KK.......","......KKKK......",".....KYYYYK.....","....KRyyyyRK....","...KRRRRRRRRK...","..KRRWWRRRRRRK..","..KRRWRRRRRRRK..",".KRRRRRRRRRRRrK.",".KYYYYYYYYYYYYK.","..KyyyyyyyyyyK..","..KRRRRRRRrrrK..","..KRRRRRRrrrrK..","...KRRRRrrrrK...","....KKRrrrKK....","......KKKK......"],
    wreath: [".....KKKKKK.....","...KKgGGGgGKK...","..KGGGgGGGgGGK..",".KGgGGRgGGGgGGK.",".KGGgGGGgGGRgGK.","KgGGGgKKKKGGGgGK","KGgRGK....KGGGgK","KGGgGK....KgGGGK","KGGGgK....KGgGGK","KgGGGK....KGRgGK","KGgKRRKKKKRRKGgK",".KGKRRRKKRRRKGK.",".KGGKRRRRRRKgGK.","..KGGKKRRKKGGK..","...KKKRKKRKKK...",".....KRKKKRK...."],
    coal0: ["....KKK....","..KKCCcKK..",".KCCLCcccK.","KCCCCcckccK","KCcccckkccK","KccccccckcK","KkcccccckkK",".KkccccckK.","..KKkkkKK..","....KKK...."],
    coal1: ["....KKK....","..KKCCcKK..",".KCWWCcccK.","KCCCWcckccK","KCcccckkccK","KcccccccLcK","KkcccccckkK",".KkccccckK.","..KKkkkKK..","....KKK...."],
    heart: [".KK...KK.","KRRK.KRRK","KRWRKRRRK","KRWRRRRrK","KRRRRRRrK",".KRRRRrK.","..KRRrK..","...KRK...","....K...."],
    heartOff: [".EE...EE.","EeeE.EeeE","EeeeEeeeE","EeeeeeeeE","EeeeeeeeE",".EeeeeeE.","..EeeeE..","...EeE...","....E...."]
  };
  const HAND_CV = {};
  function hand(name) {                         /* one picture as a small canvas, drawn once and kept */
    if (HAND_CV[name]) return HAND_CV[name];
    const rows = HAND[name], cv = document.createElement('canvas'); cv.width = rows[0].length; cv.height = rows.length;
    const g = cv.getContext('2d');
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = HP[r[x]]; if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } } });
    return (HAND_CV[name] = cv);
  }
  /* the hearts on screen: the same pixels as an SVG, so they stay sharp at any size */
  const HEART_SVG = {};
  function pxHeart(on) {
    const key = on ? 'heart' : 'heartOff';
    if (HEART_SVG[key]) return HEART_SVG[key];
    const rows = HAND[key]; let r = '';
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = HP[row[x]]; if (c) r += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + c + '"/>'; } });
    return (HEART_SVG[key] = '<svg class="px-heart" viewBox="0 0 ' + rows[0].length + ' ' + rows.length + '" shape-rendering="crispEdges" aria-hidden="true" focusable="false">' + r + '</svg>');
  }
  const CITY_TOP = 72, HOUSE_TOP = 95;     /* the first row of the skyline and of the roofs in their 320 x 180 pictures */
  /* stamp one sprite at whole art pixels; flip mirrors it */
  function pix(g, im, r, x, y, flip) {
    x = Math.round(x); y = Math.round(y);
    if (flip) { g.save(); g.translate(x + r[2], y); g.scale(-1, 1); g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); g.restore(); }
    else g.drawImage(im, r[0], r[1], r[2], r[3], x, y, r[2], r[3]);
  }
  /* one 320 wide background picture, repeated sideways and slid by whole pixels */
  function pixLayer(g, img, w, scroll, y) {
    const s = ((Math.floor(scroll) % 320) + 320) % 320;
    for (let x = -s; x < w; x += 320) g.drawImage(img, x, Math.round(y));
  }
  /* the Present Catch card on the Games list: a still crop of the same night scene, drawn to fit its box */
  function cardArt(cv, im, scene) {
    const box = cv.parentNode, d = Math.min(4, window.devicePixelRatio || 1), Wd = Math.round(box.clientWidth * d), Hd = Math.round(box.clientHeight * d);
    if (!Wd || !Hd) return;
    cv.width = Wd; cv.height = Hd;
    const k = Math.max(1, Math.floor(Wd / 84)), LW = Math.ceil(Wd / k), LH = Math.ceil(Hd / k);
    const w = document.createElement('canvas'); w.width = LW; w.height = LH;
    const g = w.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = SKY; g.fillRect(0, 0, LW, LH);
    const finish = () => { const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(w, 0, 0, LW, LH, 0, Hd - LH * k, LW * k, LH * k); };
    if (scene === 'memory') { memoryScene(g, im, LW, LH); finish(); return; }
    const tall = LH >= 72, up = tall ? 22 : 0;
    pixLayer(g, im.sky, LW, 104, 0);
    pixLayer(g, im.city, LW, 40, LH - 24 - up - CITY_TOP); pixLayer(g, im.houses, LW, 70, LH - 12 - up - HOUSE_TOP);
    if (tall) for (let x = 0, i = 0; x < LW; x += 16, i++) pix(g, im.sheet, SPR.brick[i % 2], x, LH - 16);
    const gx = Math.round(LW * .08), cx = Math.round(LW / 2);
    if (scene === 'stack') {
      /* the same blocks as the game: a small tower of wide presents on the rooftops, with a twinkle on top, and two single presents beside it */
      const n = Math.max(1, Math.min(3, Math.floor((LH - 6) / 8))), ws = [38, 30, 24], xs = [0, 2, -1], vs = [1, 4, 2];
      for (let i = 0; i < n; i++) g.drawImage(bakeGift(im, vs[i], ws[i], ws[i] >> 1, true, 8), cx - (ws[i] >> 1) + xs[i] - TW.pad, LH - 13 - 8 * i);
      pix(g, im.sheet, SPR.twinkle[0], cx + xs[n - 1] + (ws[n - 1] >> 1) - 6, Math.max(0, LH - 13 - 8 * (n - 1) - 7));
      pix(g, im.sheet, SPR.gift[5], Math.round(LW * .84), LH - 13); pix(g, im.sheet, SPR.gift[3], Math.round(LW * .08), LH - 13);
    } else if (scene === 'santa') {
      /* the sleigh in mid-flight over the city, with a few sparkles in its wake */
      pix(g, im.sheet, SPR.sleigh[1], cx - 34, 6);
      pix(g, im.sheet, SPR.spark[0], cx - 38, 20); pix(g, im.sheet, SPR.spark[3], cx - 40, 8); pix(g, im.sheet, SPR.spark[1], cx + 18, 12);
    } else {
      pix(g, im.sheet, SPR.gift[0], gx + 14, 26); pix(g, im.sheet, SPR.gift[3], Math.round(LW * .5), 22, true);
      pix(g, im.sheet, SPR.sleigh[2], gx, 3);
      if (tall) pix(g, im.sheet, SPR.santa[1], Math.round(LW * .5), LH - 31);
    }
    finish();
  }
  /* Memory Match: the same table and the same cards as the game. Face up, face down, face up. */
  function memoryScene(g, im, LW, LH) {
    memTable(g, LW, LH);
    const gap = 5, n = Math.max(2, Math.min(3, Math.floor((LW - 8 + gap) / (MC.w + gap)))), x0 = Math.round((LW - (n * MC.w + (n - 1) * gap)) / 2), y0 = Math.max(3, Math.round((LH - MC.h) / 2));
    [['santa', 1], null, ['tree', 3]].slice(0, n).forEach((c, i) => {
      const x = x0 + i * (MC.w + gap);
      g.fillStyle = C_SHADE; g.fillRect(x, y0 + 2, MC.w, MC.h);
      g.drawImage(memCard(im, c && c[0], c ? c[1] : 0, false), x, y0);
    });
  }

  /* ================= panels shared by the games ================= */
  function endPanel(title, big, unit, res, note) {
    if (A.rate) A.rate.maybe();          /* a round just ended: a good moment for Apple's own review prompt (iPhone app only) */
    const lines = (res.isBest ? '<div class="gm-note">' + (res.label || 'New best') + '</div>' : '') + (res.leads ? '<div class="gm-note">Family champion</div>' : '');
    return '<div class="gm-panel" role="dialog" aria-label="' + title + '"><div class="gm-ptitle">' + title + '</div>' +
      '<div class="gm-big">' + big + '</div><div class="gm-unit">' + unit + '</div>' +
      (lines ? '<div class="gm-notes">' + lines + '</div>' : '<p class="gm-note dim">' + note + '</p>') +
      '<div class="gm-acts"><a class="btn ghost" href="#/games">Back to games</a><button class="btn primary" data-act="again">Play again</button></div></div>';
  }
  const PAUSED = '<div class="gm-panel" role="dialog" aria-label="Paused"><div class="gm-ptitle">Paused</div>' +
    '<div class="gm-acts gm-stack"><button class="btn primary" data-act="resume">Resume</button>' +
    '<button class="btn ghost" data-act="again">Restart</button><a class="btn ghost" href="#/games">Back to games</a></div></div>';
  function focusAgain(lay) { const b = lay && $('[data-act="again"]', lay); if (b && A.canHover) try { b.focus({ preventScroll: true }); } catch (e) {} }

  /* ================= hub ================= */
  const cell = (label, val) => '<div class="gm-cell"><span class="gm-lab">' + label + '</span>' + val + '</div>';
  const SANTA_HOW = 'Tap Santa as he flies past. You get 16 seconds.';
  const NONE = '<b class="gm-val none">None yet</b>';
  /* one card: the name, one plain sentence, and your best next to the family record. Present Catch also gets its pixel art strip. */
  function tileMarkup(open, close, id, name, how, mine, champ, me) {
    return open + '<div class="gm-art"><canvas class="gm-pix" data-scene="' + id + '" aria-hidden="true"></canvas></div><span class="gm-go">Play</span>' +
      '<div class="gm-info"><div class="gm-name">' + name + '</div><p class="gm-how">' + how + '</p><div class="gm-rows">' +
      cell('Your best', mine != null ? '<b class="gm-val">' + mine + '</b>' : NONE) +
      (champ ? cell(champ.name === me ? 'You hold the record' : 'Record: ' + esc(champ.name), '<b class="gm-val">' + champ.v + '</b>') : cell('Record', NONE)) +
      '</div></div>' + close;
  }
  function tileHTML(g) {
    const me = A.me(), mine = bestOf(g, me), champ = ranked(g)[0];
    return tileMarkup('<a class="gm-tile" href="#/games/' + g.id + '" aria-label="Play ' + g.name + '">', '</a>', g.id, g.name, g.how,
      mine != null ? g.tile(mine) : null, champ && { name: champ.name, v: g.tile(champ.v) }, me);
  }
  /* Santa flies across the screen and you tap him. It runs on top of any page, and its scores are saved as santaBest. */
  function santaTile() {
    const best = A.store.get('santaBest', {}) || {}, me = A.me(), mine = +best[me] || 0;
    const top = A.names.filter(n => (n === me || !(A.privacy && A.privacy.hidesScores(n))) && +best[n] > 0).sort((p, q) => best[q] - best[p])[0];
    return tileMarkup('<button type="button" class="gm-tile" data-santa aria-label="Play Tap Santa">', '</button>', 'santa', 'Tap Santa', SANTA_HOW,
      mine ? String(mine) : null, top && { name: top, v: String(best[top]) }, me);
  }
  /* scoreboards: a dark panel with a red header and Christmas bulbs; every row has a rank plate, a name and a lit score window */
  const sbDigits = s => String(s).split('').map(c => /\d/.test(c) ? '<u>' + c + '</u>' : '<s>' + esc(c) + '</s>').join('');
  function sbRow(i, name, cells, me) {
    const none = !cells, tier = i === 0 ? 'm-g' : i === 1 ? 'm-s' : i === 2 ? 'm-b' : '';
    return '<li class="' + (none ? 'none' : tier) + (me ? ' me' : '') + '"><span class="sb-rk">' + (none ? '-' : i + 1) + '</span><span class="sb-n">' + esc(name) + '</span><span class="sb-v">' +
      (none ? '<i>no score</i>' : cells.map(c => '<span class="sb-c">' + sbDigits(c[0]) + (c[1] ? '<i>' + c[1] + '</i>' : '') + '</span>').join('')) + '</span></li>';
  }
  function sbBoard(title, sub, rows, rest, me) {
    return '<section class="sb"><div class="sb-in"><header class="sb-h"><div class="sb-t">' + title + '</div>' + (sub ? '<div class="sb-s">' + sub + '</div>' : '') + '<div class="sb-bulbs" aria-hidden="true"></div></header><ol>' +
      rows.map((r, i) => sbRow(i, r.name, r.cells, r.name === me)).join('') + rest.map(n => sbRow(0, n, null, n === me)).join('') + '</ol></div></section>';
  }
  function boardsHTML() {
    const me = A.me();
    return '<div class="gm-lb">' + GAMES.map(g => (g.boards || [null]).map(bd => {
      const rows = bd ? ranked(g).slice().sort((p, q) => bd.val(p.v) - bd.val(q.v)) : ranked(g), rest = A.names.filter(n => !rows.some(r => r.name === n));
      return sbBoard(g.name, bd ? bd.label : g.lead, rows.map(r => ({ name: r.name, cells: (bd || g).sb(r.v) })), rest, me);
    }).join('')).join('') + santaBoard(me) + '</div>';
  }
  /* the Santa chase on the home screen keeps its own scores; they belong on this board too */
  function santaBoard(me) {
    const best = A.store.get('santaBest', {}) || {}, rows = A.names.filter(n => n === me || !(A.privacy && A.privacy.hidesScores(n))).map(n => ({ name: n, v: +best[n] || 0 })).filter(r => r.v > 0).sort((p, q) => q.v - p.v), rest = A.names.filter(n => !rows.some(r => r.name === n));
    return sbBoard('Tap Santa', 'most presents', rows.map(r => ({ name: r.name, cells: [[String(r.v), 'presents']] })), rest, me);
  }
  let sheet = null;
  function openBoards() {
    if (sheet) return;
    sheet = A.ui.sheet({ title: 'Leaderboards', wide: true, html: boardsHTML(), onClose() { sheet = null; } });
  }
  function mountHub(root) {
    root.innerHTML = '<div class="gm-hub">' +
      '<div class="gm-top"><div class="gm-ttl"><h1 class="h1">Games</h1><p class="muted small">' + (A.privacy && A.privacy.hidesScores(A.me()) ? 'Scores hidden' : 'Playing as ' + esc(A.me())) + '</p></div>' +
      '<div class="gm-btns"><button class="btn" data-jokes>' + A.icon('laugh', 18) + '<span>Jokes</span></button><button class="btn" data-lb aria-label="Leaderboards">' + A.icon('trophy', 18) + '<span>Scores</span></button></div></div>' +
      '<div class="gm-tiles">' + GAMES.map(tileHTML).join('') + santaTile() + '</div>' +
      '<p class="gm-credit">Pixel art by <a href="https://opengameart.org/content/holiday-expansion-set" target="_blank" rel="noopener">ZomBCool</a>&nbsp;(CC0)</p></div>';
    $('[data-lb]', root).onclick = openBoards;
    $('[data-jokes]', root).onclick = () => { if (A.jokes) A.jokes.open(); };
    const st = $('[data-santa]', root); if (st) st.onclick = () => { if (A.scene) A.scene.callSanta(); };
    if (DEMO === 'board') openBoards();
    /* the pixel art strip is drawn to fit its box, and again whenever the box changes size */
    const pcvs = [].slice.call(root.querySelectorAll('.gm-pix')); let pim = null, pro = null;
    if (pcvs.length) {
      const paint = () => { if (pim) pcvs.forEach(cv => cardArt(cv, pim, cv.dataset.scene)); };
      pixLoad(m => { pim = m; paint(); });
      if (window.ResizeObserver) { pro = new ResizeObserver(paint); pcvs.forEach(cv => pro.observe(cv.parentNode)); }
    }
    return { hub: true, destroy() { if (pro) pro.disconnect(); } };
  }

  /* ================= Present Catch ================= */
  /* Every picture comes from the CC0 pixel pack. The world is drawn at the pack's own size on a small
     offscreen canvas, then blown up by a whole number with smoothing off, so each pixel stays a sharp square.
     kinds: 0 present (+1), 1 star (+5), 2 a lump of coal (costs a heart), 3 tree (wins a heart back) */
  function mountCatch(root, game) {
    const me = A.me();
    let best = bestOf(game, me) || 0;
    root.innerHTML = '<div class="gm-frame gm-arc gm-catch">' +
      '<div class="gm-hud">' +
        '<div class="gm-hud-a"><a class="icon-btn solid" href="#/games" aria-label="Back to games">' + A.icon('back') + '</a>' +
          '<div class="gm-meter"><span>Score</span><b data-score>0</b></div></div>' +
        '<div class="gm-hud-b"><div class="gm-hud-g"><div class="gm-lives" data-lives aria-label="Hearts"></div>' +
          '<div class="gm-meter gm-right"><span>Best</span><b data-best>0</b></div></div>' +
          '<button class="icon-btn solid" data-pause aria-label="Pause">' + A.icon('pause') + '</button></div>' +
      '</div>' +
      '<div class="gm-stage"><canvas role="img" aria-label="Present Catch: slide Santa to catch the falling presents"></canvas></div></div>';
    const frame = $('.gm-arc', root), stage = $('.gm-stage', root), cv = $('canvas', stage), ctx = cv.getContext('2d');
    const world = document.createElement('canvas'), wg = world.getContext('2d');
    const scoreEl = $('[data-score]', root), bestEl = $('[data-best]', root), livesEl = $('[data-lives]', root);
    const hint = (A.canHover ? 'Move the mouse or use the arrow keys.' : 'Drag anywhere to slide Santa.') +
      '<br>A miss or a lump of coal costs a heart.<br>Stars are worth 5. A tree wins a heart back.';
    /* W, H: the stage in css pixels. k: device pixels per art pixel. LW, LH: the world in art pixels. */
    let W = 0, H = 0, dpr = 1, k = 4, LW = 0, LH = 0, oy = 0, groundY = 0, santaTop = 0, mouthY = 0, lo = .1, hi = .9, left = 0, IM = null;
    let raf = 0, last = 0, alive = true, lay = null, drag = null, quiet = false;
    const S = {}, keys = { l: false, r: false }, timers = [];
    const later = (fn, ms) => { const id = setTimeout(() => { const i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1); if (alive) fn(); }, ms); timers.push(id); };
    const clearTimers = () => { timers.forEach(clearTimeout); timers.length = 0; };
    const CW = 11, DW = 7;                 /* how far from Santa's middle a present, a star or a tree still counts, and a dud */
    const HALF = [6, 4, 6, 8], WID = [10, 8, 11, 16], SLEIGH_Y = 6, DROP_Y = 20;

    function measure() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      left = stage.getBoundingClientRect().left + stage.clientLeft;
      const d = Math.min(4, window.devicePixelRatio || 1);
      if (w === W && h === H && d === dpr) return;
      W = w; H = h; dpr = d;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = cv.width / dpr + 'px'; cv.style.height = cv.height / dpr + 'px';      /* exactly the bitmap's size on screen, so no pixel is ever stretched */
      /* a whole number of device pixels per art pixel, about 120 art pixels across */
      k = Math.max(1, Math.min(Math.floor(cv.width / 120), Math.floor(cv.height / 130)));
      LW = Math.ceil(cv.width / k); LH = Math.ceil(cv.height / k); oy = cv.height - LH * k;
      world.width = LW; world.height = LH;
      groundY = LH - 16; santaTop = groundY - 15; mouthY = santaTop + 4; lo = 9 / LW; hi = 1 - lo;
      if (S.sx != null) S.sx = clamp(S.sx, 9, LW - 9);
    }

    /* ----- state ----- */
    function reset() {
      Object.assign(S, { mode: 'idle', t: 0, clock: 0, score: 0, lives: 3, n: 0, spawn: .35, items: [], fx: [], pend: null,
        x: .5, tx: .5, kv: 0, face: 1, moving: false, anim: 0, hop: 0, hurt: 0, shake: 0, held: null,
        sx: LW * .3, sdir: 1, sv: 20, turn: 2.2, lastKind: 0, heartAt: 12, gained: 0, lost: { dud: 0, miss: 0 } });
      keys.l = keys.r = false; drag = null;
      hudScore(); hudLives(-1);
    }
    function hudScore(bump) {
      if (quiet) return;
      scoreEl.textContent = S.score;
      bestEl.textContent = Math.max(best, S.score);
      bestEl.classList.toggle('gm-gold', S.score > best && S.score > 0);
      if (bump && scoreEl.animate && !A.reduced) scoreEl.animate([{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 190, easing: 'ease-out' });
    }
    function hudLives(lost, gained) {
      if (quiet) return;
      livesEl.innerHTML = [0, 1, 2].map(i => '<span class="' + (i < S.lives ? '' : 'off') + (i === lost ? ' gm-lost' : i === gained ? ' gm-gain' : '') + '">' + pxHeart(i < S.lives) + '</span>').join('');
    }
    function setLayer(html, dim, cls) { clearLayer(); lay = document.createElement('div'); lay.className = 'gm-layer' + (dim ? ' dim' : '') + (cls ? ' ' + cls : ''); lay.innerHTML = html; stage.appendChild(lay); return lay; }
    function clearLayer() { if (lay) { lay.remove(); lay = null; } }

    /* ----- the sleigh drops things: gentle start, then faster, closer together, more duds ----- */
    /* A missed present costs a heart, so nothing is dropped that cannot be dealt with: two presents are
       never further apart than Santa can travel in the time between them, and nothing comes down on
       top of something else. x is 0 to 1 across the world. ta = the moment an item reaches Santa. */
    const ramp = () => ({ d: 1 - Math.exp(-S.t / 30), ex: Math.min(.6, S.t / 200), heat: Math.max(0, S.t - 40) / 60 });
    function fair(kind, x, ta) {
      const half = (CW + 2) / LW, lane = 14 / LW;
      for (let i = 0; i < S.items.length; i++) {
        const o = S.items[i]; if (o.state !== 0) continue;
        const gap = Math.abs(ta - o.ta), far = Math.abs(x - o.x);
        if (gap < .42 && far < lane * .9) return false;
        if (kind === 0 && o.kind === 0 && far - half * 1.4 > gap * (.85 + Math.min(.9, Math.max(0, S.t - 40) / 240))) return false;      /* later on you have to move faster between presents */
      }
      return true;
    }
    const gap = () => { const r = ramp(); return Math.max(.24, (1.15 - .52 * r.d - .16 * r.ex) / (1 + .45 * r.heat)) * A.rand(.82, 1.18) * (r.d > .55 && Math.random() < .18 ? .5 : 1); };
    function decide() {
      const r = ramp(), p = Math.random();
      const dudP = S.n < 4 ? 0 : Math.min(.5, .1 + .16 * r.d + .12 * r.ex + .07 * r.heat), starP = S.t > 6 ? .07 : 0;
      let kind = 0;
      /* a tree to win a heart back: only while one is missing, one at a time, and not often */
      if (S.lives < 3 && S.t >= S.heartAt && Math.random() < .07 && !S.items.some(o => o.kind === 3)) kind = 3;
      else if (p < dudP && !(S.lastKind === 2 && r.d < .55)) kind = 2;
      else if (p < dudP + starP) kind = 1;
      /* more and more often the sleigh holds the dud back until it is right over Santa. The presents keep coming meanwhile. */
      if (kind === 2 && S.held) kind = 0;
      if (kind === 2 && Math.random() < Math.min(.85, .5 + .12 * r.heat)) { S.held = { age: 0 }; S.lastKind = 2; S.n++; S.spawn = gap(); return; }
      S.pend = { kind, age: 0 };
    }
    function offer(dt) {
      const p = S.pend; p.age += dt;
      if (!release(p.kind, true)) { if (p.age > 1.6) { S.pend = null; S.spawn = .12; } return; }
      S.pend = null;
    }
    function release(kind, slot) {
      const r = ramp(), mouth = mouthY / LH, y0 = DROP_Y / LH, x = S.sx / LW;
      const vy = Math.min(2.3, .4 + .42 * r.d + .32 * r.ex + .2 * r.heat) * (mouth - y0) * A.rand(.95, 1.05) * (kind === 1 ? 1.15 : kind === 3 ? .88 : 1), ta = S.t + (mouth - y0) / vy;
      if (!fair(kind, x, ta)) return false;
      S.items.push({ kind, v: (Math.random() * SPR.gift.length) | 0, x, y: y0, vy, ta, state: 0, ph: A.rand(0, 8) });
      if (slot) { S.lastKind = kind; S.n++; if (kind === 3) S.heartAt = S.t + 24; S.spawn = gap(); }
      return true;
    }

    /* ----- effects ----- */
    const SPARK_AT = [[-7, -1], [7, -4], [0, -8], [-11, -7], [11, -9]];
    function sparks(x, y, n) {
      if (S.fx.length > 40) return;
      for (let i = 0; i < n; i++) S.fx.push({ k: 'spark', x: x + SPARK_AT[i][0], y: y + SPARK_AT[i][1], t: -i * .045, life: .4 });
    }
    /* coal does not explode: it lands in a puff of dust */
    function dust(x, by) {
      if (S.fx.length > 40) return;
      S.fx.push({ k: 'smoke', x, y: by, t: 0, life: .5 }, { k: 'smoke', x: x - 5, y: by + 2, t: -.08, life: .5 }, { k: 'smoke', x: x + 5, y: by + 1, t: -.14, life: .5 });
    }
    function boom(x, by) {
      if (S.fx.length > 40) return;
      S.fx.push({ k: 'boom', x, y: by, t: 0, life: .46 }, { k: 'smoke', x, y: by, t: -.14, life: .5 });
    }
    function caught(i) {
      const it = S.items[i]; S.items.splice(i, 1); S.hop = .12;
      const x = it.x * LW, y = mouthY - 2;
      if (it.kind === 3) {
        /* a heart back, never more than three */
        if (S.lives < 3) { S.lives++; S.gained++; hudLives(-1, S.lives - 1); }
        sparks(x, y, 4); return;
      }
      const star = it.kind === 1;
      S.score += star ? 5 : 1; hudScore(true);
      sparks(x, y, star ? 5 : 3);
    }
    /* every way of losing a heart ends up here */
    function loseHeart() {
      S.lives = Math.max(0, S.lives - 1); S.heartAt = Math.max(S.heartAt, S.t + 8); hudLives(S.lives, -1);
      if (quiet) { if (S.lives <= 0) S.mode = 'over'; return; }
      stage.classList.remove('gm-hit'); later(() => stage.classList.add('gm-hit'), 0); later(() => stage.classList.remove('gm-hit'), 440);
      try { if (navigator.vibrate) navigator.vibrate(70); } catch (e) {}
      if (S.lives <= 0) over();
    }
    function hitDud(i) {
      S.items.splice(i, 1); S.lost.dud++;
      S.hurt = .55; S.shake = A.reduced ? 0 : .3;
      dust(S.x * LW, santaTop + 13);
      loseHeart();
    }
    function missed(it) {
      S.lost.miss++; S.shake = A.reduced ? 0 : .16;
      boom(it.x * LW, groundY + 1);
      loseHeart();
    }

    /* ----- one step of the game ----- */
    function step(dt) {
      S.clock += dt;
      const dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
      if (dir) { S.kv += (dir * 1.35 - S.kv) * Math.min(1, dt * 12); S.tx = clamp(S.tx + S.kv * dt, lo, hi); } else S.kv = 0;
      const px = S.x; S.x += (S.tx - S.x) * (1 - Math.exp(-dt * 28));
      const vx = (S.x - px) / dt * LW;
      S.moving = Math.abs(vx) > 5; if (S.moving) S.face = vx > 0 ? 1 : -1;
      S.anim += dt * (S.moving ? 12 : 4);
      S.hop = Math.max(0, S.hop - dt); S.hurt = Math.max(0, S.hurt - dt); S.shake = Math.max(0, S.shake - dt);
      /* the sleigh flies back and forth over the roofs, a little faster as the game goes on */
      const r = ramp(), want = (22 + 34 * r.d + 12 * r.ex + 10 * Math.min(1, r.heat)) * LW / 130 * (S.mode === 'play' ? 1 : .8);
      S.sv += (want - S.sv) * Math.min(1, dt * 1.5);
      S.sx += S.sdir * S.sv * dt;
      if (S.sx <= 9) { S.sx = 9; S.sdir = 1; } else if (S.sx >= LW - 9) { S.sx = LW - 9; S.sdir = -1; }
      if ((S.turn -= dt) <= 0) { S.turn = A.rand(1.4, 3.4); if (S.mode === 'play' && Math.random() < .4) S.sdir = -S.sdir; }
      if (S.mode === 'play') {
        S.t += dt; S.spawn -= dt;
        if (!S.pend && S.spawn <= 0) decide();
        if (S.pend) offer(dt);
        if (S.held) { S.held.age += dt; if ((Math.abs(S.sx - S.x * LW) <= 5 || S.held.age > 2.6) && (release(2, false) || S.held.age > 3.6)) S.held = null; }
      }
      if (S.mode === 'play' || S.mode === 'over') {
        const sx = S.x * LW;
        for (let i = S.items.length - 1; i >= 0; i--) {
          const it = S.items[i], hh = HALF[it.kind], py = it.y * LH;
          it.y += it.vy * dt;
          const y = it.y * LH, ix = it.x * LW;
          if (it.state === 0 && S.mode === 'play') {
            const dx = Math.abs(ix - sx);
            if (it.kind === 2) {
              /* a dud only counts if it lands right on Santa */
              if (py < mouthY && y >= mouthY) { if (dx < DW) { hitDud(i); continue; } it.state = 1; }
            } else if (y >= mouthY - 1) {
              /* presents, stars and trees get a forgiving catch window */
              if (py <= mouthY + hh && dx < CW) { caught(i); continue; }
              if (y > mouthY + hh) it.state = 1;
            }
          }
          if (y + hh >= groundY) {
            /* a present that lands on the roof costs a heart. A star or a tree that gets away costs nothing */
            S.items.splice(i, 1);
            if (it.kind === 0 && S.mode === 'play') missed(it);
            else if (it.kind === 0) boom(ix, groundY + 1);
            else if (it.kind === 2) dust(ix, groundY + 1);
            else sparks(ix, groundY - 4, 1);
          }
        }
      }
      for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t += dt; if (f.t > f.life) S.fx.splice(i, 1); }
    }

    /* ----- draw ----- */
    function drawItem(g, it) {
      const w = WID[it.kind], h = HALF[it.kind] * 2, x = it.x * LW - w / 2, y = it.y * LH - h / 2;
      if (it.kind === 0) pix(g, IM.sheet, SPR.gift[it.v], x, y, Math.floor(S.clock * 3 + it.ph) % 2 === 1);
      else if (it.kind === 2) g.drawImage(hand(Math.floor(S.clock * 7 + it.ph) % 2 ? 'coal1' : 'coal0'), Math.round(x), Math.round(y) + 1);      /* a lump of coal, its glint blinking */
      else if (it.kind === 1) pix(g, IM.sheet, SPR.twinkle[Math.floor(S.clock * 8 + it.ph) % 2], x, y);
      else pix(g, IM.sheet, SPR.tree[Math.floor(S.clock * 5 + it.ph) % 4], x, y);
    }
    function draw() {
      if (!W || !IM || !LW) return;
      const g = wg, sheet = IM.sheet; g.imageSmoothingEnabled = false;
      g.fillStyle = SKY; g.fillRect(0, 0, LW, LH);
      const by = LH + 16 - 180;
      pixLayer(g, IM.sky, LW, S.clock * 2, 0); pixLayer(g, IM.city, LW, S.clock * 6, by); pixLayer(g, IM.houses, LW, S.clock * 14, by);
      for (let x = 0, i = 0; x < LW; x += 16, i++) pix(g, sheet, SPR.brick[i % 2], x, groundY);
      for (let i = 0; i < S.items.length; i++) drawItem(g, S.items[i]);
      pix(g, sheet, SPR.sleigh[Math.floor(S.clock * 10) % 8], S.sdir > 0 ? S.sx - 11 : S.sx - 37, SLEIGH_Y + Math.round(Math.sin(S.clock * 3)), S.sdir < 0);
      if (!(S.hurt > 0 && Math.floor(S.hurt * 16) % 2 === 0)) pix(g, sheet, SPR.santa[Math.floor(S.anim) % 4], S.x * LW - 8, santaTop - (S.hop > 0 ? 1 : 0), S.face < 0);
      for (let i = 0; i < S.fx.length; i++) {
        const f = S.fx[i]; if (f.t < 0) continue;
        if (f.k === 'boom') { if (f.t < .06) pix(g, sheet, SPR.flash, f.x - 5, f.y - 12); else pix(g, sheet, SPR.boom[Math.min(4, Math.floor((f.t - .06) / .075))], f.x - 8, f.y - 16); }
        else if (f.k === 'smoke') pix(g, sheet, SPR.smoke[Math.min(4, Math.floor(f.t / .1))], f.x - 8, f.y - 22 - Math.floor(f.t * 12));
        else pix(g, sheet, SPR.spark[Math.min(5, Math.floor(f.t / .06))], f.x - 4, f.y - 4);
      }
      /* one whole-number blow-up onto the screen, bottom edge on a pixel boundary */
      const sh = S.shake > 0 && !A.reduced ? (Math.floor(S.clock * 40) % 2 ? 1 : -1) : 0;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = SKY; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(world, 0, 0, LW, LH, sh * k, oy, LW * k, LH * k);
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (dt <= 0) return;
      step(dt); draw();
    }
    function run() { if (raf || !alive) return; last = performance.now(); raf = requestAnimationFrame(tick); }
    function halt() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

    /* ----- flow ----- */
    function countdown(then) {
      S.mode = 'count';
      let n = 3, b = $('b', setLayer('<div class="gm-count"><b></b><span>' + hint + '</span></div>', false, 'gm-soft'));
      const next = () => {
        if (S.mode !== 'count') return;
        if (n <= 0) { clearLayer(); then(); return; }
        const nb = b.cloneNode(false); nb.textContent = n--; b.replaceWith(nb); b = nb;
        later(next, 620);
      };
      next();
    }
    function newGame() { clearTimers(); clearLayer(); stage.classList.remove('gm-hit'); reset(); countdown(() => { S.mode = 'play'; }); run(); }
    function pause() {
      if (S.mode !== 'play' && S.mode !== 'count') return;
      S.mode = 'pause'; clearTimers(); halt(); keys.l = keys.r = false; drag = null; draw();
      setLayer(PAUSED, true);
    }
    function resume() { if (S.mode !== 'pause') return; countdown(() => { S.mode = 'play'; }); run(); }
    function overPanel(res) {
      setLayer(endPanel('Game over', S.score, S.score === 1 ? 'point' : 'points', res, S.score === 0 ? 'Catch a present to get on the board.' : 'Your best is ' + best + '.'), true);
      focusAgain(lay);
    }
    function over() {
      S.mode = 'over'; keys.l = keys.r = false; drag = null;
      const res = submit(game, S.score);
      if (res.isBest) best = S.score;
      later(() => { halt(); draw(); overPanel(res); }, 750);
    }

    /* ----- input ----- */
    const canMove = () => S.mode === 'play' || S.mode === 'count';
    const onDown = e => {
      if (!canMove() || e.target.closest('button,a,.gm-panel')) return;
      left = stage.getBoundingClientRect().left + stage.clientLeft;
      if (e.pointerType === 'mouse') { S.tx = clamp((e.clientX - left) / W, lo, hi); return; }
      drag = { id: e.pointerId, x0: e.clientX, t0: S.tx };
      try { frame.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    };
    const onMove = e => {
      if (!canMove()) return;
      if (e.pointerType === 'mouse') { S.tx = clamp((e.clientX - left) / W, lo, hi); return; }
      if (drag && e.pointerId === drag.id) S.tx = clamp(drag.t0 + (e.clientX - drag.x0) / W * 1.2, lo, hi);
    };
    const onUp = e => { if (drag && e.pointerId === drag.id) drag = null; };
    const onKey = e => {
      if (A.ui.sheetOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key, down = e.type === 'keydown';
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') { keys.l = down; if (down) e.preventDefault(); }
      else if (key === 'ArrowRight' || key === 'd' || key === 'D') { keys.r = down; if (down) e.preventDefault(); }
      else if (down && !e.repeat && (key === 'p' || key === 'P' || key === 'Escape' || (key === ' ' && !(e.target.closest && e.target.closest('button,a'))))) {
        if (key === ' ') e.preventDefault();
        if (S.mode === 'pause') resume(); else pause();
      }
    };
    const onVis = () => { if (document.hidden) pause(); };
    const onClick = e => {
      const b = e.target.closest('[data-act],[data-pause]'); if (!b) return;
      if (b.hasAttribute('data-pause')) { if (S.mode === 'pause') resume(); else pause(); }
      else if (b.dataset.act === 'again') newGame();
      else if (b.dataset.act === 'resume') resume();
    };
    frame.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove);
    frame.addEventListener('pointerup', onUp); frame.addEventListener('pointercancel', onUp);
    frame.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
    document.addEventListener('visibilitychange', onVis);
    let ro = null;
    const resize = () => { measure(); if (!raf) draw(); };
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(stage); }

    /* ----- still frames for screenshots ----- */
    function still(kind) {
      const mk = (kd, v, x, y) => ({ kind: kd, v, x, y: y / LH, vy: 0, ta: 0, state: 0, ph: 0 });
      Object.assign(S, { score: 23, lives: 2, x: .42, tx: .42, clock: 3.1, sx: LW * .62, sdir: 1 });
      S.items = [mk(0, 0, .16, LH * .3), mk(0, 3, .83, LH * .5), mk(1, 0, .66, LH * .56), mk(2, 0, .3, LH * .42), mk(3, 0, .88, LH * .34), mk(0, 5, .5, LH * .2)];
      S.fx = [{ k: 'boom', x: LW * .72, y: groundY + 1, t: .13, life: .46 }, { k: 'smoke', x: LW * .72, y: groundY + 1, t: .05, life: .5 }];
      sparks(.42 * LW, mouthY - 2, 3); S.fx.slice(-3).forEach((f, i) => { f.t = .02 + i * .06; });
      hudScore(); hudLives(-1); S.mode = 'idle';
      if (kind === 'over') { S.lives = 0; S.score = 61; best = 61; hudScore(); hudLives(-1); S.mode = 'over'; draw(); overPanel({ isBest: true, leads: true }); return; }
      if (kind === 'pause') { S.mode = 'play'; pause(); return; }
      if (kind === 'count') { S.items = []; S.fx = []; S.score = 0; S.lives = 3; hudScore(); hudLives(-1); S.x = S.tx = .5; draw(); setLayer('<div class="gm-count"><b>3</b><span>' + hint + '</span></div>', false, 'gm-soft'); return; }
      draw();
    }

    /* ?gmdemo=sim plays whole games instantly with two bots, to test the rules and the ramp.
       steady = perfect aim with an unhurried hand, human = slower to notice things and a little off target.
       Results land in window.__gmSim. */
    function simulate(human) {
      const dt = 1 / 60, cap = (human ? 1 : .85) * dt; let guard = 0, aim = .5, think = 0;
      quiet = true; reset(); S.mode = 'play';
      while (S.mode === 'play' && guard++ < 60 * 300) {
        const mouth = mouthY / LH;
        if ((think -= dt) <= 0) {
          think = human ? .15 : 0;
          let t = null;
          for (let i = 0; i < S.items.length; i++) {
            const it = S.items[i];
            if (it.state !== 0 || it.kind === 2 || it.y > mouth || (human && it.y < mouth * .18) || (it.kind === 3 && S.lives > 2)) continue;
            if (!t || (it.kind === 0) > (t.kind === 0) || ((it.kind === 0) === (t.kind === 0) && it.ta < t.ta)) t = it;
          }
          let tx = t ? t.x + (human ? A.rand(-.035, .035) : 0) : aim;
          const hw = (DW + 1) / LW;
          for (let i = 0; i < S.items.length; i++) {
            const it = S.items[i];
            if (it.state === 0 && it.kind === 2 && it.ta - S.t < .45 && (!human || it.y > mouth * .18) && Math.abs(it.x - tx) < hw) tx = it.x + (tx >= it.x ? hw : -hw);
          }
          aim = tx;
        }
        S.tx = clamp(S.tx + clamp(aim - S.tx, -cap, cap), lo, hi);
        step(dt);
      }
      quiet = false;
      return { score: S.score, seconds: Math.round(S.t), dud: S.lost.dud, miss: S.lost.miss, hearts: S.gained };
    }

    measure(); reset();
    pixLoad(im => {
      if (!alive) return;
      if (!im) { halt(); S.mode = 'over'; setLayer('<div class="gm-panel" role="dialog" aria-label="Could not load"><div class="gm-ptitle">The game art did not load</div><p class="gm-unit">Check your connection and try again.</p><div class="gm-acts"><a class="btn ghost" href="#/games">Back to games</a></div></div>', true); return; }
      IM = im; if (!raf) draw();
    });
    if (DEMO === 'sim') {
      const runs = { steady: [], human: [] };
      for (let i = 0; i < 12; i++) { runs.steady.push(simulate(false)); runs.human.push(simulate(true)); }
      window.__gmSim = runs; clearTimers(); reset();
    }
    if (A.qs.has('gmdebug')) {
      window.__gmCatch = S;
      /* tests: drop(kind, x0to1, color) puts one item just under the sleigh, spin(seconds) plays that long right now */
      S.test = {
        drop(kd, x, v) { S.items.push({ kind: kd, v: v || 0, x, y: DROP_Y / LH, vy: 1.6 * (mouthY - DROP_Y) / LH, ta: S.t + .6, state: 0, ph: 0 }); },
        spin(sec) { for (let t = 0; t < sec; t += 1 / 60) step(1 / 60); draw(); },
        geo: () => ({ W, H, dpr, k, LW, LH, oy, groundY, santaTop, mouthY, cw: cv.width, ch: cv.height })
      };
    }
    if (DEMO === 'sim') draw();
    else if (DEMO) still(DEMO);
    else newGame();

    return {
      resize,
      destroy() {
        if ((S.mode === 'play' || S.mode === 'count' || S.mode === 'pause') && S.score > 0) submit(game, S.score);
        alive = false; halt(); clearTimers(); if (ro) ro.disconnect();
        window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('pointermove', onMove);
        document.removeEventListener('visibilitychange', onVis);
      }
    };
  }

  /* ================= Memory Match ================= */
  /* Eight pairs, eight different pictures from the pack. The table, the cards and everything on them are one small
     pixel picture, blown up by a whole number like Present Catch. The buttons on top only catch taps and the keyboard.
     fr = the picture's frames (they play while the card is face up), fps = how fast. */
  const MEM = {
    santa: { name: 'Santa', fr: [0, 1, 2, 3].map(i => R(16 * i, 64, 16, 16)), fps: 5 },
    tree: { name: 'Christmas tree', fr: [112, 128, 144, 160].map(x => R(x, 96, 16, 16)), fps: 5 },
    sleigh: { name: 'sleigh', fr: [R(6, 2, 20, 14)] },
    deer: { name: 'reindeer', fr: [0, 16, 32, 48].map(x => R(x, 16, 16, 16)), fps: 8 },
    fire: { name: 'fire', fr: [0, 16, 32, 48].map(x => R(x, 48, 16, 16)), fps: 6 },
    present: { name: 'present', fr: [SPR.gift[3]] },
    snowman: { name: 'snowman', hand: 'snowman', fr: [0] },
    candycane: { name: 'candy cane', hand: 'candycane', fr: [0] },
    gingerbread: { name: 'gingerbread man', hand: 'gingerbread', fr: [0] },
    stocking: { name: 'stocking', hand: 'stocking', fr: [0] },
    bell: { name: 'bell', hand: 'bell', fr: [0] },
    star: { name: 'gold star', hand: 'star', fr: [0] },
    ornament: { name: 'ornament', hand: 'ornament', fr: [0] },
    wreath: { name: 'wreath', hand: 'wreath', fr: [0] }
  };
  const MEM_IDS = Object.keys(MEM), MEM_PAIRS = 8;       /* fourteen pictures in the box, and every game deals eight of them */
  const MC = { w: 24, h: 30, gap: 4, pad: 3 };      /* one card, the gap between cards and the margin round them, all in art pixels */
  const C_TABLE = '#12244a', C_FELT = '#17306a', C_SHADE = '#091328', C_CREAM = '#f2ead8', C_CREAM_D = '#cdbf9e', C_RED = '#a3162a', C_RED_D = '#7d1020', C_GOLD = '#e9c46a';
  /* the navy table: flat, with a faint dotted weave */
  function memTable(g, LW, LH) {
    g.fillStyle = C_TABLE; g.fillRect(0, 0, LW, LH); g.fillStyle = C_FELT;
    for (let y = 3; y < LH; y += 8) for (let x = 3 + ((y >> 3) & 1) * 4; x < LW; x += 8) g.fillRect(x, y, 1, 1);
  }
  /* one card, drawn once and kept: ic = which picture (null for the back), fi = which frame of it, gold = matched */
  function memCard(im, ic, fi, gold) {
    const C = PIX.cards || (PIX.cards = {}), key = (ic ? ic + (fi % MEM[ic].fr.length) : 'back') + (gold ? 'g' : '');
    if (C[key]) return C[key];
    const W = MC.w, H = MC.h, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const box = (edge, fill, b) => { g.fillStyle = edge; g.fillRect(0, 0, W, H); g.fillStyle = fill; g.fillRect(b, b, W - b * 2, H - b * 2); };
    if (!ic) {
      /* red back, gold edge, a thin dark frame, and a snowflake: the pack's gold twinkle with a dot on each diagonal */
      box(C_GOLD, C_RED, 1);
      g.fillStyle = C_RED_D; g.fillRect(3, 3, W - 6, 1); g.fillRect(3, H - 4, W - 6, 1); g.fillRect(3, 3, 1, H - 6); g.fillRect(W - 4, 3, 1, H - 6);
      /* a diamond weave of dark dots, left out around the middle */
      for (let y = 6, r = 0; y < H - 5; y += 3, r++) for (let x = 6 + (r & 1) * 3; x < W - 5; x += 6) if (Math.abs(x - W / 2) > 6 || Math.abs(y - H / 2) > 7) g.fillRect(x, y, 1, 1);
      pix(g, im.sheet, SPR.twinkle[1], W / 2 - 4, H / 2 - 4);
      g.fillStyle = C_GOLD; [[-4, -4], [3, -4], [-4, 3], [3, 3]].forEach(d => g.fillRect(W / 2 + d[0], H / 2 + d[1], 1, 1));
    } else {
      box(gold ? C_GOLD : C_CREAM_D, C_CREAM, gold ? 2 : 1);
      const m = MEM[ic], r = m.fr[fi % m.fr.length];
      if (m.hand) { const h = hand(m.hand); g.drawImage(h, Math.round((W - h.width) / 2), Math.round((H - h.height) / 2)); }
      else pix(g, im.sheet, r, Math.round((W - r[2]) / 2), Math.round((H - r[3]) / 2));
    }
    return (C[key] = cv);
  }
  const MEM_STEP = [24, 18, 12, 6, 6, 12, 18, 24], MEM_LIFT = [0, -1, -2, -2, -2, -2, -1, 0];       /* the card's width and height as it turns: a squash in whole pixels */
  const MEM_DEAL = [14, 8, 4, 1, 0], MEM_POP = [0, -2, -3, -3, -2, -1, 0], MEM_NO = [-1, 1, -1, 1, 0], MEM_WAVE = [0, -2, -4, -5, -4, -2, 0];

  function mountMemory(root, game) {
    const me = A.me();
    root.innerHTML = '<div class="gm-frame gm-mem">' +
      '<div class="gm-hud">' +
        '<div class="gm-hud-a"><a class="icon-btn solid" href="#/games" aria-label="Back to games">' + A.icon('back') + '</a>' +
          '<div class="gm-meter"><span>Moves</span><b data-moves>0</b></div>' +
          '<div class="gm-meter"><span>Time</span><b data-time>0:00</b></div></div>' +
        '<div class="gm-hud-b"><div class="gm-meter gm-right"><span>Best</span><b data-best></b></div>' +
          '<button class="icon-btn solid" data-new aria-label="New game">' + A.icon('repeat') + '</button></div>' +
      '</div>' +
      '<div class="gm-board"><canvas aria-hidden="true"></canvas><div class="gm-grid" role="group" aria-label="Cards"></div></div></div>';
    const frame = $('.gm-mem', root), board = $('.gm-board', root), grid = $('.gm-grid', root), cv = $('canvas', board), ctx = cv.getContext('2d');
    const movesEl = $('[data-moves]', root), timeEl = $('[data-time]', root), bestEl = $('[data-best]', root);
    const world = document.createElement('canvas'), wg = world.getContext('2d'), tbl = document.createElement('canvas');
    const quick = !!DEMO || A.reduced;           /* no moving parts for screenshots or for people who asked for less motion */
    /* d: device pixels per css pixel, k: device pixels per art pixel, LW, LH: the world in art pixels, ox, oy: where it starts on the canvas, gx, gy: where the cards start in it */
    let IM = null, d = 1, k = 3, LW = 0, LH = 0, ox = 0, oy = 0, gx = 0, gy = 0, raf = 0, lastTick = -1, hov = -1, press = -1;
    let deck = [], els = [], first = -1, lock = false, moves = 0, found = 0, done = false, cols = 4, alive = true, lay = null, dealT = 0, winT = 0;
    let running = false, since = 0, acc = 0, ticker = 0;
    const fxs = [], timers = [];
    const later = (fn, ms) => { const id = setTimeout(() => { const i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1); if (alive) fn(); }, ms); timers.push(id); };
    const clearTimers = () => { timers.forEach(clearTimeout); timers.length = 0; };
    const elapsed = () => acc + (running && since ? performance.now() - since : 0);

    function showBest() { const b = bestOf(game, me); bestEl.innerHTML = b ? b.moves + '<i>' + clock(b.time) + '</i>' : '<em>None yet</em>'; }
    function startClock() {
      if (running || done) return;
      running = true; since = performance.now();
      ticker = setInterval(() => { timeEl.textContent = clock(Math.floor(elapsed() / 1000)); }, 250);
    }
    function stopClock() { acc = elapsed(); running = false; since = 0; if (ticker) { clearInterval(ticker); ticker = 0; } }
    const onVis = () => { if (!running) return; if (document.hidden) { acc = elapsed(); since = 0; } else since = performance.now(); };

    /* ----- the picture ----- */
    const pos = i => [gx + (i % cols) * (MC.w + MC.gap), gy + ((i / cols) | 0) * (MC.h + MC.gap)];
    function draw(now) {
      if (!IM || !LW) return;
      const g = wg; g.imageSmoothingEnabled = false; g.drawImage(tbl, 0, 0);
      const live = [];
      for (let i = 0; i < deck.length; i++) {
        const c = deck[i], p = pos(i); let dx = 0, dy = 0, w = MC.w, face = c.up || c.done;
        if (dealT) { const t = now - dealT - i * 22; if (t < 0) continue; dy = MEM_DEAL[Math.min(MEM_DEAL.length - 1, (t / 45) | 0)]; }
        const rest = !dy;
        if (c.pop) { const t = now - c.pop; if (t < MEM_POP.length * 55) dy += MEM_POP[(t / 55) | 0]; else c.pop = 0; }
        if (c.no) { const t = now - c.no; if (t < MEM_NO.length * 55) dx += MEM_NO[(t / 55) | 0]; else c.no = 0; }
        if (winT) { const t = now - winT - i * 42; if (t >= 0 && t < MEM_WAVE.length * 50) dy += MEM_WAVE[(t / 50) | 0]; }
        if (c.fa) {
          const t = now - c.fa.t0;
          if (t >= FLIP) c.fa = null; else { const s = Math.min(7, (t / FLIP * 8) | 0); w = MEM_STEP[s]; dy += MEM_LIFT[s]; face = s < 4 ? !c.fa.to : c.fa.to; }
        }
        if (!c.fa && !c.up && !c.done) { if (press === i) dy += 1; else if (hov === i) dy -= 1; }
        const m = face ? MEM[c.ic] : null, fr = m && m.fps && !quick ? Math.floor(now / 1000 * m.fps + i) : 0;
        live.push([memCard(IM, face ? c.ic : null, fr, face && c.gold), p[0] + dx + ((MC.w - w) >> 1), p[1] + dy, w, rest, p[0] + ((MC.w - w) >> 1), p[1]]);
      }
      /* the soft shadow on the table keeps to the table: it narrows with the card but does not lift */
      g.fillStyle = C_SHADE; live.forEach(q => { if (q[4]) g.fillRect(q[5], q[6] + 2, q[3], MC.h); });
      live.forEach(q => g.drawImage(q[0], 0, 0, MC.w, MC.h, q[1], q[2], q[3], MC.h));
      for (let i = fxs.length - 1; i >= 0; i--) {
        const f = fxs[i], n = ((now - f.t0) / 60) | 0;
        if (n >= SPR.spark.length) { fxs.splice(i, 1); continue; }
        if (n >= 0) pix(g, IM.sheet, SPR.spark[n], f.x, f.y);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = C_TABLE; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(world, 0, 0, LW, LH, ox, oy, LW * k, LH * k);
    }
    /* something is moving: a card turning or hopping, the deal, a burst of sparks, or a face-up picture that plays frames */
    function moving(now) {
      if (fxs.length || (dealT && now - dealT < 1000) || (winT && now - winT < 1800)) return 2;
      let idle = 0;
      for (let i = 0; i < deck.length; i++) { const c = deck[i]; if (c.fa || c.pop || c.no) return 2; if (!quick && (c.up || c.done) && MEM[c.ic].fps) idle = 1; }
      return idle;
    }
    function tick(now) {
      raf = 0; const m = moving(now);
      if (m === 2 || ((now / 100) | 0) !== lastTick) { draw(now); lastTick = (now / 100) | 0; }
      if (m && alive) raf = requestAnimationFrame(tick);
    }
    const kick = () => { if (!raf && alive) raf = requestAnimationFrame(tick); };
    const FLIP = 300;

    /* pick the shape (4 x 4, 8 x 2 or 2 x 8) that gives the biggest cards, and the biggest whole-number pixel size */
    function layout() {
      const bw = board.clientWidth, bh = board.clientHeight;
      if (bw <= 0 || bh <= 0) return;
      d = Math.min(4, window.devicePixelRatio || 1);
      const Wd = Math.round(bw * d), Hd = Math.round(bh * d), cap = Math.max(1, Math.floor(170 * d / MC.w));
      let pick = null;
      [[4, 4], [8, 2], [2, 8]].forEach(l => {
        const gw = l[0] * MC.w + (l[0] - 1) * MC.gap + MC.pad * 2, gh = l[1] * MC.h + (l[1] - 1) * MC.gap + MC.pad * 2;
        const kk = Math.max(1, Math.min(Math.floor(Wd / gw), Math.floor(Hd / gh), cap));
        if (!pick || kk > pick.k) pick = { c: l[0], r: l[1], k: kk };
      });
      cols = pick.c; k = pick.k;
      cv.width = Wd; cv.height = Hd; cv.style.width = Wd / d + 'px'; cv.style.height = Hd / d + 'px';
      LW = Math.ceil(Wd / k); LH = Math.ceil(Hd / k); world.width = LW; world.height = LH;
      ox = Math.floor((Wd - LW * k) / 2); oy = Math.floor((Hd - LH * k) / 2);
      gx = Math.floor((LW - (cols * MC.w + (cols - 1) * MC.gap)) / 2); gy = Math.floor((LH - (pick.r * MC.h + (pick.r - 1) * MC.gap)) / 2);
      grid.style.cssText = '--cols:' + cols + ';--cw:' + MC.w * k / d + 'px;--ch:' + MC.h * k / d + 'px;--gap:' + MC.gap * k / d + 'px;left:' + (ox + gx * k) / d + 'px;top:' + (oy + gy * k) / d + 'px';
      tbl.width = LW; tbl.height = LH; memTable(tbl.getContext('2d'), LW, LH);
      draw(performance.now()); kick();
    }
    function setLayer(html) { clearLayer(); lay = document.createElement('div'); lay.className = 'gm-layer dim'; lay.innerHTML = html; frame.appendChild(lay); }
    function clearLayer() { if (lay) { lay.remove(); lay = null; } }
    const label = (c, i) => 'Card ' + (i + 1) + (c.up || c.done ? ', ' + MEM[c.ic].name + (c.done ? ', matched' : '') : ', face down');

    function deal(order) {
      let picks = order;
      if (!picks) { const p = A.shuffle(MEM_IDS).slice(0, MEM_PAIRS); picks = A.shuffle(p.concat(p)); }
      deck = picks.map(ic => ({ ic, up: false, done: false, gold: false, fa: null, pop: 0, no: 0 }));
      winT = 0; fxs.length = 0; hov = press = -1; dealT = quick ? 0 : performance.now();
      grid.innerHTML = deck.map((c, i) => '<button class="gm-card" data-i="' + i + '" aria-label="' + label(c, i) + '"></button>').join('');
      els = $$('.gm-card', grid);
      draw(performance.now()); kick();
    }
    function fresh() {
      clearTimers(); clearLayer(); stopClock();
      first = -1; lock = false; moves = 0; found = 0; done = false; acc = 0;
      movesEl.textContent = '0'; timeEl.textContent = '0:00'; showBest(); deal();
    }
    function mark(i) { els[i].setAttribute('aria-label', label(deck[i], i)); }
    /* turn a card over: the picture is what you see, the squash takes 300 ms */
    function turn(i, up) {
      const c = deck[i]; c.up = up;
      if (!quick) c.fa = { t0: performance.now(), to: up };
      mark(i); draw(performance.now()); kick();
    }
    /* a little ring of the pack's sparks round a card */
    function burst(i, at) {
      const p = pos(i), t = at || performance.now();
      [[-3, -3], [MC.w - 5, -3], [-3, MC.h - 5], [MC.w - 5, MC.h - 5]].forEach((o, n) => fxs.push({ x: p[0] + o[0], y: p[1] + o[1], t0: t + n * 45 }));
    }
    function flip(i) {
      const c = deck[i];
      if (lock || done || !c || c.up || c.done) return;
      startClock(); turn(i, true);
      if (first < 0) { first = i; return; }
      const j = first, o = deck[j]; first = -1;
      moves++; movesEl.textContent = moves;
      if (o.ic === c.ic) {
        o.done = c.done = true; found++;
        later(() => {
          [i, j].forEach(n => { deck[n].gold = true; if (!quick) { deck[n].pop = performance.now(); burst(n); } mark(n); });
          draw(performance.now()); kick();
        }, 300);
        if (found === 8) finish();
      } else {
        /* no taps until these two are face down again */
        lock = true;
        later(() => { if (!quick) { c.no = o.no = performance.now(); kick(); } }, 430);
        later(() => { turn(i, false); turn(j, false); lock = false; }, 980);
      }
    }
    function resultPanel(res, r) {
      const b = bestOf(game, me);
      setLayer(endPanel('All matched', r.moves, 'moves in ' + clock(r.time), res, (b ? 'Your fewest moves: ' + b.moves + '. Your fastest time: ' + clock(b.time) + '.' : 'Your best is still to come.')));
      focusAgain(lay);
    }
    function finish() {
      done = true; stopClock();
      const r = { moves, time: Math.max(1, Math.round(acc / 1000)) };
      timeEl.textContent = clock(r.time);
      const res = submit(game, r); showBest();
      later(() => {
        if (quick) return;
        winT = performance.now(); deck.forEach((c, n) => burst(n, winT + n * 42 + 90)); kick();
      }, 520);
      later(() => resultPanel(res, r), 1650);
    }

    const onClick = e => {
      if (e.target.closest('[data-new],[data-act="again"]')) { fresh(); return; }
      const c = e.target.closest('.gm-card'); if (c && grid.contains(c)) flip(+c.dataset.i);
    };
    const onKey = e => {
      const c = e.target.closest && e.target.closest('.gm-card'); if (!c) return;
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
      if (!step) return;
      const n = +c.dataset.i + step; if (n >= 0 && n < els.length) { e.preventDefault(); els[n].focus(); }
    };
    /* a card you point at lifts one pixel, a card you press sinks one */
    const cardOf = e => { const b = e.target.closest && e.target.closest('.gm-card'); return b && grid.contains(b) ? +b.dataset.i : -1; };
    const setHov = (h, p) => { if (h === hov && p === press) return; hov = h; press = p; draw(performance.now()); };
    const onOver = e => { if (e.pointerType === 'mouse') setHov(cardOf(e), press); };
    const onLeave = () => setHov(-1, press);
    const onDown = e => { if (e.button === 0) setHov(e.pointerType === 'mouse' ? cardOf(e) : -1, cardOf(e)); };
    const onUp = () => setHov(hov, -1);
    frame.addEventListener('click', onClick); frame.addEventListener('keydown', onKey);
    grid.addEventListener('pointerover', onOver); grid.addEventListener('pointerleave', onLeave);
    grid.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    document.addEventListener('visibilitychange', onVis);
    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(layout); ro.observe(board); }

    layout(); fresh();
    pixLoad(im => {
      if (!alive) return;
      if (!im) { setLayer('<div class="gm-panel" role="dialog" aria-label="Could not load"><div class="gm-ptitle">The game art did not load</div><p class="gm-unit">Check your connection and try again.</p><div class="gm-acts"><a class="btn ghost" href="#/games">Back to games</a></div></div>'); return; }
      IM = im; layout();
    });
    if (DEMO) {
      deal(['tree', 'sleigh', 'snowman', 'santa', 'fire', 'tree', 'candycane', 'deer', 'bell', 'snowman', 'sleigh', 'candycane', 'deer', 'fire', 'bell', 'santa']);
      const all = DEMO === 'over';
      deck.forEach((c, i) => { if (all || ['tree', 'sleigh', 'fire'].indexOf(c.ic) >= 0) c.done = c.gold = true; else if (i === 3 || i === 8) c.up = true; mark(i); });
      moves = all ? 12 : 7; movesEl.textContent = moves; timeEl.textContent = all ? '0:38' : '0:23';
      if (all) { done = true; resultPanel({ isBest: true, leads: true }, { moves: 12, time: 38 }); } else lock = true;
      draw(performance.now());
    }
    if (A.qs.has('gmdebug')) window.__gmMem = { draw, geo: () => ({ d, k, LW, LH, ox, oy, gx, gy, cols, cw: cv.width, ch: cv.height }), get deck() { return deck; }, fxs };

    return {
      resize: layout,
      destroy() {
        alive = false; clearTimers(); stopClock(); if (raf) { cancelAnimationFrame(raf); raf = 0; } if (ro) ro.disconnect();
        window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
        document.removeEventListener('visibilitychange', onVis);
      }
    };
  }

  /* ================= Gift Tower ================= */
  /* The tower is built from the pack's own presents. One present picture is only 10 pixels wide, but the blocks here come in every
     width, so each block is cut from a present's own columns: its outline at both ends, its two ribbon columns where the ribbon is,
     and the stripes between them repeated. The bow sits on the ribbon. Rows 0-2 of the picture are the bow, 3-5 the lid, 6-10 the box
     (five identical rows, so a taller box just repeats one) and 11 the bottom outline. Blocks are stacked `pitch` rows apart so each one shares
     its top outline with the bottom outline of the one above; pitch is 8 for the picture as it is, and bigger worlds get taller boxes. */
  const TW = { pad: 5 };
  /* the one word this game writes, in a tiny 5 x 7 pixel font made of flat squares */
  const FONT = {
    P: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'], E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
    R: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'], F: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....'],
    C: ['.XXXX', 'X....', 'X....', 'X....', 'X....', 'X....', '.XXXX'], T: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..']
  };
  function bakeWord(str, fill, edge) {
    const cv = document.createElement('canvas'); cv.width = str.length * 6 + 1; cv.height = 9;
    const g = cv.getContext('2d');
    [edge, fill].forEach((col, pass) => {
      g.fillStyle = col;
      for (let i = 0; i < str.length; i++) FONT[str[i]].forEach((row, y) => {
        for (let x = 0; x < 5; x++) {
          if (row[x] !== 'X') continue;
          const px = 1 + i * 6 + x, py = 1 + y;
          if (pass) g.fillRect(px, py, 1, 1); else for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) g.fillRect(px + dx, py + dy, 1, 1);
        }
      });
    });
    return cv;
  }
  /* one block of v's present, w wide, ribbon between columns rc - 1 and rc, with or without its bow. Drawn once, then stamped. */
  function bakeGift(im, v, w, rc, bow, pitch) {
    const r = SPR.gift[v], P = TW.pad, rows = pitch + 4, cv = document.createElement('canvas'); cv.width = w + P * 2; cv.height = rows;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    for (let row = 3; row < rows; row++) {
      const sr = row < 6 ? row : row < rows - 1 ? 6 : 11;     /* which row of the picture this row copies */
      const a = row < 6 ? 0 : 1, b = 9 - a;               /* the lid is the full width, the box one pixel narrower at each end */
      for (let x = a; x < w - a; x++) {
        let c;
        if (x === a) c = a; else if (x === w - a - 1) c = b;
        else if (x === rc - 1) c = 4; else if (x === rc) c = 5;
        else if (x < rc - 1) c = 3 - ((rc - 2 - x) % (3 - a));
        else c = 6 + ((x - rc - 1) % (b - 6));
        g.drawImage(im.sheet, r[0] + c, r[1] + sr, 1, 1, P + x, row, 1, 1);
      }
    }
    if (bow && rc > 1 && rc < w - 1) g.drawImage(im.sheet, r[0], r[1], 10, 3, P + rc - 5, 0, 10, 3);
    return cv;
  }
  const whiteOf = cv => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return c; };

  function mountStack(root, game) {
    const me = A.me();
    let best = bestOf(game, me) || 0;
    root.innerHTML = '<div class="gm-frame gm-arc gm-stack">' +
      '<div class="gm-hud">' +
        '<div class="gm-hud-a"><a class="icon-btn solid" href="#/games" aria-label="Back to games">' + A.icon('back') + '</a>' +
          '<div class="gm-meter"><span>Height</span><b data-score>0</b></div></div>' +
        '<div class="gm-hud-b"><div class="gm-hud-g"><div class="gm-meter gm-right"><span>Best</span><b data-best>0</b></div></div>' +
          '<button class="icon-btn solid" data-pause aria-label="Pause">' + A.icon('pause') + '</button></div>' +
      '</div>' +
      '<div class="gm-stage"><canvas role="img" aria-label="Gift Tower: tap to drop each present and stack them high"></canvas></div></div>';
    const frame = $('.gm-arc', root), stage = $('.gm-stage', root), cv = $('canvas', stage), ctx = cv.getContext('2d');
    const world = document.createElement('canvas'), wg = world.getContext('2d');
    const scoreEl = $('[data-score]', root), bestEl = $('[data-best]', root);
    const tip = '<span class="gm-tip">' + (A.canHover ? 'Click or press Space to drop the present.' : 'Tap anywhere to drop the present.') + '</span>';
    const FULL = .46, HOVER = 2, DEBUG = A.qs.has('gmdebug'), WORD = bakeWord('PERFECT', '#feae34', '#181425');
    const POP = [-2, -1, 0];       /* a present settles in two steps from where it hovered */
    /* W, H: the stage in css pixels. k: device pixels per art pixel. LW, LH: the world in art pixels. groundY: the top of the bricks. */
    let W = 0, H = 0, dpr = 1, k = 4, LW = 0, LH = 0, oy = 0, groundY = 0, anchorY = 0, pitch = 8, IM = null;
    let raf = 0, last = 0, alive = true, lay = null, frameMs = 16.7;
    const S = {}, timers = [], seen = [];   /* seen = [time, x, time, x ...]: where the sliding present was drawn on the last few frames */
    const later = (fn, ms) => { const id = setTimeout(() => { const i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1); if (alive) fn(); }, ms); timers.push(id); };
    const clearTimers = () => { timers.forEach(clearTimeout); timers.length = 0; };
    const px = v => Math.round(v * (LW || 120));

    function measure() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      const d = Math.min(4, window.devicePixelRatio || 1);
      if (w === W && h === H && d === dpr) return;
      W = w; H = h; dpr = d;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = cv.width / dpr + 'px'; cv.style.height = cv.height / dpr + 'px';      /* exactly the bitmap's size on screen, so no pixel is ever stretched */
      /* a whole number of device pixels per art pixel, about 120 art pixels across, like Present Catch */
      k = Math.max(1, Math.min(Math.floor(cv.width / 120), Math.floor(cv.height / 130)));
      LW = Math.ceil(cv.width / k); LH = Math.ceil(cv.height / k); oy = cv.height - LH * k;
      world.width = LW; world.height = LH;
      groundY = LH - 16; anchorY = Math.round(LH * .4);
      pitch = clamp(Math.round(px(FULL) / 5.2), 8, 20);      /* a block is about five times as wide as it is tall */
      if (S.blocks) { S.blocks.forEach(b => { b.cv = b.wcv = null; }); if (S.mv) S.mv.cv = null; S.cam = camAim(); }
    }
    const camAim = () => Math.max(0, pitch * S.blocks.length + 4 - (groundY - anchorY));
    const topOf = i => groundY - pitch - 4 - pitch * i;      /* the first row of block i's picture, before the camera */

    /* ----- state ----- */
    /* the present that slides: its picture is made the first time it is drawn */
    function launch() {
      const n = S.blocks.length, top = S.blocks[n - 1], fromLeft = top.x + top.w / 2 > .5;
      /* it swings half a present past each edge, so a clean miss is always possible */
      S.mv = { x: fromLeft ? -top.w / 2 : 1 - top.w / 2, w: top.w, dir: fromLeft ? 1 : -1, v: n % SPR.gift.length, sp: Math.min(1.5, .6 + .03 * (n - 1)), cv: null };
      seen.length = 0;
    }
    function reset() {
      const lw = LW || 120, wp = Math.round(FULL * lw), xp = Math.round((lw - wp) / 2);
      Object.assign(S, { mode: 'idle', clock: 0, cam: 0, streak: 0, blocks: [{ x: xp / lw, w: wp / lw, rc: (xp + (wp >> 1)) / lw, v: 0, pop: 3, flash: 0, cv: null }], pieces: [], fx: [], floats: [], mv: null });
      S.cam = LW ? camAim() : 0; launch(); hud();
    }
    function hud(bump) {
      const n = S.blocks.length - 1;
      scoreEl.textContent = n; bestEl.textContent = Math.max(best, n);
      bestEl.classList.toggle('gm-gold', n > best && n > 0);
      if (bump && scoreEl.animate && !A.reduced) scoreEl.animate([{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 190, easing: 'ease-out' });
    }
    function setLayer(html, dim, cls) { clearLayer(); lay = document.createElement('div'); lay.className = 'gm-layer' + (dim ? ' dim' : '') + (cls ? ' ' + cls : ''); lay.innerHTML = html; stage.appendChild(lay); }
    function clearLayer() { if (lay) { lay.remove(); lay = null; } }
    /* a burst of the pack's sparks (frames of 60 ms), x and y are the sprite's top left, in the world before the camera */
    function spark(x, y, delay) { if (S.fx.length < 30) S.fx.push({ x, y, t0: S.clock + (delay || 0) }); }

    /* ----- the one move: drop the sliding present ----- */
    /* The present drops from where it was on screen at the moment of the tap, not from where the game
       has moved it since. A frame takes one frame time to draw and reaches the screen about half a
       refresh after that, and the tap itself carries the time it happened, so look that moment up in
       the frames just drawn. */
    function shownX(ev) {
      const now = performance.now(), ts = ev && ev.timeStamp, lag = Math.min(120, frameMs + Math.min(frameMs, 17) / 2);
      const at = (ts > 0 && now - ts >= 0 && now - ts < 300 ? ts : now) - lag;
      let x = seen.length ? seen[1] : S.mv.x;
      for (let i = seen.length - 2; i >= 0; i -= 2) if (seen[i] <= at) { x = seen[i + 1]; break; }
      if (DEBUG) S.dbg = { used: x, live: S.mv.x, at, lag, seen: seen.slice() };
      return x;
    }
    function drop(ev) {
      if (S.mode !== 'play' || !S.mv || !IM) return;
      if (lay) clearLayer();
      const m = S.mv, n = S.blocks.length, top = S.blocks[n - 1];
      /* everything below is in whole art pixels */
      const mx = px(shownX(ev)), mw = px(m.w), tx = px(top.x), tw = px(top.w), dx = mx - tx, rc = mx + (mw >> 1), yTop = topOf(n);
      const piece = (p0, p1, side) => S.pieces.push({ cv: bakeGift(IM, m.v, p1 - p0, rc - p0, true, pitch), x: p0, y: yTop - HOVER, dx: 0, dy: 0, vx: side * pitch * 1.5, vy: -pitch * 1.2, life: 1 });
      if (Math.abs(dx) <= Math.max(LW * .01, tw * .05)) {
        /* a hair off still counts as perfect: nothing is cut, and a run of three wins some width back */
        let w = tw, x = tx;
        S.streak++;
        if (S.streak >= 3 && w < px(FULL)) { const grow = Math.min(px(.03), px(FULL) - w); w += grow; x = clamp(x - (grow >> 1), 0, LW - w); }
        S.blocks.push({ x: x / LW, w: w / LW, rc: (x + (w >> 1)) / LW, v: m.v, pop: 0, flash: 1, cv: null });
        spark(x - 4, yTop - 4); spark(x + w - 4, yTop - 4, .06); spark(x + (w >> 1) - 4, yTop - 8, .12);
        S.floats.push({ x: x + (w >> 1), y: yTop - 10, life: .9 });
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
      } else {
        /* keep the part that sits on the present below, cut the rest off. Any overlap you can see counts */
        const l = Math.max(mx, tx), r = Math.min(mx + mw, tx + tw), side = dx > 0 ? 1 : -1;
        if (r - l < 1) { piece(mx, mx + mw, side); S.mv = null; over(); return; }
        if (side > 0) piece(r, mx + mw, 1); else piece(mx, l, -1);
        S.streak = 0;
        S.blocks.push({ x: l / LW, w: (r - l) / LW, rc: rc / LW, v: m.v, pop: 0, flash: 0, cv: null });
        spark((side > 0 ? r : l) - 4, yTop - 2);
      }
      hud(true); launch();
    }

    function step(dt) {
      S.clock += dt;
      const m = S.mv;
      if (S.mode === 'play' && m) {
        const min = -m.w / 2, max = 1 - m.w / 2; m.x += m.dir * m.sp * dt;
        if (m.x < min) { m.x = Math.min(max, min * 2 - m.x); m.dir = 1; } else if (m.x > max) { m.x = Math.max(min, max * 2 - m.x); m.dir = -1; }
      }
      S.cam += (camAim() - S.cam) * (1 - Math.exp(-dt * 6));
      for (let n = S.blocks.length, i = Math.max(0, n - 3); i < n; i++) {
        const b = S.blocks[i];
        if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 2.6);
        if (b.pop < 3) b.pop = i === n - 1 ? Math.min(3, b.pop + dt / .045) : 3;
      }
      for (let i = S.pieces.length - 1; i >= 0; i--) { const p = S.pieces[i]; p.life -= dt; if (p.life <= 0) { S.pieces.splice(i, 1); continue; } p.vy += pitch * 42 * dt; p.dx += p.vx * dt; p.dy += p.vy * dt; }
      for (let i = S.floats.length - 1; i >= 0; i--) { const f = S.floats[i]; f.life -= dt; if (f.life <= 0) S.floats.splice(i, 1); }
      for (let i = S.fx.length - 1; i >= 0; i--) if (S.clock - S.fx[i].t0 > .36) S.fx.splice(i, 1);
    }
    /* the night sky is stars on a flat color: the first picture has the moon, further up it repeats without it */
    function drawSky(g, sy) {
      const im = IM.sky, tile = 156;
      g.drawImage(im, 0, sy);
      for (let y = sy - tile; y > -tile; y -= tile) g.drawImage(im, 0, 24, 320, tile, 0, y, 320, tile);
      for (let y = sy + 180; y < LH; y += tile) g.drawImage(im, 0, 24, 320, tile, 0, y, 320, tile);
    }
    function draw() {
      if (!W || !IM || !LW) return;
      const g = wg, cam = Math.round(S.cam), bl = S.blocks, n = bl.length, P = TW.pad, sheet = IM.sheet;
      g.imageSmoothingEnabled = false; g.fillStyle = SKY; g.fillRect(0, 0, LW, LH);
      /* the same night city as Present Catch; it slides down as the tower climbs, the far sky slowest */
      const by = LH + 16 - 180;
      drawSky(g, Math.round(cam * .12));
      g.drawImage(IM.city, 0, by + Math.round(cam * .4)); g.drawImage(IM.houses, 0, by + Math.round(cam * .7));
      for (let x = 0, i = 0; x < LW; x += 16, i++) if (groundY + cam < LH) pix(g, sheet, SPR.brick[i % 2], x, groundY + cam);
      for (let i = 0; i < n; i++) {
        const b = bl[i], y = topOf(i) + cam;
        if (y > LH || y < -pitch - 4) continue;
        if (!b.cv) b.cv = bakeGift(IM, b.v, px(b.w), px(b.rc) - px(b.x), true, pitch);
        let c = b.cv;
        if (b.flash > 0 && Math.floor((1 - b.flash) * 6) % 2 === 0) c = b.wcv || (b.wcv = whiteOf(b.cv));
        g.drawImage(c, px(b.x) - P, y + (i === n - 1 && b.pop < 3 ? POP[Math.floor(b.pop)] : 0));
      }
      /* a twinkle on the top present */
      { const t = bl[n - 1], y = topOf(n - 1) + cam; if (S.mode !== 'over' || S.mv) pix(g, sheet, SPR.twinkle[Math.floor(S.clock * 3) % 2], px(t.x + t.w) - 5, y - 6); }
      const m = S.mv;
      if (m) { if (!m.cv) m.cv = bakeGift(IM, m.v, px(m.w), px(m.w) >> 1, true, pitch); g.drawImage(m.cv, px(m.x) - P, topOf(n) - HOVER + cam); }
      for (let i = 0; i < S.pieces.length; i++) {
        const p = S.pieces[i]; if (p.life < .3 && Math.floor(p.life * 24) % 2) continue;
        g.drawImage(p.cv, Math.round(p.x + p.dx) - P, Math.round(p.y + p.dy) + cam);
      }
      for (let i = 0; i < S.fx.length; i++) { const f = S.fx[i], j = Math.floor((S.clock - f.t0) / .06); if (j >= 0 && j < SPR.spark.length) pix(g, sheet, SPR.spark[j], f.x, f.y + cam); }
      for (let i = 0; i < S.floats.length; i++) {
        const f = S.floats[i]; if (f.life < .25 && Math.floor(f.life * 20) % 2) continue;
        g.drawImage(WORD, Math.round(f.x - WORD.width / 2), Math.round(f.y - Math.floor((.9 - f.life) / .06)) + cam);
      }
      /* one whole-number blow-up onto the screen, bottom edge on a pixel boundary */
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = SKY; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(world, 0, 0, LW, LH, 0, oy, LW * k, LH * k);
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      const gap = now - last, dt = Math.min(.05, gap / 1000); last = now;
      if (dt <= 0) return;
      frameMs += (clamp(gap, 4, 100) - frameMs) * .2;
      step(dt); draw();
      if (S.mv) { seen.push(now, S.mv.x); if (seen.length > 40) seen.splice(0, 2); }
    }
    function run() { if (raf || !alive) return; last = performance.now(); raf = requestAnimationFrame(tick); }
    function halt() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

    /* ----- flow ----- */
    function newGame() { clearTimers(); reset(); S.mode = 'play'; setLayer(tip, false, 'gm-up'); run(); }
    function pause() { if (S.mode !== 'play') return; S.mode = 'pause'; halt(); draw(); setLayer(PAUSED, true); }
    function resume() { if (S.mode !== 'pause') return; clearLayer(); launch(); S.mode = 'play'; run(); }
    function over() {
      const n = S.blocks.length - 1, res = submit(game, n);
      S.mode = 'over'; if (res.isBest) best = n;
      try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) {}
      later(() => {
        halt(); draw();
        setLayer(endPanel('Game over', n, n === 1 ? 'present high' : 'presents high', res, n === 0 ? 'Line each present up with the one below.' : 'Your best is ' + best + '.'), true);
        focusAgain(lay);
      }, 850);
    }

    /* ----- input ----- */
    const onDown = e => {
      if (S.mode !== 'play' || e.target.closest('button,a,.gm-panel') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault(); drop(e);
    };
    const onKey = e => {
      if (A.ui.sheetOpen() || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const key = e.key, onButton = !!(e.target.closest && e.target.closest('button,a'));
      if ((key === ' ' || key === 'Enter' || key === 'ArrowDown') && !onButton) { if (S.mode === 'play') { e.preventDefault(); drop(e); } }
      else if (key === 'p' || key === 'P' || key === 'Escape') { if (S.mode === 'pause') resume(); else pause(); }
    };
    const onVis = () => { if (document.hidden) pause(); };
    const onClick = e => {
      const b = e.target.closest('[data-act],[data-pause]'); if (!b) return;
      if (b.hasAttribute('data-pause')) { if (S.mode === 'pause') resume(); else pause(); }
      else if (b.dataset.act === 'again') newGame();
      else if (b.dataset.act === 'resume') resume();
    };
    frame.addEventListener('pointerdown', onDown); frame.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    let ro = null;
    const resize = () => { measure(); if (!raf) draw(); };
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(stage); }

    /* ----- still frames for screenshots ----- */
    function still(kind) {
      const xs = [.27, .3, .27, .27, .24, .25, .25, .29, .29], ws = [.46, .43, .4, .4, .37, .36, .36, .32, .32];
      S.blocks = xs.map((x, i) => { const xp = px(x), wp = px(ws[i]); return { x: xp / LW, w: wp / LW, rc: (xp + (wp >> 1)) / LW, v: i % SPR.gift.length, pop: 3, flash: 0, cv: null }; });
      S.blocks[8].flash = .5;
      S.cam = camAim(); S.clock = 1.1;
      S.mv = { x: .52, w: .32, dir: -1, v: 9 % SPR.gift.length, sp: 0, cv: null };
      const yt = topOf(9);
      S.pieces = [{ cv: bakeGift(IM, 1, 9, 4, true, pitch), x: px(.61), y: yt + 6, dx: 6, dy: 14, vx: 0, vy: 0, life: 1 }];
      S.floats = [{ x: px(.45), y: yt - 12, life: .7 }];
      S.fx = [{ x: px(.29) - 4, y: topOf(8) - 4, t0: S.clock - .09 }, { x: px(.61) - 4, y: topOf(8) - 4, t0: S.clock - .02 }];
      hud();
      if (kind === 'over') { S.mv = null; S.floats = []; S.fx = []; S.mode = 'over'; draw(); setLayer(endPanel('Game over', 8, 'presents high', { isBest: false, leads: false }, 'Your best is ' + best + '.'), true); return; }
      if (kind === 'pause') { S.mode = 'play'; pause(); return; }
      draw();
    }

    measure(); reset();
    pixLoad(im => {
      if (!alive) return;
      if (!im) { halt(); S.mode = 'over'; setLayer('<div class="gm-panel" role="dialog" aria-label="Could not load"><div class="gm-ptitle">The game art did not load</div><p class="gm-unit">Check your connection and try again.</p><div class="gm-acts"><a class="btn ghost" href="#/games">Back to games</a></div></div>', true); return; }
      IM = im; measure(); if (DEMO === 'play' || DEMO === 'over' || DEMO === 'pause') still(DEMO); else if (!raf) draw();
    });
    if (DEBUG) { window.__gmStack = S; S.test = { seen, geo: () => ({ W, H, k, LW, LH, oy, groundY, anchorY, pitch, dpr, hover: HOVER, frameMs }), draw, step, bake: (v, w, rc) => bakeGift(IM, v, w, rc, true, pitch), pitch: () => pitch }; }
    if (DEMO === 'play' || DEMO === 'over' || DEMO === 'pause') { /* drawn once the art is here */ }
    else if (DEMO) { setLayer(tip, false, 'gm-up'); }
    else newGame();

    return {
      resize,
      destroy() {
        if ((S.mode === 'play' || S.mode === 'pause') && S.blocks.length > 1) submit(game, S.blocks.length - 1);
        alive = false; halt(); clearTimers(); if (ro) ro.disconnect();
        window.removeEventListener('keydown', onKey);
        document.removeEventListener('visibilitychange', onVis);
      }
    };
  }

  /* ================= the games ================= */
  const GAMES = [
    { id: 'catch', name: 'Present Catch', icon: 'gift', how: 'Catch the presents. Dodge the coal.',
      valid: v => typeof v === 'number' && isFinite(v) && v > 0, better: (a, b) => a > b,
      short: v => String(v), tile: v => String(v), long: v => String(v), sb: v => [[String(v), 'presents']], lead: 'most presents', mount: mountCatch },
    { id: 'memory', name: 'Memory Match', icon: 'gmcards', how: 'Flip cards and find all eight pairs.',
      valid: v => !!v && typeof v === 'object' && v.moves > 0 && v.time > 0, better: (a, b) => a.moves < b.moves || (a.moves === b.moves && a.time < b.time),
      short: v => v.moves + ' moves, ' + clock(v.time), tile: v => v.moves + '<i>moves</i>' + clock(v.time), long: v => v.moves + ' moves<i>' + clock(v.time) + '</i>', mount: mountMemory,
      boards: [{ key: 'moves', label: 'fewest moves', won: 'Fewest moves yet', val: v => v.moves, fmt: v => v.moves + '<i>moves</i>', sb: v => [[String(v.moves), 'moves']] },
        { key: 'time', label: 'fastest time', won: 'Fastest time yet', val: v => v.time, fmt: v => clock(v.time), sb: v => [[clock(v.time), '']] }] },
    { id: 'stack', name: 'Gift Tower', icon: 'gmstack', how: 'Drop each present. Stack them high.',
      valid: v => typeof v === 'number' && isFinite(v) && v > 0, better: (a, b) => a > b,
      short: v => String(v), tile: v => String(v), long: v => v + ' high', sb: v => [[String(v), 'high']], lead: 'tallest tower', mount: mountStack }
  ];

  /* ================= page ================= */
  let active = null;
  function teardown() {
    if (sheet) { const s = sheet; sheet = null; s.close(); }
    if (active) { const a = active; active = null; try { a.destroy(); } catch (e) { console.error(e); } }
  }
  A.pages.games = {
    /* the hub shows the best scores; a game that is being played is never redrawn from here */
    sig(args) { return args && args.length ? null : A.sig('games', 'santaBest', 'pics', 'privacy'); },
    render(root, args) {
      teardown();
      root.classList.toggle('gm-demo', !!DEMO);
      const g = GAMES.find(x => x.id === (args && args[0]));
      active = g ? g.mount(root, g) : mountHub(root);
    },
    leave() { teardown(); },
    onResize() { if (active && active.resize) active.resize(); }
  };
  /* scores saved on another device: show them on the hub as they arrive */
  if (A.on) A.on('sync', keys => { if (keys && (keys.indexOf('games') >= 0 || keys.indexOf('santaBest') >= 0) && active && active.hub && A.currentPage() === 'games' && !A.ui.sheetOpen()) A.softRefresh(true); });
})();
