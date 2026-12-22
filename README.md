# Game Night Platform — v0.9.27

Your laptop runs the game. Phones are the controllers, your phone is the host console, a TV (or any browser) shows the big screen.

## Start (Windows)
1. Install Node.js 20+ (nodejs.org, default options).
2. Double-click **start.bat** (first run installs components, then asks for a host PIN).
3. Windows may ask about the firewall: choose **Allow** for *private networks*. Without this, phones cannot connect.
4. The terminal prints three addresses. Open them:
   - **Host** (on your phone): `http://<laptop-ip>:3000/?view=host` — log in with your PIN
   - **TV**: `http://<laptop-ip>:3000/?view=display` (click once on the page to enable sound)
   - **Players**: scan the QR code on the TV or on the Host → *People* tab

Manual start: `npm install`, then `npm start` (set the PIN with `set HOST_PIN=1234` in cmd, or `$env:HOST_PIN="1234"` in PowerShell).
Stop with Ctrl+C. Everything is saved automatically — just start it again to continue.

## Practice alone first (rehearsal mode)
Host → **People → Rehearsal mode → Add 4 test players**. They answer every round by themselves at random times (right ~60% of the time), so you can run through a whole playlist with just your phone and the TV page. **Remove test players** before the real evening.

## New in v0.9.27
- **Host:** one big button at the bottom of the Live tab is always the next step. Mute, totals and a small menu are at the top.
- **Sound effects** on the TV (Game tab: volume, mute, buzzers on/off) and **20 buzzer noises**. Every player picks one on the phone.
- **TV:** reveal in three steps (picks, right answer, points), own colours and tune per game, moving scoreboard, everything shrinks to fit.
- **Phones:** colours and characters, who is still thinking, what the others answered, streaks, emoji reactions between questions.
- **Ceremony:** awards first, shared places are shown together, and a "picture of the night" to save and share.
- Drawings and the question library are no longer sent again with every update.

## Running an evening (from your phone)
1. **Library → Media**: upload clips/pictures/sounds. **Library → Questions**: create questions and pick the media + a scoring preset. **Playlists**: order them.
2. **People**: show the QR, watch players join, make teams (manual or 🎲 random). Lock the lobby when everyone is in.
3. **Live**: start a playlist (or load any question) → *Start round* → the TV counts down 3-2-1 and the clip plays. → *Close round* → *Reveal*. Next round.
4. **Scores**: see every point; add bonus/penalty for a player or a whole team; *Undo* adds a correcting entry (history is never overwritten).
5. **Live / Game**: choose what players see — Hidden, Own score, Everyone — and whether the TV shows the scoreboard.
6. **Game → End game** and reveal the final places one by one, from last to first.

## The programme: choosing tonight's games (new in v0.8)
**Live → Tonight's programme** lists every game with a switch. Turn games on or off, set how many rounds of each to play (− / +), and reorder with ▲▼ — handy when the evening is shorter or longer. Then **Start the evening**:
- Each game opens with an **intro screen** (icon, name, rules) on the TV and on every phone. Press *Start <game>* when everybody is ready.
- After each reveal the green button moves on: next round → next game → "Finish the programme". *Skip this round* and *Jump here* are there when you need them; *Leave programme* keeps all points.
- Games are edited in **Library → Games** (name, icon, rules, rounds to play, shuffle). Games without questions (music, flyover, blurry pictures, reverse music, 1-second quiz) are switched off until you add your own media — see below.
- **Tie for first place** → after *End game*, the Live tab shows a 🍌 banner with a coin flip that picks who starts *banana in the box* (also shown on TV/phones). Give the winner a bonus point on the Scores tab if you like.

## Big question banks, random draws and read-aloud notes (new in v0.9)
- The starter pack (**Library → Questions → More questions → Load / refresh the starter pack**) now holds about 550 original, international questions: 50+ each for Buchstabensalat (English words), misheard phrases, emoji movies, stop the clock, who is lying, word intruder, what came first, secret majority, plus 100 general-knowledge questions, 16 list topics and 9 triangle-test cups. Loading it again never duplicates, and it removes the old German anagram and year-revealing "what came first" items.
- **You decide how many rounds each game gets:** in the programme, type a number next to a game; that many questions are drawn **at random** from its pool (new draw every evening).
- **Read-aloud notes:** every game has a short explanation only you see. On the game's intro screen it appears in a box "📣 Read aloud (only you see this)". Edit it in Library → Games.
- **Misheard phrases:** the funny phrase (e.g. "Le tits now") is shown only to you, in a "📣 Read this out loud" box. The TV and phones say "Listen carefully!"; players type what is really said ("Let it snow"). Spaces don't matter. Add your own under Library → Questions (field "Read aloud by the host").
- Triangle test only has 9 questions because it is a tasting game: the questions differ only in which cup is odd (pour the odd cup to match the title).

