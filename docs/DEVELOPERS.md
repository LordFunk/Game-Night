# For friends who help with the code

[← Back to the start page](../README.md)

Node.js 20 or newer.

```
npm install
npm test          # all automatic tests; plays every game to the end with 2, 5 and 14 players
npm run check:screens   # looks at every game on a TV and a phone (needs Playwright)
npm start         # http://localhost:3000
npx electron-builder --win --x64 --dir -c.win.signAndEditExecutable=false   # Windows build in dist/win-unpacked
```

On Windows without the command line: double-click `start.bat`.

## Where is what

| Folder or file | What it is |
|---|---|
| `server.js` | Web server and live connection to all screens |
| `lib/engine.js` | All game rules and points |
| `lib/views.js` | What each screen is allowed to see |
| `lib/seed*.js`, `lib/i18n/` | The questions and their translations |
| `public/js/host*.js` | Host screen |
| `public/js/display.js` | TV screen |
| `lib/songmatch.js` | Forgiving check for song titles |
| `lib/lan.js` | Finds the address for the QR code |
| `public/js/player.js` | Phones |
| `public/js/sounds.js`, `public/sounds/buzzers/` | Sound effects and buzzers ([credits](SOUND-CREDITS.md)) |
| `public/js/i18n-*.js` | Interface texts in German and Swedish |
| `public/map.json`, `public/js/map.js` | The world map and the code that draws it (map game, country outlines) |
| `lib/hilo.js`, `lib/geo.js`, `public/js/hilo.js`, `public/js/newgames.js` | Rules and screens of the games from v0.9.31 |
| `tools/data/places.txt`, `tools/data/cards-prompts.txt` | Places and sentences. Change them, then run `node tools/make-data.js` |
| `public/js/bluff.js`, `tools/data/paintings.txt` | Screens and titles of "What is it called?" (v0.9.32) |
| `public/pictures/`, `public/doodles.json`, `public/sounds/quiz/` | Pictures, drawings and sounds for the games |
| `tools/questions.js`, `tools/make-questions.py` | George reads the English questions: `public/voice/q`, one file per text. After changing English questions run it again, only new texts are recorded |
| `lib/party.js`, `public/js/party.js` | Musical chairs, Red light green light, Bad tooth. They rest since 1.4, together with Stop the clock: `RESTING` in `lib/seed.js`. `PARTY_GAMES=1` switches them on again |
| `tools/` | Makes the pictures and the timeline rounds; word lists in `tools/data/` |
| `electron/main.js` | The Windows program around it |
| `test/` | Automatic tests |
| `build/installer.nsh`, `electron/folders.js` | What the Windows installer does extra (firewall, question about the icon), where the songs are |
| `mac/` | Installs and starts the game on a Mac ([guide](../README-MAC.md)) |

The game's data is in `data/` (with the Windows program: in the Windows user profile). `state.json` is the whole game and `backups/` holds automatic backups.

## A new version for Windows

1. Change the version in `package.json` and `package-lock.json`, and write `docs/CHANGELOG.md` and `docs/RELEASE-NOTES.md`.
2. Push to `main`, then push a tag (`git tag v1.0.1 && git push origin v1.0.1`) or make the release with that tag on the Releases page.

GitHub then builds the installer, tries it out on a real Windows (`tools/try-installer.ps1`: install, start, connect, update, remove) and only then puts it into the releases. The download button always gives the newest release. The branch `installer-test` does the same without a release.

The game is made for the home network. Don't open its port to the internet.

The expedition is drawn on a canvas without any library: `public/js/paper.js` (paper, puppets, souvenirs), `paper-land.js` (the places), `paper-world.js` (walks, reins, finale, summit), `paper-zoo.js` (animals and things) and `scenes-jokes.js` (the jokes in the films).
