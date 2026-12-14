/* Under the Tree — reminders (iPhone and iPad app only; a website cannot do this when it is closed).
   A nudge at 8 in the morning when the day's advent door is ready, one on Christmas Eve when the
   Santa tracker starts, and one on Christmas morning. They are set on the device itself, so they
   need no connection and nothing is sent anywhere. Off until someone turns them on in the menu. */
(function () {
  'use strict';
  const A = window.App, cap = window.Capacitor, raw = A.store.raw;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const plugin = () => (cap.Plugins && cap.Plugins.LocalNotifications) || (cap.registerPlugin ? cap.registerPlugin('LocalNotifications') : null);
  const on = () => !!raw.get('remind', false);

  /* what would be sent, and when: 25 doors and Christmas Eve, for this December (or the next one) */
  function plan(now) {
    now = now || new Date();
    let y = now.getFullYear();
    if (now > new Date(y, 11, 26, 20)) y++;            /* stays on this year until the thank-you on the 26th has gone out */
    const out = [];
    /* go = where tapping the notification lands: the advent page for doors, the home page (tracker) for Santa */
    for (let d = 1; d <= 25; d++) out.push({ id: 100 + d, go: '#/advent', at: new Date(y, 11, d, 8, 0), body: d === 25 ? 'Merry Christmas. Door 25 is ready, and the group can vote on who gave what.' : 'Door ' + d + ' is ready to open.' });
    /* a few that are useful, not ads: keep the list current, order in time, check the Secret Santa name, and one thank-you */
    out.push({ id: 210, go: '#/', at: new Date(y, 11, 12, 10, 0), body: 'Is your wishlist up to date? Add anything new so the family can shop.' });
    out.push({ id: 211, go: '#/', at: new Date(y, 11, 18, 10, 0), body: 'Last good days to order so gifts arrive before Christmas. Check the lists.' });
    out.push({ id: 212, go: '#/santa', at: new Date(y, 11, 21, 10, 0), body: 'Secret Santa gift day is close. Check who you got and what they like.' });
    out.push({ id: 213, go: 'support', at: new Date(y, 11, 26, 11, 0), body: 'Hope it was a good Christmas. If the app helped, you can share it or say thanks.' });
    out.push({ id: 201, go: '#/', at: new Date(y, 11, 24, 8, 0), body: 'It is Christmas Eve. Santa is on his way. Track him in the app all day.' });
    out.push({ id: 200, go: '#/', at: new Date(y, 11, 24, 17, 0), body: 'Santa is on his way. The tracker is on.' });
    /* bedtime nudges follow the arrival hour the grown-up set on the tracker (default 11 pm). They never say he is here:
       only that the sleigh is on its way and it is time for bed. */
    let h = 23; try { const v = raw.get('tkArr', 23); if (typeof v === 'number' && v >= 20 && v <= 27) h = Math.round(v * 2) / 2; } catch (e) {}
    const arr = new Date(y, 11, 24, Math.floor(h), (h % 1) * 60), before = mins => new Date(arr.getTime() - mins * 6e4);
    out.push({ id: 202, go: '#/', at: before(120), body: "Santa's sleigh is on its way. Time to get ready for bed." });
    out.push({ id: 203, go: '#/', at: before(45), body: "The sleigh is still flying. Time to head to bed so Santa can do his work." });
    return out.filter(x => x.at > now);
  }

  /* Tapping a notification opens the app on the page it is about (it used to just open wherever you left off).
     The listener is added as the file loads so it also catches the tap that starts the app from closed. */
  function openFromTap(ev) {
    const n = ev && ev.notification, go = n && n.extra && n.extra.go;
    if (go === 'support') { setTimeout(() => { try { if (A.share && A.share.support && !A.ui.sheetOpen()) A.share.support(); } catch (e) {} }, 1500); return; }
    if (typeof go !== 'string' || go.charAt(0) !== '#') return;
    const land = () => { if (location.hash !== go) { try { A.go(go); } catch (e) { location.hash = go; } } };
    setTimeout(land, 400); setTimeout(land, 1800);          /* the app may still be starting; once more if it moved us */
  }
  if (native) { try { const P = plugin(); if (P && P.addListener) P.addListener('localNotificationActionPerformed', openFromTap); } catch (e) {} }

  async function schedule() {
    if (!native) return;
    const P = plugin(); if (!P) return;
    try { const old = await P.getPending(); if (old && old.notifications && old.notifications.length) await P.cancel({ notifications: old.notifications.map(n => ({ id: n.id })) }); } catch (e) {}
    if (!on()) return;
    try { await P.schedule({ notifications: plan().map(x => ({ id: x.id, title: 'Under the Tree', body: x.body, extra: { go: x.go }, schedule: { at: x.at, allowWhileIdle: true } })) }); } catch (e) {}
  }

  /* turn reminders on or off. Resolves false when the person said no to notifications. */
  async function set(want) {
    if (!native) return false;
    if (want) {
      let ok = false;
      try { const r = await plugin().requestPermissions(); ok = !!r && r.display === 'granted'; } catch (e) {}
      if (!ok) { raw.set('remind', false); return false; }
    }
    raw.set('remind', !!want);
    await schedule();
    return true;
  }

  A.remind = { native: native, on: on, set: set, schedule: schedule, plan: plan };
  if (native && on()) setTimeout(schedule, 4000);          /* keeps next December lined up */
})();