## Placement points: every game gives the winner 10
Each programme game is ranked on its own raw results (round points, darts total, seconds for a timed game). Then **placement points** are added automatically when the game ends (or its last round is revealed):
- Up to 10 teams/players: winner **10**, then 8, 6 … (steps of 2 at the top, then 1; the last one always gets at least 1). 10 entries: 10,9,8…1 · 8 entries: 10,8,6,5,4,3,2,1 · 5 entries: 10,8,6,4,2.
- More than 10: the winner gets as many points as there are entries (14 teams: 14,13,12…1).
- **Ties share the better place**, the next one skips ahead (3 tied for first all get 10, the next is 4th place).
- In team mode a team's result is the **sum of its members'** (215 = 210 + 5 beats 200). Placement points go to the team.
- Physical games: type the results on the Live tab (points, or seconds for **timed games** — tick *lower is better* in the question; chopstick run, relay and cup pyramid are set up that way). Padel is set to *longest rally wins* — change it if you play for time.
- Fixing a result later updates the placement points by itself; the ledger only ever gets added lines. Host bonus/penalty points (Scores tab) and rounds played outside the programme count directly. Switch it all off under **Game → Points per game**.
- **Totals are hidden by default.** Players and the TV only see the result of a finished game (10…1 placement points). The host's **👁 Show totals** button (top bar) shows the standings to everyone; **🙈 Hide totals** hides them again.
- **Stopwatch** in the host's result entry for physical games: Start, Stop, then tap the time next to a name.
- A game nobody scored in gives everyone 10 (a tie for first), so skip such games with *Skip this round*.

## Your 20 games and how they are set up
| Game | How it works |
|---|---|
| Music quiz / Reverse music | Upload songs (Library → Media), make a *written answer* question per song, set **"Song starts at: random, not before 30 s"** (and tick **Play backwards** for the reverse game; backwards audio plays on the TV only). |
| World flyover | Questions for Italy, United Kingdom (England/UK accepted), Madagascar, Iceland and Japan are ready — upload one clip per country (Library → Media), pick it in each question, then switch the game on. |
| Chopstick run (game 20) | Live game, timed: you enter each team's time in seconds; fastest gets the most points. |
| Darts, relay, padel, cup pyramid | **Live games** — you type the points/times as points. The darts game starts with a reminder to find the weak hand. |
| Write down countries (EU / Roman Empire / Vikings) | **Write a list** question. Players type one answer per line; each correct one earns a point (configurable), duplicates count once, wrong entries can cost points. Typos and sv/en/de names are accepted; unclear ones come to you. You can flip any entry right/wrong afterwards. Roman and Viking lists are *my best guess* — edit them in the Library, and judge borderline answers yourself. |
| Buchstabensalat | 52 English words, letters scrambled automatically. |
| Misheard phrases | Host reads a funny-sounding phrase aloud; players type the real phrase. 60 included, including your five. |
| Blurry reveal | Upload pictures, set **Unblur every 2 s**. |
| Emoji movies | 56 emoji items; some Swedish/German titles accepted. |
| Stop the clock | Players press STOP; the clock is visible for 3 s, then hidden. Closest to the target scores most. |
| Who is lying / Word intruder / What came first / Triangle test / General knowledge | Multiple choice with 2–6 options. The triangle test uses *Cup 1/2/3* — edit each question to match how you poured. |
| 1-second quiz | Upload pictures, set **Show picture only for 1 s**; players can't answer until the picture is gone. |
| Secret majority | Everyone picks one answer secretly; only players in the biggest group score (ties: all top answers score). The TV shows bars at the reveal. |

## About "original BUZZ" or Trivial Pursuit questions
Those question sets are copyrighted, so they are **not included and cannot be copied in**. Instead: the starter pack has original questions (about 60 general knowledge, plus the games above); **Library → Questions → "More questions"** can **download free trivia from Open Trivia DB** (English, CC BY-SA, needs the laptop to be online — untested here); and **paste many questions** accepts quick lists. Prefixes: `anagram:`, `list:`, `vote:`, `stop:`, `lie:`, `first:`, `odd:`, `guess:`.

