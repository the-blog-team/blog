#!/bin/bash
# Asks a deployed API as its readers do, for some seconds, and says how each version answered:
#   deploy/watch.sh https://... 60               says it
#   deploy/watch.sh https://... 120 256f0ba...   and fails if more than 1 answer in 100 of that version was bad
# Bad is an error, an answer that took two seconds or more, or an empty list.
set -euo pipefail
url=$1 seconds=$2 version=${3:-}
page=$(mktemp) answers=$(mktemp)

ask() { # adds one line to the answers: the version, ok or bad, the seconds it took
  local status time commit verdict=ok
  read -r status time commit <<<"$(curl -s --max-time 5 --output "$page" --write-out '%{http_code} %{time_total} %header{blog-commit}' "$url$1")" || true
  [ "$status" = 200 ] && [[ $time < 2 ]] && jq -e 'length > 0' "$page" > /dev/null || verdict=bad
  commit=${commit:0:7}
  echo "${commit:-unknown} $verdict $time" >> "$answers"
}

while [ "$SECONDS" -lt "$seconds" ]; do
  ask /api/posts
  newest=$(jq -r '.[0].slug // empty' "$page" || true)
  [ -z "$newest" ] || ask "/api/posts/$newest"
  sleep 0.1
done

sort -k1,1 -k3,3n "$answers" | awk '
  { n[$1]++; bad[$1] += $2 == "bad"; time[$1, n[$1]] = $3 }
  END { for (v in n) printf "%s: %d answers, %d bad, 95 of 100 in less than %d ms\n", v, n[v], bad[v], 1000 * time[v, int(n[v] * 0.95 + 0.5)] }'

[ -z "$version" ] || awk -v v="${version:0:7}" '$1 == v { n++; bad += $2 == "bad" } END { exit !(n > 0 && bad * 100 <= n) }' "$answers"
