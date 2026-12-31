#!/bin/bash
# Puts one image in production little by little: one reader in ten first, then everybody, or nobody.
#   deploy/canary.sh sha256:57a2... 256f0ba...
# The app keeps several versions running at once (multiple revision mode), and here we say which one each reader gets.
set -euo pipefail
digest=$1 commit=$2
app=(--resource-group "$RESOURCE_GROUP" --name "$APP")
readers() { echo "$APP: readers $*"; az containerapp ingress traffic set "${app[@]}" --revision-weight "$@" --output none; }

old=$(az containerapp revision list "${app[@]}" --query 'sort_by([], &properties.trafficWeight)[-1].name' --output tsv)
readers "$old=100" # by its name: if not, everybody goes to the newest one as soon as it is ready
./deploy/deploy.sh "$digest"
new=$(az containerapp show "${app[@]}" --query properties.latestRevisionName --output tsv)
[ "$new" != "$old" ] || { echo "$APP: it was already there"; exit 0; }

# Nobody has it yet, and it has an address of its own.
./deploy/smoke.sh "https://$(az containerapp revision show "${app[@]}" --revision "$new" --query properties.fqdn --output tsv)"

readers "$old=90" "$new=10"
if ! ./deploy/watch.sh "$API_URL" 120 "$commit"; then
  readers "$old=100" "$new=0"
  echo "$APP: the new version is worse, everybody is back on $old" >&2
  exit 1
fi
readers "$old=0" "$new=100"
echo "To go back: the workflow \"Roll back\" with $(az containerapp revision show "${app[@]}" --revision "$old" --query 'properties.template.containers[0].image' --output tsv | cut -d@ -f2)"

# The old one stays on, with no readers, to be able to go back in seconds. The ones before it stop.
az containerapp revision list "${app[@]}" --query "[?name != '$old' && name != '$new'].name" --output tsv |
  while read -r older; do az containerapp revision deactivate "${app[@]}" --revision "$older" --output none; done
