/* Under the Tree: Christmas jokes. Opened from the Jokes button on the Games page.
   Each one is [setup, punchline]. They do not repeat until you have seen them all (kept on this device).
   Keep them clean, and never give away anything about Santa: little kids read these. */
(function () {
  'use strict';
  const A = window.App, $ = A.$;

  const JOKES = [
    ["Mom said she wants nothing for Christmas.", "So I got her nothing. It was a trap."],
    ["My brother said he could guess every present just by shaking it.", "He got the goldfish wrong."],
    ["Grandma asked what I want for Christmas. I said, “Money.”", "She said, “I mean something I can knit.”"],
    ["I told my family I was cooking Christmas dinner this year.", "Two of them started crying. One ordered pizza."],
    ["My little sister mailed Santa a nine page list.", "He wrote back: “Respectfully, no.”"],
    ["Santa came down our chimney last night.", "We do not have a chimney. We have so many questions."],
    ["I got socks for Christmas again.", "At this point my feet are the most spoiled part of me."],
    ["Uncle Rick brought a fruitcake.", "Same one as last year. We recognized the dent."],
    ["The recipe said to chill the cookie dough for two hours.", "We gave it four seconds. It was delicious regret."],
    ["Mom: “Who ate Santa’s cookies?” Me, covered in crumbs:", "“He asked for early delivery.”"],
    ["How can you tell Dad wrapped it?", "It is ten percent present and ninety percent tape."],
    ["Our family played one board game on Christmas.", "We are no longer a family. Monopoly won."],
    ["I asked for a puppy.", "I got a picture of a puppy and a list of chores."],
    ["Dad said, “We are not getting a bigger tree.”", "Ten minutes later he was cutting a hole in the ceiling."],
    ["The dog ate the whole gingerbread house.", "He is under investigation. He is also extremely happy."],
    ["What is the loudest sound on Christmas Eve?", "One piece of tape in a quiet house."],
    ["Aunt Linda’s Christmas letter says her kids are “reaching new heights.”", "Her son is stuck on the roof."],
    ["The reindeer asked Santa for a raise.", "Santa said, “You are paid in carrots.” They said, “That is the problem.”"],
    ["The snow day was amazing.", "Right up until someone said “shovel” and then my name."],
    ["My sister said she would share her candy.", "That was the real Christmas miracle. It lasted one piece."],
    ["Dad’s Christmas playlist has 400 songs.", "399 of them are the same song by different people."],
    ["We took 212 pictures for the family Christmas card.", "We picked the one where only the dog looks good."],
    ["Mom said, “Just one more picture.”", "That was Thursday. We are still here."],
    ["I asked what the Wi-Fi password was for Christmas.", "Dad wrapped it in a box in a box in a box. It said: clean your room."],
    ["What did the gift card say to the itchy sweater?", "“At least nobody has to pretend to like me.”"],
    ["Why did the snowman call a lawyer?", "Somebody took his nose and put it in a salad."],
    ["We let Dad put the new bike together.", "It is now a very fancy unicycle with a spare wheel."],
    ["Christmas morning rule: nothing gets opened until Mom has coffee.", "Mom drinks coffee at the speed trees grow."],
    ["Grandpa fell asleep ten minutes into the Christmas movie.", "He is still going to tell everyone how it ends. Wrong."],
    ["My family’s Christmas lights have two settings.", "Off, and visible to passing airplanes."],
    ["One bulb went out on a string of three hundred.", "So all of them quit. Teamwork."],
    ["I hid my brother’s present really well this year.", "We should find it by Easter. Possibly the second Easter."],
    ["Carolers came to the door and I said I had no money.", "So they started singing sadder."],
    ["Mom wrapped my present so perfectly", "that I am just going to keep it like that forever."],
    ["Santa ate eight hundred million cookies in one night. What did he say?", "Nothing. He is lying down."],
    ["The snowman’s job interview went badly.", "Under pressure, he completely melted down."],
    ["Dad guards the thermostat all December", "like it is the last present on Earth."],
    ["The family group chat in December: 340 new messages.", "338 of them are about who is bringing rolls."],
    ["I bought my cousin a drum set for Christmas.", "His parents have stopped answering my calls."],
    ["Santa checks his list twice.", "The second time is just so he can laugh at mine."],
    ["Mom takes nine hours to cook Christmas dinner.", "We eat it in eleven minutes and ask what is for dessert."],
    ["I tried to sneak one cookie off the tray.", "Mom did not even turn around. “Put back all three.”"],
    ["Our matching pajamas arrived.", "Nobody voted. They just appeared on my bed."],
    ["We put the tree up.", "The cat considered it, and put it back down."]
  ];

  A.css(`
    .jk{display:flex;flex-direction:column;gap:14px}
    .jk-card{position:relative;display:flex;flex-direction:column;justify-content:center;gap:16px;min-height:250px;padding:30px 22px 26px;border-radius:22px;text-align:center;
      color:#3a1a12;background:#fff8e8;box-shadow:0 14px 30px rgba(0,0,0,.45);overflow:hidden}
    .jk-card::before{content:"";position:absolute;left:0;right:0;top:0;height:12px;background:repeating-linear-gradient(135deg,#d12f45 0 12px,#fff8e8 12px 24px)}
    .jk-card::after{content:"";position:absolute;left:0;right:0;bottom:0;height:12px;background:repeating-linear-gradient(45deg,#1f7a55 0 12px,#fff8e8 12px 24px)}
    .jk-q{margin:0;font-family:var(--display);font-weight:600;font-size:clamp(21px,6vw,26px);line-height:1.25;text-wrap:balance}
    .jk-a{margin:0;font-family:var(--display);font-weight:600;font-size:clamp(22px,6.4vw,28px);line-height:1.22;color:#b3162f;text-wrap:balance;animation:jk-in .45s cubic-bezier(.2,1.6,.4,1) both}
    .jk-a[hidden]{display:none}
    @keyframes jk-in{from{transform:scale(.6) rotate(-3deg);opacity:0}to{transform:none;opacity:1}}
    @media (prefers-reduced-motion:reduce){.jk-a{animation:none}}
    @media (orientation:landscape) and (max-height:480px){.jk-card{min-height:150px;padding:22px 20px 18px;gap:10px}}
  `);

  let deck = [];
  function next() {
    let seen = A.store.get('adventJokes2', []);
    if (!Array.isArray(seen)) seen = [];
    if (!deck.length) {
      let left = JOKES.map((j, i) => i).filter(i => seen.indexOf(i) < 0);
      if (!left.length) { left = JOKES.map((j, i) => i); seen = []; }
      deck = A.shuffle(left);
    }
    const i = deck.pop();
    if (seen.indexOf(i) < 0) seen.push(i);
    A.store.set('adventJokes2', seen);
    return JOKES[i];
  }

  function open() {
    A.ui.sheet({
      title: 'Christmas jokes',
      html: '<div class="jk"><div class="jk-card" aria-live="polite"><p class="jk-q"></p><p class="jk-a" hidden></p></div><button type="button" class="btn primary block jk-go"></button></div>',
      onMount(el) {
        const card = $('.jk-card', el), qEl = $('.jk-q', el), aEl = $('.jk-a', el), go = $('.jk-go', el);
        let shown = true;
        const deal = () => { const j = next(); qEl.textContent = j[0]; aEl.textContent = j[1]; aEl.hidden = true; shown = false; go.textContent = 'Show me'; };
        const act = () => {
          if (shown) { deal(); return; }
          shown = true; aEl.hidden = false; go.textContent = 'Next joke';
          try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
        };
        go.onclick = act;
        card.onclick = act;
        deal();
      }
    });
  }

  A.jokes = { open: open, all: JOKES };
  if (A.qs.get('jokes') === '1') setTimeout(open, 600);
})();
