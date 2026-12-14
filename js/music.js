/* Under the Tree — music. Real recordings, streamed. Tap the song to pick from the list. */
(function () {
  'use strict';
  const A = window.App, $ = A.$, $$ = A.$$;
  const BASE = 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/';
  /* [name shown, file, mood]. Cut from the list on 2026-12-11 because they were not real carols or were a second version of one
     (the mp3s are still saved in assets/music/): Frost Waltz, Winter Chimes, Dance of the Sugar Plum Fairy, Deck the Halls (big band),
     Jingle Bells (calm), Angels We Have Heard (piano). To bring one back, add its line here again. */
  const TRACKS = [
    ['Jingle Bells', 'Jingle Bells', 'up'], ['Deck the Halls', 'Deck the Halls A', 'up'], ['Silent Night', 'Silent Night', 'calm'],
    ['O Holy Night', 'Oh Holy Night', 'calm'], ['Angels We Have Heard on High', 'Angels We Have Heard', 'up'], ['Up on the Housetop', 'Up on a Housetop', 'up'],
    ['It Came Upon a Midnight Clear', 'It Came Upon a Midnight Clear', 'calm'], ['What Child Is This', 'Greensleeves', 'calm'],
    ['O Come, All Ye Faithful', 'Adeste Fideles Shorter', 'calm'],
    ['We Wish You a Merry Christmas', 'We Wish You', 'up'], ['Oh Little Town of Bethlehem', 'Bethlehem', 'calm'], ['Oh Christmas Tree', 'Oh Xmas', 'calm'],
    /* band recordings by the United States Air Force bands (public domain); only saved inside the app, no copy online */
    ['Joy to the World', 'USAF Joy to the World', 'up'], ['Hark! The Herald Angels Sing', 'USAF Hark Herald', 'up'], ['The First Noel', 'USAF First Noel', 'calm'], ['Away in a Manger', 'USAF Away in a Manger', 'calm'],
    ['We Three Kings', 'USAF We Three Kings', 'calm'], ['O Come, O Come Emmanuel', 'USAF O Come Emmanuel', 'calm'], ['God Rest Ye Merry, Gentlemen', 'USAF God Rest Ye', 'calm'],
    ['Carol of the Bells', 'USAF Carol of the Bells', 'up'], ['Good King Wenceslas', 'USAF Good King Wenceslas', 'calm']
  ];
  /* 'auto' lets the browser start fetching a song the moment it is chosen. A second, silent player fetches
     the next song ahead of time, so skipping does not start from zero. */
  const audio = new Audio(); audio.preload = 'auto';
  const ahead = new Audio(); ahead.preload = 'auto'; ahead.muted = true;
  /* The songs are saved inside the app, so they play with no internet. If one is missing, the same song is
     fetched from incompetech.com instead. */
  const LOCAL = { 'Jingle Bells': 'jingle-bells', 'Deck the Halls A': 'deck-the-halls-a', 'Silent Night': 'silent-night', 'Oh Holy Night': 'oh-holy-night', 'Angels We Have Heard': 'angels-we-have-heard', 'Up on a Housetop': 'up-on-a-housetop', 'Dance of the Sugar Plum Fairy': 'sugar-plum-fairy', 'It Came Upon a Midnight Clear': 'midnight-clear', 'Jingle Bells Calm': 'jingle-bells-calm', 'Deck the Halls B': 'deck-the-halls-b', 'Frost Waltz': 'frost-waltz', 'Winter Chimes': 'winter-chimes', 'Greensleeves': 'greensleeves', 'Adeste Fideles Shorter': 'adeste-fideles', 'We Wish You': 'we-wish-you', 'Bethlehem': 'bethlehem', 'Oh Xmas': 'oh-christmas-tree', 'Angels We Have Heard (piano)': 'angels-piano',
    'USAF Joy to the World': 'joy-to-the-world', 'USAF Hark Herald': 'hark-herald-angels', 'USAF First Noel': 'first-noel', 'USAF Away in a Manger': 'away-in-a-manger', 'USAF We Three Kings': 'we-three-kings', 'USAF O Come Emmanuel': 'o-come-emmanuel', 'USAF God Rest Ye': 'god-rest-ye', 'USAF Carol of the Bells': 'carol-of-the-bells', 'USAF Good King Wenceslas': 'good-king-wenceslas' };
  const remote = i => { const f = TRACKS[(i + TRACKS.length) % TRACKS.length][1]; return f.indexOf('USAF ') === 0 ? '' : BASE + encodeURIComponent(f) + '.mp3'; };
  const url = i => { const f = TRACKS[(i + TRACKS.length) % TRACKS.length][1]; return LOCAL[f] ? 'assets/music/' + LOCAL[f] + '.mp3' : remote(i); };
  let usingRemote = -1;
  let loading = false;
  const prefs = Object.assign({ on: true, vol: 0.6, repeat: false, skip: {} }, A.store.get('music', {}));
  if (!prefs.skip || typeof prefs.skip !== 'object') prefs.skip = {};
  /* songs someone turned off on this phone are never picked */
  const hidden = i => !!prefs.skip[TRACKS[(i + TRACKS.length) % TRACKS.length][1]];
  const inList = i => !prefs.list || prefs.list === 'all' || TRACKS[(i + TRACKS.length) % TRACKS.length][2] === prefs.list;
  const skipped = i => hidden(i) || !inList(i);
  /* Shuffle: the next song is chosen ahead of time (so the one being loaded in the background is the one that plays),
     and a song is not repeated until most of the others have played. */
  let queued = -1; const played = [];
  const pickRandom = i => { const ok = TRACKS.map((_, x) => x).filter(x => x !== i && !skipped(x)); const fresh = ok.filter(x => played.indexOf(x) < 0); const pool = fresh.length ? fresh : ok; return pool.length ? pool[Math.floor(Math.random() * pool.length)] : i; };
  const after = (i, step) => { if (prefs.shuffle && step > 0) { if (queued < 0 || queued === i || skipped(queued)) queued = pickRandom(i); return queued; } let j = i; for (let k = 0; k < TRACKS.length; k++) { j = (j + step + TRACKS.length) % TRACKS.length; if (!skipped(j)) return j; } return (i + step + TRACKS.length) % TRACKS.length; };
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
.mu-chips{display:flex;gap:8px;flex-wrap:wrap}
.mu-chips button{padding:8px 16px;border-radius:999px;background:var(--surface2);border:1px solid var(--line);font-size:14px;font-weight:600;color:var(--muted)}
.mu-chips button.on{background:#fff;color:#111a2e;border-color:#fff}
.mu-list{display:flex;flex-direction:column;gap:2px}
.mu-row{display:flex;align-items:center;gap:4px;border-radius:12px}
.mu-row:hover{background:rgba(255,255,255,.06)}
.mu-main{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:6px 4px 6px 6px;text-align:left;border-radius:12px}
.mu-n{width:22px;text-align:center;color:var(--dim);font-size:13px;font-variant-numeric:tabular-nums;flex:none;display:grid;place-items:center}
.mu-tt{display:flex;flex-direction:column;min-width:0;flex:1;gap:1px}
.mu-tt b{font-weight:600;font-size:15px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-tt i{font-style:normal;font-size:12.5px;color:var(--muted)}
.mu-row.on{background:rgba(233,196,106,.1)}
.mu-row.on .mu-tt b,.mu-row.on .mu-n{color:var(--gold)}
.mu-row.off .mu-main{opacity:.4}
.mu-hide{width:40px;height:40px;display:grid;place-items:center;color:var(--dim);flex:none;border-radius:50%}
.mu-row.off .mu-hide{color:var(--gold)}
@media (max-width:420px){.mu-art.big{width:92px;height:92px}.mu-art.big b{font-size:42px}.mu-title{font-size:19px}}
`);
  let ti = after((Math.random() * TRACKS.length) | 0, 1), errs = 0, started = false, sheet = null;
  const save = () => A.store.set('music', prefs);

  function setTrack(i) { ti = (i + TRACKS.length) % TRACKS.length; audio.src = url(ti); try { audio.load(); } catch (e) {} $('#pFill').style.width = '0'; paint(); }
  function paint() {
    const playing = !audio.paused && started;
    $('#player').classList.toggle('playing', playing && !loading);
    $('#player').classList.toggle('loading', loading);
    paintPlayerArt();
    $('#pTitle').textContent = started ? TRACKS[ti][0] : 'Christmas music';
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
    if (audio.src.indexOf('/assets/music/') >= 0 && usingRemote !== ti && remote(ti)) { usingRemote = ti; audio.src = remote(ti); try { audio.load(); audio.play(); } catch (e) {} return; }
    if (++errs >= TRACKS.length) { started = false; paint(); A.ui.toast('Music needs an internet connection.'); return; }
    next(1);
  });
  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    $('#pFill').style.width = (audio.currentTime / audio.duration * 100).toFixed(2) + '%';
    if (sheet && !seeking) { const el = sheet.el; $('#muSeek', el).value = Math.round(audio.currentTime / audio.duration * 1000); $('#muCur', el).textContent = mmss(audio.currentTime); $('#muDur', el).textContent = mmss(audio.duration); }
  });

  /* ----- the Music sheet: now playing on top, then the songs, like a music app ----- */
  const artist = i => TRACKS[i][1].indexOf('USAF ') === 0 ? 'U.S. Air Force Band' : 'Kevin MacLeod';
  const HUES = [352, 150, 38, 212, 284, 14];
  /* each song has its own picture (js/songart.js, loaded after the page); the glow around it takes the picture's main color.
     Until that file is here, or if a song has no picture, the colored tile with its first letter shows instead. */
  const pic = i => { const sa = A.songart; return sa && sa.has(TRACKS[i][0]) ? sa.get(TRACKS[i][0]) : ''; };
  const hueOf = i => {
    const sa = A.songart, p = sa && sa.hue(TRACKS[i][0]); if (p != null) return p;
    const s = TRACKS[i][1]; let h = 0; for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) >>> 0; return HUES[h % HUES.length];
  };
  const fillArt = (node, i) => { const p = pic(i); node.classList.toggle('has', !!p); node.innerHTML = p || '<b>' + A.esc(TRACKS[i][0].charAt(0)) + '</b>'; };
  const art = (i, big) => { const p = pic(i); return '<span class="mu-art' + (big ? ' big' : '') + (p ? ' has' : '') + '" style="--h:' + hueOf(i) + '"' + (big ? ' id="muArt"' : '') + '>' + (p || '<b>' + A.esc(TRACKS[i][0].charAt(0)) + '</b>') + '</span>'; };
  /* the little art in the mini player shows the song once one is playing (and is redone only when the song changes) */
  let pArtKey = '';
  function paintPlayerArt() {
    const k = started && A.songart && A.songart.has(TRACKS[ti][0]) ? String(ti) : 'icon';
    if (k === pArtKey) return;
    pArtKey = k; const a = $('#pArt'); if (!a) return;
    if (k === 'icon') { a.classList.remove('has'); a.innerHTML = A.icon('music', 18); } else { a.classList.add('has'); a.innerHTML = pic(ti); }
  }
  const mmss = s => { s = isFinite(s) && s > 0 ? Math.floor(s) : 0; return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  const SHUFFLE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h3.5c3 0 4.5 2 6 5s3 5 6 5H21M3 17h3.5c1.4 0 2.6-.6 3.6-1.6M13.5 8.6C14.5 7.6 15.7 7 17 7h4"/><path d="M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5"/></svg>';
  const EQ = '<span class="eq"><i></i><i></i><i></i></span>';
  const LISTS = [['all', 'All songs'], ['up', 'Upbeat'], ['calm', 'Calm']];
  let seeking = false;
  function prev() { if (audio.currentTime > 3) { audio.currentTime = 0; return; } const j = after(ti, -1); setTrack(j); play(); }
  function paintSheet() {
    if (!sheet) return;
    const el = sheet.el, playing = !audio.paused && started;
    if (el.dataset.ti !== String(ti)) {
      el.dataset.ti = ti;
      $('.mu-now', el).style.setProperty('--h', hueOf(ti)); $('#muArt', el).style.setProperty('--h', hueOf(ti)); fillArt($('#muArt', el), ti);
      $('#muTitle', el).textContent = TRACKS[ti][0]; $('#muArtist', el).textContent = artist(ti);
      $('#muSeek', el).value = 0; $('#muCur', el).textContent = '0:00'; $('#muDur', el).textContent = '0:00';
    }
    $('#muEye', el).textContent = loading ? 'Loading' : playing ? 'Now playing' : started ? 'Paused' : 'Up next';
    $('#mPlay', el).innerHTML = A.icon(playing ? 'pause' : 'play', 28); $('#mPlay', el).setAttribute('aria-label', playing ? 'Pause' : 'Play');
    $('#mShuffle', el).classList.toggle('on', !!prefs.shuffle); $('#mShuffle', el).setAttribute('aria-pressed', !!prefs.shuffle);
    $('#mRepeat', el).classList.toggle('on', !!prefs.repeat); $('#mRepeat', el).setAttribute('aria-pressed', !!prefs.repeat);
    $$('.mu-chips button', el).forEach(b => b.classList.toggle('on', b.dataset.list === (prefs.list || 'all')));
    $$('.mu-row', el).forEach(r => {
      const i = +r.dataset.i, on = i === ti && started;
      r.classList.toggle('on', on); r.classList.toggle('off', hidden(i));
      r.querySelector('.mu-n').innerHTML = on ? (playing ? EQ : '&#9658;') : r.dataset.n;
      r.querySelector('.mu-hide').innerHTML = A.icon(hidden(i) ? 'eye' : 'x', 17);
    });
  }
  function openSheet() {
    sheet = A.ui.sheet({
      title: 'Music', cls: 'mu-sheet',
      html: '<div class="mu"><div class="mu-now" style="--h:' + hueOf(ti) + '">' + art(ti, true) +
          '<div class="mu-meta"><div class="mu-eyebrow" id="muEye">Up next</div><div class="mu-title" id="muTitle"></div><div class="mu-artist" id="muArtist"></div></div>' +
          '<div class="mu-seek"><span id="muCur">0:00</span><input type="range" id="muSeek" min="0" max="1000" value="0" aria-label="Place in the song"><span id="muDur">0:00</span></div>' +
          '<div class="mu-ctl"><button class="mu-b sm" id="mShuffle" aria-label="Shuffle">' + SHUFFLE_ICON + '</button><button class="mu-b" id="mPrev" aria-label="Previous song">' + A.icon('skipb', 24) + '</button>' +
            '<button class="mu-b big" id="mPlay" aria-label="Play"></button><button class="mu-b" id="mNext" aria-label="Next song">' + A.icon('skipf', 24) + '</button>' +
            '<button class="mu-b sm" id="mRepeat" aria-label="Repeat this song">' + A.icon('repeat', 20) + '</button></div>' +
          '<div class="mu-vol">' + A.icon('music', 18) + '<input type="range" id="mVol" min="0" max="1" step="0.01" value="' + prefs.vol + '" aria-label="Volume"></div></div>' +
        '<div class="mu-chips" role="group" aria-label="Songs to play">' + LISTS.map(l => '<button data-list="' + l[0] + '">' + l[1] + '</button>').join('') + '</div>' +
        '<div class="mu-list"></div>' +
        '<p class="muted small">Tap a song to play it. Tap the x on a song to hide it on this ' + App.dev + '.</p>' +
        '<p class="muted" style="font-size:12px">Music by Kevin MacLeod (incompetech.com), Creative Commons Attribution 4.0. Band carols by the United States Air Force Bands, public domain.</p></div>',
      onMount(el) {
        const renderList = () => {
          const ids = TRACKS.map((t, i) => i).filter(inList);
          $('.mu-list', el).innerHTML = ids.map((i, j) => '<div class="mu-row" data-i="' + i + '" data-n="' + (j + 1) + '"><button class="mu-main" data-play="' + i + '" aria-label="Play ' + A.esc(TRACKS[i][0]) + '"><span class="mu-n"></span>' + art(i) +
            '<span class="mu-tt"><b>' + A.esc(TRACKS[i][0]) + '</b><i>' + artist(i) + '</i></span></button><button class="mu-hide" data-hide="' + i + '" aria-label="Hide or bring back ' + A.esc(TRACKS[i][0]) + '"></button></div>').join('');
          $$('.mu-main', el).forEach(b => b.onclick = () => { const i = +b.dataset.play; prefs.on = true; delete prefs.skip[TRACKS[i][1]]; save(); setTrack(i); play(); });
          $$('.mu-hide', el).forEach(b => b.onclick = () => { const i = +b.dataset.hide, k = TRACKS[i][1]; if (prefs.skip[k]) delete prefs.skip[k]; else { prefs.skip[k] = 1; if (i === ti && started && !audio.paused) next(1); } save(); paint(); });
        };
        renderList();
        $$('.mu-chips button', el).forEach(b => b.onclick = () => { prefs.list = b.dataset.list; queued = -1; save(); renderList(); paint(); });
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
      onClose() { sheet = null; seeking = false; }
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
    }
  };
})();
