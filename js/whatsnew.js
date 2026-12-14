/* Under the Tree — "What's new": a swipeable gallery of what was added since the last App Store release.
   Real screenshots of the real app (assets/whatsnew/*.jpg, taken from the running app with made-up test names) sit in a thin
   CSS phone frame over a soft glow made from the screenshot's own colors. One hero card with three phones, seven feature cards
   and a small-fixes card. A card has a short title, one short line and at most one small chip.
   It comes up once per release (REL below, bumped by hand when the list changes for a new release), about two seconds
   after the home screen is ready, and only on a device that has been used before. On a brand new device nothing is
   new, so that device is marked as having seen it, quietly, the first time the app opens.
   "Got it", the X, a swipe down on the grab bar or a tap outside all count as seeing it (the device remembers REL, nothing is sent anywhere).
   Settings has a "What's new" row that opens the same gallery any time.
   Never on top of anything else, and never on the same day as the "how did you hear about us" question or the rating
   nudge. It goes before the support pop-up, which waits for it (see share.js).
   Cards slide with the browser's own scroll snap (swipe on a phone, arrows, dots, arrow keys or the mouse wheel on a computer).
   The pictures load when a card is next to the one on screen, with a soft placeholder until they are there.
   Test hook (this computer only): ?whatsnew=demo shows it now and writes nothing; add &wn=3 to open on card 3 (counting from 0). */
