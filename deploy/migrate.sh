#!/bin/bash
# Changes the tables of one environment, with the numbered files inside the image that is about to go in:
#   deploy/migrate.sh sha256:57a2...
# It is a job that runs once next to the API, with the same secret, while the old version goes on answering. If it fails, the deploy does not start.
set -euo pipefail
digest=$1
job=(--resource-group "$RESOURCE_GROUP" --name "$APP-migrate")

run=$(az containerapp job start "${job[@]}" --image "$REGISTRY.azurecr.io/blog-api@$digest" --command node migrate.js \
  --container-name migrate --cpu 0.25 --memory 0.5Gi --env-vars DATABASE_URL=secretref:database-url --query name --output tsv)
echo "$APP: changing the tables, $run"
for _ in {1..60}; do
  status=$(az containerapp job execution show "${job[@]}" --job-execution-name "$run" --query properties.status --output tsv) ||
    status=Running # Azure did not answer: the job goes on without us, so ask again
  [ "$status" = Running ] || break
  sleep 3
done

az extension add --name containerapp --only-show-errors # what reads the log of a job
az containerapp job logs show "${job[@]}" --execution "$run" --container migrate --format text | grep -oE '(stdout|stderr) F .*' | cut -d' ' -f3- || true
echo "$APP: $status"
[ "$status" = Succeeded ]
