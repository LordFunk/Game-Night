#!/bin/bash
# Installs (or updates) Game Night on a Mac. How to run it: see README-MAC.md
# It copies the game to the folder "Game Night" in your home folder and puts an icon on the desktop. Songs, players and points are never touched.
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
SRC="$(cd "$(dirname "$0")/.." 2>/dev/null && pwd)"
DEST="$HOME/Game Night"
line() { echo "------------------------------------------------------------"; }
stop() { echo; line; echo "  STOPPED: $1"; shift; for t in "$@"; do echo "  $t"; done; line; echo; exit 1; }

echo; line; echo "  GAME NIGHT - installation"; line; echo

# 1. Is Node.js there?
V="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null)"
if [ -z "$V" ] || [ "$V" -lt 20 ]; then
  open "https://nodejs.org/en/download" 2>/dev/null
  stop "Node.js is missing or too old." "I have opened the Node.js page in your browser." "Do step 1 of the Mac guide first, then run this again."
fi
echo "[1/4] Node.js is there."

# 2. Can the downloaded files be read? Is the old game closed?
if ! ls "$SRC/public" >/dev/null 2>&1 || ! [ -r "$SRC/package.json" ]; then
  stop "Your Mac does not let the Terminal read the Downloads folder." "Open: System Settings > Privacy & Security > Files & Folders > Terminal" "Switch on 'Downloads Folder'. Then run this again."
fi
if curl -s -m 3 "http://localhost:3000/api/info" >/dev/null 2>&1; then
  stop "Game Night is still running." "Close its Terminal window first, then run this again."
fi

# 3. Copy the game. The folders "data" (players, points) and "Songs" stay as they are.
if [ "$SRC" != "$DEST" ]; then
  mkdir -p "$DEST" || stop "The folder '$DEST' could not be made."
  for x in lib public mac server.js package.json package-lock.json; do
    rm -rf "${DEST:?}/$x"
    cp -R "$SRC/$x" "$DEST/$x" || stop "Copying did not work." "Is there enough free space on the Mac (about 1 GB)?"
  done
fi
echo "[2/4] The game is in the folder '$DEST'."

# 4. The parts it needs from the internet
echo "[3/4] Getting a few small parts from the internet. Please wait ..."
cd "$DEST" || stop "The folder '$DEST' could not be opened."
npm install --omit=dev --no-audit --no-fund --loglevel=error || stop "The parts could not be downloaded." "Is the Mac connected to the internet? Then run this again."

# 5. The folder for the songs, with an icon on the desktop
mkdir -p "$HOME/GameNightSongs" && { [ -e "$HOME/Desktop/GameNightSongs" ] || ln -s "$HOME/GameNightSongs" "$HOME/Desktop/GameNightSongs" 2>/dev/null; }

# 6. An icon to double-click
ICON="Game Night.command"
printf '#!/bin/bash\nexec bash "%s/mac/start.sh"\n' "\$HOME/Game Night" > "$DEST/$ICON" && chmod +x "$DEST/$ICON"
if cp "$DEST/$ICON" "$HOME/Desktop/$ICON" 2>/dev/null && chmod +x "$HOME/Desktop/$ICON" 2>/dev/null; then
  echo "[4/4] There is a new icon on your desktop: Game Night"
else
  echo "[4/4] The icon could not be put on the desktop. I open the game's folder instead: double-click 'Game Night' there."
  open "$DEST" 2>/dev/null
fi

echo; line; echo "  DONE! The game starts now."; echo "  Next time: double-click 'Game Night' on your desktop."; line
exec bash "$DEST/mac/start.sh"
