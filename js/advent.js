/* Under the Tree: advent calendar. Behind every door: one thing that belongs to that day, and a day of service.
   Route #/advent. Opened doors are saved per person in App.store 'advent' ({Name:[days]}).
   Test hooks: ?advdemo=open | openall | dayN (for example day12). */
(function () {
  'use strict';
  const App = window.App, $ = App.$;
  const DEMO = App.qs.get('advdemo') || '';

  /* ---------- a few extra icons (24 grid, stroke) ---------- */
  Object.assign(App.icons, {
    advNote: '<rect x="3.5" y="6" width="17" height="12.5" rx="2"/><path d="M4 7.5l8 6 8-6"/>',
    advChat: '<path d="M4.5 6.500a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H11l-4.500 3.500v-3.500a2 2 0 0 1-2-2z"/><path d="M8.500 8.800h7M8.500 11.800h4.500"/>',
    advPhone: '<path d="M3.500 9.500V8.300A3.300 3.300 0 0 1 6.800 5h10.400a3.300 3.300 0 0 1 3.300 3.300v1.200h-4.300V8H7.800v1.500z"/><path d="M8.500 11.500h7l3 8h-13z"/><circle cx="12" cy="15.500" r="2"/>',
    advAntlers: '<path d="M10.800 20.500c.200-3.800-.800-6.300-3-8.300S4.300 7.800 4.500 4.500M7.300 11.800c-.300-2 .300-3.800 1.700-5.300M5 8.200L2.800 6.800"/><path d="M13.200 20.500c-.200-3.800.800-6.300 3-8.300s3.500-4.400 3.300-7.700M16.700 11.800c.300-2-.300-3.800-1.700-5.300M19 8.200l2.200-1.400"/>',
    advFlower: [0, 60, 120, 180, 240, 300].map(a => '<path transform="rotate(' + a + ' 12 12)" d="M12 11c-1.700-2-1.700-4.800 0-7.500 1.700 2.700 1.700 5.500 0 7.500z"/>').join('') + '<circle cx="12" cy="12" r="1" fill="currentColor"/>',
    advChi: '<path d="M7 5.500l10 13M17 5.500l-10 13M5.200 5.500h3.600M15.200 5.500h3.600M5.200 18.500h3.600M15.200 18.500h3.600"/>',
    advHouse: '<path d="M3.500 11.500L12 4.500l8.500 7"/><path d="M6 9.800v9.700h12V9.800"/><path d="M10 19.500V14h4v5.500"/><path d="M15.800 7.500V5h2v4.200"/>',
    advDrum: '<ellipse cx="12" cy="10.500" rx="7.500" ry="2.800"/><path d="M4.500 10.500v6c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800v-6"/><path d="M8.500 13v5.800M15.500 13v5.800M12 13.300v6M6.500 3l3.500 5M17.500 3L14 8"/>',
    advTv: '<rect x="3.500" y="7" width="17" height="11.500" rx="2"/><path d="M8.500 21h7M8.500 3.500L12 7l3.500-3.500"/>'
  });

  /* ---------- one thing for each day ----------
     [picture, name, what it has to do with that day, colour]. Door 1 is THINGS[1]. The facts are real ones. */
  const THINGS = [null,
    ['advHouse', 'The advent calendar', 'Families in Germany counted down to Christmas, and printed calendars with little doors showed up in the early 1900s.', '#ff6c7c'],
    ['mitten', 'Mittens', 'Mittens beat gloves in the cold, because your fingers share their warmth.', '#5aa2ff'],
    ['candy', 'Candy cane', 'It started out plain white. The red stripes showed up around 1900.', '#ff5a6c'],
    ['cookie', 'Christmas cookie', 'Today is National Cookie Day. Take that seriously.', '#e0a15f'],
    ['heart', 'Helping hands', 'Today is International Volunteer Day, a good day to help somebody.', '#ff7aa8'],
    ['hat', 'St. Nicholas Day', 'Nicholas was known for giving in secret. His story grew into Santa Claus.', '#ff5a5a'],
    ['gift', 'Wrapping paper', 'Fancy paper caught on in 1917, when a Kansas City shop ran out of tissue and sold envelope lining paper instead.', '#ff5a6c'],
    ['sparkle', 'Tinsel', 'The first tinsel, made in Germany around 1610, was real silver.', '#cfe6ff'],
    ['advTv', 'A Charlie Brown Christmas', 'It was on TV for the first time on this day in 1965.', '#ffd166'],
    ['advAntlers', 'Reindeer antlers', 'Both male and female reindeer grow them.', '#d49a62'],
    ['advNote', 'Christmas card', 'The first printed Christmas card was made in London in 1843.', '#f6eedd'],
    ['advFlower', 'Poinsettia', 'Today is Poinsettia Day. The plant comes from Mexico.', '#ff4d5e'],
    ['candle', 'St. Lucia candles', 'Today in Sweden, girls wear crowns of candles and bring everyone breakfast.', '#ffb63c'],
    ['mug', 'Hot chocolate', 'People in Central America were drinking chocolate more than 2,000 years ago.', '#c98f52'],
    ['advChi', 'The X in Xmas', 'It is the Greek letter chi, the first letter of Christ in Greek.', '#7fe6e0'],
    ['bell', 'Bells in space', 'On this day in 1965, two astronauts played Jingle Bells from orbit.', '#ffd166'],
    ['deer', 'Rudolph', 'His story was first told in 1939, in a little Christmas book from a department store.', '#d9884a'],
    ['advDrum', 'The Nutcracker', 'The ballet was danced for the first time on this day in 1892, in Russia.', '#ff6c7c'],
    ['book', 'A Christmas Carol', 'Charles Dickens’s story about Scrooge came out on this day in 1843.', '#66d8a0'],
    ['advChat', 'Good friends', 'It’s a Wonderful Life premiered on this day in 1946. Its point: nobody with friends is a failure.', '#86bfff'],
    ['snowman', 'First day of winter', 'Tonight is just about the longest night of the whole year.', '#ffffff'],
    ['lights', 'Tree lights', 'The first electric Christmas tree lights were shown off on this day in 1882.', '#3ee6a0'],
    ['advPhone', 'Santa tracking', 'A wrong-number phone call in 1955 started the military tracking Santa. It still does every Christmas Eve.', '#5aa2ff'],
    ['music', 'Silent Night', 'It was sung for the first time on Christmas Eve in 1818, in a small church in Austria.', '#ffd166'],
    ['star', 'The Christmas star', 'Today we celebrate the birth of Jesus Christ. Merry Christmas.', '#ffd24a']
  ];
  App.advThings = THINGS;
  /* one short line under each name in the pop-up (the real fact sits behind the Fun fact button) */
  const LINES = [null,
    'Little doors, one a day.', 'Warm hands on cold days.', 'Sweet and striped.', 'National Cookie Day.', 'International Volunteer Day.',
    'Where Santa began.', 'Wrap something nice.', 'It used to be real silver.', 'On TV since 1965.', 'Boys and girls have them.',
    'Send one to someone.', 'Today is Poinsettia Day.', 'A crown of candles.', 'Warm cups all around.', 'It is a Greek letter.',
    'Jingle Bells, in orbit.', 'Born in a coloring book.', 'Ballet night, 1892.', 'Meet Scrooge.', 'Call a good friend.',
    'The longest night.', 'Lit up since 1882.', 'Tracked since 1955.', 'A quiet song for tonight.', 'Merry Christmas.'
  ];
  App.advLines = LINES;

  /* ---------- the printed layout ----------
     Doors 1 to 24 go in order, left to right and top to bottom, and door 25 comes last (placed by CSS).
     Colorways and textures were picked so no two touching doors match in any of the three grids. */
  const ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24];
  const COLOR = [0, 2, 3, 2, 1, 3, 1, 4, 1, 4, 0, 4, 0, 2, 0, 2, 3, 2, 1, 3, 1, 0, 4, 3];   /* 0 red 1 pine 2 cream 3 cranberry 4 holly green. Gold is only for door 25. */
  const FACE = [0, 1, 0, 2, 0, 2, 0, 1, 0, 0, 1, 0, 0, 2, 0, 2, 0, 0, 1, 0, 1, 0, 2, 0];    /* 0 numeral 1 ring 2 tag */
  const TEX = [4, 3, 0, 3, 2, 1, 0, 1, 0, 1, 0, 3, 0, 3, 0, 2, 0, 2, 1, 4, 1, 2, 4, 0];     /* 0 plain 1 pinstripe 2 dots 3 stripes 4 lattice */
  const MOTIF = ['snow', 'star', 'holly', 'tree', 'bell', 'ornament', 'candy', 'sparkle', 'wreath', 'mitten', 'candle', 'gift'];

  /* ---------- styles ---------- */
  App.css(`
.adv{flex:1;min-height:0;display:flex;flex-direction:column;
  --cols:5;--rows:6;--head:88px;--foot:3px;--bp:9px;--gap:6px;--maxr:1.04;--minr:.6;
  --cw0:calc((100cqw - 2*var(--bp) - (var(--cols) - 1)*var(--gap))/var(--cols));
  --ch0:calc((100cqh - var(--head) - var(--foot) - 2*var(--bp) - (var(--rows) - 1)*var(--gap))/var(--rows));
  --cw:min(var(--cw0),calc(var(--ch0)*var(--maxr)));
  --ch:min(var(--ch0),calc(var(--cw)/var(--minr)));
  --ub:min(var(--cw),var(--ch));
  --bw:calc(var(--cols)*var(--cw) + (var(--cols) - 1)*var(--gap) + 2*var(--bp));
  --grain:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .34 -.115'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
  --grain-soft:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .2 -.075'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E")}
.adv-head{flex:none;display:flex;flex-wrap:wrap;align-items:center;align-content:center;gap:4px 10px;width:var(--bw);max-width:100%;height:calc(var(--head) - 10px);margin:0 auto 10px}
.adv-ttl{flex:1;min-width:0}
.adv-title{font-family:var(--display);font-weight:600;font-size:clamp(20px,5.8cqw,27px);line-height:1.12;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.adv-status{display:flex;align-items:center;gap:6px;margin-top:1px;font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.adv-status i{flex:none;width:6px;height:6px;border-radius:50%;background:var(--gold);display:none}
.adv-status.on{color:var(--gold)}
.adv-status.on i{display:block}
/* My things: the latest pictures you kept, stacked, and how many */
.adv-pz{flex:none;gap:8px;padding:0 10px 0 8px;border-color:rgba(233,196,106,.5);background:linear-gradient(#26406b,#172848)}
.adv-pz svg.trophy{color:var(--gold)}
.adv-pz-st{display:inline-flex;align-items:center}
.adv-pz-st i{display:grid;place-items:center;width:27px;height:27px;border-radius:50%;background:radial-gradient(circle at 50% 35%,#fffdf0,#ffe6a0 70%,#f0bd55);box-shadow:0 0 0 2px #1d3358,0 2px 4px rgba(0,0,0,.5)}
.adv-pz-st i:not(:last-child){display:none}
.adv-pz-st i svg{width:20px;height:20px;filter:none}
@container (min-width:520px){.adv-pz-st i:not(:last-child){display:grid}.adv-pz-st i+i{margin-left:-10px}}
.adv-pz-n{min-width:22px;padding:1px 6px;border-radius:999px;font-size:12px;font-weight:800;line-height:1.35;text-align:center;color:var(--gold-ink);background:linear-gradient(#f3d27c,#dcae45)}
.adv-pz.bump{animation:adv-bump .5s cubic-bezier(.2,1.6,.4,1)}
@keyframes adv-bump{0%{transform:scale(1)}40%{transform:scale(1.12)}100%{transform:scale(1)}}

/* the path across the top: a Santa hat moves one stop each day. Gold stops are doors you opened. */
.adv-prog{order:3;flex:1 0 100%;display:flex;align-items:center;gap:10px;min-width:0;height:26px}
.adv-streak{flex:none;display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 10px 0 5px;border-radius:999px;font-size:12.5px;font-weight:700;white-space:nowrap;color:var(--muted);background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.adv-streak svg{width:19px;height:19px;filter:grayscale(1) opacity(.55)}
.adv-streak b{font-size:14px;color:#fff}
.adv-streak.on{color:#ffe9a8;background:linear-gradient(#5a1a26,#3b0f1a);box-shadow:inset 0 0 0 1px rgba(233,196,106,.55),0 0 10px rgba(255,190,60,.25)}
.adv-streak.on svg{filter:drop-shadow(0 0 4px rgba(255,200,80,.8))}
.adv-trk{--f:0;position:relative;flex:1;min-width:0;height:26px;margin:0 8px 0 2px}
.adv-rail{position:absolute;left:2%;right:2%;top:50%;height:3px;margin-top:-1.5px;border-radius:3px;background:rgba(255,255,255,.16)}
.adv-rail b{display:block;height:100%;width:calc(var(--f)*100%);border-radius:inherit;background:linear-gradient(90deg,#b9790f,#ffe27a);box-shadow:0 0 8px rgba(255,214,110,.75);transition:width 1.5s cubic-bezier(.45,0,.2,1)}
.adv-stops{position:absolute;inset:0;display:grid;grid-template-columns:repeat(25,1fr);align-items:center;pointer-events:none}
.adv-stops i{position:relative;justify-self:center;width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.3)}
.adv-stops i.on{background:#ffd86b;box-shadow:0 0 5px 1px rgba(255,214,110,.85)}
.adv-stops i.wait{background:#0c2a25;box-shadow:inset 0 0 0 1.5px #fff,0 0 4px rgba(255,255,255,.5)}
.adv-stops i.today{width:8px;height:8px}
.adv-stops i.today.wait{animation:adv-stop 1.8s ease-in-out infinite}
@keyframes adv-stop{0%,100%{box-shadow:inset 0 0 0 1.5px #fff,0 0 3px rgba(255,255,255,.4)}50%{box-shadow:inset 0 0 0 1.5px #ffe9a8,0 0 11px 2px rgba(255,214,110,.95)}}
.adv-stops i.end{width:auto;height:auto;background:none;box-shadow:none}
.adv-stops i.end svg{display:block;width:19px;height:19px;filter:grayscale(1) opacity(.5)}
.adv-stops i.end.on svg{filter:drop-shadow(0 0 6px rgba(255,214,110,.95))}
.adv-hat{position:absolute;top:50%;left:calc(2% + var(--f)*96%);width:28px;height:28px;margin:-17px 0 0 -14px;transition:left 1.5s cubic-bezier(.45,0,.2,1),opacity .5s ease;pointer-events:none;
  filter:drop-shadow(0 2px 2px rgba(0,0,0,.55)) drop-shadow(0 0 7px rgba(255,214,110,.55))}
.adv-hat.fin{opacity:0}
.adv-hat svg{display:block;width:100%;height:100%;animation:adv-hop 2.4s ease-in-out infinite}
.adv-hat.go svg{animation:adv-hop .5s ease-in-out infinite}
@keyframes adv-hop{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-2.5px) rotate(3deg)}}

/* the board: one printed card, doors cut into it */
.adv-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
.adv-board{flex:none;position:relative;padding:var(--bp);border-radius:calc(var(--bp) + 5px);
  background:
    radial-gradient(circle,rgba(255,244,214,.16) 1px,transparent 1.5px) 0 0/19px 19px,
    radial-gradient(circle,rgba(255,244,214,.09) 1px,transparent 1.5px) 9.5px 9.5px/19px 19px,
    linear-gradient(160deg,#17443a,#0c2a25 70%);
  box-shadow:0 0 0 1px rgba(233,196,106,.62),inset 0 0 0 3px #0e2f29,inset 0 0 0 4px rgba(233,196,106,.3),0 12px 28px rgba(0,0,0,.45)}
.adv-grid{display:grid;grid-template-columns:repeat(var(--cols),var(--cw));grid-template-rows:repeat(var(--rows),var(--ch));gap:var(--gap)}

.adv-cell{--u:var(--ub);--rad:clamp(4px,calc(var(--u)*.075),11px);position:relative;display:block;min-width:0;min-height:0;border-radius:var(--rad);
  box-shadow:0 0 0 1px rgba(3,14,12,.55)}
.adv-d25{grid-column:3/span 3;grid-row:5/span 2;--u:calc(var(--ub)*2.1);--pz:16}
.adv-3d{position:absolute;inset:0;display:block;perspective:calc(var(--u)*var(--pz,7))}
.adv-open{z-index:2}

/* inside: warm and lit */
.adv-in{position:absolute;z-index:0;inset:0;display:grid;place-items:center;border-radius:var(--rad);overflow:hidden;visibility:hidden;color:#7c2a12;
  background:radial-gradient(120% 95% at 64% 40%,#fff7d4 0,#fcdf93 44%,#eaa94b 100%);
  box-shadow:inset 0 0 0 1px rgba(92,44,6,.55),inset 0 calc(var(--u)*.05) calc(var(--u)*.1) rgba(92,44,6,.45)}
.adv-in::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(70,28,4,.55) 0,rgba(70,28,4,.2) 30%,rgba(70,28,4,0) 54%)}
.adv-open .adv-in{visibility:visible}
.adv-in-art{position:relative;z-index:1;margin-left:26%;display:block}
.adv-in-art svg{width:calc(var(--u)*.5);height:calc(var(--u)*.5);stroke-width:1.6}
/* the picture glows inside, and pops up when the door swings */
.adv-in-art svg.illus{filter:drop-shadow(0 2px 3px rgba(80,30,0,.4)) drop-shadow(0 0 calc(var(--u)*.14) rgba(255,246,196,.75))}
.adv-opening{z-index:6}
.adv-opening .adv-in{animation:adv-light 1.1s ease-out both}
.adv-opening .adv-in-art svg{animation:adv-inpop .75s cubic-bezier(.2,1.5,.4,1) .22s both}
@keyframes adv-light{0%{filter:brightness(2.6) saturate(.7)}45%{filter:brightness(1.7)}100%{filter:none}}
@keyframes adv-inpop{0%{transform:scale(.25) rotate(-14deg);opacity:0}100%{transform:none;opacity:1}}
/* a soft gold flash and a burst of light and snow when you open a door by tapping it */
.adv-flash{position:absolute;z-index:5;inset:-70%;border-radius:50%;pointer-events:none;opacity:0;
  background:radial-gradient(circle,rgba(255,250,222,.96) 0,rgba(255,222,120,.55) 24%,rgba(255,190,60,.18) 46%,rgba(255,190,60,0) 66%);animation:adv-flash 1s ease-out .1s both}
@keyframes adv-flash{0%{opacity:0;transform:scale(.35)}22%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:scale(1.35)}}
.adv-fx{position:absolute;z-index:7;inset:0;pointer-events:none}
.adv-fx i{position:absolute;left:50%;top:50%;width:var(--s);height:var(--s);margin:calc(var(--s)/-2) 0 0 calc(var(--s)/-2);border-radius:50%;opacity:0;
  background:radial-gradient(circle,#fff 0,var(--c) 42%,rgba(255,255,255,0) 72%);animation:adv-fly var(--t) linear var(--d) both}
@keyframes adv-fly{
  0%{opacity:0;transform:translate(0,0) scale(.3);animation-timing-function:cubic-bezier(.1,.8,.3,1)}
  10%{opacity:1}
  50%{opacity:1;transform:translate(calc(var(--x)*.9),var(--y)) scale(1);animation-timing-function:cubic-bezier(.5,0,.9,.6)}
  100%{opacity:0;transform:translate(var(--x),calc(var(--y) + var(--fall))) scale(.45)}}
.adv-in-n{position:absolute;z-index:1;right:calc(var(--u)*.09);bottom:calc(var(--u)*.05);font-family:var(--display);font-weight:600;font-size:max(10px,calc(var(--u)*.17));line-height:1;opacity:.72;font-variant-numeric:lining-nums}

/* the door */
.adv-door{position:absolute;inset:0;display:block;transform-origin:0 50%;border-radius:var(--rad);transition:transform .18s ease-out}
@media(hover:hover){.adv-ready:hover .adv-door{transform:rotateY(-7deg)}}
.adv-ready:active .adv-door{transform:rotateY(-13deg)}
.adv-open .adv-door{transform:rotateY(-70deg);transition:none}
.adv-opening .adv-door{animation:adv-swing .95s both}
@keyframes adv-swing{
  0%{transform:rotateY(-10deg);animation-timing-function:ease-out}
  14%{transform:rotateY(-15deg);animation-timing-function:cubic-bezier(.45,0,.25,1)}
  72%{transform:rotateY(-79deg);animation-timing-function:ease-in-out}
  100%{transform:rotateY(-70deg)}}
.adv-shake .adv-door{animation:adv-shake .38s ease-in-out}
@keyframes adv-shake{0%,100%{transform:none}18%{transform:translateX(-3px) rotate(-.8deg)}38%{transform:translateX(3px) rotate(.8deg)}58%{transform:translateX(-2px)}78%{transform:translateX(1.5px)}}

.adv-face{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*.02);border-radius:var(--rad);overflow:hidden;color:var(--ink);
  background:var(--grain),var(--tex,none),linear-gradient(165deg,var(--c1),var(--c2));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.26),inset 0 -1px 0 rgba(0,0,0,.3),0 1px 2px rgba(0,0,0,.45)}
.adv-face::before{content:"";position:absolute;inset:max(2.5px,calc(var(--u)*.045));border:1px dashed var(--perf);border-radius:max(2px,calc(var(--rad) - 2px));opacity:.55;pointer-events:none}
.adv-face::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s}
.adv-locked .adv-face::after{background:rgba(6,14,26,.3);opacity:1}
.adv-open .adv-face::after{background:linear-gradient(90deg,rgba(0,0,0,.46),rgba(0,0,0,.1));opacity:1}
.adv-open .adv-face{box-shadow:inset -1.5px 0 0 rgba(255,255,255,.42),inset 0 1px 0 rgba(255,255,255,.2),inset 0 -1px 0 rgba(0,0,0,.3)}

.adv-c0{--c1:#d12f45;--c2:#8e1428;--ink:#ffe7a8;--perf:#f5d283}
.adv-c1{--c1:#27875f;--c2:#0f4d36;--ink:#ffe7a8;--perf:#f5d283}
.adv-c2{--c1:#fdf6e4;--c2:#e6d5ae;--ink:#a81d31;--perf:#b8283c}
.adv-c3{--c1:#98213c;--c2:#4c0a1c;--ink:#ffe7a8;--perf:#f5d283}
.adv-c4{--c1:#3fae5c;--c2:#146a35;--ink:#ffe7a8;--perf:#fff0b8}
.adv-gold{--c1:#ffe9a0;--c2:#c58a17;--ink:#6a1224;--perf:#7a4a05}
.adv-p1{--tex:repeating-linear-gradient(135deg,var(--tone) 0 2px,transparent 2px 9px)}
.adv-p2{--tex:radial-gradient(circle,var(--tone) 1.4px,transparent 1.9px) 0 0/9px 9px}
.adv-p3{--tex:repeating-linear-gradient(90deg,var(--tone) 0 5px,transparent 5px 12px)}
.adv-p4{--tex:repeating-linear-gradient(45deg,var(--tone) 0 1.5px,transparent 1.5px 10px),repeating-linear-gradient(135deg,var(--tone) 0 1.5px,transparent 1.5px 10px)}

.adv-num{position:relative;font-family:var(--display);font-weight:600;font-size:calc(var(--u)*.5);line-height:1;letter-spacing:-.01em;font-variant-numeric:lining-nums;text-shadow:0 1px 0 rgba(0,0,0,.16)}
.adv-motif{position:relative;display:block;opacity:.86}
.adv-motif svg{width:calc(var(--u)*.23);height:calc(var(--u)*.23);stroke-width:2}
.adv-t1 .adv-num{display:grid;place-items:center;width:calc(var(--u)*.64);height:calc(var(--u)*.64);border-radius:50%;font-size:calc(var(--u)*.36);border:1.5px solid var(--ink);text-shadow:none}
.adv-t1 .adv-num::before{content:"";position:absolute;inset:max(2px,calc(var(--u)*.035));border:1px dotted var(--ink);border-radius:50%;opacity:.7}
.adv-t1 .adv-motif{display:none}
.adv-t2 .adv-num{min-width:calc(var(--u)*.58);padding:calc(var(--u)*.05) calc(var(--u)*.1) calc(var(--u)*.06);border-radius:calc(var(--u)*.06);text-align:center;font-size:calc(var(--u)*.38);
  background:var(--tag);color:var(--tagink);text-shadow:none;box-shadow:0 1px 2px rgba(0,0,0,.3);margin-bottom:calc(var(--u)*.04)}

.adv-hinge{position:absolute;left:0;top:17%;width:max(3px,calc(var(--u)*.05));height:calc(var(--u)*.14);border-radius:0 2px 2px 0;
  background:linear-gradient(180deg,#f6e2a4,#c2933a 55%,#8a6520);box-shadow:0 1px 1px rgba(0,0,0,.4)}
.adv-hinge.b{top:auto;bottom:17%}
.adv-lock{position:absolute;z-index:1;top:calc(var(--u)*.075);right:calc(var(--u)*.075);display:none;opacity:.9}
.adv-lock svg{width:max(10px,calc(var(--u)*.165));height:max(10px,calc(var(--u)*.165));stroke-width:2.3}
.adv-locked .adv-lock{display:block}

/* today */
.adv-today::before,.adv-today.adv-ready::after{content:"";position:absolute;inset:-3px;border:2px solid var(--gold);border-radius:calc(var(--rad) + 3px);pointer-events:none;z-index:3}
.adv-today.adv-ready::after{animation:adv-pulse 2.2s ease-out infinite}
@keyframes adv-pulse{0%{transform:scale(1);opacity:.85}75%,100%{transform:scale(1.16);opacity:0}}
.adv-today.adv-ready .adv-face{box-shadow:inset 0 1px 0 rgba(255,255,255,.3),inset 0 -1px 0 rgba(0,0,0,.3),0 2px 8px rgba(0,0,0,.5)}
/* today's door waits for a tap: a warm glow, and a little hop now and then */
.adv-today.adv-ready{animation:adv-glow 2.2s ease-in-out infinite}
@keyframes adv-glow{0%,100%{box-shadow:0 0 0 1px rgba(3,14,12,.55),0 0 6px rgba(255,214,110,.35)}50%{box-shadow:0 0 0 1px rgba(3,14,12,.55),0 0 calc(var(--u)*.3) calc(var(--u)*.03) rgba(255,214,110,.85)}}
.adv-today.adv-ready .adv-3d{animation:adv-hopdoor 3.4s ease-in-out infinite}
@keyframes adv-hopdoor{
  0%,56%,100%{transform:none;animation-timing-function:ease-out}
  66%{transform:translateY(-7%) scale(1.04);animation-timing-function:ease-in}
  76%{transform:none;animation-timing-function:ease-out}
  84%{transform:translateY(-3.500%) scale(1.02);animation-timing-function:ease-in}
  92%{transform:none}}
.adv-today.adv-ready:active .adv-3d,.adv-today.adv-ready:hover .adv-3d{animation:none}

/* wider than tall: 7 across, door 25 double size */
@container (min-aspect-ratio:5/4){
  .adv{--cols:7;--rows:4;--head:62px;--foot:0px;--bp:12px;--gap:9px;--maxr:1.14}
  .adv-cell{--pz:8}
  .adv-d25{grid-column:6/span 2;grid-row:3/span 2;--u:calc(var(--ub)*1.9);--pz:16}
  .adv-title{font-size:27px}
  .adv-head{flex-wrap:nowrap}
  .adv-ttl{flex:0 1 auto}
  .adv-prog{order:2;flex:1 1 0}
}
/* short and wide (a phone on its side): 10 across, 3 down */
@container (min-aspect-ratio:3/2) and (max-height:430px){
  .adv{--cols:10;--rows:3;--head:44px;--foot:0px;--bp:7px;--gap:5px;--maxr:1.24}
  .adv-head{height:calc(var(--head) - 7px);margin-bottom:7px}
  .adv-ttl{display:flex;align-items:baseline;gap:12px}
  .adv-title{font-size:19px;flex:none}
  .adv-status{margin:0}
  .adv-prog{height:24px;gap:8px}
  .adv-streak{height:24px;padding:0 8px 0 4px}
  .adv-trk{height:24px}
  .adv-hat{width:24px;height:24px;margin:-14px 0 0 -12px}
  .adv-pz{min-height:32px}
  .adv-d25{grid-column:9/span 2;grid-row:1/span 3;--u:calc(var(--ub)*2);--pz:14}
}
@container (min-aspect-ratio:27/10) and (min-height:431px){
  .adv{--cols:10;--rows:3;--maxr:1.1}
  .adv-d25{grid-column:9/span 2;grid-row:1/span 3;--u:calc(var(--ub)*2);--pz:14}
}

@container (max-width:335px){
  .adv-title{font-size:18px}
  .adv-pz{padding:0 8px 0 6px;gap:6px}
  .adv-pz-t,.adv-streak small{display:none}
}

/* what was behind the door: mostly the picture */
.adv-day{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:0 0 2px}
.adv-day-stage{--st:min(236px,36dvh);position:relative;flex:none;width:var(--st);height:var(--st);margin:-4px 0 -2px;transition:width .4s ease,height .4s ease}
.adv-day.more .adv-day-stage{--st:min(128px,20dvh)}
.adv-rays{position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,236,170,.36) 0 6deg,rgba(255,236,170,0) 6deg 20deg);
  -webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%);animation:adv-spin 60s linear infinite}
.adv-thing{position:absolute;inset:15%;display:grid;place-items:center;border-radius:50%;
  background:radial-gradient(circle at 50% 36%,#fffdf0 0,#ffeab0 44%,#f6cd6e 76%,#d49a30 100%);
  box-shadow:0 0 0 3px rgba(255,236,170,.6),0 0 34px 6px rgba(255,200,80,.5),0 12px 26px rgba(0,0,0,.4);animation:adv-breathe 3.6s ease-in-out infinite}
.adv-thing.gifb{inset:6%;border-radius:20%;overflow:hidden;background:#0b1530;animation:none;box-shadow:0 0 0 3px rgba(255,236,170,.75),0 0 30px 4px rgba(255,200,80,.45),0 12px 26px rgba(0,0,0,.4)}
.adv-thing img.adv-gif{width:100%;height:100%;object-fit:cover;animation:adv-pop .65s cubic-bezier(.2,1.6,.4,1) .08s both}
.adv-thing svg{width:76%;height:76%;filter:drop-shadow(0 6px 8px rgba(70,30,0,.4));animation:adv-pop .65s cubic-bezier(.2,1.6,.4,1) .08s both}
.adv-thing svg:not(.illus){color:#7c2a12;stroke-width:1.5}
.adv-kept{position:absolute;z-index:1;right:12%;bottom:12%;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;color:#fff;
  background:linear-gradient(#38bb80,#16794f);box-shadow:0 0 0 2.5px #fff,0 3px 8px rgba(0,0,0,.4);animation:adv-pop .5s cubic-bezier(.2,1.8,.4,1) .55s both}
@keyframes adv-spin{to{transform:rotate(360deg)}}
@keyframes adv-pop{from{transform:scale(.25) rotate(-14deg);opacity:0}to{transform:none;opacity:1}}
@keyframes adv-breathe{0%,100%{box-shadow:0 0 0 3px rgba(255,236,170,.6),0 0 30px 4px rgba(255,200,80,.42),0 12px 26px rgba(0,0,0,.4)}50%{box-shadow:0 0 0 3px rgba(255,236,170,.8),0 0 46px 10px rgba(255,200,80,.68),0 12px 26px rgba(0,0,0,.4)}}
.adv-day-main{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;min-width:0}
.adv-name{margin:0;font-family:var(--display);font-weight:600;font-size:clamp(26px,7.6vw,32px);line-height:1.1;color:var(--gold);text-wrap:balance}
.adv-line{margin:0;font-size:17px;line-height:1.35;color:#e8eefa;max-width:28ch;text-wrap:balance}
.adv-acts{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:6px}
.adv-act{display:inline-flex;align-items:center;gap:7px;min-height:42px;padding:0 16px 0 12px;border-radius:999px;font-weight:700;font-size:14.5px;color:#fff;
  background:linear-gradient(#26406b,#172848);border:1.5px solid var(--line2);transition:transform .12s,background .2s,border-color .2s,color .2s}
.adv-act svg{color:var(--gold)}
.adv-act[data-a="kind"]{border-color:rgba(70,197,147,.55)}
.adv-act[data-a="kind"] svg{color:#6fe3a5}
.adv-act:active{transform:scale(.96)}
.adv-act.on{background:linear-gradient(#f3d27c,#dcae45);border-color:transparent;color:var(--gold-ink)}
.adv-act.on svg{color:var(--gold-ink)}
.adv-more{display:grid;grid-template-rows:0fr;width:100%;transition:grid-template-rows .38s ease}
.adv-more.open{grid-template-rows:1fr}
.adv-more>div{min-height:0;overflow:hidden}
.adv-more .sv-host{margin-top:0}
.adv-more .sv{margin-top:8px}
.adv-fact{margin:8px 0 0;padding:14px 16px;border-radius:18px;text-align:left;font-size:16.5px;line-height:1.45;color:#fff;background:linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.03));border:1.5px solid rgba(233,196,106,.5);box-shadow:0 6px 18px rgba(0,0,0,.25)}
.adv-fact small{display:block;margin-bottom:4px;font-size:12.5px;font-weight:700;color:var(--gold)}
.adv-shut{margin-top:2px;min-height:36px;padding:0 14px;border-radius:999px;font-size:13px;font-weight:600;color:var(--muted);background:none}
.adv-shut:active{color:#fff}
@media (orientation:landscape) and (max-height:480px){
  .adv-day{flex-direction:row;flex-wrap:nowrap;align-items:center;justify-content:center;text-align:left;gap:6px 18px;padding:0}
  .adv-day-stage,.adv-day.more .adv-day-stage{--st:min(160px,42dvh);margin:0}
  .adv-day-main{align-items:flex-start;flex:1;gap:6px}
  .adv-line{font-size:16px;max-width:none}
  .adv-acts{justify-content:flex-start;margin-top:2px}
}

/* door 25: solid shining gold, nothing like the others */
.adv-cell.adv-d25{box-shadow:0 0 0 1.5px #fff2b8,0 0 calc(var(--u)*.16) rgba(255,208,70,.85),0 0 calc(var(--u)*.4) rgba(255,190,40,.45)}
.adv-d25 .adv-face{background:linear-gradient(135deg,#8a5a08 0,#f6cf5a 16%,#fff7c9 28%,#e8b02c 42%,#b97d0c 55%,#ffe27a 70%,#fffbe0 80%,#d9980f 100%)}
.adv-shine{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.adv-shine::before{content:"";position:absolute;top:-30%;bottom:-30%;left:-70%;width:45%;transform:skewX(-20deg);
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent);animation:adv-shine 3.2s ease-in-out infinite}
@keyframes adv-shine{0%,35%{left:-70%}80%,100%{left:150%}}
.adv-shine i{position:absolute;width:calc(var(--u)*.11);height:calc(var(--u)*.11);background:#fff;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);animation:adv-twinkle 2.4s ease-in-out infinite}
.adv-shine i:nth-child(1){left:14%;top:16%}
.adv-shine i:nth-child(2){right:16%;top:36%;animation-delay:.8s}
.adv-shine i:nth-child(3){left:26%;bottom:13%;animation-delay:1.6s}
@keyframes adv-twinkle{0%,100%{transform:scale(.15);opacity:0}45%{transform:scale(1);opacity:1}}
.adv-d25.adv-locked .adv-face::after{background:rgba(60,35,0,.1)}
/* reduced motion: no swinging, hopping or flying; doors and pop-ups just fade */
@media (prefers-reduced-motion:reduce){
  .adv-shine::before,.adv-shine i,.adv-rays,.adv-thing,.adv-thing svg,.adv-kept,.adv-hat svg,.adv-stops i.today.wait,.adv-pz.bump{animation:none}
  .adv-today.adv-ready,.adv-today.adv-ready::after,.adv-today.adv-ready .adv-3d{animation:none}
  .adv-door{transition:opacity .3s ease}
  .adv-open .adv-door{transform:none;opacity:0}
  .adv-opening .adv-door{animation:none}
  .adv-opening .adv-in{animation:adv-fade .35s ease-out both}
  .adv-opening .adv-in-art svg{animation:none}
  .adv-flash,.adv-fx{display:none}
  .adv-hat,.adv-rail b,.adv-day-stage,.adv-more{transition:none}
  .adv-shake .adv-door{animation:none}
}
@keyframes adv-fade{from{opacity:0}to{opacity:1}}
`);

  /* ---------- season + saved doors ---------- */
  function season() {
    const n = App.now();
    /* Dec 26 to 31 still belongs to the Christmas that just happened, so the calendar stays fully open */
    const late = n.getMonth() === 11 && n.getDate() > 25;
    const year = late ? n.getFullYear() : App.xmas().getFullYear();
    const inDec = n.getFullYear() === year && n.getMonth() === 11;
    const unlocked = inDec ? Math.min(25, n.getDate()) : 0;
    const today = inDec && n.getDate() <= 25 ? n.getDate() : 0;
    const toStart = Math.round((new Date(year, 11, 1) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
    return { year: year, unlocked: unlocked, today: today, toStart: toStart };
  }
  let yearWait = false, heldDoors = [];
  /* the year it is on the server (Firebase), or 0 when that cannot be known or this phone's clock is more than a day off */
  function serverYear() {
    if (!(App.cloud && App.cloud.database)) return Promise.resolve(0);
    const wait = new Promise(res => setTimeout(() => res(null), 20000));
    return Promise.race([App.cloud.database().then(db => db.ref('.info/serverTimeOffset').once('value')).then(v => v.val()), wait])
      .then(off => (typeof off === 'number' && Math.abs(off) <= 864e5) ? new Date(Date.now() + off).getFullYear() : 0);
  }
  function openedSet(s) {
    if (DEMO === 'open' || DEMO === 'openall') {
      const demo = new Set();
      for (let d = 1; d <= s.unlocked; d++) if (DEMO === 'openall' || d !== s.today) demo.add(d);
      return demo;
    }
    /* A new season starts with every door shut again. The saved doors are the whole group's, so this is careful:
       it only goes forward (never back to an older year), only by one year, only once December of the new year has really
       started, and in a group only when the server's clock agrees. A wrong clock on one phone then cannot wipe everybody's doors,
       and phones either side of New Year no longer undo each other. */
    const y = App.store.get('adventYear', null);
    if (y == null) App.store.set('adventYear', s.year);
    else if (s.year > y) {
      if (s.year === y + 1 && s.unlocked > 0 && !yearWait) {
        const go = () => {
          App.store.set('advent', {}); App.store.set('adventYear', s.year);
          const d = heldDoors; heldDoors = []; yearWait = false; d.forEach(saveOpened);
          if (App.currentPage() === 'advent') App.refresh();
        };
        if (!(App.space && App.space())) go();
        else {
          yearWait = true;
          serverYear().then(sy => { if (sy === s.year) go(); else yearWait = false; }).catch(() => { yearWait = false; });
        }
      }
      return new Set(yearWait ? heldDoors.filter(d => d >= 1 && d <= s.unlocked) : []);
    }
    const all = App.store.get('advent', {}) || {}, mine = Array.isArray(all[App.me()]) ? all[App.me()] : [];
    return new Set(mine.filter(d => d >= 1 && d <= s.unlocked));
  }
  function saveOpened(day) {
    if (DEMO === 'open' || DEMO === 'openall') return;
    if (yearWait) { if (heldDoors.indexOf(day) < 0) heldDoors.push(day); return; }
    let all = App.store.get('advent', {});
    if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
    const me = App.me(), mine = Array.isArray(all[me]) ? all[me] : [];
    if (mine.indexOf(day) < 0) mine.push(day);
    all[me] = mine.sort((a, b) => a - b);
    App.store.set('advent', all);
  }
  function status(s, mine) {
    if (!s.unlocked) return { t: s.toStart === 1 ? 'First door opens tomorrow' : 'First door opens in ' + s.toStart + ' days', on: false };
    if (s.today && !mine.has(s.today)) return { t: 'Door ' + s.today + ' is ready', on: true };
    const wait = [];
    for (let d = 1; d <= s.unlocked; d++) if (!mine.has(d)) wait.push(d);
    if (wait.length) return { t: wait.length === 1 ? 'Door ' + wait[0] + ' is waiting' : wait.length + ' doors are waiting', on: true };
    if (s.unlocked >= 25) return { t: 'Every door is open', on: false };
    return { t: 'Door ' + (s.unlocked + 1) + ' opens tomorrow', on: false };
  }

  /* ---------- streak and path ----------
     "On the day" means you opened a door on its own date. That is kept only on this device, per person and group
     (key advMeta: { "group|year|Name": { on: [days], seen: last day the path showed } }), so nobody else can see it.
     The streak counts days in a row ending today, or yesterday while today's door is still shut. */
  const META = 'advMeta';
  const NOWRITE = () => DEMO === 'open' || DEMO === 'openall';
  const metaKey = s => (App.space() || '') + '|' + s.year + '|' + (App.me() || '');
  function getMeta(s) {
    const all = App.store.raw.get(META, null), m = all && typeof all === 'object' && !Array.isArray(all) ? all[metaKey(s)] : null;
    return { on: m && Array.isArray(m.on) ? m.on.filter(d => d >= 1 && d <= 25) : [], seen: m && +m.seen > 0 ? +m.seen : 0 };
  }
  function putMeta(s, m) {
    if (NOWRITE()) return;
    let all = App.store.raw.get(META, null);
    if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
    all[metaKey(s)] = m;
    App.store.raw.set(META, all);
  }
  function markOnDay(s, day) {
    if (!day || day !== s.today) return;
    const m = getMeta(s);
    if (m.on.indexOf(day) < 0) { m.on.push(day); m.on.sort((a, b) => a - b); putMeta(s, m); }
  }
  function streak(s) {
    const on = new Set(getMeta(s).on);
    let d = s.today ? (on.has(s.today) ? s.today : s.today - 1) : s.unlocked >= 25 ? 25 : 0, n = 0;
    while (d >= 1 && on.has(d)) { n++; d--; }
    return n;
  }
  /* where the hat sits on the path, 0 to 1 */
  const pathPos = s => s.today ? s.today : s.unlocked >= 25 ? 25 : 1;
  const frac = d => (Math.max(1, Math.min(25, d)) - 1) / 24;

  /* ---------- page ---------- */
  let timers = [], cur = null, lastNudge = 0, lastNudgeDay = 0, demoDone = false, dragEnd = 0;
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function label(day, st) {
    return 'Door ' + day + (st === 'locked' ? ', locked. Opens December ' + day : st === 'open' ? ', open' : ', ready to open');
  }
  function doorHTML(day, i, s, mine) {
    const last = day === 25;
    const st = mine.has(day) ? 'open' : day <= s.unlocked ? 'ready' : 'locked';
    const cls = 'adv-cell ' + (last ? 'adv-gold' : 'adv-c' + COLOR[i]) + ' adv-t' + (last ? 0 : FACE[i]) + ' adv-p' + (last ? 2 : TEX[i]) + ' adv-' + st + (day === s.today ? ' adv-today' : '') + (last ? ' adv-d25' : '');
    return '<button type="button" class="' + cls + '" data-day="' + day + '" aria-label="' + label(day, st) + '"><span class="adv-3d">' +
      '<span class="adv-in"><span class="adv-in-art">' + (App.illus ? App.illus(THINGS[day][0], 56) : App.icon(THINGS[day][0])) + '</span><b class="adv-in-n">' + day + '</b></span>' +
      '<span class="adv-door"><span class="adv-face">' + (last ? '<span class="adv-shine"><i></i><i></i><i></i></span>' : '') + '<i class="adv-hinge"></i><i class="adv-hinge b"></i>' +
      '<span class="adv-num">' + day + '</span><span class="adv-motif">' + App.icon(last ? 'star' : MOTIF[i % MOTIF.length]) + '</span>' +
      '<span class="adv-lock">' + App.icon('lock') + '</span></span></span></span></button>';
  }

  function render(root) {
    flushDoors();                                  /* anything still waiting from a drag goes in before the doors are read */
    const s = season(), mine = openedSet(s);
    cur = { s: s, mine: mine, root: root };
    if (s.today && mine.has(s.today)) markOnDay(s, s.today);          /* today's door can only have been opened today */
    const pos = pathPos(s), m0 = getMeta(s), fromPos = DEMO || !m0.seen || m0.seen >= pos ? pos : m0.seen;
    root.innerHTML = '<div class="adv">' +
      '<header class="adv-head"><div class="adv-ttl"><h1 class="adv-title">Advent calendar</h1><p class="adv-status" aria-live="polite"></p></div>' +
      '<button type="button" class="btn sm adv-pz" aria-label="My things"></button>' +
      '<div class="adv-prog"><span class="adv-streak"></span><div class="adv-trk" style="--f:' + frac(fromPos).toFixed(4) + '" role="img" aria-label="">' +
      '<i class="adv-rail"><b></b></i><span class="adv-stops">' + Array.from({ length: 25 }, () => '<i></i>').join('') + '</span>' +
      '<span class="adv-hat">' + (App.illus ? App.illus('hat', 28) : App.icon('hat', 24)) + '</span></div></div></header>' +
      '<div class="adv-stage"><div class="adv-board"><div class="adv-grid">' +
      ORDER.map((d, i) => doorHTML(d, i, s, mine)).join('') + doorHTML(25, 24, s, mine) +
      '</div></div></div></div>';
    paintStatus(); paintStops(); paintPill();
    /* the hat rides to today's stop (one notch a day) */
    if (fromPos !== pos) {
      const trk = $('.adv-trk', root), hat = $('.adv-hat', root);
      later(() => { if (!trk.isConnected) return; hat.classList.add('go'); trk.style.setProperty('--f', frac(pos).toFixed(4)); }, App.reduced ? 0 : 650);
      later(() => hat.classList.remove('go'), App.reduced ? 10 : 2300);
    }
    if (pos !== m0.seen) { m0.seen = pos; putMeta(s, m0); }
    if (!App.store.raw.get('advHint', false)) { App.store.raw.set('advHint', true); later(() => App.ui.toast('Tip: drag across doors to open or close them.'), 900); }
    $('.adv-pz', root).addEventListener('click', () => { if (App.prizes) App.prizes.shelf(); });
    /* press and drag across the doors: the closed ones open, or the open ones close, depending on the door you started on */
    (function () {
      const grid = $('.adv-grid', root);
      let st = null;
      const cellAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('.adv-cell') : null; };
      const apply = c => { if (st.seen.has(c)) return; st.seen.add(c); setDoor(c, +c.dataset.day, st.mode === 'open', true); };
      grid.addEventListener('pointerdown', e => {
        const c = e.target.closest('.adv-cell');
        if (!c || e.button) return;
        st = { x: e.clientX, y: e.clientY, c: c, mode: c.classList.contains('adv-open') ? 'close' : 'open', on: false, seen: new Set() };
      });
      grid.addEventListener('pointermove', e => {
        if (!st) return;
        if (!st.on) {
          if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < 12) return;     /* a tap is not a drag */
          st.on = true; try { grid.setPointerCapture(e.pointerId); } catch (x) {}
          apply(st.c);
        }
        const c = cellAt(e.clientX, e.clientY);
        if (c) apply(c);
      });
      const end = () => { if (st && st.on) { dragEnd = Date.now(); flushDoors(); } st = null; };
      grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', end);
    })();
    $('.adv-grid', root).addEventListener('click', e => {
      const cell = e.target.closest('.adv-cell');
      if (!cell || Date.now() - dragEnd < 150) return;
      const day = +cell.dataset.day;
      if (cell.classList.contains('adv-locked')) nudge(cell, day);
      else if (cell.classList.contains('adv-opening')) return;
      else if (cell.classList.contains('adv-open')) showDay(day);
      else openDoor(cell, day);
    });
    $('.adv-grid', root).addEventListener('animationend', e => {
      if (e.animationName === 'adv-shake') { const c = e.target.closest('.adv-cell'); if (c) c.classList.remove('adv-shake'); }
    });
    armMidnight();
    document.addEventListener('visibilitychange', onVisible);
    /* test hooks that open a sheet run once per page load */
    if (demoDone) return;
    demoDone = true;
    if (/^day\d+$/.test(DEMO)) later(() => showDay(Math.max(1, Math.min(25, +DEMO.slice(3)))), 50);
  }
  /* the gold dots (doors you opened), the white rings (doors waiting), the streak, and the My things button */
  function paintStops() {
    if (!cur) return;
    const s = cur.s, root = cur.root, dots = root.querySelectorAll('.adv-stops i');
    dots.forEach((el, i) => {
      const d = i + 1;
      el.className = (d === 25 ? 'end ' : '') + (cur.mine.has(d) ? 'on' : d <= s.unlocked ? 'wait' : 'lock') + (d === s.today ? ' today' : '');
      if (d === 25 && !el.firstChild) el.innerHTML = App.illus ? App.illus('star', 22) : App.icon('star', 20);
    });
    $('.adv-hat', root).classList.toggle('fin', cur.mine.has(25));       /* the hat has reached the star */
    const n = streak(s), chip = $('.adv-streak', root);
    chip.className = 'adv-streak' + (n > 0 ? ' on' : '');
    chip.innerHTML = (App.illus ? App.illus('candle', 20) : App.icon('candle', 18)) + (n > 0 ? '<b>' + n + '</b><small>day streak</small>' : '<small>Start a streak</small>');
    chip.setAttribute('aria-label', n > 0 ? n + (n === 1 ? ' day' : ' days') + ' in a row' : 'No streak yet. Open today\u2019s door to start one.');
    const pos = pathPos(s), open = cur.mine.size;
    $('.adv-trk', root).setAttribute('aria-label', s.today ? 'Day ' + s.today + ' of 25. ' + open + ' doors open.' : open + ' doors open.');
  }
  function paintPill(bump) {
    if (!cur) return;
    const b = $('.adv-pz', cur.root); if (!b) return;
    const days = App.prizes && App.prizes.days ? App.prizes.days(cur.s.year) : [];
    b.innerHTML = '<span class="adv-pz-st">' + (days.length ? days.slice(-3).map(d => '<i>' + (App.illus ? App.illus(THINGS[d][0], 20) : '') + '</i>').join('') : App.icon('trophy', 18, 'trophy')) + '</span>' +
      '<span class="adv-pz-t">My things</span><b class="adv-pz-n">' + days.length + '</b>';
    if (bump && !App.reduced) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }
  /* sparks of light and snow. big = door 25. Returns the markup. */
  function sparks(u, n, big) {
    const cols = big ? ['#ffd24a', '#ffe9a8', '#fff', '#ff6070', '#3ee6a0', '#fff'] : ['#ffd24a', '#ffe9a8', '#fff', '#fff', '#ffc63c'];
    let h = '<span class="adv-fx">';
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, dist = u * (.4 + Math.random() * .8), x = Math.cos(a) * dist, y = Math.sin(a) * dist * .9 - u * .25;
      h += '<i style="--x:' + x.toFixed(1) + 'px;--y:' + y.toFixed(1) + 'px;--fall:' + (u * (.3 + Math.random() * .5)).toFixed(1) + 'px;--s:' + Math.max(5, u * (.06 + Math.random() * .09)).toFixed(1) +
        'px;--c:' + cols[i % cols.length] + ';--t:' + (.85 + Math.random() * .5).toFixed(2) + 's;--d:' + (.12 + Math.random() * .22).toFixed(2) + 's"></i>';
    }
    return h + '</span>';
  }
  function burst(cell) {
    if (App.reduced) return;
    const r = cell.getBoundingClientRect(), big = cell.classList.contains('adv-d25');
    cell.insertAdjacentHTML('beforeend', '<i class="adv-flash"></i>' + sparks(Math.min(r.width, r.height) * (big ? .9 : 1.15), big ? 34 : 20, big));
    later(() => cell.querySelectorAll('.adv-flash,.adv-fx').forEach(e => e.remove()), 1800);
  }
  function paintStatus() {
    if (!cur) return;
    const el = $('.adv-status', cur.root), st = status(cur.s, cur.mine);
    if (!el) return;
    el.className = 'adv-status' + (st.on ? ' on' : '');
    el.innerHTML = '<i></i><span>' + App.esc(st.t) + '</span>';
  }
  /* re-draw when the date rolls over so the next door unlocks without a reload */
  function armMidnight() {
    const n = App.now(), next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 2);
    later(function tick() {
      if (App.currentPage() !== 'advent') return;
      if (App.ui.sheetOpen()) later(tick, 20000); else App.refresh();
    }, Math.min(next - n, 2e9));
  }

  /* coming back to the app the next morning: catch up without waiting for the timer */
  function onVisible() {
    if (document.hidden || !cur || App.ui.sheetOpen()) return;
    const s = season();
    if (s.year !== cur.s.year || s.unlocked !== cur.s.unlocked || s.today !== cur.s.today) App.refresh();
  }

  function nudge(cell, day) {
    cell.classList.remove('adv-shake');
    void cell.offsetWidth;
    cell.classList.add('adv-shake');
    const t = Date.now();
    if (day !== lastNudgeDay || t - lastNudge > 1800) { App.ui.toast('Opens December ' + day); lastNudge = t; lastNudgeDay = day; }
  }
  function saveClosed(day) {
    if (DEMO === 'open' || DEMO === 'openall') return;
    const all = App.store.get('advent', {});
    if (!all || typeof all !== 'object' || Array.isArray(all)) return;
    const me = App.me();
    if (Array.isArray(all[me])) { all[me] = all[me].filter(d => d !== day); App.store.set('advent', all); }
  }
  /* Dragging across doors changes the screen at once, but the shared copy is written ONCE when the finger lifts (not once per door,
     which would send a flood of updates to everybody else's phone). held: day -> open or closed; the last word on a door wins. */
  let held = null, heldT = 0;
  function hold(day, open) {
    (held = held || new Map()).set(day, open);
    clearTimeout(heldT); heldT = setTimeout(flushDoors, 2500);          /* safety net: if the lift is never seen, it still gets saved */
  }
  function flushDoors() {
    clearTimeout(heldT); heldT = 0;
    if (!held) return;
    const m = held; held = null;
    if (DEMO === 'open' || DEMO === 'openall') return;
    let all = App.store.get('advent', {});
    if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
    const me = App.me(), had = Array.isArray(all[me]), mine = had ? all[me].slice() : [];
    let changed = false;
    m.forEach((open, day) => {
      const i = mine.indexOf(day);
      if (open && i < 0) { mine.push(day); changed = true; } else if (!open && i >= 0) { mine.splice(i, 1); changed = true; }
    });
    if (!changed) return;
    all[me] = mine.sort((a, b) => a - b);
    App.store.set('advent', all);                                      /* one save, so one update goes out */
  }
  addEventListener('pagehide', flushDoors);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushDoors(); });
  /* open or close one door without the pop-up (used when dragging across doors, and by "Close this door") */
  function setDoor(cell, day, open, drag) {
    if (!cur || cell.classList.contains('adv-locked')) return;
    const isOpen = cell.classList.contains('adv-open');
    if (open === isOpen) return;
    if (open) {
      cur.mine.add(day); if (drag) hold(day, true); else saveOpened(day); markOnDay(cur.s, day); if (App.prizes) App.prizes.collect(cur.s.year, day);
      cell.classList.remove('adv-ready'); cell.classList.add('adv-open', 'adv-opening');
      later(() => cell.classList.remove('adv-opening'), App.reduced ? 80 : 1000);
    } else {
      cur.mine.delete(day); if (drag) hold(day, false); else saveClosed(day);
      cell.classList.remove('adv-open', 'adv-opening'); cell.classList.add('adv-ready');
    }
    cell.setAttribute('aria-label', label(day, open ? 'open' : 'ready'));
    paintStatus(); paintStops(); paintPill(open);
  }
  /* a tap: the door swings open, light pours out, then the picture comes up */
  function openDoor(cell, day) {
    cur.mine.add(day);
    saveOpened(day); markOnDay(cur.s, day);
    if (App.prizes) App.prizes.collect(cur.s.year, day);
    cell.classList.remove('adv-ready');
    cell.classList.add('adv-open', 'adv-opening');
    cell.setAttribute('aria-label', label(day, 'open'));
    burst(cell);
    paintStatus(); paintStops(); paintPill(true);
    later(() => cell.classList.remove('adv-opening'), App.reduced ? 80 : 1800);
    later(() => { if (!App.ui.sheetOpen()) showDay(day); }, App.reduced ? 80 : 1150);
  }

  function showDay(day) {
    const t = THINGS[day], s = season(), esc = App.esc;
    if (App.prizes) App.prizes.collect(s.year, day);
    const still = App.illus ? App.illus(t[0], 150) : App.icon(t[0], 110);
    /* each door has its own short animation; the 8-bit look and reduced motion keep the drawn picture */
    const useGif = !App.reduced, eb = document.documentElement.classList.contains('eightbit');
    const art = useGif ? '<img class="adv-gif" alt="" decoding="async" src="assets/advent/door-' + ('0' + day).slice(-2) + (eb ? '-8bit' : '') + '.gif">' : still;
    App.ui.sheet({
      title: 'December ' + day, cls: 'adv-day-sheet',
      onClose() { if (App.rate) App.rate.maybe(); },          /* a door was opened and enjoyed: a good moment for Apple's review prompt (iPhone app only) */
      html: '<div class="adv-day"><div class="adv-day-stage"><i class="adv-rays"></i><div class="adv-thing' + (useGif ? ' gifb' : '') + '">' + art + '</div>' +
        '<span class="adv-kept" title="Saved in My things">' + App.icon('check', 17) + '</span></div>' +
        '<div class="adv-day-main"><h3 class="adv-name">' + esc(t[1]) + '</h3><p class="adv-line">' + esc(LINES[day] || '') + '</p>' +
        '<div class="adv-acts"><button type="button" class="adv-act" data-a="fact">' + App.icon('bulb', 18) + 'Fun fact</button>' +
        (App.service ? '<button type="button" class="adv-act" data-a="kind">' + App.icon('heart', 18) + 'Do something kind</button>' : '') + '</div>' +
        '<div class="adv-more"><div></div></div>' +
        '<button type="button" class="adv-shut" id="advShut">Close this door</button></div></div>',
      onMount(el, close) {
        const gi = el.querySelector('.adv-gif'); if (gi) gi.onerror = () => { const h = gi.parentNode; if (h) h.innerHTML = still; };
        const sh = el.querySelector('#advShut');
        if (sh) sh.onclick = () => { close(); const c = document.querySelector('.adv-cell[data-day="' + day + '"]'); if (c) setDoor(c, day, false); };
        /* the real fact and the day of service sit behind two small buttons, one open at a time */
        const root = el.querySelector('.adv-day'), more = el.querySelector('.adv-more'), box = more.firstElementChild, acts = Array.from(el.querySelectorAll('.adv-act'));
        let shown = '';
        acts.forEach(b => b.onclick = () => {
          const a = b.dataset.a;
          if (shown === a) { shown = ''; more.classList.remove('open'); root.classList.remove('more'); }
          else {
            shown = a;
            if (a === 'fact') box.innerHTML = '<p class="adv-fact"><small>Fun fact</small>' + esc(t[2]) + '</p>';
            else { box.innerHTML = '<div class="sv-host"></div>'; App.service.panel(box.firstChild, s.year, day); }
            more.classList.add('open'); root.classList.add('more');
            later(() => { if (more.isConnected && more.scrollIntoView) more.scrollIntoView({ block: 'nearest', behavior: App.reduced ? 'auto' : 'smooth' }); }, 420);
          }
          acts.forEach(x => x.classList.toggle('on', x.dataset.a === shown));
        });
        if (day === 25 && !App.reduced) later(() => { const st = el.querySelector('.adv-day-stage'); if (st) { st.insertAdjacentHTML('beforeend', sparks(st.offsetWidth * .9, 36, true)); later(() => st.querySelectorAll('.adv-fx').forEach(e => e.remove()), 1800); } }, 260);
      }
    });
  }

  App.pages.advent = {
    render: render,
    /* only my own doors matter here: other people opening and closing theirs never redraws this screen */
    sig() { const all = App.store.get('advent', {}); return App.sig('adventYear') + '\u0001' + JSON.stringify(all && typeof all === 'object' ? all[App.me()] || null : null); },
    leave() { flushDoors(); timers.forEach(clearTimeout); timers = []; cur = null; document.removeEventListener('visibilitychange', onVisible); },
    /* the grid is sized with container units, so there is nothing to rebuild */
    onResize() {}
  };
})();
