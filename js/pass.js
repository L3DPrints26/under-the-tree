/* Under the Tree — the Santa tracker pass: who can follow Santa on any day.
   Christmas Eve is free for everyone. On every other day the tracker needs the pass, which is a one-time
   in-app purchase (a non-consumable, so it can be restored). A group can also be marked as included: the
   list below holds only a one-way fingerprint of each group's code, never the code itself, so nobody can
   read a group code out of this file. Anyone in an included group gets the tracker free.
   The website cannot take a payment, so it only shows the pass as owned (or included); buying is in the app. */
(function () {
  'use strict';
  const A = window.App, cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const ID = 'com.gamercrafter.underthetree.santatracker';
  /* SHA-256 of 'utt-included|' + group code, as hex: one entry, the app owner's own family group. */
  const INCLUDED = ['c9325f69def8dc8b4d29fad73015b53e3464aad67b3de4ecd6d36ea76c0cd2ca'];
  /* Preview only, on localhost: ?passmock (or =owned, =family, =cancel, =pending, =fail, =none) shows the whole flow with a made-up price and takes no payment. */
  const mock = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? ((location.search.match(/[?&]passmock(?:=(\w+))?/) || [])[1] || (/[?&]passmock/.test(location.search) ? 'ok' : '')) : '';

  let plugin = null, fam = false, own = false, mockOwned = false;
  const getPlugin = () => {
    if (!plugin && native) plugin = (cap.Plugins && cap.Plugins.TipJar) || (cap.registerPlugin ? cap.registerPlugin('TipJar') : null);
    return plugin;
  };
  const later = (ms, v) => new Promise(r => setTimeout(() => r(v), ms));

  /* the fingerprint of a group code */
  async function print(code) {
    if (!(window.crypto && crypto.subtle)) return '';
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('utt-included|' + code));
    return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  }
  /* is any group on this device an included one? */
  async function famCheck() {
    if (mock() === 'family') return (fam = true);
    const gl = A.store.raw.get('groups', []), ids = (Array.isArray(gl) ? gl : []).filter(g => g && typeof g.id === 'string').map(g => g.id); const cur = A.space && A.space(); if (cur && ids.indexOf(cur) < 0) ids.push(cur);
    let ok = false;
    if (INCLUDED.length) for (const id of ids) if (INCLUDED.indexOf(await print(id)) >= 0) { ok = true; break; }
    return (fam = ok);
  }
  /* what Apple says this person owns. The answer is remembered, so the tracker opens at once the next time, even offline. */
  async function ownCheck() {
    if (mock()) return own;
    const P = getPlugin(); if (!P || !P.owned) return own;
    try { const r = await P.owned({ ids: [ID] }); own = !!(r && r.owned && r.owned.indexOf(ID) >= 0); A.store.raw.set('santaPass', own ? 1 : 0); } catch (e) { /* offline: keep what we last knew */ }
    return own;
  }
  own = !!A.store.raw.get('santaPass', 0);

  const pass = {
    id: ID,
    /* can this device buy it? (the website cannot) */
    canBuy: () => !!(mock() || (native && getPlugin())),
    /* how they have it right now, from what is already known: 'owned', 'included' or '' */
    how: () => (own || (mock() === 'owned') || mockOwned) ? 'owned' : fam ? 'included' : '',
    has: () => !!pass.how(),
    /* look again at Apple and the groups; resolves with how() */
    ready: () => Promise.all([famCheck().catch(() => fam), ownCheck().catch(() => own)]).then(pass.how),
    price: () => {
      if (mock()) return later(300, mock() === 'none' ? null : '$1.99');
      const P = getPlugin(); if (!P) return Promise.resolve(null);
      return P.products({ ids: [ID] }).then(r => { const p = (r && r.products || [])[0]; return p ? p.price : null; }, () => null);
    },
    /* resolves 'success' | 'cancelled' | 'pending'; rejects with a plain sentence */
    buy: () => {
      if (mock()) return later(700).then(() => { const m = mock(); if (m === 'fail') throw new Error('That did not go through.'); if (m === 'cancel') return 'cancelled'; if (m === 'pending') return 'pending'; mockOwned = true; return 'success'; });
      const P = getPlugin(); if (!P) return Promise.reject(new Error('Buying is not available here.'));
      return P.buy({ id: ID }).then(r => { const res = r && r.result; if (res === 'success') { own = true; A.store.raw.set('santaPass', 1); } return res; });
    },
    /* resolves true when Apple says this person already bought it */
    restore: () => {
      if (mock()) return later(500).then(() => { if (mock() === 'none') return false; mockOwned = true; return true; });
      const P = getPlugin(); if (!P || !P.restore) return Promise.resolve(false);
      return P.restore().then(r => { own = !!(r && r.owned && r.owned.indexOf(ID) >= 0); A.store.raw.set('santaPass', own ? 1 : 0); return own; });
    },
    print: print
  };
  /* work out the first answer in the background */
  setTimeout(() => pass.ready(), 1500);
  A.pass = pass;
})();
