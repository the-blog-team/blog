#!/bin/bash
# Puts one version in one environment, and waits until it takes the readers:
#   deploy/deploy.sh blog-api-staging:12
set -euo pipefail
version=$1

echo "$SERVICE: asking for $version"
aws ecs update-service --cluster "$CLUSTER" --service "$SERVICE" --task-definition "$version" --output json > /dev/null

# The old version keeps the readers until the new one answers 200 in /health.
for _ in {1..60}; do
  state=$(aws ecs describe-services --cluster "$CLUSTER" --services "$SERVICE" \
    --query "services[0].deployments[?ends_with(taskDefinition, '/$version')].rolloutState | [0]" --output text)
  if [ "$state" = COMPLETED ]; then
    echo "$SERVICE: $version is ready"
    exit 0
  fi
  sleep 5
done

echo "$SERVICE: $version is not ready after five minutes, readers stay on the one before" >&2
exit 1
