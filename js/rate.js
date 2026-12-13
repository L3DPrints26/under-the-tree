/* Under the Tree — a nudge to rate the app, iPhone app only.
   Apple does not allow an app to show its own "please rate us" pop-up (App Store guideline 5.6.1). The only
   allowed way is Apple's own review prompt, and Apple decides whether to show it (about 3 times a year).
   So this never draws anything. It only asks Apple's prompt to open, and only when all of this is true:
   the app runs inside the iPhone app, the InAppReview plugin is there, the app was first opened 5+ days ago
   and on 6+ different days, no sheet is open, it did not ask in the last 120 days, and the "how did you hear
   about us" question was not shown today. On the website, or when the plugin is missing, nothing happens.
   Called after a good moment: a game round ending, an advent door closing, a wish being added. */
(function () {
  'use strict';
  const A = window.App, cap = window.Capacitor, raw = A.store.raw;
  const DAY = 864e5;
  const sameDay = t => !!t && new Date(t).toDateString() === new Date().toDateString();
  const plugin = () => (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.InAppReview) || null;
  let waiting = false;

  function maybe() {
    try {
      const p = plugin(); if (!p || typeof p.requestReview !== 'function' || waiting) return;
      const now = Date.now(), u = raw.get('use', null) || {}, s = raw.get('rate', null) || {};
      if (!u.first || now - u.first < 5 * DAY || (u.days || 0) < 6) return;          /* not around long enough yet */
      if (s.at && now - s.at < 120 * DAY) return;                                    /* at most once in 120 days */
      if (!A.me() || A.ui.sheetOpen() || sameDay((raw.get('heardAsk', null) || {}).shownAt)) return;
      waiting = true;
      /* a moment later, so the screen the person just reached is settled, and only if nothing has opened since */
      setTimeout(() => {
        waiting = false;
        try {
          if (A.ui.sheetOpen()) return;
          raw.set('rate', { at: Date.now() });
          const r = p.requestReview(); if (r && r.catch) r.catch(() => {});
        } catch (e) { console.warn('rate', e); }
      }, 1500);
    } catch (e) { waiting = false; }
  }

  A.rate = { maybe };
})();