(function () {
  'use strict';
  const A = window.App, $ = A.$, $$ = A.$$, esc = A.esc, raw = A.store.raw;
  const REL = '2026-12-14';
  const DAY = 864e5;
  const DEMO = /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && A.qs.get('whatsnew') === 'demo';
  const sameDay = t => !!t && new Date(t).toDateString() === new Date().toDateString();
  const EB = document.documentElement.classList.contains('eightbit');          /* the 8-bit look (the page reloads when it is switched) */

  /* ---------- the screenshots (file, what it shows) ---------- */
  const DIR = 'assets/whatsnew/';
  const SHOT = {
    home: ['home.jpg', 'The home screen: a countdown and an ornament for each person'],
    globe: ['santa-globe.jpg', 'The 3D Santa globe during a practice flight, with the sleigh near Delhi'],
    memory: ['memory.jpg', 'Memory Match in pixel art, partway through a game'],
    catch: ['catch.jpg', 'Present Catch in pixel art, with presents, coal and hearts'],
    tower: ['tower.jpg', 'Gift Tower in pixel art, with a tall stack of presents'],
    hub: ['games-hub.jpg', 'The Games screen with four pixel art game cards'],
    board: ['games-board.jpg', 'The leaderboards, with glowing LED digits'],
    music: ['music.jpg', 'The music sheet, with a picture for every song'],
    home8: ['home-8bit.jpg', 'The home screen in the 8-bit look'],
    advent8: ['advent-8bit.jpg', 'The Advent calendar in the 8-bit look'],
    santa8: ['santa-8bit.jpg', 'Secret Santa in the 8-bit look'],
    heard: ['heard.jpg', 'The question "How did you hear about us?"']
  };
  /* where the phones go in a card's picture. w and y use the picture's own size (cqw / cqh), x is a shift from the middle,
     r is a tilt in degrees (none in the 8-bit look), k is how far the phone drifts while the card slides (the back phone less). */
  const LAY = {
    one: [{ w: 'min(56cqw,54cqh)', x: '0cqw', y: '7cqh', r: 0, k: 9 }],
    two: [{ w: 'min(45cqw,46cqh)', x: '-18cqw', y: '14cqh', r: -5, k: 4, bk: 1 }, { w: 'min(45cqw,46cqh)', x: '17cqw', y: '5cqh', r: 4, k: 12 }],
    pair: [{ w: 'min(43cqw,46cqh)', x: '-23cqw', y: '13cqh', r: 0, k: 8, cap: 'Normal' }, { w: 'min(43cqw,46cqh)', x: '23cqw', y: '13cqh', r: 0, k: 8, cap: '8-bit' }],
    three: [{ w: 'min(39cqw,40cqh)', x: '-28cqw', y: '16cqh', r: -9, k: 3, bk: 1 }, { w: 'min(39cqw,40cqh)', x: '28cqw', y: '16cqh', r: 9, k: 3, bk: 1 }, { w: 'min(47cqw,50cqh)', x: '0cqw', y: '5cqh', r: 0, k: 11 }]
  };

  /* ---------- what is in it (everything since 1.0.5, only what is really in the app; n = how many of the 17 changes a card covers) ---------- */
  const CARDS = [
    { k: 'hero', n: 0, badge: 'Major update', lay: 'three', shots: ['globe', 'catch', 'home'], t: 'What\'s new in Under the Tree' },
    { k: 'santa', n: 3, lay: 'one', shots: ['globe'], eye: 'Santa tracker', t: 'Santa tracker in 3D',
      p: 'A live 3D globe with day and night, a 3D sleigh and a practice flight.', chip: 'Santa tracker pass' },
    { k: 'games', n: 2, lay: 'two', shots: ['memory', 'catch'], eye: 'Games', t: 'Memory Match and Present Catch', long: 1,
      p: 'Memory Match has 14 pictures, and every game deals a different eight pairs.', chip: 'Pixel coal and hearts in Present Catch' },
    { k: 'pixel', n: 2, lay: 'three', shots: ['board', 'hub', 'tower'], eye: 'Games', t: 'Games in pixel art',
      p: 'All four games are redrawn in pixel art, and each game card has a pixel picture.', chip: 'Scoreboards with glowing LED digits' },
    { k: 'music', n: 3, lay: 'one', shots: ['music'], eye: 'Music', t: 'A new music sheet',
      p: 'The current song on top, a seek bar, shuffle and repeat, and a picture for every song. Pick a kind of music, or make your own lists.', chip: '43 songs, all at the same volume' },
    { k: 'eight', n: 1, lay: 'pair', shots: ['home', 'home8'], eye: '8-bit look', t: 'An optional 8-bit look',
      p: 'Turn it on in Settings for pixel letters, buttons and ornaments, like an old video game.' },
    { k: 'adv', n: 2, lay: 'two', shots: ['advent8', 'santa8'], eye: '8-bit look', t: 'Advent and Secret Santa, too', long: 1,
      p: 'The Advent calendar and Secret Santa have the 8-bit look as well, with a gold marker on the open tab.' },
    { k: 'ask', n: 1, lay: 'one', shots: ['heard'], eye: 'Also new', t: 'One quick question',
      p: 'The app asks how you heard about it. The answer is anonymous.' },
    { k: 'fixes', n: 12, ring: 1, long: 1, eye: 'Fixes', t: 'Small fixes', list: [
      ['Lists no longer jump', 'A list stays where you are when someone else changes something, like opening Advent doors.'],
      ['Secret Santa', 'Votes are no longer erased, ties agree on every phone, and the draw stays if someone leaves.'],
      ['Safer and steadier', 'Damaged or odd saved data can no longer blank the app or break other people\'s screens.'],
      ['Santa pop-up', 'It waits for a quiet moment, so it will not open over a game or while you type.'],
      ['Reminders', 'They follow your arrival time and only say the sleigh is on its way.'],
      ['Countdown', 'It changes over at midnight and says Merry Christmas.'],
      ['Wrong phone clock', 'A clock set far ahead no longer clears gifts or Advent doors.'],
      ['Typing and long text', 'Turning the phone no longer erases a name you are typing, and long links wrap.'],
      ['I got this', 'Editing a wish no longer clears its got mark.'],
      ['8-bit look', 'Icons and pictures are clearer, backgrounds are pixelated, and switching needs no reload.'],
      ['Small phones', 'The buttons at the top of Home now fit on narrow phones.'],
      ['Subscribe link', 'The Subscribe button in the support pop-up opens the right YouTube channel.']] }
  ];
  CARDS[0].p = CARDS.reduce((s, c) => s + c.n, 0) + ' changes since the last update. Swipe to see them.';
  const N = CARDS.length;

  /* ================= styles ================= */
  A.css(`
    /* the shell: a card with no title bar. The grab bar at the top still swipes it away, the X sits over the picture. */
    .sheet.wn{--wnbg:#0b1329;max-width:520px;overflow:hidden;position:relative;background:var(--wnbg)}
    .sheet.wn .sheet-head{position:absolute;left:0;right:0;top:0;height:0;padding:0;z-index:9;pointer-events:none;overflow:visible}
    .sheet.wn .sheet-head h2{position:absolute;left:50%;top:0;width:150px;height:30px;margin-left:-75px;font-size:0;line-height:0;color:transparent;overflow:hidden;pointer-events:auto;touch-action:none}
    .sheet.wn .sheet-head h2::after{content:"";position:absolute;left:50%;top:10px;width:38px;height:4px;margin-left:-19px;border-radius:3px;background:rgba(255,255,255,.5);box-shadow:0 1px 4px rgba(0,0,0,.45)}
    .sheet.wn .sheet-head .icon-btn{position:absolute;top:12px;right:12px;width:38px;height:38px;pointer-events:auto;background:rgba(7,12,28,.5);border:1px solid rgba(255,255,255,.18);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
    .sheet.wn .sheet-body{padding:0;overflow:hidden;display:flex;flex-direction:column}
    .wn-stage{position:relative;flex:1 1 auto;min-height:0;display:flex}
    .wn-cane{position:absolute;left:0;right:0;top:0;height:5px;z-index:7;pointer-events:none;background:repeating-linear-gradient(135deg,#c9243a 0 9px,#f4ecdc 9px 18px)}
    .wn-track{flex:1;min-width:0;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none;outline:0}
    .wn-track::-webkit-scrollbar,.wn-slide::-webkit-scrollbar{display:none}
    .wn-slide{flex:0 0 100%;min-width:0;display:flex;flex-direction:column;scroll-snap-align:start;scroll-snap-stop:always;overflow-x:hidden;overflow-y:auto;overscroll-behavior-x:auto;overscroll-behavior-y:contain;scrollbar-width:none}

    /* the picture: phones over a glow. Every size comes from the picture's own size (cqw, cqh), so it holds up at any width. */
    .wn-art{position:relative;flex:1 1 auto;width:100%;aspect-ratio:1/1.08;min-height:200px;overflow:hidden;container-type:size;isolation:isolate;
      background:radial-gradient(90% 70% at 50% 28%,#16295a 0%,#0e1c42 55%,var(--wnbg) 100%)}
    .wn-art::after{content:"";position:absolute;left:0;right:0;bottom:0;height:40%;z-index:4;pointer-events:none;background:linear-gradient(to bottom,rgba(11,19,41,0),var(--wnbg) 96%)}
    .wn-a-fixes{aspect-ratio:auto;min-height:104px}
    .wn-glow{position:absolute;left:2%;top:9.6%;width:96%;height:70.8%;background-position:center;background-size:cover;background-repeat:no-repeat;opacity:0;transform:scale(2);filter:blur(18px) saturate(1.7) brightness(.82);transition:opacity 1.1s ease .1s}
    .wn-glow.ld{opacity:.58}
    .wn-pw{position:absolute;inset:0;z-index:2;opacity:.72;transform:translateY(2cqh) scale(.95);transition:transform .9s cubic-bezier(.2,.8,.2,1),opacity .6s}
    .wn-slide.on .wn-pw{opacity:1;transform:none}

    /* a thin phone: a dark bezel, a fine light edge, a soft shadow and a faint glare. Pure CSS, sized from --w. */
    .wn-phone{position:absolute;left:50%;top:var(--y);width:var(--w);margin:0 0 0 calc(var(--w)/-2 + var(--x));padding:calc(var(--w)*.022);box-sizing:border-box;
      border-radius:calc(var(--w)*.165);background:linear-gradient(150deg,#363f58 0%,#0b0f1c 20%,#0a0e1a 74%,#2b3349 100%);
      box-shadow:0 0 0 1px rgba(255,255,255,.2),0 0 0 2px rgba(0,0,0,.45),inset 0 0 0 1px rgba(255,255,255,.2),0 38px 56px -22px rgba(0,0,0,.85),0 14px 24px -10px rgba(0,0,0,.55);
      transform:translate3d(calc(var(--p,0)*var(--k,8)*1cqw),0,0) rotate(var(--r,0deg))}
    .wn-scr{position:relative;display:block;width:100%;aspect-ratio:520/1125;overflow:hidden;border-radius:calc(var(--w)*.143);background:linear-gradient(165deg,#18274f,#0c1632)}
    .wn-scr img{display:block;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .55s ease;-webkit-user-drag:none;user-select:none}
    .wn-scr.ld img{opacity:1}
    .wn-scr::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(105deg,transparent 32%,rgba(255,255,255,.07) 50%,transparent 68%);background-size:260% 100%;animation:wnSh 1.7s linear infinite}
    .wn-scr.ld::before{display:none}
    .wn-scr::after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(118deg,rgba(255,255,255,.1),rgba(255,255,255,0) 26%)}
    @keyframes wnSh{from{background-position:130% 0}to{background-position:-130% 0}}
    .wn-phone.bk .wn-scr img{filter:brightness(.8)}
    .wn-cap{position:absolute;left:-10%;right:-10%;bottom:100%;margin-bottom:calc(var(--w)*.06);text-align:center;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:rgba(233,196,106,.9);white-space:nowrap}

    /* the fixes card: no phone, a quiet ring with a check */
    .wn-ring{position:absolute;left:50%;top:46%;width:min(30cqmin,120px);aspect-ratio:1;margin:calc(min(30cqmin,120px)/-2) 0 0 calc(min(30cqmin,120px)/-2);z-index:2;border-radius:50%;display:grid;place-items:center;
      border:1.5px solid rgba(233,196,106,.75);color:var(--gold);box-shadow:0 0 0 10px rgba(233,196,106,.06),0 0 60px 6px rgba(233,196,106,.22);opacity:.72;transform:scale(.94);transition:transform .9s cubic-bezier(.2,.8,.2,1),opacity .6s}
    .wn-slide.on .wn-ring{opacity:1;transform:none}
    .wn-ring svg{width:46%;height:46%}

    /* the words */
    .wn-body{position:relative;z-index:5;margin-top:-4px;padding:0 26px 8px;display:flex;flex-direction:column;gap:8px}
    .wn-body>*{opacity:.5;transform:translateY(8px);transition:transform .6s cubic-bezier(.2,.8,.2,1),opacity .5s;transition-delay:calc(var(--n,0)*50ms + 60ms)}
    .wn-slide.on .wn-body>*{opacity:1;transform:none}
    .wn-eye{font-size:11px;font-weight:700;line-height:1;letter-spacing:.18em;text-transform:uppercase;color:var(--gold)}
    .wn-badge{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;padding:6px 13px 6px 10px;border-radius:99px;background:linear-gradient(#f6dc8e,#e0b44f);color:#2b2108;font-size:11.5px;font-weight:800;line-height:1;letter-spacing:.16em;text-transform:uppercase;box-shadow:inset 0 0 0 1px rgba(255,238,176,.55),0 6px 18px rgba(233,196,106,.28)}
    .hn-tag{display:inline-block;padding:3px 8px;border-radius:99px;background:var(--gold);color:#2b2108;font-size:10.5px;font-weight:800;line-height:1.2;letter-spacing:.12em;text-transform:uppercase}
    html.eightbit .wn-badge,html.eightbit .hn-tag{border-radius:0;font-family:var(--pf);font-size:8px;font-weight:400;letter-spacing:.04em;line-height:1.5;box-shadow:none;background:var(--gold)}
    .wn-t{font-family:var(--display);font-weight:600;font-size:29px;line-height:1.08;letter-spacing:-.005em;color:#fff;text-wrap:balance}
    .wn-hero .wn-t{font-size:31px}
    .wn-p{max-width:34em;font-size:15px;line-height:1.5;color:#aebbd2;text-wrap:balance}
    .wn-chip{align-self:flex-start;display:inline-flex;align-items:center;gap:8px;margin-top:4px;padding:6px 13px 6px 11px;border-radius:99px;border:1px solid rgba(233,196,106,.3);background:rgba(233,196,106,.07);font-size:12.5px;font-weight:600;line-height:1.2;color:#ecdba6}
    .wn-chip::before{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:var(--gold)}
    .wn-fx{list-style:none;display:flex;flex-direction:column;margin-top:4px}
    .wn-fx li{display:flex;align-items:flex-start;gap:13px;padding:13px 0;border-top:1px solid rgba(255,255,255,.1)}
    .wn-fx li:first-child{border-top:0;padding-top:6px}
    .wn-fx .wn-ck{flex:none;display:grid;place-items:center;width:22px;height:22px;margin-top:1px;border-radius:50%;border:1.5px solid rgba(233,196,106,.7);color:var(--gold)}
    .wn-fx div{display:flex;flex-direction:column;gap:3px;min-width:0}
    .wn-fx b{font-size:15px;line-height:1.25;color:#fff}
    .wn-fx span{font-size:14px;line-height:1.45;color:#aebbd2}

    /* the way through: arrows, dots, Got it */
    .wn-nav{flex:none;display:flex;align-items:center;justify-content:space-between;gap:4px;padding:6px 16px 0}
    .wn-ar{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:transparent;border:1px solid rgba(255,255,255,.2);color:#dfe7f5}
    .wn-ar:active{transform:scale(.92)}
    .wn-ar[disabled]{opacity:.26;pointer-events:none}
    .wn-ar.hint{border-color:rgba(233,196,106,.75);color:var(--gold);animation:wnNudge 1.9s ease-in-out infinite}
    @keyframes wnNudge{0%,100%{transform:none}50%{transform:translateX(3px)}}
    .wn-dots{flex:1;min-width:0;display:flex;align-items:center;justify-content:center}
    .wn-dot{flex:none;width:17px;height:32px;padding:0;display:grid;place-items:center}
    .wn-dot i{display:block;width:6px;height:6px;border-radius:3px;background:rgba(255,255,255,.28);transition:width .3s,background .3s}
    .wn-dot.on{width:26px}
    .wn-dot.on i{width:18px;background:var(--gold)}
    .wn-foot{flex:none;padding:6px 22px 16px}
    .wn-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
    @media (max-width:360px){.wn-body{padding:0 20px 6px}.wn-t{font-size:25px}.wn-hero .wn-t{font-size:26px}.wn-p{font-size:14.5px}.wn-dot{width:15px}.wn-dot.on{width:24px}.wn-foot{padding:6px 18px 14px}.wn-nav{padding:4px 12px 0}.wn-ar{width:36px;height:36px}}
    @media (max-height:640px){.wn-art{min-height:150px}.wn-a-fixes{min-height:60px}.wn-a-fixes .wn-ring{display:none}.wn-fx li{padding:10px 0}.wn-fx li:first-child{padding-top:4px}}
    @media (max-height:460px){.wn-art{min-height:96px}.wn-body{padding:0 22px 4px;gap:5px}.wn-t{font-size:22px}.wn-hero .wn-t{font-size:23px}.wn-p{font-size:14px;line-height:1.4}.wn-foot{padding-bottom:10px}.wn-nav{padding-top:2px}.wn-chip{margin-top:2px}}
    /* a phone on its side: the picture on the left, the words on the right */
    @media (max-height:460px) and (orientation:landscape){
      .wn-slide{flex-direction:row}
      .wn-art{flex:0 0 44%;width:auto;aspect-ratio:auto;min-height:0}
      .wn-art::after{top:0;bottom:0;left:auto;width:14%;height:auto;background:linear-gradient(to right,rgba(11,19,41,0),var(--wnbg) 96%)}
      .wn-body{flex:1;min-width:0;margin:auto 0;margin-top:auto;padding:26px 22px 6px 8px}
      .wn-a-fixes{display:none}
      .wn-a-fixes+.wn-body{padding-left:26px}
      .wn-cap{display:none}
    }
    @media (prefers-reduced-motion:reduce){.sheet.wn *,.sheet.wn *::before,.sheet.wn *::after{animation:none!important;transition:none!important}.wn-pw,.wn-ring{opacity:1;transform:none}.wn-body>*{opacity:1;transform:none}}

    /* ---- the 8-bit look: flat bands, square corners (pixel.css squares every corner), a thick plain bezel, steps instead of fades,
       the pixel font only on titles (16 or 24), no tilt and no glow ---- */
    html.eightbit .sheet.wn .sheet-head{border-bottom:0!important}
    html.eightbit .sheet.wn .sheet-head h2::after{border-radius:0;height:4px;top:10px;background:#fff;box-shadow:0 0 0 2px #000}
    html.eightbit .sheet.wn .sheet-head .icon-btn{background:#16224d;border:0;-webkit-backdrop-filter:none;backdrop-filter:none}
    html.eightbit .wn-cane{height:6px;background:repeating-linear-gradient(135deg,#c9243a 0 8px,#f4ecdc 8px 16px);box-shadow:0 2px 0 #000}
    html.eightbit .wn-art{background:linear-gradient(180deg,#0b1840 0 34%,#102760 34% 67%,#173478 67% 100%);border-bottom:4px solid #e9c46a;box-shadow:0 4px 0 #000}
    html.eightbit .wn-art::after,html.eightbit .wn-glow{display:none}
    html.eightbit .wn-pw,html.eightbit .wn-ring{transition:none;opacity:1;transform:none}
    html.eightbit .wn-phone{padding:6px;background:#0a0e1a;transform:none;box-shadow:0 -2px 0 0 #000,0 2px 0 0 #000,-2px 0 0 0 #000,2px 0 0 0 #000,inset 2px 2px 0 0 #4a5a94,inset -2px -2px 0 0 #000,8px 10px 0 0 rgba(0,0,0,.45)}
    html.eightbit .wn-scr{background:#101c3c}
    html.eightbit .wn-scr::before{animation:none;background:none}
    html.eightbit .wn-scr::after{display:none}
    html.eightbit .wn-scr img{transition:none}
    html.eightbit .wn-cap{font-family:var(--pf);font-size:10px;letter-spacing:0;color:#f2c94c;text-shadow:2px 2px 0 #000}
    html.eightbit .wn-ring{border:0;background:#16224d;box-shadow:0 -4px 0 0 #000,0 4px 0 0 #000,-4px 0 0 0 #000,4px 0 0 0 #000,inset 4px 4px 0 0 #3b4f8f,inset -4px -4px 0 0 #0a1230;color:#f2c94c}
    html.eightbit .wn-body{margin-top:0;padding-top:14px}
    html.eightbit .wn-body>*{transition:none;opacity:1;transform:none}
    html.eightbit .wn-t{font-family:var(--pf);font-weight:400;font-size:24px;line-height:1.25;letter-spacing:0;text-shadow:2px 2px 0 rgba(0,0,0,.55)}
    html.eightbit .wn-hero .wn-t,html.eightbit .wn-long .wn-t{font-size:16px;line-height:1.4}
    html.eightbit .wn-eye{font-size:12px}
    html.eightbit .wn-chip{border:0;background:#16224d;margin:4px 2px 2px;color:#f4e3a6;box-shadow:0 -2px 0 0 #3b4f8f,0 2px 0 0 #3b4f8f,-2px 0 0 0 #3b4f8f,2px 0 0 0 #3b4f8f}
    html.eightbit .wn-chip::before{border-radius:0;width:6px;height:6px}
    html.eightbit .wn-fx li{border-top:2px solid #000}
    html.eightbit .wn-fx .wn-ck{border:0;background:#16224d;color:#f2c94c;box-shadow:0 -2px 0 0 #000,0 2px 0 0 #000,-2px 0 0 0 #000,2px 0 0 0 #000}
    html.eightbit .wn-ar{border:0;background:#24366f;box-shadow:var(--sh),var(--bevel)}
    html.eightbit .wn-ar.hint{background:#f2c94c;color:#3a2606;animation:wnNudge8 .8s steps(1) infinite}
    @keyframes wnNudge8{0%,100%{transform:none}50%{transform:translateX(3px)}}
    html.eightbit .wn-dot i{border-radius:0;width:8px;height:8px;transition:none}
    html.eightbit .wn-dot.on i{width:16px;background:#f2c94c;box-shadow:0 0 0 2px #000}
    html.eightbit .wn-foot{border-top:2px solid #000;margin-top:4px;padding-top:12px}
    @media (max-width:360px){html.eightbit .wn-t,html.eightbit .wn-hero .wn-t{font-size:16px}}
  `);

  /* ================= the gallery ================= */
  const phone = (key, s) => {
    const sh = SHOT[key];
    return '<figure class="wn-phone' + (s.bk ? ' bk' : '') + '" style="--w:' + s.w + ';--x:' + s.x + ';--y:' + s.y + ';--r:' + s.r + 'deg;--k:' + s.k + '">' +
      (s.cap ? '<figcaption class="wn-cap">' + esc(s.cap) + '</figcaption>' : '') +
      '<span class="wn-scr"><img data-src="' + DIR + sh[0] + '" alt="' + esc(sh[1]) + '" decoding="async" draggable="false"></span></figure>';
  };
  const art = c => {
    if (c.ring) return '<div class="wn-ring" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>';
    const L = LAY[c.lay];
    return '<div class="wn-glow"></div><div class="wn-pw">' + c.shots.map((k, j) => phone(k, L[j])).join('') + '</div>';
  };
  const body = c => {
    let n = 0; const s = () => ' style="--n:' + (n++) + '"';
    let h = '';
    if (c.badge) h += '<div class="wn-badge"' + s() + '>' + A.icon('sparkle', 13) + '<span>' + esc(c.badge) + '</span></div>';
    if (c.eye) h += '<div class="wn-eye"' + s() + '>' + esc(c.eye) + '</div>';
    h += '<h3 class="wn-t"' + s() + '>' + esc(c.t) + '</h3>';
    if (c.p) h += '<p class="wn-p"' + s() + '>' + esc(c.p) + '</p>';
    if (c.list) h += '<ul class="wn-fx"' + s() + '>' + c.list.map(l => '<li><span class="wn-ck"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><div><b>' + esc(l[0]) + '</b><span>' + esc(l[1]) + '</span></div></li>').join('') + '</ul>';
    if (c.chip) h += '<span class="wn-chip"' + s() + '>' + esc(c.chip) + '</span>';
    return h;
  };
  const gallery = () =>
    '<div class="wn-stage"><div class="wn-cane"></div><div class="wn-track" role="region" aria-roledescription="carousel" aria-label="What\'s new" tabindex="0">' +
    CARDS.map((c, i) => '<section class="wn-slide' + (i === 0 ? ' wn-hero' : '') + (c.long ? ' wn-long' : '') + '" data-i="' + i + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + N + '">' +
      '<div class="wn-art wn-a-' + c.k + '">' + art(c) + '</div><div class="wn-body">' + body(c) + '</div></section>').join('') +
    '</div></div>' +
    '<div class="wn-nav"><button type="button" class="wn-ar" id="wnPrev" aria-label="Previous card">' + A.icon('back', 20) + '</button>' +
    '<div class="wn-dots" role="group" aria-label="Cards">' + CARDS.map((c, i) => '<button type="button" class="wn-dot" data-i="' + i + '" aria-label="Card ' + (i + 1) + ' of ' + N + '"><i></i></button>').join('') + '</div>' +
    '<button type="button" class="wn-ar" id="wnNext" aria-label="Next card">' + A.icon('next', 20) + '</button></div>' +
    '<div class="wn-sr" aria-live="polite" id="wnLive"></div>' +
    '<div class="wn-foot"><button type="button" class="btn primary block" id="wnOk">Got it</button></div>';

  function show(auto) {
    const h0 = location.hash;
    if (auto && !DEMO) raw.set('wnShown', Date.now());
    A.ui.sheet({
      title: 'What\'s new', cls: 'wn', html: gallery(),
      onMount(el, close) { $('#wnOk', el).onclick = close; mount(el); },
      onClose() {
        if (unmount) { try { unmount(); } catch (e) {} unmount = null; }
        if (DEMO) return;
        /* closed because the screen changed under it (a link, the back button), not because the person was done with it */
        if (location.hash !== h0) return;
        raw.set('wnSeen', REL);
        const hb = A.$('#hmNew'); if (hb) hb.innerHTML = chipInner();
      }
    });
  }

  let unmount = null;
  function mount(el) {
    try { A.music.pause(); } catch (e) {}
    const track = $('.wn-track', el), slides = $$('.wn-slide', el), dots = $$('.wn-dot', el), prev = $('#wnPrev', el), next = $('#wnNext', el), live = $('#wnLive', el);
    const timers = [], cleanups = [], loaded = new Set();
    let idx = -1, raf = 0, dead = false, wheelAt = 0, settle = 0, down = false;
    const W = () => track.clientWidth || 1;
    const drift = !A.reduced && !EB;          /* the phones drift a little while a card slides (not in the 8-bit look, not for people who asked for less motion) */

    /* a card's pictures load when it is on screen or next to it; until then (and until each one is there) a soft placeholder shows */
    function loadSlide(j) {
      if (j < 0 || j >= N || loaded.has(j)) return;
      loaded.add(j);
      const s = slides[j], glow = $('.wn-glow', s);
      $$('img[data-src]', s).forEach((im, n) => {
        im.onload = () => { if (dead) return; im.parentNode.classList.add('ld'); if (glow && n === 0) { glow.style.backgroundImage = 'url("' + im.currentSrc + '")'; requestAnimationFrame(() => glow.classList.add('ld')); } };
        im.src = im.dataset.src; im.removeAttribute('data-src');
      });
    }
    function setIdx(i) {
      if (i === idx) return;
      idx = i;
      slides.forEach((s, j) => s.classList.toggle('on', j === i));
      dots.forEach((d, j) => { d.classList.toggle('on', j === i); if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      prev.disabled = i === 0; next.disabled = i === N - 1;
      next.classList.toggle('hint', i === 0);
      live.textContent = 'Card ' + (i + 1) + ' of ' + N + ': ' + CARDS[i].t;
      loadSlide(i); loadSlide(i + 1); loadSlide(i - 1);
    }
    function go(i, instant) {
      i = Math.max(0, Math.min(N - 1, i));
      track.scrollTo({ left: i * W(), behavior: instant || A.reduced ? 'auto' : 'smooth' });
      if (instant) setIdx(i);
    }
    /* how far each card is from the middle of the track (-1 to 1), for the gentle drift of the phones */
    function setP() {
      if (!drift) return;
      const pos = track.scrollLeft / W();
      for (let j = Math.max(0, Math.floor(pos) - 1); j <= Math.min(N - 1, Math.ceil(pos) + 1); j++) slides[j].style.setProperty('--p', (j - pos).toFixed(3));
    }
    function onScroll() {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; if (dead) return; setP(); setIdx(Math.max(0, Math.min(N - 1, Math.round(track.scrollLeft / W())))); });
      arm();
    }
    /* where scroll snap is missing, settle on the nearest card, but never while a finger is still down */
    const SNAP = !!(window.CSS && CSS.supports && CSS.supports('scroll-snap-type', 'x mandatory'));
    function arm() {
      if (SNAP) return;
      clearTimeout(settle);
      settle = setTimeout(() => {
        if (dead) return;
        if (down) { arm(); return; }
        const i = Math.round(track.scrollLeft / W());
        if (Math.abs(track.scrollLeft - i * W()) > 2) track.scrollTo({ left: i * W(), behavior: A.reduced ? 'auto' : 'smooth' });
      }, 200);
    }
    track.addEventListener('scroll', onScroll, { passive: true });
    track.addEventListener('touchstart', () => { down = true; }, { passive: true });
    const up = () => { down = false; arm(); };
    track.addEventListener('touchend', up, { passive: true });
    track.addEventListener('touchcancel', up, { passive: true });
    prev.onclick = () => go(idx - 1); next.onclick = () => go(idx + 1);
    dots.forEach(d => d.onclick = () => go(+d.dataset.i));
    /* arrow keys while it is open (not while typing) */
    const onKey = e => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const f = document.activeElement; if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) return;
      const k = e.key; let t = null;
      if (k === 'ArrowRight' || k === 'PageDown') t = idx + 1; else if (k === 'ArrowLeft' || k === 'PageUp') t = idx - 1; else if (k === 'Home') t = 0; else if (k === 'End') t = N - 1;
      if (t === null) return;
      e.preventDefault(); e.stopPropagation(); go(t);
    };
    document.addEventListener('keydown', onKey, true);
    /* a mouse wheel turns the page too, unless the card itself has more to scroll */
    track.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
      const s = slides[idx]; if (s && s.scrollHeight > s.clientHeight + 1) return;
      e.preventDefault(); const now = Date.now(); if (now - wheelAt < 420) return; wheelAt = now; go(idx + (e.deltaY > 0 ? 1 : -1));
    }, { passive: false });
    cleanups.push(() => document.removeEventListener('keydown', onKey, true));

    /* layout is known one frame after it is built */
    requestAnimationFrame(() => {
      if (dead) return;
      const start = DEMO ? Math.max(0, Math.min(N - 1, parseInt(A.qs.get('wn'), 10) || 0)) : 0;
      track.scrollLeft = start * W(); setIdx(start); setP();
    });
    let lastW = 0;
    const ro = window.ResizeObserver ? new ResizeObserver(() => { const w = W(); if (w !== lastW) { if (lastW) track.scrollLeft = Math.max(0, idx) * w; lastW = w; setP(); } }) : null;
    if (ro) { ro.observe(track); cleanups.push(() => ro.disconnect()); }
    try { track.focus({ preventScroll: true }); } catch (e) {}
    unmount = () => { dead = true; if (raf) cancelAnimationFrame(raf); clearTimeout(settle); timers.forEach(clearTimeout); cleanups.forEach(f => f()); };
    /* test hooks (only with ?whatsnew=demo) */
    if (DEMO) A.whatsnew.test = { go, idx: () => idx, count: N, track };
  }

  /* ---------- is this a good moment? Returns the reason it is not, or '' when it is ---------- */
  function why() {
    if (raw.get('wnSeen', '') === REL) return 'already seen';
    if (!A.me()) return 'no name picked';
    if (!A.currentPage || A.currentPage() !== 'home') return 'not the home screen';
    if (A.ui.sheetOpen()) return 'a sheet is open';
    if ((A.tour && A.tour.running && A.tour.running()) || (A.space() && !raw.get('toured', false))) return 'tour';
    if (A.pages.home && A.pages.home.busy && A.pages.home.busy()) return 'page is busy';
    if (document.querySelector('#santaShield.on')) return 'Santa hold';
    if (document.hidden) return 'app not in front';
    const f = document.activeElement; if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) return 'typing';
    if (sameDay((raw.get('heardAsk', null) || {}).shownAt) || sameDay((raw.get('rate', null) || {}).at)) return 'another pop-up today';
    return '';
  }

  /* ---------- when ---------- */
  let okSince = 0, fin = false;
  const T0 = Date.now();
  function poll() {
    if (fin) return;
    let r = 'error'; try { r = DEMO ? (A.me() && !A.ui.sheetOpen() && !(A.tour && A.tour.running && A.tour.running()) ? '' : 'busy') : why(); } catch (e) { console.warn('whatsnew', e); }
    if (r === 'already seen') { fin = true; return; }
    if (r) okSince = 0;
    else {
      if (!okSince) okSince = Date.now();
      if (DEMO || Date.now() - okSince >= 2000) { fin = true; show(true); return; }          /* the home screen has been ready for two seconds */
    }
    setTimeout(poll, Date.now() - T0 < 12e4 ? 500 : 4000);
  }

  if (DEMO) setTimeout(poll, 400);
  else if (raw.get('wnSeen', '') !== REL) {
    /* Heard.js keeps the usage record (first open, how many different days). A device from before that record existed has
       none yet, but it already has a group or lists saved; a brand new device has neither. Only a brand new device is
       marked as having seen the list, quietly, because to it nothing is new. This runs before heard.js adds its first mark. */
    const u = raw.get('use', null) || {};
    const used = (!!u.first && (!sameDay(u.first) || (u.days || 0) >= 2)) || !!A.space() || !!raw.get('lists', null);
    if (!used) raw.set('wnSeen', REL);
    else setTimeout(poll, 600);
  }

  /* the home-screen button that brings the pop-up back any time: loud until it has been seen, then a quiet "What's new" */
  const chipInner = () => raw.get('wnSeen', '') === REL ? A.icon('sparkle', 16) + '<span>What\'s new</span>' : '<span class="hn-tag">Major update</span><span>See what\'s new</span>';
  const chip = () => '<button class="home-sup home-new" id="hmNew" type="button">' + chipInner() + '</button>';

  A.whatsnew = { show: () => show(false), why, rel: REL, chip, pending: () => !DEMO && raw.get('wnSeen', '') !== REL };
})();
