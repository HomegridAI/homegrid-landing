#!/bin/sh
# Draw the pictures of README.md from art.html, light and dark. Needs Chrome; CHROME names another program file.
set -eu
cd "$(dirname "$0")"; here=$(pwd); out=$here/../../.github/readme; mkdir -p "$out"; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
chrome=${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}
draw() { "$chrome" --headless --user-data-dir="$tmp/$1-$2" --hide-scrollbars --force-device-scale-factor=2 --allow-file-access-from-files --default-background-color=00000000 \
  --virtual-time-budget=3000 --window-size="$3" --screenshot="$out/$1-$2.png" "file://$here/art.html?part=$1&theme=$2" >/dev/null 2>&1; echo "$1-$2.png"; }
for theme in light dark; do
  draw hero $theme 1200,600; draw better $theme 1200,560; draw install $theme 260,76; draw home $theme 320,512; draw ask $theme 320,512
  for n in 1 2 3; do draw $n $theme 96,96; done
done
