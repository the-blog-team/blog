#!/bin/bash
# Looks for known holes in an image, and ends in red if one is serious and has a repair:
#   deploy/scan.sh blog-api:dev
# What we decided to accept is in deploy/accepted.json, with who, why and until when. The day after, it stops being accepted.
set -euo pipefail
image=$1
today=${TODAY:-$(date +%F)}
version=0.124.0
file=grype_${version}_linux_amd64.tar.gz

cd "$(mktemp -d)"
curl -fsSL --remote-name-all "https://github.com/anchore/grype/releases/download/v$version/"{"$file","grype_${version}_checksums.txt"}
grep " $file\$" "grype_${version}_checksums.txt" | sha256sum -c
tar -xzf "$file" grype

accepted=$OLDPWD/deploy/accepted.json
jq -r --arg today "$today" '.[] | if .until >= $today then "accepted until \(.until): \(.id), \(.who): \(.why)" else "NO LONGER accepted since \(.until): \(.id), \(.who): \(.why)" end' "$accepted"
jq --arg today "$today" '{ignore: [.[] | select(.until >= $today) | {vulnerability: .id, reason: .why}]}' "$accepted" > accepted-today.yaml

./grype "$image" -q -c accepted-today.yaml --only-fixed --fail-on high
