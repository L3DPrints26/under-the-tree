/* Under the Tree: mini games: hub, leaderboards, Present Catch, Memory Match, Gift Tower.
   Present Catch is drawn only with the CC0 pixel pack in assets/games/pixel/ (Holiday Expansion Set by ZomBCool,
   https://opengameart.org/content/holiday-expansion-set).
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
.gm-lb{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px 28px}
.gm-lb h3{font-family:var(--display);font-size:18px;font-weight:600;color:#fff;margin-bottom:6px;padding-bottom:6px;border-bottom:1px solid var(--line2)}
.gm-lb ol{list-style:none;display:flex;flex-direction:column;gap:1px}
.gm-lb li{display:flex;align-items:center;gap:10px;min-height:40px;padding:4px 10px 4px 8px;border-radius:10px}
.gm-lb li.me{background:var(--surface2)}
.gm-rank{width:22px;flex:none;font-weight:600;font-size:14px;color:var(--dim);font-variant-numeric:tabular-nums}
.gm-lb li.top .gm-rank{color:var(--gold)}
.gm-n{flex:1;min-width:0;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gm-lb li b{display:flex;align-items:baseline;gap:5px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.gm-lb li b i{font-style:normal;font-weight:500;font-size:12.5px;color:var(--muted)}
.gm-lb li em{font-style:normal;font-size:13px;color:var(--dim)}
.gm-lb li.none .gm-n{opacity:.55}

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
.gm-stack .gm-stage{background-image:linear-gradient(180deg,#0b1730,#12244a 60%,#0b1730)}

/* ---------- Memory Match ---------- */
.gm-mem{max-width:1290px;position:relative}
.gm-mem .gm-layer.dim{background:rgba(5,11,26,.96)}
.gm-mem .gm-meter>b{font-size:28px}
.gm-mem .gm-meter.gm-right>b{font-size:19px}
.gm-board{flex:1;min-height:0;min-width:0;position:relative;display:flex;align-items:center;justify-content:center;padding:12px;border-radius:16px;border:1px solid var(--line2);
  background:linear-gradient(180deg,#0b1730,#12244a),#0b1630}
.gm-grid{display:grid;grid-template-columns:repeat(var(--cols,4),var(--cw,60px));grid-auto-rows:var(--ch,80px);gap:var(--gap,8px)}
.gm-card{display:block;position:relative;width:100%;height:100%;padding:0;border-radius:calc(var(--cw,60px)*.1);perspective:700px}
.gm-grid.gm-dealing .gm-card{animation:gm-deal .34s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0)*22ms)}
.gm-card:focus-visible{border-radius:calc(var(--cw,60px)*.1)}
.gm-card-in{position:absolute;inset:0;display:block;border-radius:inherit;transform-style:preserve-3d;transition:transform .44s cubic-bezier(.3,.7,.25,1)}
.gm-card.up .gm-card-in{transform:rotateY(180deg)}
.gm-card:not(.up):active .gm-card-in{transform:scale(.95)}
.gm-face,.gm-backf{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;border-radius:inherit;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 2px 5px rgba(0,0,0,.4)}
/* flat matte red back with one thin gold frame */
.gm-backf{color:var(--gold);background:#a3162a}
.gm-backf::before{content:"";position:absolute;inset:calc(var(--cw,60px)*.075);border:1px solid rgba(233,196,106,.7);border-radius:calc(var(--cw,60px)*.05)}
.gm-backf svg{position:relative;width:36%;height:auto;opacity:.85}
.gm-face{transform:rotateY(180deg);background:#f4eddc;color:var(--k,#147150)}
.gm-face svg{position:relative;width:56%;height:auto;stroke-width:2.2}
.gm-card.done .gm-face{box-shadow:inset 0 0 0 3px var(--gold2),0 2px 5px rgba(0,0,0,.4)}
.gm-card.pop{animation:gm-match .42s cubic-bezier(.2,.8,.3,1.2)}
.gm-card.no{animation:gm-no .34s ease-in-out}
.gm-grid.win .gm-card{animation:gm-wave .62s cubic-bezier(.3,.7,.3,1) both;animation-delay:calc(var(--i,0)*42ms)}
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
@keyframes gm-deal{from{opacity:0;transform:translateY(10px) scale(.94)}to{opacity:1;transform:none}}
@keyframes gm-match{0%{transform:none}45%{transform:scale(1.08)}100%{transform:none}}
@keyframes gm-no{0%,100%{transform:none}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
@keyframes gm-wave{0%,100%{transform:none}40%{transform:translateY(-11%) scale(1.04)}}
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

  /* ================= canvas drawing shared by the game and its tile ================= */
  function rr(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  /* an offscreen picture drawn once, stamped every frame */
  function sprite(w, h, dpr, draw, ox, oy) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * dpr)); c.height = Math.max(1, Math.ceil(h * dpr));
    if (ox == null) { ox = w / 2; oy = h / 2; }
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr); draw(g);
    return { c, w: c.width / dpr, h: c.height / dpr, ox, oy };
  }
  function blit(g, sp, x, y, rot, sx, sy, alpha) {
    g.save(); g.translate(x, y);
    if (rot) g.rotate(rot);
    if (sx !== 1 || sy !== 1) g.scale(sx, sy);
    g.globalAlpha = alpha; g.drawImage(sp.c, -sp.ox, -sp.oy, sp.w, sp.h); g.restore();
  }

  /* Matte, flat color only: red, green, gold, cream and navy paper with a cream, gold or red ribbon.
     lid = the lid's flat color, rib = ribbon, ribD = the ribbon's shaded side. */
  const GIFTS = [
    { box: '#c4122f', lid: '#d93550', rib: '#f3ead2', ribD: '#d8c99f', w: 1, h: 1 },
    { box: '#1c7a52', lid: '#2c9468', rib: '#f3ead2', ribD: '#d8c99f', w: .86, h: 1.14 },
    { box: '#f1e8d2', lid: '#fbf5e6', rib: '#c4122f', ribD: '#96101f', w: 1.12, h: .84, cross: 1 },
    { box: '#d9a93c', lid: '#e8c36a', rib: '#b3122b', ribD: '#8a0e21', w: 1, h: 1, cross: 1 },
    { box: '#27437c', lid: '#3a5a9c', rib: '#e9c46a', ribD: '#c99a2e', w: 1.1, h: .88 },
    { box: '#136140', lid: '#1d7d55', rib: '#e9c46a', ribD: '#c99a2e', w: .9, h: 1.08, cross: 1 }
  ];
  /* a wrapped present centered on 0,0 inside a box of side s */
  function drawGift(g, s, v) {
    const hw = s * .39 * v.w, bh = s * .56 * v.h, lh = s * .16, lw = hw + s * .045, bow = s * .2, rw = s * .15;
    const lidTop = -(bh + lh + bow) / 2 + bow, top = lidTop + lh - s * .015;
    rr(g, -hw, top, hw * 2, bh, s * .05); g.fillStyle = v.box; g.fill();
    g.save(); g.clip();
    g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(hw * .56, top, hw, bh);
    g.restore();
    g.fillStyle = v.rib; g.fillRect(-rw / 2, top, rw, bh);
    if (v.cross) g.fillRect(-hw, top + bh * .52 - rw * .4, hw * 2, rw * .8);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-hw, top, hw * 2, s * .05);
    rr(g, -lw, lidTop, lw * 2, lh, s * .045); g.fillStyle = v.lid; g.fill();
    g.fillStyle = v.rib; g.fillRect(-rw / 2, lidTop, rw, lh);
    /* the bow: two loops, two tails and a knot, all flat */
    for (let k = -1; k <= 1; k += 2) {
      g.beginPath(); g.moveTo(k * s * .02, lidTop + s * .01); g.lineTo(k * s * .2, lidTop + s * .13); g.lineTo(k * s * .11, lidTop + s * .14); g.lineTo(k * s * .0, lidTop + s * .04); g.closePath(); g.fillStyle = v.ribD; g.fill();
      g.beginPath(); g.moveTo(0, lidTop);
      g.bezierCurveTo(k * s * .06, lidTop - s * .28, k * s * .4, lidTop - s * .27, k * s * .33, lidTop - s * .06);
      g.bezierCurveTo(k * s * .28, lidTop + s * .02, k * s * .1, lidTop - s * .005, 0, lidTop);
      g.fillStyle = v.rib; g.fill();
      g.beginPath(); g.moveTo(k * s * .07, lidTop - s * .05);
      g.bezierCurveTo(k * s * .1, lidTop - s * .17, k * s * .27, lidTop - s * .165, k * s * .24, lidTop - s * .075);
      g.bezierCurveTo(k * s * .21, lidTop - s * .035, k * s * .12, lidTop - s * .035, k * s * .07, lidTop - s * .05);
      g.fillStyle = v.ribD; g.fill();
    }
    rr(g, -s * .06, lidTop - s * .1, s * .12, s * .12, s * .04); g.fillStyle = v.rib; g.fill();
    g.strokeStyle = v.ribD; g.lineWidth = Math.max(1, s * .016); g.stroke();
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
      /* a tower of presents on the rooftops, with a twinkle on top */
      const n = Math.max(1, Math.min(3, Math.floor((LH - 4) / 12)));
      [[1, -5], [4, -4], [2, -6]].slice(0, n).forEach((t, i) => pix(g, im.sheet, SPR.gift[t[0]], cx + t[1], LH - 13 - i * 12));
      pix(g, im.sheet, SPR.twinkle[0], cx - 4, Math.max(0, LH - 13 - (n - 1) * 12 - 9));
      pix(g, im.sheet, SPR.gift[5], Math.round(LW * .78), LH - 13); pix(g, im.sheet, SPR.gift[3], Math.round(LW * .14), LH - 13);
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
  /* Memory Match: two cards on a plain navy table, one face up with a pixel picture and one face down */
  function memoryScene(g, im, LW, LH) {
    g.fillStyle = '#12244a'; g.fillRect(0, 0, LW, LH);
    const ch = Math.min(30, LH - 4), cw = Math.round(ch * .73), gap = 5, x0 = Math.round(LW * .08), y0 = Math.round((LH - ch) / 2);
    const card = (i, face, spr) => {
      const x = x0 + i * (cw + gap);
      g.fillStyle = face ? '#f2ead8' : '#a3162a'; g.fillRect(x, y0, cw, ch);
      g.fillStyle = face ? '#cdbf9e' : '#e9c46a'; g.fillRect(x, y0, cw, 1); g.fillRect(x, y0 + ch - 1, cw, 1); g.fillRect(x, y0, 1, ch); g.fillRect(x + cw - 1, y0, 1, ch);
      if (spr) pix(g, im.sheet, spr, x + Math.round((cw - spr[2]) / 2), y0 + Math.round((ch - spr[3]) / 2));
    };
    card(0, true, SPR.santa[1]); card(1, false);
  }

  /* ================= panels shared by the games ================= */
  function endPanel(title, big, unit, res, note) {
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
  function boardsHTML() {
    const me = A.me();
    return '<div class="gm-lb">' + GAMES.map(g => (g.boards || [null]).map(bd => {
      const rows = bd ? ranked(g).slice().sort((p, q) => bd.val(p.v) - bd.val(q.v)) : ranked(g), rest = A.names.filter(n => !rows.some(r => r.name === n));
      return '<section><h3>' + g.name + (bd ? ', ' + bd.label : '') + '</h3><ol>' +
        rows.map((r, i) => '<li class="' + (i ? '' : 'top') + (r.name === me ? ' me' : '') + '"><span class="gm-rank">' + (i + 1) + '</span><span class="gm-n">' + esc(r.name) + '</span><b>' + (bd ? bd.fmt(r.v) : g.long(r.v)) + '</b></li>').join('') +
        rest.map(n => '<li class="none' + (n === me ? ' me' : '') + '"><span class="gm-rank"></span><span class="gm-n">' + esc(n) + '</span><em>No score</em></li>').join('') +
        '</ol></section>';
    }).join('')).join('') + santaBoard(me) + '</div>';
  }
  /* the Santa chase on the home screen keeps its own scores; they belong on this board too */
  function santaBoard(me) {
    const best = A.store.get('santaBest', {}) || {}, rows = A.names.filter(n => n === me || !(A.privacy && A.privacy.hidesScores(n))).map(n => ({ name: n, v: +best[n] || 0 })).filter(r => r.v > 0).sort((p, q) => q.v - p.v), rest = A.names.filter(n => !rows.some(r => r.name === n));
    return '<section><h3>Tap Santa</h3><ol>' +
      rows.map((r, i) => '<li class="' + (i ? '' : 'top') + (r.name === me ? ' me' : '') + '"><span class="gm-rank">' + (i + 1) + '</span><span class="gm-n">' + esc(r.name) + '</span><b>' + r.v + '<i>presents</i></b></li>').join('') +
      rest.map(n => '<li class="none' + (n === me ? ' me' : '') + '"><span class="gm-rank"></span><span class="gm-n">' + esc(n) + '</span><em>No score</em></li>').join('') +
      '</ol></section>';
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
     kinds: 0 present (+1), 1 star (+5), 2 the brown dud (costs a heart), 3 tree (wins a heart back) */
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
      '<br>A miss or the brown dud costs a heart.<br>Stars are worth 5. A tree wins a heart back.';
    /* W, H: the stage in css pixels. k: device pixels per art pixel. LW, LH: the world in art pixels. */
    let W = 0, H = 0, dpr = 1, k = 4, LW = 0, LH = 0, oy = 0, groundY = 0, santaTop = 0, mouthY = 0, lo = .1, hi = .9, left = 0, IM = null;
    let raf = 0, last = 0, alive = true, lay = null, drag = null, quiet = false;
    const S = {}, keys = { l: false, r: false }, timers = [];
    const later = (fn, ms) => { const id = setTimeout(() => { const i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1); if (alive) fn(); }, ms); timers.push(id); };
    const clearTimers = () => { timers.forEach(clearTimeout); timers.length = 0; };
    const CW = 11, DW = 7;                 /* how far from Santa's middle a present, a star or a tree still counts, and a dud */
    const HALF = [6, 4, 6, 8], WID = [10, 8, 10, 16], SLEIGH_Y = 6, DROP_Y = 20;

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
      livesEl.innerHTML = [0, 1, 2].map(i => '<span class="' + (i < S.lives ? '' : 'off') + (i === lost ? ' gm-lost' : i === gained ? ' gm-gain' : '') + '">' + A.icon('heart', 19) + '</span>').join('');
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
      boom(S.x * LW, santaTop + 13);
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
            else if (it.kind === 0 || it.kind === 2) boom(ix, groundY + 1);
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
      else if (it.kind === 2) pix(g, IM.sheet, Math.floor(S.clock * 7 + it.ph) % 2 ? SPR.flash : SPR.dud, x, y);      /* blinks brown and white */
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
  /* every face is one of the four card colors: red, green, gold or navy */
  const CARDS = { tree: '#147150', holly: '#147150', stocking: '#147150', gift: '#b3122b', candy: '#b3122b', mitten: '#b3122b',
    bell: '#9a6a0c', star: '#9a6a0c', candle: '#9a6a0c', snowman: '#1f3f7a', deer: '#1f3f7a', mug: '#1f3f7a' };
  const backHTML = () => '<span class="gm-backf">' + A.icon('snow', 24) + '</span>';
  const faceHTML = ic => '<span class="gm-face" style="--k:' + CARDS[ic] + '">' + A.icon(ic, 24) + '</span>';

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
      '<div class="gm-board"><div class="gm-grid" role="group" aria-label="Cards"></div></div></div>';
    const frame = $('.gm-mem', root), board = $('.gm-board', root), grid = $('.gm-grid', root);
    const movesEl = $('[data-moves]', root), timeEl = $('[data-time]', root), bestEl = $('[data-best]', root);
    let deck = [], els = [], first = -1, lock = false, moves = 0, found = 0, done = false, cols = 4, alive = true, lay = null;
    let running = false, since = 0, acc = 0, ticker = 0;
    const timers = [];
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

    /* pick the grid shape that gives the biggest cards for this space */
    function layout() {
      const w = board.clientWidth - 24, h = board.clientHeight - 24;
      if (w <= 0 || h <= 0) return;
      const gap = Math.min(w, h) < 360 ? 8 : 12;
      let pick = null;
      [[4, 4], [8, 2], [2, 8]].forEach(l => {
        let cw = (w - gap * (l[0] - 1)) / l[0], ch = (h - gap * (l[1] - 1)) / l[1];
        if (cw > ch * .84) cw = ch * .84;
        if (ch > cw / .7) ch = cw / .7;
        if (cw > 150) { ch *= 150 / cw; cw = 150; }
        const score = cw * ch * (l[0] === 4 ? 1.12 : 1);
        if (!pick || score > pick.score) pick = { c: l[0], cw: Math.floor(cw), ch: Math.floor(ch), score };
      });
      cols = pick.c;
      grid.style.cssText = '--cols:' + pick.c + ';--cw:' + pick.cw + 'px;--ch:' + pick.ch + 'px;--gap:' + gap + 'px';
    }
    function setLayer(html) { clearLayer(); lay = document.createElement('div'); lay.className = 'gm-layer dim'; lay.innerHTML = html; frame.appendChild(lay); }
    function clearLayer() { if (lay) { lay.remove(); lay = null; } }
    const label = (c, i) => 'Card ' + (i + 1) + (c.up || c.done ? ', ' + c.ic + (c.done ? ', matched' : '') : ', face down');

    function deal(order) {
      let picks = order;
      if (!picks) { const p = A.shuffle(Object.keys(CARDS)).slice(0, 8); picks = A.shuffle(p.concat(p)); }
      deck = picks.map(ic => ({ ic, up: false, done: false }));
      grid.classList.remove('win'); grid.classList.toggle('gm-dealing', !DEMO);
      later(() => grid.classList.remove('gm-dealing'), 800);
      grid.innerHTML = deck.map((c, i) => '<button class="gm-card" data-i="' + i + '" style="--i:' + i + '" aria-label="' + label(c, i) + '"><span class="gm-card-in">' + backHTML() + faceHTML(c.ic) + '</span></button>').join('');
      els = $$('.gm-card', grid);
    }
    function fresh() {
      clearTimers(); clearLayer(); stopClock();
      first = -1; lock = false; moves = 0; found = 0; done = false; acc = 0;
      movesEl.textContent = '0'; timeEl.textContent = '0:00'; showBest(); deal();
    }
    function mark(i) { const c = deck[i], el = els[i]; el.classList.toggle('up', c.up || c.done); el.classList.toggle('done', c.done); el.setAttribute('aria-label', label(c, i)); }
    function flip(i) {
      const c = deck[i];
      if (lock || done || !c || c.up || c.done) return;
      startClock(); c.up = true; mark(i);
      if (first < 0) { first = i; return; }
      const j = first, o = deck[j]; first = -1;
      moves++; movesEl.textContent = moves;
      if (o.ic === c.ic) {
        o.done = c.done = true; found++;
        later(() => { [i, j].forEach(k => { mark(k); els[k].classList.add('pop'); }); }, 300);
        later(() => { [i, j].forEach(k => els[k].classList.remove('pop')); }, 760);
        if (found === 8) finish();
      } else {
        /* no taps until these two are face down again */
        lock = true;
        later(() => { els[i].classList.add('no'); els[j].classList.add('no'); }, 430);
        later(() => { o.up = c.up = false; [i, j].forEach(k => { els[k].classList.remove('no'); mark(k); }); lock = false; }, 980);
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
        grid.classList.add('win');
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
    frame.addEventListener('click', onClick); frame.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(layout); ro.observe(board); }

    layout(); fresh();
    if (DEMO) {
      deal(['tree', 'gift', 'bell', 'snowman', 'star', 'tree', 'mitten', 'candy', 'deer', 'bell', 'gift', 'mitten', 'candy', 'star', 'deer', 'snowman']);
      const all = DEMO === 'over';
      deck.forEach((c, i) => { if (all || ['tree', 'gift', 'star'].indexOf(c.ic) >= 0) c.done = true; else if (i === 3 || i === 8) c.up = true; mark(i); });
      moves = all ? 12 : 7; movesEl.textContent = moves; timeEl.textContent = all ? '0:38' : '0:23';
      if (all) { done = true; resultPanel({ isBest: true, leads: true }, { moves: 12, time: 38 }); } else lock = true;
    }

    return {
      resize: layout,
      destroy() { alive = false; clearTimers(); stopClock(); if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', onVis); }
    };
  }

  /* ================= Gift Tower ================= */
  /* one present in the tower: lid, body and ribbon, flat matte color. x,y = top left.
     rc/rw = where the ribbon is and how wide (default: centered), so a present that gets trimmed
     keeps its ribbon exactly where it was */
  function drawSlab(g, x, y, w, h, v, flash, rc, rw) {
    const lid = h * .3, pad = Math.min(h * .06, w * .12), r = Math.min(h * .14, w * .3);
    if (rc == null) { rc = x + w / 2; rw = Math.min(h * .44, w * .46); }
    const b0 = Math.max(x + pad, rc - rw / 2), b1 = Math.min(x + w - pad, rc + rw / 2), l0 = Math.max(x, rc - rw / 2), l1 = Math.min(x + w, rc + rw / 2);
    const by = y + lid * .5, bhh = h - lid * .5;
    rr(g, x + pad, by, w - pad * 2, bhh, r); g.fillStyle = v.box; g.fill();
    if (b1 > b0) { g.fillStyle = v.rib; g.fillRect(b0, by, b1 - b0, y + h - by); }
    /* the lid's shadow on the box: one flat strip */
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + pad, y + lid, w - pad * 2, Math.max(2, h * .07));
    rr(g, x, y, w, lid, lid * .3); g.fillStyle = v.lid; g.fill();
    if (l1 > l0) { g.fillStyle = v.rib; g.fillRect(l0, y, l1 - l0, lid); }
    if (flash > 0) { const al = g.globalAlpha; g.globalAlpha = al * Math.min(1, flash) * .65; rr(g, x, y, w, h, r); g.fillStyle = '#fff'; g.fill(); g.globalAlpha = al; }
  }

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
      '<div class="gm-stage"><canvas></canvas></div></div>';
    const frame = $('.gm-arc', root), stage = $('.gm-stage', root), cv = $('canvas', stage), ctx = cv.getContext('2d');
    const scoreEl = $('[data-score]', root), bestEl = $('[data-best]', root);
    const tip = '<span class="gm-tip">' + (A.canHover ? 'Click or press Space to drop the present.' : 'Tap anywhere to drop the present.') + '</span>';
    const FULL = .46, HOVER = .12, GOLD = ['#f1cd66', '#fff3c4', '#ffffff'], DEBUG = A.qs.has('gmdebug');
    let W = 0, H = 0, dpr = 1, bh = 30, gh = 20, floor = 0, anchor = 0;
    let raf = 0, last = 0, alive = true, lay = null, frameMs = 16.7;
    const SP = {}, S = {}, timers = [], seen = [];   /* seen = [time, x, time, x ...]: where the sliding present was drawn on the last few frames */
    const later = (fn, ms) => { const id = setTimeout(() => { const i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1); if (alive) fn(); }, ms); timers.push(id); };
    const clearTimers = () => { timers.forEach(clearTimeout); timers.length = 0; };

    function buildText() {
      const fs = Math.round(bh * .62);
      SP.perfect = sprite(fs * 5, fs * 1.7, dpr, g => {
        g.font = '700 ' + fs + 'px "DM Sans",system-ui,-apple-system,"Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineJoin = 'round'; g.lineWidth = Math.max(2, fs * .24); g.strokeStyle = 'rgba(4,10,24,.8)'; g.strokeText('Perfect', 0, 0);
        g.fillStyle = '#f1d27c'; g.fillText('Perfect', 0, 0);
      });
    }
    function measure() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      const d = Math.min(2, window.devicePixelRatio || 1);
      if (w === W && h === H && d === dpr) return;
      W = w; H = h; dpr = d;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      bh = clamp(Math.round(H / 9.5), 22, 58);
      gh = Math.max(bh * .7, H * .075); floor = H - gh * .5; anchor = floor * .56;
      buildText();
      if (S.blocks) S.cam = Math.max(0, S.blocks.length * bh - anchor);
    }

    /* ----- state ----- */
    function launch() {
      const n = S.blocks.length, top = S.blocks[n - 1], fromLeft = top.x + top.w / 2 > .5;
      /* it swings half a present past each edge, so a clean miss is always possible */
      S.mv = { x: fromLeft ? -top.w / 2 : 1 - top.w / 2, w: top.w, dir: fromLeft ? 1 : -1, v: n % GIFTS.length, sp: Math.min(1.5, .6 + .03 * (n - 1)) };
      seen.length = 0;
    }
    function reset() {
      Object.assign(S, { mode: 'idle', clock: 0, cam: 0, streak: 0, blocks: [{ x: (1 - FULL) / 2, w: FULL, v: 0, pop: 1, flash: 0 }], pieces: [], parts: [], floats: [], mv: null });
      launch(); hud();
    }
    function hud(bump) {
      const n = S.blocks.length - 1;
      scoreEl.textContent = n; bestEl.textContent = Math.max(best, n);
      bestEl.classList.toggle('gm-gold', n > best && n > 0);
      if (bump && scoreEl.animate && !A.reduced) scoreEl.animate([{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 190, easing: 'ease-out' });
    }
    function setLayer(html, dim, cls) { clearLayer(); lay = document.createElement('div'); lay.className = 'gm-layer' + (dim ? ' dim' : '') + (cls ? ' ' + cls : ''); lay.innerHTML = html; stage.appendChild(lay); }
    function clearLayer() { if (lay) { lay.remove(); lay = null; } }
    function sparks(x, y, n, cols, speed) {
      if (S.parts.length > 60) return;
      for (let i = 0; i < n; i++) { const a = A.rand(-Math.PI, 0), v = A.rand(.4, 1) * speed; S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: A.rand(.3, .55), r: A.rand(.05, .09) * bh, col: A.pick(cols) }); }
    }
    /* ribbon of a present as [center, width], center in field widths and width in block heights */
    const ribbon = (x, w) => [x + w / 2, Math.min(.44, w * W * .46 / bh)];
    const chunk = (x, w, layer, v, side, rib) => ({ x, w, layer, v, rc: rib[0], rk: rib[1], dx: 0, dy: 0, vx: side * bh * 1.5, vy: -bh * 1.2, rot: 0, vr: side * A.rand(1.4, 2.6), life: 1.3 });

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
      if (S.mode !== 'play' || !S.mv) return;
      if (lay) clearLayer();
      const m = S.mv, mx = shownX(ev), n = S.blocks.length, top = S.blocks[n - 1], dx = mx - top.x, y = floor + S.cam - n * bh, rib = ribbon(mx, m.w);
      if (Math.abs(dx) <= Math.max(.01, top.w * .05)) {
        /* a hair off still counts as perfect: nothing is cut, and a run of three wins some width back */
        let w = top.w, x = top.x;
        S.streak++;
        if (S.streak >= 3 && w < FULL) { const grow = Math.min(.03, FULL - w); w += grow; x = clamp(x - grow / 2, 0, 1 - w); }
        S.blocks.push({ x, w, v: m.v, pop: 0, flash: 1 });
        sparks(x * W, y - bh, 5, GOLD, bh * 5); sparks((x + w) * W, y - bh, 5, GOLD, bh * 5);
        S.floats.push({ x: (x + w / 2) * W, y: y - bh * 1.8, life: .9 });
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
      } else {
        /* keep the part that sits on the present below, cut the rest off. Any overlap you can see counts */
        const l = Math.max(mx, top.x), r = Math.min(mx + m.w, top.x + top.w), side = dx > 0 ? 1 : -1;
        if ((r - l) * W < 1) { S.pieces.push(chunk(mx, m.w, n, m.v, side, rib)); S.mv = null; over(); return; }
        S.pieces.push(side > 0 ? chunk(r, mx + m.w - r, n, m.v, 1, rib) : chunk(mx, l - mx, n, m.v, -1, rib));
        S.streak = 0;
        S.blocks.push({ x: l, w: r - l, v: m.v, rc: rib[0], rk: rib[1], pop: 0, flash: 0 });
        sparks((side > 0 ? r : l) * W, y - bh * .5, 3, ['#ffffff', '#dfe9f6'], bh * 3);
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
      S.cam += (Math.max(0, S.blocks.length * bh - anchor) - S.cam) * (1 - Math.exp(-dt * 6));
      for (let n = S.blocks.length, i = Math.max(0, n - 3); i < n; i++) {
        const b = S.blocks[i];
        if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 2.6);
        if (b.pop < 1) b.pop = i === n - 1 ? Math.min(1, b.pop + dt / .2) : 1;
      }
      for (let i = S.pieces.length - 1; i >= 0; i--) { const p = S.pieces[i]; p.life -= dt; if (p.life <= 0) { S.pieces.splice(i, 1); continue; } p.vy += bh * 42 * dt; p.dx += p.vx * dt; p.dy += p.vy * dt; p.rot += p.vr * dt; }
      for (let i = S.parts.length - 1; i >= 0; i--) { const p = S.parts[i]; p.life -= dt; if (p.life <= 0) { S.parts.splice(i, 1); continue; } p.vy += bh * 20 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (let i = S.floats.length - 1; i >= 0; i--) { const f = S.floats[i]; f.life -= dt; if (f.life <= 0) { S.floats.splice(i, 1); continue; } f.y -= bh * 1.1 * dt; }
    }
    /* a present is always drawn at exactly the place the game has it: x and width are never scaled */
    function slab(g, b, x, y, w) { drawSlab(g, x, y, w, bh, GIFTS[b.v], b.flash || 0, b.rc == null ? null : x + (b.rc - b.x) * W, b.rc == null ? 0 : b.rk * bh); }
    function draw() {
      if (!W || !SP.perfect) return;
      const g = ctx, cam = S.cam, bl = S.blocks, n = bl.length;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* the photograph is the backdrop (CSS); the floor is a quiet band that slides away as the tower grows */
      if (cam < gh + 2) { g.fillStyle = 'rgba(244,239,228,.08)'; g.fillRect(0, H - gh + cam, W, gh); g.fillStyle = 'rgba(244,239,228,.3)'; g.fillRect(0, H - gh + cam, W, 1); }
      for (let i = Math.max(0, Math.floor((cam - gh) / bh) - 1); i < n; i++) {
        const b = bl[i], y = floor + cam - (i + 1) * bh;
        if (y > H) continue;
        if (b.pop < 1) {
          /* landing squash: height only, anchored on the present below */
          g.save(); g.translate(0, y + bh); g.scale(1, 1 - Math.sin(b.pop * Math.PI) * .13); slab(g, b, b.x * W, -bh, b.w * W); g.restore();
        } else slab(g, b, b.x * W, y, b.w * W);
      }
      const m = S.mv;
      if (m) drawSlab(g, m.x * W, floor + cam - (n + 1) * bh - bh * HOVER, m.w * W, bh, GIFTS[m.v], 0);
      for (let i = 0; i < S.pieces.length; i++) {
        const p = S.pieces[i], w = p.w * W;
        g.save(); g.translate((p.x + p.w / 2) * W + p.dx, floor + cam - (p.layer + .5) * bh - bh * HOVER + p.dy); g.rotate(p.rot); g.globalAlpha = Math.min(1, p.life / .35);
        slab(g, p, -w / 2, -bh / 2, w); g.restore();
      }
      for (let i = 0; i < S.parts.length; i++) { const p = S.parts[i]; g.globalAlpha = Math.min(1, p.life / .22); g.fillStyle = p.col; g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
      g.globalAlpha = 1;
      for (let i = 0; i < S.floats.length; i++) { const f = S.floats[i], k = Math.min(1, (.9 - f.life) / .12); blit(g, SP.perfect, f.x, f.y, 0, .6 + k * .4, .6 + k * .4, Math.min(1, f.life / .3)); }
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
      const k = e.key, onButton = !!(e.target.closest && e.target.closest('button,a'));
      if ((k === ' ' || k === 'Enter' || k === 'ArrowDown') && !onButton) { if (S.mode === 'play') { e.preventDefault(); drop(e); } }
      else if (k === 'p' || k === 'P' || k === 'Escape') { if (S.mode === 'pause') resume(); else pause(); }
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
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (alive && W) buildText(); });

    /* ----- still frames for screenshots ----- */
    function still(kind) {
      const xs = [.27, .3, .27, .27, .24, .25, .25, .29, .29], ws = [.46, .43, .4, .4, .37, .36, .36, .32, .32];
      S.blocks = xs.map((x, i) => ({ x, w: ws[i], v: i % GIFTS.length, pop: 1, flash: i === 8 ? .5 : 0 }));
      S.cam = Math.max(0, S.blocks.length * bh - anchor);
      S.mv = { x: .52, w: .32, dir: -1, v: 9 % GIFTS.length, sp: 0 };
      S.pieces = [{ x: .61, w: .04, layer: 7, v: 1, dx: bh * .5, dy: bh * 1.3, vx: 0, vy: 0, rot: .5, vr: 0, life: 1 }];
      S.floats = [{ x: .45 * W, y: floor + S.cam - 9 * bh - bh * 1.9, life: .7 }];
      hud();
      if (kind === 'over') { S.mv = null; S.floats = []; S.mode = 'over'; draw(); setLayer(endPanel('Game over', 8, 'presents high', { isBest: false, leads: false }, 'Your best is ' + best + '.'), true); return; }
      if (kind === 'pause') { S.mode = 'play'; pause(); return; }
      draw();
    }

    measure(); reset();
    if (DEBUG) { window.__gmStack = S; S.test = { seen, geo: () => ({ W, H, bh, floor, dpr, hover: HOVER, frameMs }) }; }
    if (DEMO === 'play' || DEMO === 'over' || DEMO === 'pause') still(DEMO);
    else if (DEMO) { draw(); setLayer(tip, false, 'gm-up'); }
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
    { id: 'catch', name: 'Present Catch', icon: 'gift', how: 'Catch the presents. Dodge the brown dud.',
      valid: v => typeof v === 'number' && isFinite(v) && v > 0, better: (a, b) => a > b,
      short: v => String(v), tile: v => String(v), long: v => String(v), mount: mountCatch },
    { id: 'memory', name: 'Memory Match', icon: 'gmcards', how: 'Flip cards and find all eight pairs.',
      valid: v => !!v && typeof v === 'object' && v.moves > 0 && v.time > 0, better: (a, b) => a.moves < b.moves || (a.moves === b.moves && a.time < b.time),
      short: v => v.moves + ' moves, ' + clock(v.time), tile: v => v.moves + '<i>moves</i>' + clock(v.time), long: v => v.moves + ' moves<i>' + clock(v.time) + '</i>', mount: mountMemory,
      boards: [{ key: 'moves', label: 'fewest moves', won: 'Fewest moves yet', val: v => v.moves, fmt: v => v.moves + '<i>moves</i>' },
        { key: 'time', label: 'fastest time', won: 'Fastest time yet', val: v => v.time, fmt: v => clock(v.time) }] },
    { id: 'stack', name: 'Gift Tower', icon: 'gmstack', how: 'Drop each present. Stack them high.',
      valid: v => typeof v === 'number' && isFinite(v) && v > 0, better: (a, b) => a > b,
      short: v => String(v), tile: v => String(v), long: v => v + ' high', mount: mountStack }
  ];

  /* ================= page ================= */
  let active = null;
  function teardown() {
    if (sheet) { const s = sheet; sheet = null; s.close(); }
    if (active) { const a = active; active = null; try { a.destroy(); } catch (e) { console.error(e); } }
  }
  A.pages.games = {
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
  if (A.on) A.on('sync', keys => { if (keys && (keys.indexOf('games') >= 0 || keys.indexOf('santaBest') >= 0) && active && active.hub && A.currentPage() === 'games' && !A.ui.sheetOpen()) A.refresh(); });
})();
