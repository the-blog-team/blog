#!/bin/bash
# Says what a release would bring: the commit production answers with now, against the one that is about to go in.
#   deploy/what-changes.sh https://... 256f0ba...
set -euo pipefail
url=$1 next=$2
now=$(curl -fsS --max-time 10 --output /dev/null --write-out '%header{blog-commit}' "$url/health")

echo '### What production would get'
if ! git cat-file -e "$now^{commit}" 2>/dev/null; then
  echo "Production does not say which commit it runs. This release is \`${next:0:7}\`."
  exit 0
fi
echo "Readers have \`${now:0:7}\`. This release is \`${next:0:7}\`. [Every line that changes]($GITHUB_SERVER_URL/$GITHUB_REPOSITORY/compare/${now:0:7}...${next:0:7})"
echo
git log --no-merges --format='- %s (%h)' "$now..$next"
echo '```'
git diff --stat "$now" "$next"
echo '```'