## Rules built in
- Everyone answers on their own phone; each answer is timed by the server from the moment the clip starts (pauses don't cost points). Team score = sum of its players' points.
- Points: max points, grace period, drop every N seconds, points lost per drop, minimum, time limit, wrong-answer penalty, tries per player (1 = wrong answer locks you out). Saved as **presets**, tweakable on each round just before it starts. Nothing is hard-coded.
- Typed answers: country names in Swedish/English/German (all ~250 countries) plus aliases. Obvious typos (Otalien, Itlaien, Itlay) get full points at the original time. Anything unclear goes to **your review** (✓/✗ on the Live tab). Tolerance per question: strict / normal / generous / approve everything. Wrong-but-real countries (Austria vs Australia) are never accepted.
- Round types: written answer (with or without clip), multiple choice with 2–6 options, write-a-list, secret majority, stop-the-clock, reaction test (random signal, false starts), and **closest guess** (a number; closest gets max points, each place after loses a set amount, ties share a place). Picture and sound questions: attach an image or audio file to any question.
- **Live game (you score it)** for real-world games like darts or challenges: players watch, then you type each team's or player's points on the Live tab (ledger, undo and score visibility work as usual). Create it in Library → New question → 🎲.
- **Paste many questions at once** (Library → Questions): `Question ; answer`, `Question ; right ; wrong ; wrong ; wrong`, or `guess: Question ; 330`, one per line. Best done by pasting from a notes app.
- Per round: *first correct answer ends the round* or *everyone answers independently*; clip on TV only or also on phones.
- **Screen stays awake:** every page (phones, TV, host) keeps the screen on once it has been tapped, using the Wake Lock API or a hidden silent video as fallback. The power button still locks the phone, and then the phone reconnects when woken. If a phone still dims, set its auto-lock/screen timeout to the maximum while playing.
- Server restart mid-round: the round is frozen (paused) with all answers and scores intact.

## Files
- `data/state.json` — the whole game; `data/backups/` — rolling backups; `data/uploads/` — photos and media. Copy the `data` folder to back everything up.
- `npm test` runs the automated checks (scoring, answer matching, a full simulated game).

## Known limits / notes
- Use **MP4 (H.264)** or WebM for clips; iPhone .mov (HEVC) may not play on a TV browser. 
- Reaction timing is measured when the press reaches the laptop; on home Wi-Fi that is a few ms, but a very weak signal can still affect a close finish.
- Local network only — do not expose the port to the internet. Camera capture uses the phone's own camera app via the file picker (works without HTTPS).
- State is stored as JSON rather than SQLite (simpler to back up; plenty for a game night).
- Moving a player to another team moves all their points with them.

## Funniest answer (Quiplash style)
Game 21. Everyone writes a funny answer to a prompt ("The worst place for a first date…"). The host taps **Show answer 1, 2, 3…** so the answers appear on the TV one by one without names. When all are shown the host opens voting; each player ranks their 3 favourites on their phone (🥇 3 pts, 🥈 2, 🥉 1; you cannot vote for your own). The authors and votes are revealed together. Those points decide the game's ranking like any other game. 63 original prompts are included; add your own in the Library (type *Funniest answer*) or paste lines starting with `funny:`.

## Closing ceremony
After **End game** (Game tab) the TV plays the final results from last place up: each place gets a spotlight card with a points count-up, 3rd and 2nd get a fanfare and confetti, then a drumroll (5 s) builds up to the winner (trophy, rays, big fanfare, confetti). Use **Reveal next place** to control the pace, or **🎬 Play automatically**. The winner is hidden on phones and TV until the drumroll ends. Click the TV page once so the sounds can play.

## Quick test run
In the programme, **⚡ Quick test: 2 rounds per game** shortens every game to 2 rounds (games with fewer rounds stay as they are). **↩ Back to normal lengths** restores your earlier settings. In the People tab, **Add 4 test players** adds bots that answer by themselves, handy for a solo rehearsal.

## Languages: English, Deutsch, Svenska (new in v0.9.7)
- Host → **People** tab → **Language**: English (default), Deutsch or Svenska. It changes the interface on the phones, the TV and the host screen, **and** the questions and answers. The choice is kept for the whole evening and can only be changed between programmes (not while one is running).
- All quiz content exists in all three languages: facts, lies, odd-word-out, what came first, secret majority, general knowledge, emoji films, funniest-answer prompts, lists and every game's rules and host note. Multiple-choice answers are shuffled the same way in every language.
- Typed answers are accepted in **all** languages (a German film title is also fine in a Swedish game); country names accept Swedish, English and German.
- **Anagrams and misheard phrases are different per language**: English words stay in English games, German and Swedish games get their own German or Swedish words and phrases (a scramble or a sound-alike cannot be translated).
- Your own music, pictures and videos work in every language. Items you add yourself in the Library are English unless you give them translations, so in a German game they are still shown as you typed them.
- Not translated: the Library and the item editor (host-only screens), some small technical labels and server error messages stay in English.
- **The German and Swedish texts were written by an AI and have not been checked by native speakers.** Please skim a few before the evening; the misheard phrases in particular are new and of uneven quality.

## Reviewing every answer (new in v0.9.8)
Scores tab → **Review all answers**: every answer of every round in this game, newest first, with the correct answer shown. For each answer you can **✓ Accept** (full time-based points), **Award** any number of points you type (also for wrong, misspelled or misunderstood answers), or set it to **✗ 0**. Earlier points are reversed in the ledger, never overwritten, and the placement points of that game recalculate by themselves. Answers of the current round can still be judged in the Live tab as before.

## Automatic flow (new in v0.9.9)
Everything is scored automatically; you only step in for disputes.
- When the last player has answered (or the time runs out) the correct answer is shown on the TV and phones **3 seconds later** (Game tab → Automatic flow; 0 = off). Players see right/wrong and can discuss.
- By default the next question **waits for your tap on Next**. Optionally (Game tab → Automatic flow) it can start by itself after a delay you choose (default 0 = off). That only chains within one game, for plain question rounds (text, multiple choice, secret majority, guess); read-aloud and hands-on games always wait for you.
- **✋ Dispute / hold** (host phone, countdown card) stops the automatic flow for that question. Judging an answer in the Live tab or in Scores → Review all answers also stops it.
- An answer the computer is unsure about (typo it cannot decide) still goes to you and blocks the automatic continue; with no unclear answers you get no notification at all.
- Closing a round yourself always works as before: you decide when to reveal and continue.

## Fairness changes (v0.9.11)
- **Team result = average of its members** (People tab → Teams → Team result; switch back to "Sum" if you want). A team of 4 no longer beats a team of 2 just by having more players. Points you give to a whole team (bonus, team entries) count in full.
- **Change your answer until time is up** (text, multiple choice, secret majority, number guess). The latest answer counts and its time is the time of the change; points follow (the ledger shows a correction entry). Phones no longer say "not quite" and never reveal right or wrong during the round, so nobody can try answers one after another. When everyone has answered, the round waits a few seconds (default 4, Game tab → Automatic flow → "Wait after the last answer") so people can still change their mind; every change restarts the wait.
- **Funniest answer in teams:** People tab → Teams → "block votes for teammates' answers" (off by default). When on, nobody can vote for their own or their teammates' answers.
- **Close-call warning:** in timed live games (relay, padel, chopsticks, cups) a banner tells you when first place is within 1 second (or tied), so you can play a decider (e.g. banana in the box) and give a bonus point under Scores → Adjust points. "OK, no decider" dismisses it.
- **Placement points with very few players or teams:** 1 → 10; 2 → 10, 5; 3 → 10, 6, 3; 4 → 10, 7, 4, 2; from 5 up as before (5: 10, 8, 6, 4, 2 …). Winning clearly counts when there are only a few entries.

## v0.9.12
- **Players now see the game result on their phone** when the last round of a game is over: their place, the placement points they got, and the ranking of that game (before this, only the TV and the host showed it).
- The host gets a **"🏁 Game finished"** message and the result card on the Live tab.
- **Review all answers** (Scores tab) now also works for list rounds: every item of every list can be tapped between right and wrong, for any earlier round, even after the game has moved on. Placement points recalculate automatically.

## v0.9.13
- **No more 3-second countdown** before a round: the question appears and everybody can answer at once (the host can still set a countdown per round in the round setup).
- Stop the clock: the phones no longer show a running timer bar, so nobody can time their stop.
- **Everyone can change their answer until time is up** — now also for funniest-answer and list rounds. The phone remembers what you typed and the button says "Change my answer".
- **Funniest answer:** the answers appear on the phones too, one by one, while you tap "Show answer" on the host.
- After every round the phones show **the points just earned**; the TV shows **all players' answers** (also those who did not answer) before the host continues.
- At the end of a game the host taps **🏁 Show the game table**: the TV and phones show the table only then (the answers of the last round come first).
- Host: **◀ Back one step** undoes a "start game / next round / start round" pressed too early (not possible once answers have come in).
- **Cup pyramid / relay / padel / chopsticks:** one stopwatch per player or team, one after another; every time is saved immediately.
- Content: every emoji film has 16 emojis; misheard phrases are **read** (shown on TV and phones); anagrams accept other real words with the same letters (e.g. parrot/raptor), and an unknown rearrangement goes to the host for review; the Android question and similar "answer in the question" cases were reworked. Existing libraries get these changes automatically once (edits you made to starter questions are overwritten).
- **Host on a tablet:** open `http://<laptop address>:3000/?view=host` on the tablet (shown in the People tab and in the program's F3 window). Laptop and tablet can host at the same time.

## v0.9.14
- **Photo cutout editor:** after taking or choosing a photo (join screen and lobby) a window shows exactly the circle others will see. Drag to move, slider to zoom, then "Use this photo". (A live camera view inside the page is not possible on a home network: phone browsers only allow that on https addresses.)
- **New game "Draw it!" (🎨):** everybody gets the same prompt and has 120 seconds to draw it with a finger (colours, three brush sizes, undo, eraser). The drawing is sent automatically two seconds before time is up and can be changed until then. Then the drawings appear on the TV and phones one by one without names, and everybody ranks their top 3 (not their own): 3/2/1 points per round, then the usual placement points of the game. 24 prompts in English, German and Swedish.
- **Fairness against "good drawers always win":** some prompts have a rule that levels the field — only black, only black and red, only the fat marker, or ONE single line (no lifting the finger). The voting screen asks for the best *idea* and the funniest picture, not the prettiest. Top-3 voting instead of winner-takes-all spreads the points, and the game has 3 rounds with different rules.

## v0.9.15 — Blurry reveal with pictures

- The game **Blurry reveal** now works like a "guess the picture" game: 4 answers on the phones, 10 seconds, a **smooth** reveal (not stepped), points counting down **10 → 1** (big number shown on the TV and phones), a **3-second get-ready countdown**.
- Reveal styles per question: **blur, pixelated, mosaic, zoom out** — or **Mixed** (random each round). Set in the question editor ("Smooth reveal style", "Get-ready countdown").
- **Library → "Pictures for the Blurry reveal game: download"** (needs internet on the laptop): fetches the lead photo of ~120 Wikipedia articles — famous landmarks, animals, everyday things (cable car, lighthouse, igloo …) — and creates the questions with English/German/Swedish names. Credit is stored in each question's explanation. Delete unsuitable pictures in the Library.
- Untested against the real Wikipedia (the build sandbox cannot reach it); tested with a mock.

## v0.9.16

- Fix: .m4a (and other audio/video/image files that Windows browsers label differently, e.g. audio/x-m4a) are now accepted in Media upload.

## v0.9.17

- **Rejoin:** a phone that closed its browser opens the game again (the home page jumps straight back to the player). If the phone lost its memory, typing the same name gives the seat back (also in a locked lobby) as long as that name is not connected on another phone.
- **Blurry reveal on phones:** the picture is never cropped any more (it keeps its own shape); "Get ready… 3" overlay during the countdown. The eyes before flash rounds and "Eyes on the TV" are gone — it just says "Get ready".
- **Removed:** Triangle test and Misheard phrases (also deleted from existing libraries when the new version starts).
- **Final ceremony:** after the last round of the programme the game ends by itself and the Live tab shows the ceremony: 3rd place, 2nd place, the winner (with drumroll), then one more tap shows the whole table. "Play automatically" does the same by itself.
- **Music:** every uploaded song automatically becomes a Music quiz question (answer = title from the file name, clip starts at 0:30). Library → Media → Music quizzes: create questions for old uploads, and move ticked songs into the separate **Reverse music quiz**.

## v0.9.18

- **Voting games** (Funniest answer, Draw it!): every voter now ranks ALL other entries, best first. The best of *m* entries gets 3 points, the last 3/m, equal steps in between (with 3 entries still 3-2-1).
- **One single "General knowledge" game:** the starter questions and the downloaded trivia now live together. Download up to **500** trivia questions in one go (about a minute; duplicates are skipped).
- **Warm-up game removed.** Instead: Live tab → "Play a practice round (no points)" (before the evening starts). Works like a real round, awards nothing, leaves no trace; "Finish practice" returns to the lobby.
- **1-second quiz:** Library → Questions → "1-second quiz: create picture scenes" draws random scenes (living room, street, beach, laid table, garden) and asks one exact question each (a colour to type, or a number). Works offline. Real photos cannot be used automatically because the app cannot know what is in them.
- **Who is lying?** now shows 4 statements (3 true, 1 lie). The extra true fact is borrowed from another question on the same topic.

## v0.9.19

- **Songs folder:** `Game Night\Songs` (next to `app`). Copy songs in: they become Music-quiz questions automatically (title from the file name, clip starts at 0:30). Songs in `Songs\Reverse music quiz` go to the reverse quiz. New files are noticed while the game runs; delete a file to remove the song. Zip the whole `Game Night` folder to give the game with its songs to friends. Menu: *Open Songs folder*. Library → Media has a Rescan button.
- **Game master plays along** (Game tab, on by default): while a programme runs the host screen shows no answers, no titles, no coming questions and no player answers until the round is revealed; the Library questions are hidden (and locked) meanwhile. Tip: play on your own phone as a player, run the host controls on a laptop/tablet.
- **Played questions container:** a question that was revealed in a real round is not drawn again. When a game has fewer unplayed questions than rounds, starting the evening is blocked with a message; the programme shows "↩ N played" per game to move them back (Library → Games has "move all back"). Manual live games and practice rounds are not counted.

## v0.9.20

- Pictures importer: new category **Cities and places from above** (about 60 cities, "Which place is this?", always the zoom-out reveal). Total now about 180 pictures. Needs internet; untested against the real Wikipedia.

## v0.9.21

- **Sound without a TV:** if no TV screen (display page) is connected, the host screen (Live tab) plays the round's sound/video itself. When a TV is connected, it plays there only.

## v0.9.22

- **Notes:** the 📝 button in the host header opens a notepad. It saves by itself on the laptop (survives closing the program), has "New note with time" and "Copy all".
- **Music quizzes:** 45 seconds (points fall from 10 to 1 over the time), the clip starts at a different place every round. The start leaves room for the extra 30 s; the reverse quiz starts late in the song (it plays backwards towards the start). Existing song questions are converted automatically.
- **Host button "⏱ +30 s more time"** while a round runs (any timed round; the music keeps playing).

## v0.9.23
- "Fly-over" game removed (also from existing libraries).
- Blurry reveal on phones: no timer bar or round label any more; the picture (sized to fit) and all four answers are visible without scrolling.
- "1-second quiz" is now the **3-second quiz**: the picture is shown on phones too (and on the host screen when no TV is connected), the question appears only after the picture is gone, and the picture time does not cost points. Existing scene items are migrated.

## v0.9.24 — Spotify as a music source
- Library → **Spotify** card: one-time setup (free Spotify developer app, Client ID, redirect `http://127.0.0.1:<port>/spotify/callback`), connect, import a playlist link, test.
- **Start the evening** asks where the music comes from (only when Spotify songs exist): *folders* (Music quiz + Reverse quiz) or *Spotify* (the separate "Music quiz (Spotify)" game; no reverse quiz; always starts at 0:30).
- The Spotify app on the laptop plays the music (Premium needed); Game Night tells it to play/pause/resume. Errors (no player open, not Premium) show as a banner on the Live tab.
- Login must be done in a browser on the laptop itself. Tokens are stored in `data/spotify.json`.

## v0.9.25
- 3-second quiz: the game master screen no longer shows the picture (or the question in the title) during the round; the question appears only after the picture is gone, on phones, TV and host screen.

## v0.9.26
- The server withholds the question (and the question-bearing title) of a 3-second-quiz round until the picture is gone, so no screen can show it early. The host header now shows the running version (e.g. v0.9.26).

---
## Working on the code
```
npm install
npm test          # unit + end-to-end tests
npm start         # server on http://localhost:3000  (host PIN 2468)
npx electron-builder --win --x64 --dir -c.win.signAndEditExecutable=false   # Windows build into dist/win-unpacked
```
The latest ready-to-run Windows build is in `windows/` (see below).

### Windows version
GitHub files may not exceed 100 MB, so the latest Windows build is stored in `windows/` as two parts (`GameNight-Windows.zip.000`, `.001`). Download both into one folder, double-click `Join parts.bat` (or run `copy /b GameNight-Windows.zip.000 + GameNight-Windows.zip.001 GameNight-Windows.zip`), then unzip the result into a NEW folder and run `Install shortcuts.bat`. It is replaced with every new version.
