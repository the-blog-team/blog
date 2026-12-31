#!/bin/bash
# Gives production back to a version that already ran in it:
#   deploy/rollback.sh sha256:57a2...
# It builds nothing and copies nothing: that version is still in the app, on or off, with the settings it had.
set -euo pipefail
digest=$1
app=(--resource-group "$RESOURCE_GROUP" --name "$APP")

now=$(az containerapp revision list "${app[@]}" --query 'sort_by([], &properties.trafficWeight)[-1].name' --output tsv)
back=$(az containerapp revision list "${app[@]}" --all --query "[?ends_with(properties.template.containers[0].image, '@$digest')].name | [-1]" --output tsv)
[ -n "$back" ] || { echo "$APP: no version here ran $digest" >&2; exit 1; }
[ "$back" != "$now" ] || { echo "$APP: readers are already on $back"; exit 0; }

echo "$APP: from $now to $back"
on=$(az containerapp revision show "${app[@]}" --revision "$back" --query properties.active --output tsv)
[ "$on" = true ] || az containerapp revision activate "${app[@]}" --revision "$back" --output none
for _ in {1..60}; do
  state=$(az containerapp revision show "${app[@]}" --revision "$back" --query properties.runningState --output tsv)
  [[ $state != Running* ]] || break
  sleep 2
done
echo "$APP: $back is $state"

# It worked once, with the tables of that day. Ask it with the ones of today, on its own address, before it gets anybody.
./deploy/smoke.sh "https://$(az containerapp revision show "${app[@]}" --revision "$back" --query properties.fqdn --output tsv)"
az containerapp ingress traffic set "${app[@]}" --revision-weight "$now=0" "$back=100" --output none
echo "$APP: readers are on $back"
