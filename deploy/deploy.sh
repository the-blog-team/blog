#!/bin/bash
# Puts one image in one environment, and waits until it can take readers:
#   deploy/deploy.sh sha256:57a2...
# The environment says where, and with which settings: REGISTRY, RESOURCE_GROUP, APP, LOG_LEVEL, POSTS_PER_PAGE, SITE_URL.
set -euo pipefail
digest=$1
: "${LOG_LEVEL:?is not set in this environment}" "${SITE_URL:?is not set in this environment}"

echo "$APP: asking for $digest"
az containerapp update --resource-group "$RESOURCE_GROUP" --name "$APP" \
  --image "$REGISTRY.azurecr.io/blog-api@$digest" \
  --set-env-vars "LOG_LEVEL=$LOG_LEVEL" "POSTS_PER_PAGE=$POSTS_PER_PAGE" "SITE_URL=$SITE_URL" \
  --output none

# The old version keeps the readers until the new one answers 200 in /health. Then they change over by themselves, or when canary.sh says.
for _ in {1..60}; do
  versions=$(az containerapp show --resource-group "$RESOURCE_GROUP" --name "$APP" \
    --query "join(' ', [properties.latestRevisionName, properties.latestReadyRevisionName || 'none'])" --output tsv)
  read -r newest ready <<<"$versions"
  if [ "$newest" = "$ready" ]; then
    echo "$APP: $ready is ready"
    exit 0
  fi
  sleep 5
done

echo "$APP: $newest is not ready after five minutes, readers stay on $ready" >&2
exit 1
