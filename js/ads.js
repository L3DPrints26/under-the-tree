/* Under the Tree — banner ads. iPhone and iPad app only: the website never shows an ad (AdMob has no web version).
   One small banner above the music player and the bottom tabs, on the home tree, a wish list and the Advent calendar,
   and nowhere else. Games, the Santa tracker and globe, Secret Santa, the tour, every pop-up and the keyboard are all
   left alone: the banner hides, and comes back when they are gone.

   Made for kids, so it is strict:
   - every ad request is marked child-directed and for people under the age of consent, with nothing above a G rating,
     and asks for non-personalized ads only. Google then does not send the advertising ID (IDFA), so there is no
     tracking pop-up and no tracking permission in this app;
   - nothing before the person has picked a name and finished the tour;
   - a banner only. No full-screen ads (interstitial, rewarded, app open) and no ad on the Santa screens;
   - "Report an ad" sits right next to the banner (Apple asks for a way to report ads).

   If anything is missing (the plugin, the ids, a signal) nothing happens and the app looks exactly as it did before.
   The native banner is drawn by the AdMob plugin on top of the page. This file keeps an empty strip (#adSlot) free for it
   in the layout and tells the plugin exactly how high to sit, so nothing is covered.

   Preview only (this computer, never in the app): ?adsdemo=1 on localhost draws a plain strip marked "Test ad" where the
   banner would be, so the layout and the hiding rules can be checked in a browser. Add &adsfail=1 to see what happens
   when no ad comes. It keeps nothing on the device and writes no setting. */
