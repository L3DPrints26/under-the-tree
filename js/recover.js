/* Under the Tree - forgot passcode, by email.
   An OPTIONAL recovery email proves who you are when you forgot your PIN or password.
   How it works (no server of ours, no secret keys):
     - The email address is kept ONLY in the database under recover/<group>/<id>/email. The rules never let anyone read it,
       so group members cannot see it. The name's lock record only holds the random <id>.
     - "Forgot passcode?" asks you to type that email again, and Firebase sends a sign-in link to it.
     - Opening the link (in any browser) signs in with that email. The database rules allow ONE write, recover/<group>/<id>/ok/<token>,
       and only from someone signed in with exactly the saved, verified email, within 15 minutes of the request.
     - The phone that asked is watching that one spot (only it knows the random token), sees it, and lets you make a new passcode.
   Nothing here works until the owner turns it on: see LIVE below and database.rules.json (the rules must be published by hand).
   This keeps family members from taking each other's names. It is not bank-grade security. */
(function () {
  'use strict';
  const A = window.App, $ = A.$, esc = A.esc;
  const LOCAL = /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const MOCK = LOCAL && A.qs.has('recovermock');                 /* test hook, this computer only: no email is ever sent */
  /* Set to true ONLY after the owner has: turned on Email link sign-in, added the web address as an authorized domain,
     published database.rules.json, and tried it once with a real email. */
  const LIVE = false;
  const WAIT = 15 * 60 * 1000, COOL = 60 * 1000;
  const ready = () => LIVE || MOCK;
  const okEmail = e => e.length <= 120 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
  const token = () => { const b = new Uint8Array(15); crypto.getRandomValues(b); return Array.from(b, x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); };
  const link = (g, r, h) => (/^https?:$/.test(location.protocol) ? location.origin + location.pathname : 'https://l3dprints26.github.io/under-the-tree/') + '?recover=1&g=' + g + '&r=' + r + '&h=' + h;
  const fail = code => Object.assign(new Error(code), { code });
  let lastSend = 0;

  /* ---------- the real thing: Firebase email link ---------- */
  async function fbs() {
    const db = await A.cloud.database(), fb = window.firebase; let app;
    try { app = fb.app('recover'); } catch (e) { app = fb.initializeApp(fb.app().options, 'recover'); }
    return { fb, db, app, auth: app.auth(), rdb: app.database() };
  }
  const real = {
    async start(o, h) {
      if (Date.now() - lastSend < COOL) throw fail('wait');
      const { fb, db } = await fbs(), base = 'recover/' + o.gid + '/' + o.rid;
      if (o.create) await db.ref(base + '/email').set(o.email.toLowerCase());
      await db.ref(base + '/req/' + h).set(fb.database.ServerValue.TIMESTAMP);
    },
    async send(email, url) { const { auth } = await fbs(); await auth.sendSignInLinkToEmail(email, { url, handleCodeInApp: true }); lastSend = Date.now(); },
    watch(gid, rid, h, cb) {
      let ref = null, dead = false;
      fbs().then(x => { if (dead) return; ref = x.db.ref('recover/' + gid + '/' + rid + '/ok/' + h); ref.on('value', s => { if (s.exists()) cb(); }); });
      return () => { dead = true; if (ref) ref.off(); };
    }
  };
  /* the page the email link opens (any browser): finish sign-in with the email, then write the one "ok" */
  function land() {
    const q = A.qs, g = q.get('g'), r = q.get('r'), h = q.get('h');
    if (!q.has('recover') || !/^[A-Za-z0-9-]{4,40}$/.test(g || '') || !/^[a-z0-9]{10,30}$/.test(r || '') || !/^[a-z0-9]{10,30}$/.test(h || '')) return;
    if (!ready()) return;
    const go = async email => {
      const { fb, auth, rdb } = await fbs();
      await auth.signInWithEmailLink(email, location.href);
      await rdb.ref('recover/' + g + '/' + r + '/ok/' + h).set(fb.database.ServerValue.TIMESTAMP);
      await auth.signOut();
    };
    const open = () => {
      A.ui.sheet({
        title: 'Finish in this browser', locked: true,
        html: '<p class="muted">Type the email this link was sent to. Then go back to Under the Tree.</p>' +
          '<label class="field" style="margin-top:12px"><span>Your email</span><input class="input" id="rcLand" type="email" autocomplete="email" autocapitalize="off" spellcheck="false"></label>' +
          '<p class="gp-msg" id="rcLandMsg"></p><div class="lk-stack"><button class="btn primary block" id="rcLandGo">Finish</button></div>',
        onMount(el, close) {
          const inp = $('#rcLand', el), msg = $('#rcLandMsg', el), btn = $('#rcLandGo', el);
          btn.onclick = () => {
            const e = inp.value.trim().toLowerCase(); if (!okEmail(e)) { msg.textContent = 'Type the whole email.'; return; }
            btn.disabled = true;
            go(e).then(() => { close(); A.ui.toast('Done. Go back to Under the Tree.'); }, () => { btn.disabled = false; msg.textContent = 'That did not work. Check the email, and that the link is under 15 minutes old.'; });
          };
        }
      });
    };
    setTimeout(open, 800);
  }

  /* ---------- test version: lives in memory, never sends anything ---------- */
  const mem = { email: {}, req: {}, ok: {}, sent: [], watchers: [] };
  const mock = {
    async start(o, h) {
      if (Date.now() - lastSend < COOL) throw fail('wait');
      const k = o.gid + '/' + o.rid; if (o.create) { if (mem.email[k]) throw fail('permission'); mem.email[k] = o.email.toLowerCase(); }
      mem.req[k + '/' + h] = Date.now();
    },
    async send(email, url) { if (A.qs.get('recovermock') === 'off') throw fail('auth/operation-not-allowed'); lastSend = Date.now(); mem.sent.push({ email, url, t: Date.now() }); },
    watch(gid, rid, h, cb) { const w = { k: gid + '/' + rid + '/' + h, cb }; mem.watchers.push(w); return () => { mem.watchers = mem.watchers.filter(x => x !== w); }; }
  };
  /* what opening the link does, with the same checks the database rules make */
  const click = (typed, i) => {
    const m = mem.sent[i == null ? mem.sent.length - 1 : i]; if (!m) return 'no mail';
    const u = new URLSearchParams(m.url.split('?')[1]), g = u.get('g'), r = u.get('r'), h = u.get('h'), k = g + '/' + r;
    if ((typed || m.email).toLowerCase() !== mem.email[k]) return 'rejected: not the saved email';
    if (!mem.req[k + '/' + h]) return 'rejected: no request';
    if (Date.now() - mem.req[k + '/' + h] > WAIT) return 'rejected: expired';
    if (mem.ok[k + '/' + h]) return 'rejected: already used';
    mem.ok[k + '/' + h] = Date.now(); mem.watchers.filter(w => w.k === k + '/' + h).forEach(w => w.cb()); return 'ok';
  };
  const T = MOCK ? mock : real;

  const explain = e => {
    const c = (e && e.code) || '';
    if (c === 'wait') return 'Wait a minute before sending another one.';
    if (/operation-not-allowed|unauthorized|invalid-continue/.test(c)) return 'Email recovery is not turned on yet. Ask whoever runs the group to unlock your name.';
    if (/too-many/.test(c)) return 'Too many emails. Try again later.';
    return 'That did not send. Check the email and try again.';
  };

  /* send the link and wait (up to 15 minutes) for it to be opened. resolves true or false */
  function prove(o) {
    return new Promise(res => {
      let done = false, stop = null, timer = 0, h = '';
      const finish = v => { if (done) return; done = true; clearTimeout(timer); if (stop) stop(); res(v); };
      A.ui.sheet({
        title: o.title || 'Check your email',
        html: '<p class="muted" id="rcTxt">Sending...</p><p class="gp-msg" id="rcMsg"></p>' +
          '<div class="lk-stack"><button class="btn block" id="rcAgain" disabled>Send it again</button><button class="btn ghost block" data-close>Cancel</button></div>',
        onMount(el, close) {
          const txt = $('#rcTxt', el), msg = $('#rcMsg', el), again = $('#rcAgain', el);
          const send = async first => {
            again.disabled = true; msg.textContent = '';
            try {
              if (first) {
                h = token(); await T.start(o, h);
                stop = T.watch(o.gid, o.rid, h, () => { finish(true); close(); });
                timer = setTimeout(() => { if (stop) stop(); stop = null; txt.textContent = ''; msg.textContent = 'That took too long. Close this and start again.'; again.disabled = true; }, WAIT);
              }
              await T.send(o.email, link(o.gid, o.rid, h));
              txt.innerHTML = 'We sent a link to <b>' + esc(o.email) + '</b>. Open it, then come back here. It works for 15 minutes.';
              setTimeout(() => { if (!done && stop) again.disabled = false; }, COOL);
            } catch (e) { txt.textContent = ''; msg.textContent = explain(e); if (first && stop === null) again.disabled = true; }
          };
          again.onclick = () => send(false); send(true);
        },
        onClose() { finish(false); }
      });
    });
  }

  A.recover = {
    ready, valid: okEmail,
    /* new recovery email for the current group: resolves the new id once the email is confirmed, or '' */
    setup(email) { const rid = token(); return prove({ gid: A.space(), rid, email, create: true, title: 'Confirm your email' }).then(ok => ok ? rid : ''); },
    /* forgot passcode: type the saved email again, then open the link. resolves true when proven */
    forgot(rid) {
      return new Promise(res => {
        let out = false;
        A.ui.sheet({
          title: 'Forgot passcode?',
          html: '<p class="muted">Type the recovery email you added. We will send a link to it. The email is never shown to the group.</p>' +
            '<label class="field" style="margin-top:12px"><span>Recovery email</span><input class="input" id="rcMail" type="email" autocomplete="email" autocapitalize="off" spellcheck="false"></label>' +
            '<p class="gp-msg" id="rcFMsg"></p><div class="lk-stack"><button class="btn primary block" id="rcSend">Send link</button><button class="btn ghost block" data-close>Cancel</button></div>',
          onMount(el, close) {
            const inp = $('#rcMail', el), msg = $('#rcFMsg', el);
            const go = () => { const e = inp.value.trim().toLowerCase(); if (!okEmail(e)) { msg.textContent = 'Type the whole email.'; return; }
              prove({ gid: A.space(), rid, email: e }).then(ok => { if (ok) { out = true; close(); } }); };
            $('#rcSend', el).onclick = go; inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); });
            setTimeout(() => { try { inp.focus(); } catch (e) {} }, 260);
          },
          onClose() { res(out); }
        });
      });
    },
    mock: MOCK ? { sent: mem.sent, click, age: ms => { Object.keys(mem.req).forEach(k => { mem.req[k] -= ms; }); }, cool: () => { lastSend = 0; }, seed: (gid, rid, email) => { mem.email[gid + '/' + rid] = email.toLowerCase(); } } : null
  };
  land();
})();
