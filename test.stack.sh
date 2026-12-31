#!/bin/bash
# Asks the whole blog, through nginx, for what a reader needs. Start it first: docker compose up -d --wait
set -euo pipefail
page=$(curl -fsS --retry 10 --retry-all-errors --retry-delay 1 http://localhost:8080/)
grep -q '<title>' <<<"$page"
echo 'ok: the page opens'
curl -fsS --retry 10 --retry-all-errors --retry-delay 1 http://localhost:8080/api/posts | jq -e 'length == 5 and all(.[]; .minutes >= 1)'
echo 'ok: five posts, each with its minutes'
