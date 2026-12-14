# Music credits and license evidence

Every song in `assets/music/` that the app plays, who made it, the license, and where it came from.
The mp3s were trimmed (silence at the ends), given a short fade, loudness-matched to about -16 LUFS and re-encoded
(see "How the files were made" at the bottom). The music itself is not changed.

## Kevin MacLeod (CC BY 4.0, credit required)

Source: https://incompetech.com (catalog: https://incompetech.com/music/royalty-free/pieces.json, files under
https://incompetech.com/music/royalty-free/mp3-royaltyfree/).
License evidence, from https://incompetech.com/llms.txt (retrieved 2026-12-13): "Nearly all music is free to use under Creative Commons Attribution 4.0".
License text: https://creativecommons.org/licenses/by/4.0/
Required credit (shown in the app: Music sheet > About the music, and in the Terms page):
"Music by Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License. http://creativecommons.org/licenses/by/4.0/"

| Song in the app | Original title on incompetech | File |
|---|---|---|
| Jingle Bells | Jingle Bells | assets/music/jingle-bells.mp3 |
| Deck the Halls | Deck the Halls A | assets/music/deck-the-halls-a.mp3 |
| Silent Night | Silent Night | assets/music/silent-night.mp3 |
| O Holy Night | Oh Holy Night | assets/music/oh-holy-night.mp3 |
| Angels We Have Heard on High | Angels We Have Heard | assets/music/angels-we-have-heard.mp3 |
| Up on the Housetop | Up on a Housetop | assets/music/up-on-a-housetop.mp3 |
| It Came Upon a Midnight Clear | It Came Upon a Midnight Clear | assets/music/midnight-clear.mp3 |
| What Child Is This | Greensleeves | assets/music/greensleeves.mp3 |
| O Come, All Ye Faithful | Adeste Fideles Shorter | assets/music/adeste-fideles.mp3 |
| We Wish You a Merry Christmas | We Wish You | assets/music/we-wish-you.mp3 |
| Oh Little Town of Bethlehem | Bethlehem | assets/music/bethlehem.mp3 |
| Oh Christmas Tree | Oh Xmas | assets/music/oh-christmas-tree.mp3 |
| Christmas Rap | Christmas Rap | assets/music/christmas-rap.mp3 |
| Jesu, Joy of Man's Desiring | Jesu | assets/music/jesu-joy.mp3 |
| Nouvelle Noel | Nouvelle Noel | assets/music/nouvelle-noel.mp3 |
| O Come, All Ye Faithful (Waltz) | Adeste Fideles Waltz | assets/music/adeste-waltz.mp3 |
| Jingle Bells (Big Show) | Jingle Bells 3 | assets/music/jingle-bells-marching.mp3 |
| Jingle Bells (Calm) | Jingle Bells Calm | assets/music/jingle-bells-calm.mp3 |
| Angels We Have Heard (Piano) | Angels We Have Heard (piano) | assets/music/angels-piano.mp3 |
| Deck the Halls (Sing-Along) | Deck the Halls B | assets/music/deck-the-halls-b.mp3 |
| Frost Waltz | Frost Waltz | assets/music/frost-waltz.mp3 |
| Winter Chimes | Winter Chimes | assets/music/winter-chimes.mp3 |
| Dance of the Sugar Plum Fairy | Dance Of The Sugar Plum Fairies | assets/music/sugar-plum-fairy.mp3 |
| Water Lily | Water Lily | assets/music/water-lily.mp3 |
| Avec Soin | Avec Soin | assets/music/avec-soin.mp3 |
| Clear Waters | Clear Waters | assets/music/clear-waters.mp3 |
| Water Droplets on the River | Water Droplets on the River | assets/music/water-droplets-on-the-river.mp3 |
| Sapphire Isle | Sapphire Isle | assets/music/sapphire-isle.mp3 |
| Reawakening | Reawakening | assets/music/reawakening.mp3 |
| Melodie Victoria | Melodie Victoria | assets/music/melodie-victoria.mp3 |
| Divertimento K131 | Divertimento K131 | assets/music/divertimento-k131.mp3 |
| Dreamy Flashback | Dreamy Flashback | assets/music/dreamy-flashback.mp3 |
| Frost Waltz (Alternate) | Frost Waltz (Alternate) | assets/music/frost-waltz-alternate.mp3 |
| Aquarium | Aquarium | assets/music/aquarium.mp3 |
| Winter Reflections | Winter Reflections | assets/music/winter-reflections.mp3 |
| The Snow Queen | The Snow Queen | assets/music/the-snow-queen.mp3 |
| Lobby Time | Lobby Time | assets/music/lobby-time.mp3 |
| Cool Vibes | Cool Vibes | assets/music/cool-vibes.mp3 |
| Night in Venice | Night in Venice | assets/music/night-in-venice.mp3 |
| Off to Osaka | Off to Osaka | assets/music/off-to-osaka.mp3 |
| Somewhere Sunny (ver 2) | Somewhere Sunny (ver 2) | assets/music/somewhere-sunny-ver-2.mp3 |
| Clear Air | Clear Air | assets/music/clear-air.mp3 |
| Midnight Tale | Midnight Tale | assets/music/midnight-tale.mp3 |
| Morning | Morning | assets/music/morning.mp3 |
| Brightly Fancy | Brightly Fancy | assets/music/brightly-fancy.mp3 |

Each of these is listed in the Incompetech catalog (pieces.json, retrieved 2026-12-14) under Kevin MacLeod, and the catalog licence for every piece is CC BY 4.0
(https://incompetech.com/music/royalty-free/licenses/: "Free use requires attribution (CC BY 4.0)"). Commercial use (the app has ads) is allowed by CC BY 4.0. No NonCommercial or NoDerivatives pieces were used.

## Christmas Rap: start of the track (2026-12-14)

The owner said the beginning sounded weird. Waveform and spectrum of the first 25 s of the original download showed no spoken part, noise or odd intro: the beat is a steady
loop with a kick on every second from t = 0.02 s. What was wrong was the earlier re-encode: it had a 0.45 s fade-in that swallowed the first kick and made the groove seem to
start late and off the beat. It was re-made from the original: the 20 ms of digital silence before the first kick is trimmed (the cut is at silence/zero level, so no click), the track opens
on the full first kick with a 10 ms de-click fade, and the end has a 2 s fade. Same loudness target as the others (about -16.8 LUFS, true peak -1.5 dB). Not checked by ear.

## Removed 2026-12-14

All songs by U.S. Air Force bands (Band, Airmen of Note, Diplomats, Singing Sergeants, Starlifter, Stellar Brass), and the U.S. Army Band chorus, were removed at the owner's request
(23 songs). Their files and pictures are no longer in the app (they are in the git history).

## Not used

Pixabay, YouTube rips and anything with unclear rights were not used. Only one rap/hip-hop beat has a clear licence here: "Christmas Rap" by Kevin MacLeod (an original beat made for a stage play).
No second rap beat was added; Kevin MacLeod's other hip-hop style pieces are not Christmas themed.

## How the files were made

ffmpeg: silence at both ends cut (below -50 dB), loudnorm two-pass to about -16 LUFS integrated with true peak at or under -1 dB, a short fade in and a 1.5 s fade out,
re-encoded to 128 kbps 44.1 kHz mp3 with no tags. The music itself is not changed.
