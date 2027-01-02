#!/bin/sh
# Publish site/ to the server. Needs LANDING_SSH (user@host) and LANDING_URL; optional: LANDING_KEY, a key file for ssh.
set -eu
: "${LANDING_SSH:?set LANDING_SSH=user@host}" "${LANDING_URL:?set LANDING_URL=https://...}"
cd "$(dirname "$0")"
on_server() {
  if [ -n "${LANDING_KEY:-}" ]; then ssh -o BatchMode=yes -o IdentitiesOnly=yes -i "$LANDING_KEY" "$LANDING_SSH" "$@"
  else ssh -o BatchMode=yes "$LANDING_SSH" "$@"; fi
}
stamp=$(date +%Y%m%d-%H%M%S)
COPYFILE_DISABLE=1 tar czf - --exclude .DS_Store -C site . | on_server "set -eu
  B=/opt/homegrid-landing; T=\$(mktemp -d); trap 'rm -rf \"\$T\"' EXIT
  tar xzf - -C \"\$T\" --no-same-owner 2>/dev/null; test -s \"\$T/index.html\"
  sudo mkdir -p \$B/backup/site-$stamp; sudo cp -R \$B/site/. \$B/backup/site-$stamp/
  sudo rsync -r --delete --exclude=/go/live --chmod=D755,F644 \"\$T/\" \$B/site/"
if curl -fsS -m 15 "$LANDING_URL/" | cmp -s - site/index.html; then echo "Published: $LANDING_URL shows this version."
else echo "The page does not show this version yet."; code=1; fi
echo "To go back, on the server: sudo rsync -r --delete --exclude=/go/live /opt/homegrid-landing/backup/site-$stamp/ /opt/homegrid-landing/site/"
exit "${code:-0}"
