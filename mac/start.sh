#!/bin/bash
# Starts Game Night on a Mac and opens the host page and the TV page in the browser.
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
URL="http://localhost:3000"
cd "$HOME/Game Night" 2>/dev/null || { echo "The game is not installed yet. See README-MAC.md"; exit 1; }
pages() { open "$URL/?view=host"; sleep 1; open "$URL/?view=display"; }

if curl -s -m 3 "$URL/api/info" >/dev/null 2>&1; then echo "Game Night is already running. I open the pages again."; pages; exit 0; fi
command -v node >/dev/null 2>&1 || { echo "Node.js is missing. Do step 1 of README-MAC.md again."; exit 1; }

echo
echo "------------------------------------------------------------"
echo "  GAME NIGHT is running."
echo "  Leave this window open while you play."
echo "  To stop the game: close this window and click Terminate."
echo "------------------------------------------------------------"
# As soon as the game answers, the two pages open.
( for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30; do
    sleep 1; if curl -s -m 2 "$URL/api/info" >/dev/null 2>&1; then pages; break; fi
  done ) &

export SONGS_DIR="$HOME/GameNightSongs" OLD_SONGS_HOME="$PWD"   # songs from the old folder come along at the first start
if command -v caffeinate >/dev/null 2>&1; then exec caffeinate -dims node server.js; else exec node server.js; fi   # caffeinate: the Mac does not fall asleep during the game
