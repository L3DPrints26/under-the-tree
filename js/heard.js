/* Under the Tree — one anonymous question: "How did you hear about us?"
   It comes up a few days after someone starts using the app, and never on top of anything else.
   The answer goes to the online database with no name and no group: only which choice they picked, the
   date, and whether it was the website or the iPhone app. With no signal it waits on the phone and goes
   up the next time the app opens. Once someone has pressed Send it is never asked again.
   Closing it, or "Not now", asks again after 3 days, and after 3 of those it stops for good.
   Test hook (this computer only): ?heard=demo shows it now and sends nothing. */
(function () {
  'use strict';
  const A = window.App, cap = window.Capacitor, $ = A.$, $$ = A.$$, esc = A.esc, raw = A.store.raw;
  const DAY = 864e5;
  const inApp = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const DEMO = /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && A.qs.get('heard') === 'demo';
  /* the build number from this file's own address (?v=212), so an answer says which version it came from */
  const self = document.currentScript, VER = String(((self && self.src || '').match(/[?&]v=([\w.-]+)/) || [])[1] || '').slice(0, 12);
  /* a small mark for each choice, all on the same 28px square. The brand marks are simple drawings of their
     own, not copies of anyone's files; the plain ones come from the app's own icon set. */
  const mark = inner => '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">' + inner + '</svg>';
  const line = inner => mark('<g transform="translate(2 2)" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + inner + '</g>');
  const tnote = (c, dx) => '<g transform="translate(' + dx + ' ' + dx + ')" stroke="' + c + '" fill="' + c + '"><path d="M15.600 7.500v11M15.600 7.500c.4 2.600 2.200 4.200 5 4.500" fill="none" stroke-width="2.400" stroke-linecap="round"/><circle cx="12.400" cy="18.800" r="3.200" stroke="none"/></g>';
  const ICONS = {
    friend: () => A.icon('users', 28),
    youtube: () => mark('<rect x="1" y="6" width="26" height="17" rx="5" fill="#ff0000"/><path d="M11.500 10.200v8.600l7.400-4.300z" fill="#fff"/>'),
    tiktok: () => mark('<rect width="28" height="28" rx="7" fill="#0b0b0f"/>' + tnote('#25f4ee', -.9) + tnote('#fe2c55', .9) + tnote('#fff', 0)),
    instagram: () => mark('<defs><linearGradient id="hdIg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fdb44a"/><stop offset=".45" stop-color="#ee2a7b"/><stop offset="1" stop-color="#6a3de8"/></linearGradient></defs><rect width="28" height="28" rx="8" fill="url(#hdIg)"/><rect x="6.500" y="6.500" width="15" height="15" rx="4.500" fill="none" stroke="#fff" stroke-width="2"/><circle cx="14" cy="14" r="3.600" fill="none" stroke="#fff" stroke-width="2"/><circle cx="19" cy="9" r="1.200" fill="#fff"/>'),
    appstore: () => mark('<defs><linearGradient id="hdAs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2cb8ff"/><stop offset="1" stop-color="#1a62ee"/></linearGradient></defs><rect width="28" height="28" rx="7" fill="url(#hdAs)"/><path d="M14 6.800 8.400 19.200M14 6.800l5.600 12.400M9.900 15.800h8.200" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>'),
    web: () => mark('<rect width="28" height="28" rx="7" fill="#fff"/><g fill="none" stroke-width="3.200"><path d="M18.670 9.330A6.600 6.600 0 0 0 9.330 9.330" stroke="#ea4335"/><path d="M9.330 9.330A6.600 6.600 0 0 0 9.330 18.670" stroke="#fbbc05"/><path d="M9.330 18.670A6.600 6.600 0 0 0 18.670 18.670" stroke="#34a853"/><path d="M18.670 18.670A6.600 6.600 0 0 0 20.600 14H14" stroke="#4285f4"/></g>'),
    school: () => line('<path d="M12 5 2.500 9.500 12 14l9.500-4.500z"/><path d="M6.500 11.700V16c0 1.400 2.400 2.800 5.500 2.800s5.500-1.400 5.500-2.800v-4.300M21.500 9.500V15"/>'),
    other: () => line('<circle cx="12" cy="12" r="9"/><path d="M9.300 9.600a2.800 2.800 0 1 1 4.200 2.400c-.9.600-1.500 1.100-1.500 2.100M12 17.200h.01"/>')
  };
  /* the short code that is saved, and what the button says */
  const OPTS = [
    ['friend', 'A friend or family member'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['instagram', 'Instagram'],
    ['appstore', 'App Store search'], ['web', 'Google or the web'], ['school', 'School'], ['other', 'Somewhere else']
  ];

  A.css(`
    .hd-lead{margin:0 0 12px;font-size:14px;line-height:1.45;color:var(--muted)}
    .hd-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .hd-opt{position:relative;justify-content:flex-start;gap:9px;height:auto;min-height:56px;padding:6px 8px 6px 10px;line-height:1.2;font-size:14.5px;text-align:left;white-space:normal}
    .hd-ic{flex:none;display:block;width:28px;height:28px;line-height:0}
    .hd-ic svg{display:block}
    .hd-t{flex:1;min-width:0}
    .hd-ck{position:absolute;top:-6px;right:-6px;display:none;width:18px;height:18px;border-radius:50%;background:#fff;color:#0f6b44;line-height:0;place-items:center}
    .hd-opt.green .hd-ck{display:grid}
    .hd-note{margin:12px 0 0}
    .hd-acts{display:flex;gap:8px;margin-top:14px}
    .hd-acts .btn{flex:1}
    html.eightbit .hd-opt{font-size:11px;line-height:1.3;padding:6px 6px 6px 8px;gap:7px}
  `);

  /* ---------- how much this device has been used (also read by the rate nudge) ----------
     Kept on this device only: when it was first opened, how many different days, and the minutes with the app in front. */
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function tick(ms) {
    const u = raw.get('use', null) || {}, k = dayKey();
    if (!u.first) u.first = Date.now();
    if (u.last !== k) { u.last = k; u.days = (u.days || 0) + 1; }
    u.ms = (u.ms || 0) + ms;
    raw.set('use', u);
  }
  tick(0);
  setInterval(() => { if (!document.hidden) tick(15000); }, 15000);

  const sameDay = t => !!t && new Date(t).toDateString() === new Date().toDateString();
  const ask = () => raw.get('heardAsk', null) || {};

  /* ---------- is this a good moment? Returns the reason it is not, or '' when it is ---------- */
  function why() {
    const now = Date.now(), u = raw.get('use', null) || {}, a = ask();
    if (raw.get('heardDone', false)) return 'already answered';
    if (!A.me()) return 'no name picked';
    if ((u.days || 0) < 3 && (u.ms || 0) < 5 * 6e4) return 'too new';
    if ((a.dismissed || 0) >= 3 || (a.shows || 0) >= 6) return 'asked enough';
    if (a.dismissedAt && now - a.dismissedAt < 3 * DAY) return 'closed it lately';
    if (a.shownAt && now - a.shownAt < DAY) return 'asked in the last day';
    if (!raw.get('toured', false) || (A.tour && A.tour.running && A.tour.running())) return 'tour';
    if (A.ui.sheetOpen()) return 'a sheet is open';
    const pg = A.currentPage ? A.currentPage() : '';
    if (pg !== 'home' && pg !== 'list') return 'not the lists screen';
    if (A.pages[pg] && A.pages[pg].busy && A.pages[pg].busy()) return 'page is busy';
    if (document.querySelector('#santaShield.on')) return 'Santa hold';
    if (document.hidden) return 'app not in front';
    const f = document.activeElement; if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) return 'typing';
    /* never on the same day as the review nudge or the "What's new" list (the support pop-up waits for this question, not the other way round) */
    if (sameDay((raw.get('rate', null) || {}).at) || sameDay(raw.get('wnShown', 0))) return 'another pop-up today';
    return '';
  }

  /* ---------- the question ---------- */
  const clean = s => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  function show() {
    let pick = '', sent = false;
    if (!DEMO) { const a = ask(); a.shownAt = Date.now(); a.shows = (a.shows || 0) + 1; raw.set('heardAsk', a); }
    A.ui.sheet({
      title: 'How did you hear about us?', cls: 'hd',
      html: '<p class="hd-lead">One quick question. Your answer is anonymous, with no name.</p>' +
        '<div class="hd-grid" role="radiogroup" aria-label="How did you hear about us?">' +
        OPTS.map(o => '<button type="button" class="btn hd-opt" role="radio" aria-checked="false" data-src="' + o[0] + '"><span class="hd-ic">' + ICONS[o[0]]() + '</span><span class="hd-t">' + esc(o[1]) + '</span><i class="hd-ck">' + A.icon('check', 12) + '</i></button>').join('') + '</div>' +
        '<label class="field hd-note" hidden><span>Where? (optional)</span><input class="input" id="hdNote" maxlength="60" autocomplete="off" placeholder="Where did you hear about it?"></label>' +
        '<div class="hd-acts"><button type="button" class="btn ghost" data-close>Not now</button><button type="button" class="btn primary" id="hdSend" disabled>Send</button></div>',
      onMount(el, close) {
        const go = $('#hdSend', el), box = $('.hd-note', el), inp = $('#hdNote', el);
        const choose = b => {
          pick = b.dataset.src;
          $$('.hd-opt', el).forEach(x => {
            const on = x === b; x.classList.toggle('green', on); x.setAttribute('aria-checked', on ? 'true' : 'false');
          });
          box.hidden = pick !== 'other'; go.disabled = false;
          if (pick === 'other' && A.canHover) setTimeout(() => { try { inp.focus(); } catch (e) {} }, 60);
        };
        $$('.hd-opt', el).forEach(b => { b.onclick = () => choose(b); });
        const send = () => {
          if (!pick || sent) return; sent = true;
          const note = pick === 'other' ? clean(inp.value) : '';
          close();
          if (DEMO) { A.ui.toast('Demo only: would send "' + pick + '"' + (note ? ' with a note' : '') + '. Nothing was saved.'); return; }
          /* done for good the moment Send is pressed, even if this phone is offline right now */
          raw.set('heardQ', { src: pick, note, t: Date.now(), plat: inApp ? 'ios' : 'web', v: VER });
          raw.set('heardDone', true);
          A.ui.toast('Thank you.');
          flush();
        };
        go.onclick = send; inp.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
      },
      onClose() {
        if (sent || DEMO) return;
        const a = ask(); a.dismissed = (a.dismissed || 0) + 1; a.dismissedAt = Date.now(); raw.set('heardAsk', a);
      }
    });
  }

  /* ---------- sending it ----------
     Uses the same sign-in and connection the groups use. The answer gets its key once, before the first try,
     so a retry can never count it twice (the database refuses to overwrite an answer that is already there). */
  const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), ms))]);
  let sending = false;
  function flush() {
    const q = raw.get('heardQ', null);
    if (DEMO || !q || sending || !A.cloud || !A.cloud.database) return;
    if (Date.now() - (q.t || 0) > 45 * DAY) { raw.del('heardQ'); return; }
    sending = true;
    A.cloud.database().then(db => {
      if (!q.id) { q.id = db.ref('survey').push().key; raw.set('heardQ', q); }
      return within(db.ref('survey/' + q.id).set({ src: q.src, note: q.note, t: q.t, plat: q.plat, v: q.v }), 12000);
    }).then(() => { raw.del('heardQ'); }, e => {
      if (e && e.message === 'slow') { q.slow = 1; raw.set('heardQ', q); return; }               /* no signal: it may still go through when the signal is back */
      if (e && e.code === 'PERMISSION_DENIED') {
        /* either it already got there (a slow try went through) or the online rules do not allow it yet */
        if (q.slow || (q.tries = (q.tries || 0) + 1) >= 25) raw.del('heardQ'); else raw.set('heardQ', q);
      }
    }).then(() => { sending = false; });
  }
  A.on('cloud', s => { if (s === 'online') flush(); });
  setTimeout(flush, 8000);

  /* ---------- when ---------- */
  let shownNow = false;
  function poll() {
    if (shownNow) return;
    try { if (!why()) { shownNow = true; show(); } } catch (e) { console.warn('heard', e); }
  }
  if (DEMO) { let n = 0; const t = setInterval(() => { if (shownNow || ++n > 20) { clearInterval(t); return; } if (A.me() && !A.ui.sheetOpen() && !(A.tour && A.tour.running && A.tour.running())) { shownNow = true; clearInterval(t); show(); } }, 700); }
  else { setTimeout(poll, 15000); setInterval(poll, 20000); }

  /* true while the question is still waiting to be asked (the support pop-up lets it go first) */
  const due = () => { let r; try { r = why(); } catch (e) { return false; } return ['already answered', 'too new', 'asked enough', 'closed it lately', 'asked in the last day', 'another pop-up today', 'no name picked'].indexOf(r) < 0; };
  A.heard = { why, show, due, usage: () => raw.get('use', null) || {} };
})();
