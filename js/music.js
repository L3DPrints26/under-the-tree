/* Under the Tree — music. Real recordings, streamed. Tap the song to pick from the list. */
(function () {
  'use strict';
  const A = window.App, $ = A.$, $$ = A.$$;
  const BASE = 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/';
  /* Every song: title, key (a saved "hide" or a list is stored under the key, so keys never change), file in assets/music/, genre tags,
     who made it, license ('pd' public domain, 'cc' Creative Commons BY 4.0) and where it came from. 'inc' = the name on incompetech.com,
     used only if the saved copy will not play. Each song is in exactly one of Upbeat or Chill. The mp3s are loudness-matched (about
     -16 LUFS), trimmed and faded, so no song is louder than another. Licence proof for every file: assets/music/CREDITS.md
     Cut from the list on 2026-12-11 because they were not real carols (the mp3s are still saved in assets/music/): Frost Waltz, Winter Chimes,
     Dance of the Sugar Plum Fairy. To bring one back, add its line here again. */
  const KM = 'Kevin MacLeod', AF = 'U.S. Air Force Band', AFSRC = 'https://www.music.af.mil/Multimedia/Music/Public-Domain-Music/';
  const cm = f => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(f.replace(/ /g, '_'));
  const S = (t, k, f, g, by, lic, src, inc) => ({ t: t, k: k, f: f, g: g.split(' '), by: by, lic: lic, src: src || '', inc: inc || '' });
  const K = (t, k, f, g) => S(t, k, f, g, KM, 'cc', '', k);
  const U = (t, k, f, g, by, file) => S(t, k, f, g, by || AF, 'pd', file ? cm(file) : AFSRC);
  const TRACKS = [
    K('Jingle Bells', 'Jingle Bells', 'jingle-bells', 'classic upbeat band instrumental'), K('Deck the Halls', 'Deck the Halls A', 'deck-the-halls-a', 'classic chill instrumental'),
    K('Silent Night', 'Silent Night', 'silent-night', 'classic chill instrumental'), K('O Holy Night', 'Oh Holy Night', 'oh-holy-night', 'classic chill instrumental'),
    K('Angels We Have Heard on High', 'Angels We Have Heard', 'angels-we-have-heard', 'classic chill instrumental'), K('Up on the Housetop', 'Up on a Housetop', 'up-on-a-housetop', 'classic upbeat jazz instrumental'),
    K('It Came Upon a Midnight Clear', 'It Came Upon a Midnight Clear', 'midnight-clear', 'classic chill instrumental'), K('What Child Is This', 'Greensleeves', 'greensleeves', 'classic chill instrumental'),
    K('O Come, All Ye Faithful', 'Adeste Fideles Shorter', 'adeste-fideles', 'classic chill instrumental'),
    K('We Wish You a Merry Christmas', 'We Wish You', 'we-wish-you', 'classic upbeat instrumental'), K('Oh Little Town of Bethlehem', 'Bethlehem', 'bethlehem', 'classic chill instrumental'), K('Oh Christmas Tree', 'Oh Xmas', 'oh-christmas-tree', 'classic upbeat jazz instrumental'),
    /* band recordings by the United States Air Force bands (public domain); only saved inside the app */
    U('Joy to the World', 'USAF Joy to the World', 'joy-to-the-world', 'classic upbeat band'), U('Hark! The Herald Angels Sing', 'USAF Hark Herald', 'hark-herald-angels', 'classic upbeat band'),
    U('The First Noel', 'USAF First Noel', 'first-noel', 'classic chill band'), U('Away in a Manger', 'USAF Away in a Manger', 'away-in-a-manger', 'classic chill band'),
    U('We Three Kings', 'USAF We Three Kings', 'we-three-kings', 'classic chill band'), U('O Come, O Come Emmanuel', 'USAF O Come Emmanuel', 'o-come-emmanuel', 'classic chill band'),
    U('God Rest Ye Merry, Gentlemen', 'USAF God Rest Ye', 'god-rest-ye', 'classic upbeat band'),
    U('Carol of the Bells', 'USAF Carol of the Bells', 'carol-of-the-bells', 'classic upbeat band'), U('Good King Wenceslas', 'USAF Good King Wenceslas', 'good-king-wenceslas', 'classic chill band'),
    /* added with the genre lists */
    K('Christmas Rap', 'Christmas Rap', 'christmas-rap', 'rap upbeat'), K("Jesu, Joy of Man's Desiring", 'Jesu', 'jesu-joy', 'classic chill instrumental'),
    K('Nouvelle Noel', 'Nouvelle Noel', 'nouvelle-noel', 'upbeat instrumental'), K('O Come, All Ye Faithful (Waltz)', 'Adeste Fideles Waltz', 'adeste-waltz', 'classic chill instrumental'),
    K('Jingle Bells (Big Show)', 'Jingle Bells 3', 'jingle-bells-marching', 'classic upbeat instrumental'), K('Jingle Bells (Calm)', 'Jingle Bells Calm', 'jingle-bells-calm', 'classic chill instrumental'),
    K('Angels We Have Heard (Piano)', 'Angels We Have Heard (piano)', 'angels-piano', 'classic chill instrumental'), K('Deck the Halls (Sing-Along)', 'Deck the Halls B', 'deck-the-halls-b', 'classic upbeat instrumental'),
    U('Good King Wenceslas (Big Band)', 'AON Good King Wenceslas', 'gkw-big-band', 'classic upbeat jazz band', 'U.S. Air Force Airmen of Note', 'Good King Wenceslas and His Merry Band - Airmen of Note - United States Air Force Band.mp3'),
    U('Away in a Manger (Big Band)', 'AON Away in a Manger', 'manger-big-band', 'classic chill jazz band', 'U.S. Air Force Airmen of Note', 'Away in a Manger - Airmen of Note - United States Air Force Band.mp3'),
    U('Oh Christmas Tree (Big Band)', 'AON O Christmas Tree', 'tannenbaum-big-band', 'classic upbeat jazz band', 'U.S. Air Force Airmen of Note', 'O Christmas Tree - Airmen of Note - United States Air Force Band.mp3'),
    U('We Three Kings (Big Band)', 'AON We Three Kings', 'three-kings-big-band', 'classic chill jazz band', 'U.S. Air Force Airmen of Note', 'We Three Kings - Airmen of Note - United States Air Force Band.mp3'),
    U('Joy to the World (Diplomats)', 'DIP Joy to the World', 'joy-diplomats', 'classic upbeat band', 'U.S. Air Force Diplomats', 'Joy to the World - Diplomats - United States Air Force Band.mp3'),
    U('Silent Night (Choir)', 'SS Silent Night', 'silent-night-choir', 'classic chill choir', 'U.S. Air Force Singing Sergeants', 'Silent Night (1990) - Singing Sergeants - United States Air Force Band.mp3'),
    U('Jingle Bells (Starlifter)', 'SL Jingle Bells', 'jingle-bells-starlifter', 'classic upbeat band', 'U.S. Air Force Band of Mid-America', 'Jingle Bells (2020) - Starlifter and Roots in Blue - United States Air Force Band of Mid-America.mp3'),
    U('Coventry Carol', 'ARMY Coventry Carol', 'coventry-carol', 'classic chill choir', 'U.S. Army Band (Chorus)', 'U.S. Army Band - Coventry Carol.ogg'),
    U("Lo, How a Rose E'er Blooming", 'ARMY Lo How a Rose', 'lo-how-a-rose', 'classic chill choir', 'U.S. Army Band (Chorus)', 'U.S. Army Band - Lo How a Rose.ogg'),
    U('This Endris Night', 'ARMY This Endris Night', 'this-endris-night', 'classic chill choir', 'U.S. Army Band (Chorus)', 'U.S. Army Band - This Endris Night.ogg'),
    U('A la Nanita Nana', 'ARMY Nanita Nana', 'nanita-nana', 'classic chill choir', 'U.S. Army Band (Chorus)', 'U.S. Army Band - A la Nanita Nana.ogg'),
    U('Here We Come A-Wassailing', 'ARMY Wassailing', 'wassailing', 'classic upbeat choir', 'U.S. Army Band (Chorus)', 'U.S. Army Band - Here We Come A-wassailing.ogg'),
    U('O Tannenbaum', 'ARMY O Tannenbaum', 'o-tannenbaum', 'classic chill choir', 'U.S. Army Band (Chorus)', 'U.S. Army Band - O Tannenbaum.ogg'),
    U('In the Bleak Midwinter', 'STELLAR Bleak Midwinter', 'bleak-midwinter', 'classic chill band instrumental', 'U.S. Air Force Stellar Brass', 'In the Bleak Midwinter - Stellar Brass - United States Air Force Band of the Rockies.mp3')
    /* NEW_TRACKS */
  ];
  const GENRES = [['all', 'All songs'], ['classic', 'Classic'], ['upbeat', 'Upbeat'], ['chill', 'Chill'], ['jazz', 'Jazz'], ['choir', 'Choir'], ['instrumental', 'Instrumental'], ['band', 'Band'], ['rap', 'Rap']];
  const keyIdx = k => { for (let i = 0; i < TRACKS.length; i++) if (TRACKS[i].k === k) return i; return -1; };
  /* 'auto' lets the browser start fetching a song the moment it is chosen. A second, silent player fetches
     the next song ahead of time, so skipping does not start from zero. */
  const audio = new Audio(); audio.preload = 'auto';
  const ahead = new Audio(); ahead.preload = 'auto'; ahead.muted = true;
  /* The songs are saved inside the app, so they play with no internet. If one is missing, the same song is
     fetched from incompetech.com instead (only the Kevin MacLeod ones have a copy there). */
  const wrap = i => (i + TRACKS.length) % TRACKS.length;
  const remote = i => { const t = TRACKS[wrap(i)]; return t.inc ? BASE + encodeURIComponent(t.inc) + '.mp3' : ''; };
  const url = i => 'assets/music/' + TRACKS[wrap(i)].f + '.mp3';
  let usingRemote = -1;
  let loading = false;
  const prefs = Object.assign({ on: true, vol: 0.6, repeat: false, skip: {}, lists: [] }, A.store.get('music', {}));
  if (!prefs.skip || typeof prefs.skip !== 'object') prefs.skip = {};
  /* my own lists live on this device only (the 'music' key is never synced to the group) */
  if (!Array.isArray(prefs.lists)) prefs.lists = [];
  prefs.lists = prefs.lists.filter(l => l && typeof l.id === 'string' && typeof l.name === 'string').map(l => ({ id: l.id, name: l.name.slice(0, 30), songs: Array.isArray(l.songs) ? l.songs.filter(k => keyIdx(k) >= 0) : [] }));
  /* the old filter chips were Upbeat ('up') and Calm ('calm'); they became Upbeat and Chill */
  if (prefs.list === 'up') prefs.list = 'upbeat'; else if (prefs.list === 'calm') prefs.list = 'chill';
  const plOf = id => prefs.lists.filter(l => l.id === id)[0];
  const viewOk = v => !v || v === 'all' || (v.indexOf('pl:') === 0 ? !!plOf(v.slice(3)) : GENRES.some(g => g[0] === v));
  if (!viewOk(prefs.list)) prefs.list = 'all';
  const view = () => prefs.list || 'all';
  /* songs someone turned off on this phone are never picked */
  const hidden = i => !!prefs.skip[TRACKS[wrap(i)].k];
  /* the songs in what is showing: everything, one genre, or one of my lists (in the order of the list) */
  const viewIdx = () => { const v = view(); if (v === 'all') return TRACKS.map((_, i) => i); if (v.indexOf('pl:') === 0) { const l = plOf(v.slice(3)); return l ? l.songs.map(keyIdx).filter(i => i >= 0) : []; } return TRACKS.map((_, i) => i).filter(i => TRACKS[i].g.indexOf(v) >= 0); };
  const inList = i => viewIdx().indexOf(wrap(i)) >= 0;
  const skipped = i => hidden(i) || !inList(i);
  /* Shuffle: the next song is chosen ahead of time (so the one being loaded in the background is the one that plays),
     and a song is not repeated until most of the others have played. */
  let queued = -1; const played = [];
  const pickRandom = i => { const ok = viewIdx().filter(x => x !== i && !hidden(x)); const fresh = ok.filter(x => played.indexOf(x) < 0); const pool = fresh.length ? fresh : ok; return pool.length ? pool[Math.floor(Math.random() * pool.length)] : i; };
  const after = (i, step) => {
    if (prefs.shuffle && step > 0) { if (queued < 0 || queued === i || skipped(queued)) queued = pickRandom(i); return queued; }
    const ord = viewIdx().filter(x => !hidden(x)); if (!ord.length) return wrap(i + step);
    const p = ord.indexOf(i); if (p < 0) return step > 0 ? ord[0] : ord[ord.length - 1];
    return ord[(p + step + ord.length) % ord.length];
  };
  A.css(`
.mu{display:flex;flex-direction:column;gap:14px}
.mu-art{position:relative;display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:8px;overflow:hidden;background:linear-gradient(145deg,hsl(var(--h,352) 62% 46%),hsl(calc(var(--h,352) + 32) 62% 20%));box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.mu-art::before{content:"";position:absolute;inset:0;opacity:.55;background:radial-gradient(circle at 24% 22%,rgba(255,255,255,.4) 0 2px,transparent 3px) 0 0/14px 14px,radial-gradient(circle at 74% 66%,rgba(255,255,255,.22) 0 1.5px,transparent 2.5px) 0 0/10px 10px}
.mu-art b{position:relative;font:600 22px/1 var(--display);color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.4)}
.mu-art.big{width:132px;height:132px;border-radius:14px;box-shadow:0 14px 30px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.18)}
.mu-art.big b{font-size:60px}
.mu-art.has::before{display:none}
.mu-art .sa,.p-art .sa{position:absolute;inset:0;width:100%;height:100%;display:block}
.p-art.has{position:relative;overflow:hidden;background:#0b1530;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.mu-now{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px 18px;align-items:center;padding:16px;border-radius:18px;background:linear-gradient(180deg,hsl(var(--h,352) 46% 27%),var(--surface2) 95%)}
.mu-now .mu-art.big{grid-row:1 / span 2}
.mu-eyebrow{font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.62);margin-bottom:4px}
.mu-title{font:600 23px/1.18 var(--display);color:#fff;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.mu-artist{color:rgba(255,255,255,.72);font-size:14px;margin-top:3px}
.mu-seek{grid-column:1 / -1;display:flex;align-items:center;gap:10px;font-size:12px;color:rgba(255,255,255,.7);font-variant-numeric:tabular-nums}
.mu-seek input,.mu-vol input{flex:1;min-width:0;accent-color:var(--gold)}
.mu-ctl{grid-column:1 / -1;display:flex;align-items:center;justify-content:center;gap:12px}
.mu-b{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;color:#fff}
.mu-b:active{transform:scale(.94)}
.mu-b.sm{width:40px;height:40px;color:rgba(255,255,255,.62)}
.mu-b.sm.on{color:var(--gold);background:rgba(233,196,106,.16)}
.mu-b.big{width:62px;height:62px;background:var(--gold);color:var(--gold-ink);box-shadow:0 6px 16px rgba(0,0,0,.4)}
.mu-vol{grid-column:1 / -1;display:flex;align-items:center;gap:10px;color:rgba(255,255,255,.7)}
.mu-empty{padding:16px;border-radius:14px;background:var(--surface2);color:var(--muted);font-size:14px;text-align:center}
.mu-list{display:flex;flex-direction:column;gap:0}
.mu-row{display:flex;align-items:center;gap:0;border-radius:12px;min-height:56px}
.mu-row:hover{background:rgba(255,255,255,.06)}
.mu-main{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:6px 4px 6px 6px;text-align:left;border-radius:12px}
.mu-n{width:22px;text-align:center;color:var(--dim);font-size:13px;font-variant-numeric:tabular-nums;flex:none;display:grid;place-items:center}
.mu-tt{display:flex;flex-direction:column;min-width:0;flex:1;gap:1px}
.mu-tt b{font-weight:600;font-size:15px;line-height:1.2;color:#fff;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.mu-tt i{font-style:normal;font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-row.on{background:rgba(233,196,106,.1)}
.mu-row.on .mu-tt b,.mu-row.on .mu-n{color:var(--gold)}
.mu-row.off .mu-main{opacity:.4}
.mu-row.pick.in{background:rgba(233,196,106,.1)}
.mu-strip{display:flex;flex-wrap:nowrap;gap:8px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;scrollbar-width:none;overscroll-behavior-x:contain;margin:0 -4px;padding:4px 16px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 16px,#000 calc(100% - 16px),transparent);mask-image:linear-gradient(90deg,transparent,#000 16px,#000 calc(100% - 16px),transparent)}
.mu-strip::-webkit-scrollbar{display:none}
.mu-chips button{flex:none;scroll-snap-align:center;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 14px;border-radius:999px;background:var(--surface2);border:1px solid var(--line);font-size:14px;font-weight:600;color:var(--muted)}
.mu-chips button.on{background:#fff;color:#111a2e;border-color:#fff}
.mu-chips button.my{background:transparent;border-style:dashed;color:#fff}
.mu-chips button.my.on{border-style:solid;background:var(--gold);border-color:var(--gold);color:var(--gold-ink)}
.mu-chips button.my span{max-width:120px;overflow:hidden;text-overflow:ellipsis}
.mu-bar{display:flex;align-items:center;gap:8px;min-height:40px}
.mu-bar .mu-vn{flex:1;min-width:0;display:flex;align-items:baseline;gap:8px;white-space:nowrap}
.mu-bar .mu-vn b{min-width:0;overflow:hidden;text-overflow:ellipsis;font:600 18px/1.2 var(--display);color:#fff}
.mu-bar .mu-vn i{flex:none;font-style:normal;font-size:13px;color:var(--muted)}
.mu-pb{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:40px;min-width:104px;padding:0 12px;border-radius:999px;font-size:14px;font-weight:700;background:var(--gold);color:var(--gold-ink)}
.mu-pb.alt{background:var(--surface2);color:#fff;border:1px solid var(--line)}
.mu-tools{display:flex;gap:8px;margin-top:-4px}
.mu-tools button{flex:1 1 auto;justify-content:center;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 10px;border-radius:999px;font-size:13px;font-weight:600;color:var(--muted);border:1px solid var(--line)}
.mu-more{width:40px;height:44px;display:grid;place-items:center;color:var(--muted);flex:none;border-radius:50%}
.mu-row.off .mu-more{color:var(--gold)}
.mu-add{width:40px;height:44px;display:grid;place-items:center;color:var(--dim);flex:none;border-radius:50%}
.mu-add.in{color:var(--gold)}
.mu-mn{display:flex;flex-direction:column;gap:8px}
.mu-mn button{display:flex;align-items:center;gap:12px;height:48px;padding:0 16px;border-radius:12px;background:var(--surface2);border:1px solid var(--line);color:#fff;font-size:15px;font-weight:600;text-align:left}
.mu-mn button span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mu-mn button i{font-style:normal;font-size:13px;color:var(--muted);font-weight:500}
.mu-mn button.in{border-color:var(--gold);color:var(--gold)}
html.eightbit .mu-pb,html.eightbit .mu-tools button,html.eightbit .mu-mn button,html.eightbit .mu-at button.mu-atr,html.eightbit .mu-nm input,html.eightbit .mu-empty{border-radius:0!important;border:0!important;box-shadow:0 -2px 0 #000,0 2px 0 #000,-2px 0 0 #000,2px 0 0 #000,inset 2px 2px 0 rgba(255,255,255,.16),inset -2px -2px 0 rgba(0,0,0,.3)!important}
html.eightbit .mu-more,html.eightbit .mu-add{border-radius:0!important}
html.eightbit .mu-pb,html.eightbit .mu-tools button,html.eightbit .mu-bar .mu-vn b,html.eightbit .mu-bar .mu-vn i,html.eightbit .mu-cr summary,html.eightbit .mu-mn button,html.eightbit .mu-at button.mu-atr{font-family:var(--pf)!important;font-weight:400!important;text-transform:uppercase;letter-spacing:.04em}
html.eightbit .mu-pb,html.eightbit .mu-bar .mu-vn b,html.eightbit .mu-mn button,html.eightbit .mu-at button.mu-atr,html.eightbit .mu-chips button{font-size:16px!important}
html.eightbit .mu-bar .mu-vn i,html.eightbit .mu-tools button,html.eightbit .mu-cr summary{font-size:8px!important}
html.eightbit .mu-strip{padding:6px 16px}
html.eightbit .mu-chips button{height:40px;border-radius:0!important}
html.eightbit .mu-chips button.my{background:var(--surface2)}
@media (max-width:420px){.mu-main{gap:8px;padding-right:0}.mu-n{width:16px}.mu-art.big{width:92px;height:92px}.mu-art.big b{font-size:42px}.mu-title{font-size:19px}.mu-pb{min-width:0;padding:0 12px}}
@media (max-width:360px){.mu-tools button svg{display:none}.mu-tools button{padding:0 8px}.mu-pb .bl{display:none}.mu-pb{width:40px;padding:0}}
html.eightbit .mu-pb .bl{font-size:8px}
@media (max-width:420px){html.eightbit .mu-pb .bl{display:none}html.eightbit .mu-pb{width:44px;padding:0;min-width:0}}
.mu-nm{display:flex;flex-direction:column;gap:12px}
.mu-nm input{width:100%;padding:12px 14px;border-radius:12px;background:var(--surface2);border:1px solid var(--line);color:#fff;font-size:16px}
.mu-at{display:flex;flex-direction:column;gap:6px}
.mu-at button.mu-atr{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:12px;background:var(--surface2);border:1px solid var(--line);color:#fff;font-size:15px;font-weight:600;text-align:left}
.mu-at button.mu-atr span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mu-at button.mu-atr.in{border-color:var(--gold);color:var(--gold)}
.mu-cr{font-size:12px;color:var(--muted)}
.mu-cr summary{cursor:pointer;font-weight:600;color:var(--muted);padding:6px 0}
.mu-cr p{margin:6px 0}
.mu-cr ul{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:5px}
.mu-cr li b{color:#fff;font-weight:600}
.mu-cr a{color:var(--gold);text-decoration:underline;word-break:break-all}
`);
  let ti = after((Math.random() * TRACKS.length) | 0, 1), errs = 0, started = false, sheet = null;
  const save = () => A.store.set('music', prefs);

  function setTrack(i) { ti = wrap(i); audio.src = url(ti); try { audio.load(); } catch (e) {} $('#pFill').style.width = '0'; paint(); }
  function paint() {
    const playing = !audio.paused && started;
    $('#player').classList.toggle('playing', playing && !loading);
    $('#player').classList.toggle('loading', loading);
    paintPlayerArt();
    $('#pTitle').textContent = started ? TRACKS[ti].t : 'Christmas music';
    $('#pSub').textContent = loading ? 'Loading the song…' : started ? (prefs.repeat ? 'On repeat' : prefs.shuffle ? 'Shuffling. Tap to pick a song' : 'Tap to pick a song') : 'Tap to pick a song';
    $('#pPlay').innerHTML = A.icon(playing ? 'pause' : 'play', 20);
    $('#pPlay').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    if (sheet) paintSheet();
  }
  function play() { if (!audio.src) setTrack(ti); started = true; loading = audio.readyState < 3; const p = audio.play(); if (p && p.catch) p.catch(() => { loading = false; paint(); }); paint(); }
  function next(step) { const j = after(ti, step || 1); if (prefs.shuffle && (step || 1) > 0) { played.push(ti); if (played.length > TRACKS.length - 3) played.shift(); queued = -1; } setTrack(j); play(); }
  audio.addEventListener('playing', () => { errs = 0; loading = false; paint(); if (!prefs.repeat) { const n = url(after(ti, 1)); if (ahead.src !== n) { ahead.src = n; try { ahead.load(); } catch (e) {} } } });
  audio.addEventListener('waiting', () => { if (started && !audio.paused) { loading = true; paint(); } });
  audio.addEventListener('canplay', () => { if (loading && audio.paused) { loading = false; paint(); } });
  audio.addEventListener('pause', () => { loading = false; paint(); });
  audio.addEventListener('ended', () => { if (!prefs.repeat) next(1); });
  audio.addEventListener('error', () => {
    if (!audio.src || !started) return;
    /* the saved copy would not play: try the same song from the internet once */
    if (audio.src.indexOf('/assets/music/') >= 0 && usingRemote !== ti && remote(ti)) { usingRemote = ti; audio.src = remote(ti); try { audio.load(); const q = audio.play(); if (q && q.catch) q.catch(() => {}); } catch (e) {} return; }
    if (++errs >= TRACKS.length) { started = false; paint(); A.ui.toast('Music needs an internet connection.'); return; }
    next(1);
  });
  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    $('#pFill').style.width = (audio.currentTime / audio.duration * 100).toFixed(2) + '%';
    if (sheet && !seeking) { const el = sheet.el; $('#muSeek', el).value = Math.round(audio.currentTime / audio.duration * 1000); $('#muCur', el).textContent = mmss(audio.currentTime); $('#muDur', el).textContent = mmss(audio.duration); }
  });

  /* ----- the Music sheet: now playing on top, then the songs, like a music app ----- */
  const artist = i => TRACKS[i].by;
  const HUES = [352, 150, 38, 212, 284, 14];
  /* each song has its own picture (js/songart.js, loaded after the page); the glow around it takes the picture's main color.
     Until that file is here, or if a song has no picture, the colored tile with its first letter shows instead. */
  const pic = i => { const sa = A.songart; return sa && sa.has(TRACKS[i].t) ? sa.get(TRACKS[i].t) : ''; };
  const hueOf = i => {
    const sa = A.songart, p = sa && sa.hue(TRACKS[i].t); if (p != null) return p;
    const s = TRACKS[i].k; let h = 0; for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) >>> 0; return HUES[h % HUES.length];
  };
  const fillArt = (node, i) => { const p = pic(i); node.classList.toggle('has', !!p); node.innerHTML = p || '<b>' + A.esc(TRACKS[i].t.charAt(0)) + '</b>'; };
  const art = (i, big) => { const p = pic(i); return '<span class="mu-art' + (big ? ' big' : '') + (p ? ' has' : '') + '" style="--h:' + hueOf(i) + '"' + (big ? ' id="muArt"' : '') + '>' + (p || '<b>' + A.esc(TRACKS[i].t.charAt(0)) + '</b>') + '</span>'; };
  /* the little art in the mini player shows the song once one is playing (and is redone only when the song changes) */
  let pArtKey = '';
  function paintPlayerArt() {
    const k = started && A.songart && A.songart.has(TRACKS[ti].t) ? String(ti) : 'icon';
    if (k === pArtKey) return;
    pArtKey = k; const a = $('#pArt'); if (!a) return;
    if (k === 'icon') { a.classList.remove('has'); a.innerHTML = A.icon('music', 18); } else { a.classList.add('has'); a.innerHTML = pic(ti); }
  }
  const mmss = s => { s = isFinite(s) && s > 0 ? Math.floor(s) : 0; return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  const SHUFFLE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h3.5c3 0 4.5 2 6 5s3 5 6 5H21M3 17h3.5c1.4 0 2.6-.6 3.6-1.6M13.5 8.6C14.5 7.6 15.7 7 17 7h4"/><path d="M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5"/></svg>';
  const MINUS = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
  const EQ = '<span class="eq"><i></i><i></i><i></i></span>';
  let seeking = false, adding = false, rerender = null;
  function prev() { if (audio.currentTime > 3) { audio.currentTime = 0; return; } const j = after(ti, -1); setTrack(j); play(); }

  /* ----- my lists (this device only) ----- */
  const uid = () => 'l' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const cleanName = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  function newList(name) { const l = { id: uid(), name: cleanName(name) || 'My list ' + (prefs.lists.length + 1), songs: [] }; prefs.lists.push(l); save(); return l; }
  function toggleIn(l, i) { const k = TRACKS[i].k, p = l.songs.indexOf(k); if (p >= 0) l.songs.splice(p, 1); else l.songs.push(k); save(); return p < 0; }
  const inLst = (l, i) => l.songs.indexOf(TRACKS[i].k) >= 0;
  /* a small pop-up with one text box (new list, rename) */
  function nameSheet(title, initial, go) {
    A.ui.sheet({
      title: title, cls: 'mu-name',
      html: '<form class="mu-nm"><input id="muNm" maxlength="30" autocomplete="off" aria-label="Name of the list" placeholder="Name of the list" value="' + A.esc(initial || '') + '"><div class="row end gap"><button type="button" class="btn ghost" data-close>Cancel</button><button type="submit" class="btn primary">Save</button></div></form>',
      onMount(el, close) {
        const f = $('form', el), inp = $('#muNm', el);
        f.onsubmit = e => { e.preventDefault(); const n = cleanName(inp.value); if (!n) { A.ui.toast('Type a name first.'); return; } close(); go(n); };
        setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) {} }, 260);
      }
    });
  }
  /* the + on a song: tick the lists it should be in, or start a new list with it */
  function addTo(i) {
    A.ui.sheet({
      title: 'Add to a list', cls: 'mu-addto',
      html: '<div class="mu-at"></div><div class="mu-at" style="margin-top:8px"><button class="mu-atr" data-new>' + A.icon('plus', 18) + '<span>New list</span></button></div>',
      onMount(el) {
        const box = $('.mu-at', el);
        const draw = () => { box.innerHTML = prefs.lists.length ? prefs.lists.map(l => '<button class="mu-atr' + (inLst(l, i) ? ' in' : '') + '" data-l="' + l.id + '"><span>' + A.esc(l.name) + '</span>' + (inLst(l, i) ? A.icon('check', 18) : A.icon('plus', 18)) + '</button>').join('') : '<p class="muted small">You have no lists yet. Make one below.</p>'; };
        draw();
        box.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; const l = plOf(b.dataset.l); if (!l) return; const on = toggleIn(l, i); draw(); if (rerender) rerender(); A.ui.toast(on ? 'Added to ' + l.name + '.' : 'Taken out of ' + l.name + '.'); };
        $('[data-new]', el).onclick = () => nameSheet('New list', '', n => { const l = newList(n); toggleIn(l, i); draw(); if (rerender) rerender(); A.ui.toast('Added to ' + l.name + '.'); });
      }
    });
  }
  let goView = null;
  /* the My lists chip: pick one of your lists, or start a new one */
  function listPicker() {
    A.ui.sheet({
      title: 'My lists', cls: 'mu-picker',
      html: '<div class="mu-mn"></div>',
      onMount(el, close) {
        const box = $('.mu-mn', el), v = view();
        box.innerHTML = prefs.lists.map(l => '<button data-l="' + l.id + '"' + (v === 'pl:' + l.id ? ' class="in"' : '') + '>' + A.icon('list', 18) + '<span>' + A.esc(l.name) + '</span><i>' + noun(l.songs.length) + '</i></button>').join('') + '<button data-new>' + A.icon('plus', 18) + '<span>New list</span></button>';
        box.onclick = e => {
          const b = e.target.closest('button'); if (!b) return;
          if (b.dataset.l) { close(); if (goView) goView('pl:' + b.dataset.l); }
          else if (b.hasAttribute('data-new')) { close(); nameSheet('New list', '', n => { const l = newList(n); if (goView) goView('pl:' + l.id); adding = true; if (rerender) rerender(); A.ui.toast('Made "' + l.name + '". Add some songs.'); }); }
        };
      }
    });
  }
  /* the three dots on a song */
  function songMenu(i) {
    const t = TRACKS[i], v = view(), pl = v.indexOf('pl:') === 0 ? plOf(v.slice(3)) : null;
    A.ui.sheet({
      title: t.t, cls: 'mu-songmenu',
      html: '<div class="mu-mn"><button data-a="play">' + A.icon('play', 18) + '<span>Play now</span></button><button data-a="add">' + A.icon('plus', 18) + '<span>Add to a list</span></button>' +
        (pl ? '<button data-a="out">' + A.icon('x', 18) + '<span>Take out of ' + A.esc(pl.name) + '</span></button>' : '') +
        '<button data-a="hide">' + A.icon(hidden(i) ? 'eye' : 'x', 18) + '<span>' + (hidden(i) ? 'Bring this song back' : 'Hide this song') + '</span></button></div>',
      onMount(el, close) {
        $('.mu-mn', el).onclick = e => {
          const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; close();
          if (a === 'play') { prefs.on = true; delete prefs.skip[t.k]; save(); setTrack(i); play(); }
          else if (a === 'add') addTo(i);
          else if (a === 'out' && pl) { toggleIn(pl, i); queued = -1; if (rerender) rerender(); }
          else if (a === 'hide') { if (prefs.skip[t.k]) delete prefs.skip[t.k]; else { prefs.skip[t.k] = 1; if (i === ti && started && !audio.paused) next(1); } save(); paint(); }
        };
      }
    });
  }
  /* play everything showing, from the top (or a random song if shuffle is on) */
  function playAll(shuffle) {
    const ord = viewIdx().filter(x => !hidden(x));
    if (!ord.length) { A.ui.toast(view().indexOf('pl:') === 0 ? 'Add some songs to this list first.' : 'No songs here.'); return; }
    if (shuffle) prefs.shuffle = true;
    prefs.on = true; queued = -1; played.length = 0; save();
    setTrack(prefs.shuffle ? ord[Math.floor(Math.random() * ord.length)] : ord[0]); play();
  }
  function creditsHtml() {
    const row = t => '<li><b>' + A.esc(t.t) + '</b> — ' + A.esc(t.by) + '. ' + (t.lic === 'cc' ? 'Creative Commons Attribution 4.0' : 'Public domain (U.S. government recording)') + '. ' +
      (t.lic === 'cc' ? '<a href="https://incompetech.com/music/royalty-free/music.html" target="_blank" rel="noopener">incompetech.com</a>' : '<a href="' + A.esc(t.src) + '" target="_blank" rel="noopener">source</a>') + '</li>';
    return '<details class="mu-cr"><summary>About the music</summary>' +
      '<p>Music by Kevin MacLeod (<a href="https://incompetech.com" target="_blank" rel="noopener">incompetech.com</a>), licensed under Creative Commons Attribution 4.0 (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">creativecommons.org/licenses/by/4.0</a>). The recordings here were trimmed, faded and made the same loudness.</p>' +
      '<p>Band, jazz and choir recordings by the United States Air Force and Army bands are works of the U.S. government and are in the public domain (<a href="' + AFSRC + '" target="_blank" rel="noopener">music.af.mil public domain music</a>).</p>' +
      '<ul>' + TRACKS.map(row).join('') + '</ul></details>';
  }
  const noun = n => n + (n === 1 ? ' song' : ' songs');
  function paintSheet() {
    if (!sheet) return;
    const el = sheet.el, playing = !audio.paused && started;
    if (el.dataset.ti !== String(ti)) {
      el.dataset.ti = ti;
      $('.mu-now', el).style.setProperty('--h', hueOf(ti)); $('#muArt', el).style.setProperty('--h', hueOf(ti)); fillArt($('#muArt', el), ti);
      $('#muTitle', el).textContent = TRACKS[ti].t; $('#muArtist', el).textContent = artist(ti);
      $('#muSeek', el).value = 0; $('#muCur', el).textContent = '0:00'; $('#muDur', el).textContent = '0:00';
    }
    $('#muEye', el).textContent = loading ? 'Loading' : playing ? 'Now playing' : started ? 'Paused' : 'Up next';
    $('#mPlay', el).innerHTML = A.icon(playing ? 'pause' : 'play', 28); $('#mPlay', el).setAttribute('aria-label', playing ? 'Pause' : 'Play');
    $('#mShuffle', el).classList.toggle('on', !!prefs.shuffle); $('#mShuffle', el).setAttribute('aria-pressed', !!prefs.shuffle);
    $('#mRepeat', el).classList.toggle('on', !!prefs.repeat); $('#mRepeat', el).setAttribute('aria-pressed', !!prefs.repeat);
    $$('.mu-row', el).forEach(r => {
      const i = +r.dataset.i, on = i === ti && started && !adding;
      r.classList.toggle('on', on); r.classList.toggle('off', hidden(i) && !adding);
      const n = r.querySelector('.mu-n'); if (n) n.innerHTML = on ? (playing ? EQ : '&#9658;') : r.dataset.n;
      
    });
  }
  function openSheet() {
    adding = false;
    sheet = A.ui.sheet({
      title: 'Music', cls: 'mu-sheet',
      html: '<div class="mu"><div class="mu-now" style="--h:' + hueOf(ti) + '">' + art(ti, true) +
          '<div class="mu-meta"><div class="mu-eyebrow" id="muEye">Up next</div><div class="mu-title" id="muTitle"></div><div class="mu-artist" id="muArtist"></div></div>' +
          '<div class="mu-seek"><span id="muCur">0:00</span><input type="range" id="muSeek" min="0" max="1000" value="0" aria-label="Place in the song"><span id="muDur">0:00</span></div>' +
          '<div class="mu-ctl"><button class="mu-b sm" id="mShuffle" aria-label="Shuffle">' + SHUFFLE_ICON + '</button><button class="mu-b" id="mPrev" aria-label="Previous song">' + A.icon('skipb', 24) + '</button>' +
            '<button class="mu-b big" id="mPlay" aria-label="Play"></button><button class="mu-b" id="mNext" aria-label="Next song">' + A.icon('skipf', 24) + '</button>' +
            '<button class="mu-b sm" id="mRepeat" aria-label="Repeat this song">' + A.icon('repeat', 20) + '</button></div>' +
          '<div class="mu-vol">' + A.icon('music', 18) + '<input type="range" id="mVol" min="0" max="1" step="0.01" value="' + prefs.vol + '" aria-label="Volume"></div></div>' +
        '<div class="mu-chips mu-strip" id="muGen" role="group" aria-label="Kinds of music and my lists"></div>' +
        '<div class="mu-bar" id="muBar"></div><div class="mu-tools" id="muTools"></div>' +
        '<div class="mu-list"></div>' +
        '<p class="muted small">Tap a song to play it. Tap the three dots on a song to put it in one of your lists or to hide it on this ' + App.dev + '. Your lists stay on this ' + App.dev + '.</p>' +
        creditsHtml() + '</div>',
      onMount(el) {
        const list = $('.mu-list', el);
        const rowHtml = (i, j) => {
          const t = TRACKS[i], v = view(), pl = v.indexOf('pl:') === 0 ? plOf(v.slice(3)) : null;
          if (adding && pl) { const inn = inLst(pl, i); return '<div class="mu-row pick' + (inn ? ' in' : '') + '" data-i="' + i + '" data-n="' + (j + 1) + '"><button class="mu-main" data-act="tog" data-i="' + i + '" aria-label="' + (inn ? 'Take out ' : 'Add ') + A.esc(t.t) + '"><span class="mu-n">' + (inn ? A.icon('check', 16) : '') + '</span>' + art(i) + '<span class="mu-tt"><b>' + A.esc(t.t) + '</b><i>' + A.esc(t.by) + '</i></span></button><button class="mu-add' + (inn ? ' in' : '') + '" data-act="tog" data-i="' + i + '" aria-label="' + (inn ? 'Take out of this list' : 'Add to this list') + '">' + (inn ? A.icon('check', 18) : A.icon('plus', 18)) + '</button></div>'; }
          return '<div class="mu-row" data-i="' + i + '" data-n="' + (j + 1) + '"><button class="mu-main" data-act="play" data-i="' + i + '" aria-label="Play ' + A.esc(t.t) + '"><span class="mu-n"></span>' + art(i) +
            '<span class="mu-tt"><b>' + A.esc(t.t) + '</b><i>' + A.esc(t.by) + '</i></span></button>' +
            '<button class="mu-more" data-act="more" data-i="' + i + '" aria-label="More for ' + A.esc(t.t) + '">' + A.icon('more', 20) + '</button></div>';
        };
        const draw = () => {
          const v = view(), pl = v.indexOf('pl:') === 0 ? plOf(v.slice(3)) : null;
          const mine = pl ? pl.name : 'My lists';
          $('#muGen', el).innerHTML = '<button class="my' + (pl ? ' on' : '') + '" data-mylists aria-haspopup="dialog">' + A.icon('list', 16) + '<span>' + A.esc(mine) + '</span></button>' + GENRES.map(g => '<button data-list="' + g[0] + '" aria-pressed="' + (v === g[0]) + '">' + g[1] + '</button>').join('');
          $$('#muGen button', el).forEach(x => { const on = x.classList.contains('my') ? !!pl : x.dataset.list === v; x.classList.toggle('on', on); });
          const ids = adding && pl ? TRACKS.map((_, i) => i) : viewIdx();
          const g = GENRES.filter(x => x[0] === v)[0];
          const label = pl ? pl.name : g ? g[1] : 'All songs';
          let bar = '<div class="mu-vn"><b>' + A.esc(label) + '</b><i>&middot; ' + noun(pl ? pl.songs.length : ids.length) + '</i></div>', tools = '';
          if (adding && pl) bar += '<button class="mu-pb" data-act="done">' + A.icon('check', 16) + '<span class="bl">Done</span></button>';
          else {
            bar += '<button class="mu-pb" data-act="all" aria-label="Play all">' + A.icon('play', 16) + '<span class="bl">Play</span></button><button class="mu-pb alt" data-act="shuf" aria-label="Shuffle play">' + SHUFFLE_ICON.replace('width="20" height="20"', 'width="16" height="16"') + '<span class="bl">Shuffle</span></button>';
            if (pl) tools = '<button data-act="addsongs">' + A.icon('plus', 14) + 'Add songs</button><button data-act="rename">' + A.icon('pencil', 14) + 'Rename</button><button data-act="del">' + A.icon('trash', 14) + 'Delete</button>';
          }
          $('#muTools', el).innerHTML = tools; $('#muTools', el).style.display = tools ? '' : 'none';
          const on = $('#muGen .on', el), st = $('#muGen', el); if (on) st.scrollLeft = Math.max(0, on.offsetLeft - (st.clientWidth - on.offsetWidth) / 2);
          $('#muBar', el).innerHTML = bar;
          list.innerHTML = ids.length ? ids.map(rowHtml).join('') : '<div class="mu-empty">' + (pl ? 'This list is empty. Tap Add songs, or tap the + on any song.' : 'No songs here yet.') + '</div>';
          paintSheet();
        };
        rerender = draw;
        $('#muGen', el).addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.currentTarget.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
        draw();
        const setView = v => { prefs.list = v; adding = false; queued = -1; save(); draw(); paint(); };
        el.onclick = e => {
          const c = e.target.closest('[data-list]');
          if (c && el.contains(c)) { setView(c.dataset.list); return; }
          goView = setView;
          if (e.target.closest('[data-mylists]')) { listPicker(); return; }
          const b = e.target.closest('[data-act]'); if (!b || !el.contains(b)) return;
          const i = +b.dataset.i, v = view(), pl = v.indexOf('pl:') === 0 ? plOf(v.slice(3)) : null, act = b.dataset.act;
          if (act === 'play') { prefs.on = true; delete prefs.skip[TRACKS[i].k]; save(); setTrack(i); play(); }
          else if (act === 'more') songMenu(i);
          else if (act === 'hide') { const k = TRACKS[i].k; if (prefs.skip[k]) delete prefs.skip[k]; else { prefs.skip[k] = 1; if (i === ti && started && !audio.paused) next(1); } save(); paint(); }
          else if (act === 'add') addTo(i);
          else if (act === 'out' && pl) { toggleIn(pl, i); queued = -1; draw(); }
          else if (act === 'tog' && pl) { toggleIn(pl, i); queued = -1; const sb = $('.sheet-body', el) || el, y = sb.scrollTop; draw(); sb.scrollTop = y; }
          else if (act === 'all') playAll(false);
          else if (act === 'shuf') playAll(true);
          else if (act === 'addsongs') { adding = true; draw(); }
          else if (act === 'done') { adding = false; draw(); }
          else if (act === 'rename' && pl) nameSheet('Rename list', pl.name, n => { pl.name = n; save(); draw(); });
          else if (act === 'del' && pl) A.ui.confirm('Delete "' + pl.name + '"?', 'Delete', true).then(ok => { if (!ok) return; prefs.lists = prefs.lists.filter(l => l !== pl); prefs.list = 'all'; adding = false; queued = -1; save(); draw(); paint(); });
        };
        $('#mPlay', el).onclick = () => { if (audio.paused) { prefs.on = true; play(); } else { prefs.on = false; audio.pause(); } save(); };
        $('#mNext', el).onclick = () => { prefs.on = true; save(); next(1); };
        $('#mPrev', el).onclick = () => { prefs.on = true; save(); prev(); };
        $('#mShuffle', el).onclick = () => { prefs.shuffle = !prefs.shuffle; queued = -1; save(); paint(); A.ui.toast(prefs.shuffle ? 'Shuffle is on.' : 'Shuffle is off.'); };
        $('#mRepeat', el).onclick = () => { prefs.repeat = !prefs.repeat; audio.loop = prefs.repeat; save(); paint(); };
        $('#mVol', el).oninput = e => { prefs.vol = +e.target.value; audio.volume = prefs.vol; save(); };
        const seek = $('#muSeek', el);
        seek.oninput = () => { seeking = true; $('#muCur', el).textContent = mmss(audio.duration * seek.value / 1000); };
        seek.onchange = () => { if (audio.duration) audio.currentTime = audio.duration * seek.value / 1000; seeking = false; };
      },
      onClose() { sheet = null; seeking = false; adding = false; rerender = null; }
    });
    paint();
    if (audio.duration) { $('#muDur', sheet.el).textContent = mmss(audio.duration); }
  }

  A.music = {
    init() {
      audio.volume = prefs.vol; audio.loop = prefs.repeat;
      $('#pArt').innerHTML = A.icon('music', 18); $('#pNext').innerHTML = A.icon('skipf', 18);
      $('#pOpen').onclick = openSheet;
      $('#pPlay').onclick = () => { if (audio.paused) { prefs.on = true; play(); } else { prefs.on = false; audio.pause(); } save(); };
      $('#pNext').onclick = () => { prefs.on = true; save(); next(1); };
      paint();
      /* fetch the first song quietly while the app opens, so the first tap can play it right away */
      if (prefs.on) setTrack(ti);
      /* browsers only allow sound after a tap, so start on the first one */
      const first = e => { if (e.target.closest('#player') || !A.me()) return; document.removeEventListener('pointerdown', first, true); if (prefs.on && !started) play(); };
      document.addEventListener('pointerdown', first, true);
      A.on('me', () => { if (prefs.on && !started) play(); });
    },
    pause() { audio.pause(); },
    /* js/songart.js calls this when the pictures have arrived: swap the letter tiles for them */
    art() {
      pArtKey = '';
      if (sheet) { const el = sheet.el; $$('.mu-row', el).forEach(r => { const a = r.querySelector('.mu-art'); if (a) a.outerHTML = art(+r.dataset.i); }); el.dataset.ti = ''; $('.mu-now', el).style.setProperty('--h', hueOf(ti)); }
      paint();
    },
    /* for tests: the songs and the lists */
    _t: { tracks: TRACKS, prefs: prefs, view: viewIdx }
  };
})();
