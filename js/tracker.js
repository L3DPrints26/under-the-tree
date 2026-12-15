/* Under the Tree — the Santa tracker, for Christmas Eve.
   The idea is simple and the math is real: Santa shows up at about 11 at night, when everyone should
   be asleep. So right now he is wherever in the world it is 11 pm on December 24. He starts at the
   first place that reaches 11 pm (Kiritimati, in the Pacific) and follows the night west for 26 hours.
   Nothing here is sent anywhere. The device only remembers which pop-ups it already showed and the hour a grown-up chose.
   On Christmas Eve it is hard to miss: a big banner on the home page, a pop-up the first time the app is opened that day,
   and a gentle one a few hours before he reaches your city. What it says about "your city" is worked out from your clock.
   A grown-up can move the hour he reaches this device's city (8 pm to 3 am, default 11 pm); the whole night shifts with it.
   Free and paid: on Christmas Eve everybody gets a very plain view (words and a thin bar). The Santa tracker pass (js/pass.js) adds the 3D globe,
   the practice flight and tracking on any day. */
(function () {
  'use strict';
  const A = window.App, $ = A.$, esc = A.esc;

  /* a place in each time zone and its December clock offset from UTC, east to west.
     The watch app copies this list (scripts/gen-data.js), so keep it a plain list. */
  const STOPS = [
    ['Kiritimati', 14], ['Auckland', 13], ['Fiji', 12], ['Sydney', 11], ['Guam', 10], ['Tokyo', 9], ['Beijing', 8], ['Bangkok', 7],
    ['Dhaka', 6], ['Delhi', 5.5], ['Karachi', 5], ['Dubai', 4], ['Riyadh', 3], ['Cairo', 2], ['Rome', 1], ['London', 0],
    ['the Azores', -1], ['Fernando de Noronha', -2], ['Rio de Janeiro', -3], ['Caracas', -4], ['New York', -5], ['Chicago', -6], ['Denver', -7], ['Los Angeles', -8],
    ['Anchorage', -9], ['Honolulu', -10], ['Pago Pago', -11], ['Baker Island', -12]
  ];
  /* One stop in every whole hour of the clock (and Delhi at half past), so he reaches a new place each hour. The cities are picked so the
     flight is smooth: each hour he covers roughly the same distance, and the path does not zigzag. The exact places are in js/globe.js. */
  const LAUNCH = 150 * 6e4, HOME = 150 * 6e4;     /* he leaves the North Pole this long before the first stop, and needs this long to get home after the last */
  /* the hour (local time, on the 24th) when he reaches a place: 23 = 11 pm. A grown-up can change it, 20 (8 pm) to 27 (3 am the next morning),
     in half hours, kept on this device only. With nothing saved it is 11 pm, as always. */
  const ARR_KEY = 'tkArr';
  let ARRIVES = 23;
  const readArr = () => { try { const v = A.store.raw.get(ARR_KEY, 23); return typeof v === 'number' && v >= 20 && v <= 27 ? Math.round(v * 2) / 2 : 23; } catch (e) { return 23; } };
  ARRIVES = readArr();
  const hourText = h => { const m = Math.round(h * 60) % 1440, hh = Math.floor(m / 60), mm = m % 60; return (hh % 12 || 12) + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (hh >= 12 ? 'pm' : 'am'); };

  A.css(`
    .tk-chip{display:flex;width:fit-content;align-items:center;gap:8px;min-height:40px;margin:10px auto 0;padding:0 16px;border-radius:999px;background:linear-gradient(#e8404f,#a3162a);color:#fff;font-weight:700;font-size:14.5px;box-shadow:0 6px 16px rgba(0,0,0,.35)}
    @media (orientation:landscape) and (min-width:560px){.tk-chip,.rv-chip{margin:0}}
    .tk-sky{position:relative;height:150px;border-radius:18px;overflow:hidden;background:radial-gradient(120% 90% at 50% 120%,#1d3f7a 0,#0b1730 60%,#060d1f 100%);border:1px solid var(--line)}
    .tk-sky i{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;opacity:.7}
    .tk-earth{position:absolute;left:-10%;right:-10%;bottom:-150px;height:210px;border-radius:50%;background:radial-gradient(60% 60% at 50% 0,#2f7a55,#14573a 55%,#0a3a25);box-shadow:0 0 40px rgba(95,227,161,.25)}
    .tk-track{position:absolute;left:6%;right:6%;bottom:44px;height:0;border-top:2px dashed rgba(245,208,122,.55)}
    .tk-sled{position:absolute;bottom:42px;width:120px;height:32px;margin-left:-60px;transition:left 1s linear;filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}
    .tk-sled svg{width:100%;height:100%;display:block;overflow:visible}
    .tk-ends{position:absolute;left:6%;right:6%;bottom:14px;display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;color:var(--muted)}
    .tk-where{margin-top:14px;text-align:center}
    .tk-where small{display:block;font-size:13px;font-weight:700;color:var(--gold)}
    .tk-where b{display:block;font-family:var(--display);font-weight:600;font-size:clamp(19px,5.5vw,24px);line-height:1.15;color:#fff}
    .tk-where span{display:block;margin-top:2px;font-size:14px;color:var(--muted)}
    .tk-hero{margin-bottom:14px;padding:18px 14px 16px;border-radius:20px;text-align:center;color:#fff;background:linear-gradient(180deg,#e8404f,#a3162a);border:1.5px solid rgba(255,214,140,.7);box-shadow:0 8px 22px rgba(0,0,0,.35)}
    .tk-hero svg{color:var(--gold);margin-bottom:4px}
    .tk-hero b{display:block;font-family:var(--display);font-weight:600;font-size:clamp(26px,8vw,36px);line-height:1.1}
    .tk-hero small{display:block;margin-top:6px;font-size:15px;color:#ffe9ec}
        @keyframes tk-hot{0%,100%{box-shadow:0 8px 22px rgba(0,0,0,.35),0 0 0 0 rgba(255,214,140,.55)}50%{box-shadow:0 8px 22px rgba(0,0,0,.35),0 0 0 14px rgba(255,214,140,0)}}
    .tk-chip{position:relative}
    .tk-chip em{display:inline-flex;margin-left:-2px;opacity:.85}
    .tk-play{margin-top:14px;display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;color:var(--gold);border-color:rgba(245,208,122,.5);background:rgba(245,208,122,.1)}
    .tk-play.on{color:#fff;background:rgba(245,208,122,.22)}
    .tk-card{margin-top:14px;padding:16px 14px 14px;border-radius:20px;background:var(--surface2);border:1px solid var(--line2);text-align:center}
    .tk-card h3{margin:0 0 6px;font-family:var(--display);font-weight:600;font-size:clamp(22px,6.5vw,27px);line-height:1.15;color:#fff}
    .tk-card p{margin:0 auto 12px;max-width:34ch;font-size:14.5px;line-height:1.45;color:#dfe7f3}
    .tk-card .btn+.btn{margin-top:8px}
    .tk-card .sf-foot{margin:12px 0 0}
    .tk-card .tk-web{margin-bottom:12px;font-weight:700;color:var(--gold)}
    .tk-busy .btn{opacity:.55;pointer-events:none}
    .tk-banner{position:relative;display:flex;align-items:center;gap:12px;width:100%;max-width:440px;min-height:68px;margin:12px auto 0;padding:10px 16px 10px 14px;border-radius:20px;text-align:left;color:#fff;background:linear-gradient(180deg,#ee4a5a,#a3162a);border:2px solid rgba(255,214,140,.85);box-shadow:0 8px 22px rgba(0,0,0,.45);animation:tk-hot 1.8s ease-in-out infinite}
    .tk-banner svg{flex:none;color:var(--gold)}
    .tk-banner span{flex:1;min-width:0}
    .tk-banner b{display:block;font-family:var(--display);font-weight:600;font-size:clamp(18px,5.4vw,22px);line-height:1.1}
    .tk-banner small{display:block;margin-top:2px;font-size:13.5px;font-weight:600;color:#ffe9ec;line-height:1.25}
    .tk-banner i{flex:none;font-style:normal;font-weight:800;font-size:13.5px;color:var(--gold-ink);background:var(--gold);border-radius:999px;padding:7px 13px}
    /* the live 3D view takes the whole screen (the sheet's title bar is hidden; the globe brings its own buttons) */
    .sheet.tkg{max-width:none;width:100%;height:100%;max-height:none;border:0;border-radius:0;padding:0;background:#02050f;overflow:hidden}
    .sheet.tkg .sheet-head{display:none}
    .sheet.tkg .sheet-body{padding:0;overflow:hidden;flex:1 1 auto;min-height:0;position:relative}
    @media (min-width:700px) and (min-height:520px){.sheet.tkg{border-radius:0;transform:none!important}}
    .tk-ld{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;text-align:center;background:radial-gradient(120% 90% at 50% 112%,#1b4180 0,#0a1530 55%,#02050f 100%);transition:opacity .6s}
    .tk-ld.out{opacity:0;pointer-events:none}
    .tk-ld-x{position:absolute;left:calc(env(safe-area-inset-left) + 12px);top:calc(env(safe-area-inset-top) + 10px);width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:rgba(5,11,26,.78);border:1px solid rgba(255,255,255,.22);color:#fff}
    .tk-ld-orb{position:relative;width:76px;height:76px;margin-bottom:6px;border-radius:50%;border:2px solid #ffd98a;background:radial-gradient(circle at 34% 28%,#ff8793,#d6283f 48%,#650b1a);box-shadow:0 0 38px rgba(255,200,110,.45),inset 0 -8px 14px rgba(0,0,0,.35);animation:tk-bob 2.4s ease-in-out infinite}
    .tk-ld-orb::before{content:"";position:absolute;left:50%;top:-11px;width:20px;height:12px;margin-left:-10px;border-radius:3px 3px 0 0;background:linear-gradient(90deg,#a87822,#ffe9a6 45%,#a87822)}
    @keyframes tk-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
    .ga-p{margin:0 0 14px;font-size:15px;line-height:1.45;color:#dfe7f3;text-align:center}
    .ga-p.small{font-size:13px;color:var(--muted)}
    .ga-hold{position:relative;display:block;width:100%;min-height:56px;border-radius:16px;overflow:hidden;background:var(--surface2);border:1.5px solid rgba(233,196,106,.6);color:#fff;font-weight:800;font-size:16px;touch-action:none;-webkit-user-select:none;user-select:none}
    .ga-hold i{position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(233,196,106,.45)}
    .ga-hold.hold i{width:100%;transition:width 3s linear}
    .ga-hold span{position:relative}
    .ga-step{display:flex;align-items:center;justify-content:center;gap:18px;margin:4px 0 16px}
    .ga-step b{min-width:150px;text-align:center;font-family:var(--display);font-weight:600;font-size:34px;color:#fff}
    .ga-step .btn{width:54px;height:54px;padding:0;display:grid;place-items:center;border-radius:50%}
    .ga .btn+.btn{margin-top:8px}
    .tk-ga{display:flex;align-items:center;justify-content:center;gap:6px;margin:14px auto 0;padding:8px 12px;border-radius:999px;font-size:12.5px;font-weight:700;color:var(--muted);opacity:.8}
    .tk-ld b{font-family:var(--display);font-weight:600;font-size:clamp(20px,5.5vw,26px);color:#fff}
    .tk-ld span{font-size:13.5px;color:var(--muted)}
    .tk-ld-bar{width:min(240px,64vw);height:5px;border-radius:5px;background:rgba(255,255,255,.16);overflow:hidden}
    .tk-ld-bar i{display:block;height:100%;width:6%;border-radius:5px;background:linear-gradient(90deg,#c99a2e,#ffe9a6);transition:width .35s}
    /* the free Christmas Eve view: words and one thin flat bar, nothing else */
    .tk-bare{padding:10px 0 2px;text-align:center}
    .tk-bare-big{font-family:var(--display);font-weight:600;font-size:clamp(30px,10vw,42px);line-height:1.12;color:#fff}
    .tk-bare-city{margin-top:10px;font-family:var(--display);font-weight:600;font-size:clamp(19px,5.6vw,24px);line-height:1.2;color:var(--gold)}
    .tk-bare-next{margin:6px 0 0;font-size:15px;line-height:1.4;color:var(--muted)}
    .tk-bare-bar{height:4px;margin:20px 0 22px;background:rgba(255,255,255,.18);overflow:hidden}
    .tk-bare-bar i{display:block;height:100%;width:0;background:var(--gold)}
    .tk-bare .sf-foot{margin:12px auto 0;max-width:36ch}
    html.eightbit .tk-bare-big{font-family:var(--pf);font-weight:400;font-size:24px;line-height:1.3}
    html.eightbit .tk-bare-city{font-family:var(--pf);font-weight:400;font-size:16px;line-height:1.4;text-transform:uppercase}
    html.eightbit .tk-bare-bar{height:8px;background:rgba(255,255,255,.14);box-shadow:0 0 0 2px #000}
    @media (min-width:420px){html.eightbit .tk-bare-big{font-size:32px}}
    .tk-note{margin:0 0 12px;padding:9px 12px;border-radius:12px;background:rgba(233,196,106,.12);border:1px solid rgba(233,196,106,.35);font-size:13px;line-height:1.35;text-align:center;color:#ffe9b0}
  `);

  /* the moment (as a real Date) Santa reaches a stop this season */
  const eveYear = () => { const n = A.now(); return n.getMonth() === 0 ? n.getFullYear() - 1 : n.getFullYear(); };
  const arrival = off => new Date(Date.UTC(eveYear(), 11, 24, 0, 0, 0) + (ARRIVES - off) * 36e5);
  const span = ms => { const m = Math.max(0, Math.round(ms / 6e4)), h = Math.floor(m / 60), d = Math.floor(h / 24); return d >= 2 ? d + ' days' : h ? h + ' hr ' + (m % 60) + ' min' : m + ' min'; };

  /* where he is right now (or at a made-up moment, for the practice flight) */
  /* this device's clock offset on Christmas Eve itself. (Not "right now": in July a city on summer time is an hour off from December,
     and a practice flight in the summer would reach it an hour early.) */
  const eveOffset = () => -new Date(eveYear(), 11, 24, 12).getTimezoneOffset() / 60;

  function state(at) {
    const now = at || A.now(), first = arrival(STOPS[0][1]), last = arrival(STOPS[STOPS.length - 1][1]), leaves = new Date(first.getTime() - LAUNCH);
    const hOff = eveOffset(), home = arrival(hOff), out = { home: home, now: now, total: STOPS.length };
    /* how close he is to your city, in calm words. There is no "he is here right now": the moment he reaches your city it says
       he has been through, because he only stops while everyone is asleep. Never an exact count down to your own city. */
    const hrs = (home - now) / 36e5;
    let lvl = 7, big = 'Santa has been through your city', small = 'He is quick. He only stops while everyone is asleep.', chip = 'been through your city';
    if (now < leaves) { lvl = 0; big = 'Santa is at the North Pole'; small = 'He leaves soon.'; chip = ''; }
    else if (hrs > 6) { lvl = 1; big = 'Santa is on his way'; small = 'He is still far from your city.'; chip = 'about ' + Math.round(hrs) + ' hours'; }
    else if (hrs > 3) { lvl = 2; big = 'Santa is getting closer to your city'; small = ''; chip = 'about ' + Math.round(hrs) + ' hours'; }
    else if (hrs > 1) { lvl = 3; big = 'Santa is almost to your city'; small = 'Time to get ready for bed.'; chip = 'almost to your city'; }
    else if (hrs > 0) { lvl = 4; big = 'Santa is very close to your city'; small = 'Time for bed.'; chip = 'very close, time for bed'; }
    out.lvl = lvl; out.homeText = big; out.homeSub = small; out.homeChip = chip;
    const coarse = ms => { const h = ms / 36e5; return h >= 1.5 ? 'about ' + Math.round(h) + ' hours' : h >= 0.75 ? 'about an hour' : 'less than an hour'; };
    if (now < leaves) return Object.assign(out, { phase: 'before', title: 'At the North Pole', sub: 'He leaves in ' + span(leaves - now) + '.', done: 0, at: 0 });
    /* up in the air, on the way to the very first stop */
    if (now < first) return Object.assign(out, { phase: 'before', title: 'Leaving the North Pole', sub: 'First stop: ' + STOPS[0][0] + ', in ' + (STOPS[0][1] === hOff ? coarse(first - now) : span(first - now)), done: 0, at: 0 });
    if (now >= new Date(last.getTime() + HOME)) return Object.assign(out, { phase: 'after', title: 'Back at the North Pole', sub: 'Every stop is done. See you next year.', done: STOPS.length, at: 1 });
    /* the last stop is done and he is flying home */
    if (now >= last) return Object.assign(out, { phase: 'flying', title: 'Heading home', sub: 'Every stop is done.', done: STOPS.length, at: 1 });
    let i = 0; while (i + 1 < STOPS.length && now >= arrival(STOPS[i + 1][1])) i++;
    const next = STOPS[i + 1];
    out.phase = 'flying'; out.done = i + 1;
    out.title = STOPS[i][1] === hOff && next ? 'On the way to ' + next[0] : 'Over ' + STOPS[i][0];            /* never "over" your own city */
    out.sub = next ? 'Next stop: ' + next[0] + ', in ' + (next[1] === hOff ? coarse(arrival(next[1]) - now) : span(arrival(next[1]) - now)) : 'The last stop of the night.';
    out.at = Math.min(1, (now - first) / (last - first));
    return out;
  }

  /* shown all day on the 24th and through Christmas morning */
  function live() {
    const n = A.now(), y = eveYear();
    return n >= new Date(y, 11, 24) && n < new Date(y, 11, 25, 12);
  }

  /* Christmas Eve is free for everyone, but only as the plain view (bare() below). Everything else (the 3D globe, the practice flight,
     any other day) needs the pass (see pass.js), or a group that is included. open() says whether there is anything to see without buying. */
  const FREE_EVE = true;
  const open = () => (FREE_EVE && live()) || !!(A.pass && A.pass.has());

  /* ---- the 3D globe ----
     three.js, the Earth pictures and js/globe.js are only fetched when somebody opens the tracker, so the app starts as fast as before.
     They all live inside this app (assets/globe/), so it works offline in the iPhone app. If anything goes wrong (no WebGL, a slow or
     failed load, the phone asks for less motion) the flat sky below is used instead and says so in one line. */
  const VQ = (document.currentScript && (document.currentScript.src.match(/\?v=\d+/) || [''])[0]) || '';
  const GBASE = 'assets/globe/', LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  /* Everything that can go wrong with the globe has a short code (shown on the simple view, so the owner can read it to us):
     script (a file would not load), texture (an Earth picture), model (the sleigh), webgl (this device cannot draw 3D), shader (a drawing
     program was refused), render (the first frame failed), context (the phone took the 3D drawing away), timeout (too slow), version
     (the two files do not match), setup (anything else). Slow is treated differently from broken: a file that fails is asked for once
     more, a file that is only slow is waited for up to a limit. */
  const bad = (code, msg) => { const e = new Error(msg || code); e.code = code; return e; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const addQ = (u, k) => u + (u.indexOf('?') < 0 ? '?' : '&') + 'r=' + k;           /* a different address, so the retry is not answered from a bad cached copy */
  function addScript(src, ms) {
    const once = url => new Promise((ok, no) => {
      const sc = document.createElement('script'); let t = 0, done = false;
      const end = (f, v) => { if (done) return; done = true; clearTimeout(t); f(v); };
      t = setTimeout(() => end(no, bad('timeout', 'script timed out: ' + src)), ms || 20000);
      sc.onload = () => end(ok); sc.onerror = () => { sc.remove(); end(no, bad('script', 'script failed: ' + src)); };
      sc.src = url; document.head.appendChild(sc);
    });
    return once(src).catch(e => e.code === 'timeout' ? Promise.reject(e) : wait(700).then(() => once(addQ(src, 1))));
  }
  let gload = null, glOK = null;
  function loadGlobe() {
    if (!gload) {
      gload = (window.THREE ? Promise.resolve() : addScript(GBASE + 'three.min.js' + VQ, 25000).then(() => { if (!window.THREE) throw bad('script', 'three missing'); }))
        .then(() => A.globe ? 0 : addScript('js/globe.js' + VQ, 20000)).then(() => { if (!A.globe) throw bad('script', 'globe missing'); return A.globe; });
      gload.catch(() => { gload = null; });
    }
    return gload;
  }
  /* can this device draw 3D at all? (asked once, with a throw-away canvas) */
  function canGL() {
    if (glOK === null) {
      try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); glOK = !!g; if (g) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } } catch (e) { glOK = false; }
    }
    return glOK;
  }

  /* the big banner on the home page, all of Christmas Eve; the rest of the year a small button */
  function chipHTML() {
    if (!live()) return '<button class="tk-chip" id="tkChip" type="button">' + A.icon('sleigh', 22) + '<span>Track Santa</span>' + (open() ? '' : '<em class="tk-lock">' + A.icon('lock', 14) + '</em>') + '</button>';
    const s = state();
    return '<button class="tk-banner" id="tkChip">' + A.icon('sleigh', 34) + '<span><b>' + (s.lvl >= 7 ? 'Santa tracker' : 'Track Santa live') + '</b><small>' + esc(s.homeText) + '</small></span><i>' + (s.lvl >= 7 ? 'Look' : 'Track') + '</i></button>';
  }
  function wire(root) {
    const b = $('#tkChip', root); if (!b) return;
    b.onclick = sheet;
    /* the lock on the small button goes away once we know the pass is theirs */
    if (A.pass && !live()) A.pass.ready().then(() => { const l = $('.tk-lock', b); if (l && open()) l.remove(); });
  }

  /* keep the banner's words current while the app is open, and pop the tracker up the first time today and once more a few hours before he reaches your city */
  const seen = () => A.store.raw.get('tkSeen', {}) || {};
  function nudge() {
    if (!live() || !A.me || !A.me()) return;
    const s = state(), b = document.querySelector('#tkChip');
    if (b) { const sm = b.querySelector('small'); if (sm && sm.textContent !== s.homeText) sm.textContent = s.homeText; }
    const y = String(eveYear()), k = seen(), mark = s.lvl >= 3 ? 3 : 1;
    if (k.y === y && (k.lvl || 0) >= mark) return;
    if (!calm()) return;   /* not now: the flag below is only written once it really shows, so it comes back next time */
    A.store.raw.set('tkSeen', { y: y, lvl: mark });
    sheet();
  }
  /* only pop up over a quiet screen: nothing open, no tour, no game being played, nobody typing, no ornament studio, Santa shield or coach on top */
  function calm() {
    if (A.ui.sheetOpen() || (A.tour && A.tour.running && A.tour.running())) return false;
    const p = A.parse ? A.parse() : {};
    if (p.name === 'games' && p.args && p.args.length) return false;
    if (p.name === 'santa') return false;
    if (document.querySelector('#ornEd, #coach, #santaShield.on')) return false;
    const f = document.activeElement; if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) return false;
    if (A.whatsnew && A.whatsnew.pending && A.whatsnew.pending() && p.name === 'home' && performance.now() < 120000) return false;   /* What's new goes first (but never blocks this for long) */
    if (A.heard && A.heard.due && A.heard.due()) return false;
    const ago = t => t && Date.now() - t < 5 * 6e4, r = A.store.raw;
    if (ago(r.get('wnShown', 0)) || ago((r.get('heardAsk', null) || {}).shownAt) || ago((r.get('rate', null) || {}).at)) return false;
    return true;
  }
  setInterval(nudge, 20000); setTimeout(nudge, 6000);

  /* the grown-up setting: when Santa reaches this device's city. Behind a three-second hold so little hands do not change it. */
  function timeSheet(opts) {
    opts = opts || {};
    A.ui.sheet({
      title: 'When Santa reaches your city',
      html: '<div class="ga"><div id="gaGate"><p class="ga-p">This changes when Santa reaches your city on the tracker. To open it, hold the button for 3 seconds.</p>' +
        '<button class="ga-hold" id="gaHold" type="button"><i></i><span>Hold for 3 seconds</span></button></div>' +
        '<div id="gaMain" hidden><p class="ga-p">Santa reaches your city at</p>' +
        '<div class="ga-step"><button class="btn" id="gaMinus" type="button" aria-label="Earlier">' + A.icon('back', 22) + '</button><b id="gaTime"></b><button class="btn" id="gaPlus" type="button" aria-label="Later">' + A.icon('next', 22) + '</button></div>' +
        '<p class="ga-p small" data-keep>Pick any half hour from 8:00 pm to 3:00 am. The whole night moves with it, so every stop on the map shifts by the same amount. It is kept on this device only.</p>' +
        '<button class="btn ghost block" id="gaReset" type="button">Back to 11:00 pm</button><button class="btn primary block" id="gaDone" type="button">Done</button></div></div>',
      onMount(el, close) {
        const hold = $('#gaHold', el), draw = () => { $('#gaTime', el).textContent = hourText(ARRIVES); };
        let t = 0;
        const open = () => { $('#gaGate', el).hidden = true; $('#gaMain', el).hidden = false; draw(); };
        const down = e => { e.preventDefault(); hold.classList.add('hold'); hold.querySelector('span').textContent = 'Keep holding'; clearTimeout(t); t = setTimeout(open, 3000); };
        const up = () => { if (!hold.classList.contains('hold')) return; clearTimeout(t); hold.classList.remove('hold'); hold.querySelector('span').textContent = 'Hold for 3 seconds'; };
        hold.addEventListener('pointerdown', down);
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => hold.addEventListener(k, up));
        hold.addEventListener('contextmenu', e => e.preventDefault());
        const save = v => { ARRIVES = Math.max(20, Math.min(27, Math.round(v * 2) / 2)); A.store.raw.set(ARR_KEY, ARRIVES); draw(); nudge(); };
        $('#gaMinus', el).onclick = () => save(ARRIVES - 0.5);
        $('#gaPlus', el).onclick = () => save(ARRIVES + 0.5);
        $('#gaReset', el).onclick = () => save(23);
        $('#gaDone', el).onclick = () => close();
      },
      onClose() { try { if (A.remind && A.remind.on && A.remind.on()) A.remind.schedule(); } catch (e) {} if (opts.back) setTimeout(sheet, 350); }
    });
  }

  /* the sky: stars, the earth, the dashed route and the sleigh. The practice flight and the live view both use it. */
  function skyHTML() {
    let stars = '';
    for (let i = 0; i < 26; i++) stars += '<i style="left:' + ((i * 37) % 100) + '%;top:' + ((i * 53) % 62) + '%;opacity:' + (.35 + (i % 5) * .13).toFixed(2) + '"></i>';
    const art = ($('#santa') || {}).innerHTML || '';
    return '<div class="tk-sky">' + stars + '<div class="tk-earth"></div><div class="tk-track"></div><div class="tk-sled" id="tkSled">' + art + '</div><div class="tk-ends"><span>' + esc(STOPS[0][0]) + '</span><span>' + esc(STOPS[STOPS.length - 1][0]) + '</span></div></div>';
  }

  /* Who sees what.  With the pass (bought in the app, or a group that is included): the 3D globe, the practice flight and tracking on
     any day.  Without it: on Christmas Eve only a very plain view (words and one thin bar, bare()), and every other day just the offer (locked()). */
  const owned = () => !!(A.pass && A.pass.has());
  const kindNow = () => owned() ? 'full' : live() ? 'bare' : 'locked';
  /* the sentence under the simple view when the globe cannot be shown, with the reason code the owner can read to us */
  const failNote = (code, what) => 'The 3D globe ' + (what || 'could not load') + ' (code: ' + code + '), so this is the simple view.';
  const LIMIT = 50000;          /* the most time the globe gets to get ready (scripts and pictures) before the simple view takes over */

  function sheet() {
    let timer = 0, sim = 0, dead = false, mode = '', glc = null, tLim = 0, tSlow = 0, gave = false;
    A.ui.sheet({
      title: 'Santa tracker',
      html: '<div id="tkBody"></div>',
      onMount(el, close) {
        const body = $('#tkBody', el);
        const show = () => { if (dead) return; clearInterval(timer); sim = 0; drop(); const k = kindNow(); k === 'full' ? full() : k === 'bare' ? bare() : locked(); };
        const drop = () => { clearTimeout(tLim); clearTimeout(tSlow); if (glc) { try { glc.destroy(); } catch (e) { console.error(e); } glc = null; } };

        /* the tracker itself, with the pass: a live 3D globe if this device can; if not, the flat sky. */
        function full() {
          mode = 'full'; gave = false;
          const why = A.reduced ? 'Your device asks for less motion, so this is the simple view.' : !canGL() ? failNote('webgl', 'does not work on this device') : (LOCAL && A.qs.has('debug') && A.qs.get('gl') === 'off') ? 'The 3D globe is switched off, so this is the simple view.' : '';
          if (why) return plain(why);
          el.classList.add('tkg');
          body.innerHTML = '<div class="tk-ld" id="tkLd"><button class="tk-ld-x" data-close type="button" aria-label="Close">' + A.icon('x', 22) + '</button>' +
            '<div class="tk-ld-orb"></div><b>Getting the globe ready</b><div class="tk-ld-bar"><i id="tkLdBar"></i></div><span>Earth images: NASA</span></div>';
          const bar = $('#tkLdBar', el), ld = $('#tkLd', el);
          /* the globe could not be shown (or stopped): the simple view, with the reason */
          const giveUp = (code, what) => { if (gave || dead) return; gave = true; drop(); plain(failNote(code, what)); };
          const ctx = {
            stops: STOPS, arrival, state, span, launch: LAUNCH, home: HOME, eve: live(), model: 'santa.glb', base: GBASE, v: VQ, script: addScript,
            close, grownup: () => { close(); setTimeout(() => timeSheet({ back: true }), 380); }, progress: f => { if (bar) bar.style.width = Math.round(10 + f * 90) + '%'; },
            fail: code => giveUp(code || 'stopped', 'stopped')
          };
          if (bar) setTimeout(() => { bar.style.width = '12%'; }, 30);
          tLim = setTimeout(() => giveUp('timeout'), LIMIT);
          tSlow = setTimeout(() => { const sp = $('#tkLd span', el); if (sp) sp.textContent = 'Still working. A slow connection can take a little longer.'; }, 9000);
          loadGlobe().then(() => { if (bar) bar.style.width = '30%'; return A.globe.mount(body, ctx); }).then(c => {
            clearTimeout(tLim); clearTimeout(tSlow);
            if (dead || gave || mode !== 'full') { c.destroy(); return; }
            glc = c; setTimeout(() => { if (ld) { ld.classList.add('out'); setTimeout(() => ld.remove(), 700); } }, 500);
          }, err => { console.warn('globe:', err && err.code, err && err.message); giveUp((err && err.code) || 'setup'); });
        }

        /* the flat sky: the practice flight is a 45 second run along a line (for pass owners whose device cannot show the globe) */
        function plain(note) {
          mode = 'full'; const eve = live(); el.classList.remove('tkg');
          body.innerHTML = (note ? '<p class="tk-note">' + esc(note) + '</p>' : '') + '<div class="tk-hero" id="tkHero">' + A.icon('home', 28) + '<b id="tkHome"></b><small id="tkHomeSub"></small></div>' + skyHTML() +
            '<div class="tk-where"><small id="tkCount"></small><b id="tkTitle"></b><span id="tkSub"></span></div>' +
            (eve ? '' : '<button class="btn block tk-play" id="tkPlay" type="button">' + A.icon('sleigh', 18) + '<span>Watch a practice flight</span></button>') +
            '<p class="sf-foot" data-keep>' + (eve ? 'He visits while everyone is asleep, so the tracker follows bedtime around the world.' :
              'Santa flies on December 24, and the tracker follows bedtime around the world. The practice flight shows how his night goes.') +
              (A.pass && A.pass.how() === 'included' ? ' The tracker is unlocked for your group.' : '') + '</p>';
          const draw = () => {
            let at = null;
            if (sim) {
              const first = arrival(STOPS[0][1]).getTime(), last = arrival(STOPS[STOPS.length - 1][1]).getTime(), p = Math.min(1, (Date.now() - sim) / 45000);
              at = new Date(first - LAUNCH - 3e5 + p * (last - first + LAUNCH + HOME + 6e5));
              if (p >= 1) { sim = 0; setBtn(); }
            }
            const s = state(at), pre = sim ? 'Practice flight. ' : '';
            $('#tkSled', el).style.left = (6 + s.at * 88) + '%';
            $('#tkCount', el).textContent = pre + (s.phase === 'flying' ? 'Stop ' + s.done + ' of ' + s.total : s.phase === 'before' ? 'Not yet' : 'All ' + s.total + ' stops done');
            $('#tkTitle', el).textContent = s.title;
            $('#tkSub', el).textContent = s.sub;
            $('#tkHome', el).textContent = s.homeText;
            $('#tkHomeSub', el).textContent = s.homeSub;
          };
          const setBtn = () => { const p = $('#tkPlay', el); if (p) { p.querySelector('span').textContent = sim ? 'Stop the practice flight' : 'Watch a practice flight'; p.classList.toggle('on', !!sim); } clearInterval(timer); timer = setInterval(draw, sim ? 700 : 15000); };
          const p = $('#tkPlay', el);
          if (p) p.onclick = () => { sim = sim ? 0 : Date.now(); setBtn(); draw(); };
          draw(); setBtn();
        }

        /* Christmas Eve without the pass: the barest view there is. No picture, no sleigh, no globe; where he is, what is next, how far along, and the way to the pass. */
        function bare() {
          mode = 'bare'; el.classList.remove('tkg');
          body.innerHTML = '<div class="tk-bare"><div class="tk-bare-big" id="tkBBig"></div><div class="tk-bare-city" id="tkBCity"></div><p class="tk-bare-next" id="tkBNext"></p>' +
            '<div class="tk-bare-bar" id="tkBBar" role="progressbar" aria-label="How far along Santa is tonight" aria-valuemin="0" aria-valuemax="100"><i id="tkBFill"></i></div>' +
            '<button class="btn primary block" id="tkGet" type="button">Get the 3D globe</button>' +
            '<p class="sf-foot" data-keep>The Santa tracker pass adds the 3D globe, a practice flight and tracking on any day.</p></div>';
          const draw = () => {
            const big = $('#tkBBig', el); if (!big) return;
            const s = state(), pct = Math.round(s.at * 100);
            big.textContent = s.phase === 'flying' ? 'Stop ' + s.done + ' of ' + s.total : s.phase === 'before' ? 'Not yet' : 'All ' + s.total + ' stops done';
            $('#tkBCity', el).textContent = s.title; $('#tkBNext', el).textContent = s.sub;
            $('#tkBFill', el).style.width = pct + '%'; $('#tkBBar', el).setAttribute('aria-valuenow', pct);
          };
          $('#tkGet', el).onclick = () => offer(true);
          draw(); clearInterval(timer); timer = setInterval(draw, 15000);
        }

        /* the pass, and how to get it: in the iPhone app the real buy button (through App.pass), on the website a note that it is in the app.
           withBack: reached from the simple Christmas Eve view, so there is a way back to it */
        function offerHTML(withBack) {
          const can = A.pass && A.pass.canBuy();
          return '<div class="tk-card"><h3>' + (withBack ? 'Get the 3D globe' : 'Follow Santa any day') + '</h3>' +
            '<p>' + (withBack ? 'The Santa tracker pass adds the 3D globe, a practice flight you can watch whenever you want, and tracking on any day.' :
              'The Santa tracker pass gives you the 3D globe, a practice flight you can watch whenever you want, and tracking on any day. On Christmas Eve everyone can follow Santa for free in a simple view.') + '</p>' +
            (can ? '<button class="btn primary block" id="tkBuy" type="button">Unlock Santa tracker</button><button class="btn ghost block" id="tkRestore" type="button">I already bought it</button>' +
                   '<p class="sf-foot" data-keep>One time. Paid through your Apple Account. Nothing renews.</p>'
                 : '<p class="tk-web">You can unlock it in the iPhone or iPad app.</p><a class="btn primary block" href="https://apps.apple.com/us/app/under-the-tree-christmas-list/id6836867384" target="_blank" rel="noopener">Open the App Store</a>') +
            (withBack ? '<button class="btn ghost block" id="tkBack" type="button">Not now</button>' : '') + '</div>';
        }
        function wireOffer() {
          const buy = $('#tkBuy', el), rest = $('#tkRestore', el), back = $('#tkBack', el);
          if (back) back.onclick = () => bare();
          if (!buy) return;
          A.pass.price().then(p => { if (!dead && p && buy.isConnected) buy.textContent = 'Unlock for ' + p; });
          const busy = on => { buy.disabled = rest.disabled = on; if (back) back.disabled = on; body.classList.toggle('tk-busy', on); };
          /* buying or restoring waits for a grown-up (3-second hold), then stays open for a couple of minutes */
          let okUntil = 0;
          const ask = go => {
            if (Date.now() < okUntil) return go();
            if ($('#tkGate', el)) return;
            const row = document.createElement('div'); row.id = 'tkGate'; row.className = 'ga'; (rest || buy).insertAdjacentElement('afterend', row);
            A.gate.hold(row, 'Buying is for grown-ups. Hold the button for 3 seconds to go on.', () => { okUntil = Date.now() + 12e4; row.remove(); go(); });
          };
          buy.onclick = () => ask(() => {
            busy(true);
            A.pass.buy().then(r => {
              if (dead) return; busy(false);
              if (r === 'success') { A.ui.toast('Santa tracker unlocked. Thank you!'); show(); if (A.fx && A.fx.confetti && !A.reduced) setTimeout(() => A.fx.confetti(innerWidth / 2, innerHeight * .4, 80), 200); }
              else if (r === 'pending') A.ui.toast('Waiting for approval. If it goes through, it unlocks by itself.');
            }, () => { if (dead) return; busy(false); A.ui.toast('That did not go through. Try again in a moment.'); });
          });
          rest.onclick = () => ask(() => {
            busy(true);
            A.pass.restore().then(ok => {
              if (dead) return; busy(false);
              if (ok) { A.ui.toast('Welcome back. Santa tracker unlocked.'); show(); } else A.ui.toast('No purchase found for this Apple Account.');
            }, () => { if (dead) return; busy(false); A.ui.toast('Could not check right now. Try again in a moment.'); });
          });
        }
        /* from the simple view: the offer by itself, no sky picture */
        function offer() {
          mode = 'bare'; el.classList.remove('tkg'); clearInterval(timer);
          body.innerHTML = offerHTML(true);
          wireOffer();
        }
        /* any other day, no pass: the sky and the offer */
        function locked() {
          mode = 'locked'; el.classList.remove('tkg');
          body.innerHTML = skyHTML() + offerHTML(false);
          $('#tkSled', el).style.left = '6%';
          wireOffer();
        }

        show();
        /* the answer from Apple and the groups can arrive a moment after the sheet opens (for example, a group that is included) */
        if (A.pass) A.pass.ready().then(() => { if (!dead && !sim && !body.classList.contains('tk-busy') && mode !== kindNow()) show(); });
      },
      onClose() { dead = true; clearInterval(timer); clearTimeout(tLim); clearTimeout(tSlow); if (glc) { try { glc.destroy(); } catch (e) { console.error(e); } glc = null; } }
    });
  }

  A.tracker = { chipHTML, wire, sheet, live, open, state, stops: STOPS, timeSheet, arrivesText: () => hourText(ARRIVES) };
})();