(function () {
  'use strict';

  /* ======================================================================================================
     THE ONLY PLACE TO CHANGE THE ADS
     These are Google's published TEST ids: they show harmless "Test Ad" banners and earn nothing.
     When the real AdMob account is ready, paste its two ids here (nothing else in this file needs a change):
       APP_ID     the app id, "ca-app-pub-<16 digits>~<10 digits>"
       BANNER_ID  the banner ad unit id, "ca-app-pub-<the same 16 digits>/<10 digits>"
     Then run scripts/copy-web.js in christmas-ios. It copies APP_ID into the iPhone app's Info.plist
     (GADApplicationIdentifier, which the Google SDK reads from there) and tells you if test ids are still in.
     Never tap your own real ads while testing.
     ====================================================================================================== */
  const ENABLED = true;                                         /* false turns every ad off */
  const APP_ID = 'ca-app-pub-9477053556191015~5207512378';      /* the real AdMob app id */
  const BANNER_ID = 'ca-app-pub-9477053556191015/1675782278';   /* the real banner ad unit */
  const HIDE_FOR_PASS = false;                                  /* true: people who have the Santa tracker pass see no ads */
  /* ===================================== end of the part to change ===================================== */

  /* Child-safe request settings. Do not loosen these: the app is used by kids. */
  const KIDS = { tagForChildDirectedTreatment: true, tagForUnderAgeOfConsent: true, maxAdContentRating: 'General' };
  const MIN_HEIGHT = 740;                 /* a shorter screen (an iPhone SE or 8 size) is too small, the strip would cover the home buttons to give a strip to an ad */
  const STALE = 120000;                   /* a banner kept hidden this long is thrown away and asked for again */
  const PAGES = { home: 1, list: 1, advent: 1 };       /* the only screens that show an ad (App.currentPage()) */
  const HELP = 'https://l3dprints26.github.io/under-the-tree/support.html';

  const A = window.App, cap = window.Capacitor, $ = A.$, raw = A.store.raw;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const DEMO = !native && /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && A.qs.get('adsdemo') === '1';
  /* the ids must look right and belong together, otherwise no ad is better than a wrong one */
  const IDS_OK = /^ca-app-pub-\d{16}~\d{10}$/.test(APP_ID) && /^ca-app-pub-\d{16}\/\d{10}$/.test(BANNER_ID) && APP_ID.split('~')[0] === BANNER_ID.split('/')[0];
  const TEST_IDS = /^ca-app-pub-3940256099942544/.test(APP_ID);

  A.ads = { enabled: false, demo: DEMO, testIds: TEST_IDS, state: () => ({ off: true }), kick() {}, report() {} };
  if (!ENABLED || (!native && !DEMO)) return;                       /* the website: nothing at all */
  if (!IDS_OK) { console.warn('ads: the AdMob ids in js/ads.js do not look right, so no ads are shown'); return; }

  /* ---------- the plugin (or, in the preview, a pretend one) ---------- */
  const later = (ms, v) => new Promise(r => setTimeout(() => r(v), ms));
  const fake = (function () {
    const subs = {};
    let el = null;
    const fire = (n, d) => (subs[n] || []).forEach(f => { try { f(d); } catch (e) {} });
    const width = () => document.documentElement.clientWidth;
    const high = w => Math.max(50, Math.min(90, Math.round(w / 6.5)));      /* close to what Google's adaptive banner gives on a phone */
    /* drawn the way the real one is placed: stuck to the bottom of the safe area, lifted by "margin" */
    const put = (m, h) => {
      if (!el) { el = document.createElement('div'); el.id = 'adDemo'; el.innerHTML = '<b>Test ad</b><small></small>'; document.body.appendChild(el); }
      el.style.setProperty('--ad-m', m + 'px'); el.style.setProperty('--ad-h', h + 'px'); el.hidden = false;
      el.lastChild.textContent = 'pretend banner, ' + width() + ' x ' + h + ', ' + m + ' up';
    };
    return {
      initialize: () => later(200),
      getAdaptiveBannerSize: () => Promise.resolve({ width: width(), height: high(width()) }),
      prepareBanner: () => later(350).then(() => { if (A.qs.has('adsfail')) throw new Error('no fill'); }),
      showBanner: o => { const h = high(width()); put(o.margin | 0, h); fire('bannerAdSizeChanged', { width: width(), height: h }); return Promise.resolve(); },
      hideBanner: () => { if (el) el.hidden = true; fire('bannerAdSizeChanged', { width: 0, height: 0 }); return Promise.resolve(); },
      resumeBanner: () => { if (!el) return Promise.reject(new Error('none')); el.hidden = false; fire('bannerAdSizeChanged', { width: width(), height: high(width()) }); return Promise.resolve(); },
      removeBanner: () => { if (el) { el.remove(); el = null; } return Promise.resolve(); },
      addListener: (n, f) => { (subs[n] = subs[n] || []).push(f); return Promise.resolve({ remove() {} }); }
    };
  })();
  /* in the app the page sees the plugin as Capacitor.Plugins.AdMob (there is no registerPlugin without a bundler) */
  const real = () => (native && cap.Plugins && cap.Plugins.AdMob) || null;
  const api = () => DEMO ? fake : real();

  /* ---------- look ---------- */
  A.css(`
    #adSlot{grid-area:ad;display:none;min-width:0;margin-bottom:4px}
    body.ads-on #adSlot{display:block}
    .ad-cap{display:flex;align-items:center;justify-content:space-between;gap:10px;height:20px;padding:0 12px;font-size:11px;font-weight:600;letter-spacing:.04em;color:var(--muted);text-shadow:0 1px 3px rgba(4,9,22,.95),0 0 8px rgba(4,9,22,.8)}
    .ad-cap button{height:20px;padding:0 4px;font-size:11px;font-weight:600;color:var(--muted);text-decoration:underline;text-underline-offset:2px;text-shadow:inherit}
    .ad-box{height:var(--ad-h,50px);min-width:0}
    #adSlot.cov .ad-cap,#adSlot.cov .ad-box{visibility:hidden}
    body.ads-on #shell{grid-template-rows:auto minmax(0,1fr) auto auto auto;grid-template-areas:"top" "page" "ad" "player" "tabs"}
    @media (orientation:landscape) and (min-width:560px){body.ads-on #shell{grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"tabs top" "tabs page" "ad ad"}}
    #adDemo{position:fixed;z-index:25;left:env(safe-area-inset-left);right:env(safe-area-inset-right);bottom:calc(env(safe-area-inset-bottom) + var(--ad-m,0px));height:var(--ad-h,50px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:#ececec;color:#1c1c1c;border:1px dashed #6a6a6a;font-family:var(--font)}
    #adDemo[hidden]{display:none}
    #adDemo b{font-size:15px;font-weight:700}
    #adDemo small{font-size:10.5px;color:#555}
    .ad-p{margin:0 0 12px;font-size:14.5px;line-height:1.5;color:#dfe7f3}
    .ad-fine{margin:12px 0 0;font-size:12.5px;line-height:1.4;color:var(--muted);text-align:center}
    /* the 8-bit look: pixel letters, and a hard black frame above and below the banner (the page's own css comes later, so html.eightbit wins) */
    html.eightbit .ad-cap{height:24px;font-family:var(--pf);font-size:16px;font-weight:400;letter-spacing:0;text-transform:uppercase;color:#cdd7ee}
    html.eightbit .ad-cap button{height:24px;font-family:var(--pf);font-size:16px;font-weight:400;text-transform:uppercase;color:#cdd7ee;text-decoration:none}
    html.eightbit .ad-box{box-shadow:var(--sh)}
    html.eightbit #adDemo{border:0;box-shadow:var(--sh);background:#d9d9d9;font-family:var(--pf)}
    html.eightbit #adDemo b{font-size:16px;font-weight:400;text-transform:uppercase}
    html.eightbit #adDemo small{display:none}
  `);

  /* ---------- what is on screen right now ---------- */
  let typedAt = 0, leftAt = 0;
  const vv = window.visualViewport;
  const textish = t => !!(t && t.closest && t.closest('textarea,select,[contenteditable=""],[contenteditable="true"],input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=file]):not([type=color])'));
  const keyboard = () => !!(vv && vv.scale <= 1.01 && innerHeight - vv.height > 140);

  /* never: not signed in as someone, the tour still to do, or a setting that says no */
  function gate() {
    if (!A.me()) return 'no name yet';
    if (!raw.get('toured', false)) return 'tour not finished';          /* a tour replayed later is handled in covered(): the banner hides, the strip stays */
    if (HIDE_FOR_PASS && A.pass && A.pass.has && A.pass.has()) return 'has the pass';
    return '';
  }
  /* not on this screen: the strip is given back to the page */
  function offScreen() {
    const p = A.currentPage();
    if (!PAGES[p]) return 'screen: ' + (p || 'none');
    if (innerHeight < MIN_HEIGHT && innerHeight > innerWidth) return 'screen too short';
    if (matchMedia('(orientation:landscape) and (max-height:480px)').matches) return 'phone sideways';
    return '';
  }
  /* something is on top of the page: the banner hides, but its strip stays so nothing jumps */
  function covered() {
    if (A.ui.sheetOpen()) return 'pop-up open';
    if ($('#ornEd') || $('#coach') || (A.tour && A.tour.running && A.tour.running())) return 'full screen on top';
    const sh = $('#santaShield'); if (sh && sh.classList.contains('on')) return 'Santa walking by';
    if (textish(document.activeElement) || Date.now() - typedAt < 1500 || Date.now() - leftAt < 500) return 'typing';
    if (keyboard()) return 'keyboard';
    return '';
  }

  /* ---------- the strip in the layout ---------- */
  let slot = null, adH = 50;
  function mkSlot() {
    if (slot) return slot;
    slot = document.createElement('div'); slot.id = 'adSlot'; slot.setAttribute('role', 'complementary'); slot.setAttribute('aria-label', 'Advertisement');
    slot.innerHTML = '<div class="ad-cap"><span>Ad</span><button type="button" id="adRep">Report an ad</button></div><div class="ad-box"></div>';
    $('#shell').appendChild(slot);
    $('#adRep', slot).onclick = report;
    return slot;
  }
  const setH = h => { adH = h; document.documentElement.style.setProperty('--ad-h', h + 'px'); };
  function reserve(on, hidden) {
    if (on) mkSlot();
    document.body.classList.toggle('ads-on', !!on);
    if (slot) slot.classList.toggle('cov', !!hidden);
  }
  /* how far above the bottom of the safe area the strip ends. The plugin sticks the banner to that edge and lifts it by this much. */
  function margin() {
    const box = $('.ad-box', slot).getBoundingClientRect(), sh = $('#shell').getBoundingClientRect();
    const safe = parseFloat(getComputedStyle($('#shell')).paddingBottom) || 0;
    return Math.max(0, Math.round(sh.bottom - safe - box.bottom));
  }
  const spot = () => ({ m: margin(), w: Math.round(slot.clientWidth) });

  /* ---------- the banner ---------- */
  let inited = false, loaded = false, prepared = false, vis = false, loading = false, listening = false;
  let at = null, hiddenAt = 0, fails = 0, retryAt = 0, lastFail = 0, why = '';
  const opts = m => ({ adId: BANNER_ID, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: m, npa: true, isTesting: false });

  function fail(e) {
    const t = Date.now(); if (t - lastFail < 1500) return; lastFail = t;
    loaded = prepared = vis = false; at = null; fails++;
    retryAt = t + Math.min(600000, 30000 * Math.pow(2, Math.min(fails - 1, 5)));
    reserve(false);
    console.warn('ads: no banner for now (' + ((e && (e.message || e.code)) || e || 'unknown') + '), trying again later');
    setTimeout(kick, retryAt - t + 50);
  }
  async function start(P) {
    if (!listening) {
      listening = true;
      const on = (n, f) => { try { Promise.resolve(P.addListener(n, f)).catch(() => {}); } catch (e) { /* no listeners: the banner still works */ } };
      on('bannerAdSizeChanged', s => { if (s && s.height > 0 && Math.abs(s.height - adH) > 1) setH(s.height); });
      on('bannerAdFailedToLoad', e => { if (vis || loaded) fail(e); });
    }
    if (!inited) { await P.initialize(KIDS); inited = true; }
  }
  /* asks for one ad and waits until it is ready, without showing it, so the strip only appears when there is something to put in it */
  async function load(P) {
    if (loading) return false;
    loading = true;
    try {
      await start(P);
      await P.prepareBanner(opts(0));
      try { const s = await P.getAdaptiveBannerSize(); if (s && s.height > 0) setH(s.height); } catch (e) { /* the estimate stays */ }
      loaded = prepared = true; vis = false; at = null; hiddenAt = Date.now(); fails = 0;
      return true;
    } catch (e) { fail(e); return false; }
    finally { loading = false; }
  }
  async function hideNative(P) { vis = false; hiddenAt = Date.now(); try { await P.hideBanner(); } catch (e) { /* nothing was showing */ } }
  async function present(P, s) {
    if (prepared || (at && (Math.abs(s.m - at.m) >= 4 || Math.abs(s.w - at.w) >= 8))) { await P.showBanner(opts(s.m)); prepared = false; }
    else await P.resumeBanner();
    vis = true; at = s;
  }

  /* looks at everything, then makes the banner and the strip match. Runs one at a time. */
  async function step() {
    if (document.hidden) return;
    const P = api(); if (!P) return;
    const no = gate() || offScreen(); why = no || covered();
    if (no) {
      reserve(false);
      if (vis) await hideNative(P);
    } else {
      if (!loaded) {
        why = loading ? 'asking for an ad' : Date.now() < retryAt ? 'no ad for now' : 'asking for an ad';
        if (Date.now() < retryAt || loading) return;
        if (!(await load(P))) return;
        kick(); return;                                   /* a lot can change while an ad loads: look again */
      }
      const cov = covered(); reserve(true, !!cov);
      if (cov) { if (vis) await hideNative(P); }
      else {
        const s = spot();
        if (!vis || !at || Math.abs(s.m - at.m) >= 4 || Math.abs(s.w - at.w) >= 8) {
          try { await present(P, s); } catch (e) { loaded = prepared = vis = false; at = null; reserve(false); return; }
        }
      }
    }
    /* a banner kept hidden for a long time is dropped; the next time one is wanted, a fresh ad is asked for */
    if (loaded && !vis && Date.now() - hiddenAt > STALE) { try { await P.removeBanner(); } catch (e) {} loaded = prepared = false; at = null; }
  }

  let queued = false, running = false, again = false;
  async function run() {
    if (running) { again = true; return; }
    running = true;
    try { do { again = false; await step(); } while (again); } catch (e) { console.warn('ads', e); } finally { running = false; }
  }
  function kick() { if (queued) return; queued = true; Promise.resolve().then(() => { queued = false; run(); }); }

  /* ---------- "Report an ad" (Apple asks apps with ads for a way to report them) ---------- */
  function report() {
    A.ui.sheet({
      title: 'Report an ad', cls: 'adrep',
      html: '<p class="ad-p">The ads in this app come from Google. They are set to be kid-safe: no ads picked just for you, and nothing above a G rating.</p>' +
        '<p class="ad-p">Did you see one that is not okay for kids, or one that tricks you into tapping it? Tell us what it showed (a screenshot helps) and we will report it to Google and block it.</p>' +
        '<a class="btn primary block" href="' + HELP + '" target="_blank" rel="noopener">Tell us on the help page</a>' +
        '<p class="ad-fine">Ads are only in the iPhone and iPad app. The website has none.</p>'
    });
  }

  /* ---------- watching ---------- */
  function watch() {
    const mo = new MutationObserver(kick);
    mo.observe($('#sheets'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    mo.observe(document.body, { childList: true, attributes: true, attributeFilter: ['data-page'] });
    addEventListener('hashchange', kick);
    let rz = 0; const resized = () => { clearTimeout(rz); rz = setTimeout(kick, 250); };
    addEventListener('resize', resized); addEventListener('orientationchange', resized);
    if (vv) vv.addEventListener('resize', kick);
    document.addEventListener('focusin', kick);
    document.addEventListener('focusout', () => { leftAt = Date.now(); kick(); setTimeout(kick, 600); });
    document.addEventListener('input', e => { if (textish(e.target)) { typedAt = Date.now(); kick(); setTimeout(kick, 1600); } }, true);
    document.addEventListener('visibilitychange', kick);
    addEventListener('online', () => { retryAt = 0; kick(); });
    A.on('me', kick); A.on('cloud', kick);
    setInterval(kick, 700);                              /* a safety net for anything that cannot announce itself */
    /* the plugin is there from the first moment in the app; if it is not, there is nothing to look after */
    setTimeout(() => { if (!api()) { console.warn('ads: the AdMob plugin is not in this build'); A.ads.enabled = false; } }, 3000);
    kick();
  }

  A.ads = {
    enabled: true, demo: DEMO, testIds: TEST_IDS, ids: () => ({ APP_ID, BANNER_ID }), kick, report,
    state: () => ({ why: why || 'showing', reserved: document.body.classList.contains('ads-on'), loaded, vis, adH, at, fails, retryAt })
  };
  watch();
})();
