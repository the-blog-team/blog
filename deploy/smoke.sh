#!/bin/bash
# Asks a deployed API for what a reader needs:  deploy/smoke.sh https://...
set -euo pipefail
url=$1
ask() { curl -fsS --max-time 10 --retry 5 --retry-delay 2 --retry-all-errors "$url$1"; }

[ "$(ask /health)" = 'ok' ]
echo 'ok: it can do its work'
ask /api/posts | jq -e 'length > 0 and all(.[]; .title != "" and .minutes >= 1)'
echo 'ok: there are posts, with their title and their minutes'
ask /api/posts | jq -e 'all(.[]; .url | startswith("https://"))'
echo 'ok: each post has an address that a reader can open'
