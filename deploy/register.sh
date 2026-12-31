#!/bin/bash
# Writes down a new version for ECS, and says its name, such as blog-api:12:
#   deploy/register.sh sha256:57a2...
# It copies the version before (its size, its role, where its secret is) and puts in the image and the settings of this environment.
# The environment says: REGISTRY, SERVICE, LOG_LEVEL, POSTS_PER_PAGE, SITE_URL.
set -euo pipefail
digest=$1
: "${LOG_LEVEL:?is not set in this environment}" "${SITE_URL:?is not set in this environment}"

aws ecs describe-task-definition --task-definition "$SERVICE" --query taskDefinition --output json |
  jq --arg image "$REGISTRY/blog-api@$digest" '
    .containerDefinitions[0].image = $image
    | .containerDefinitions[0].environment = [env | {LOG_LEVEL, POSTS_PER_PAGE, SITE_URL} | to_entries[] | {name: .key, value: (.value // "")}]
    | {family, cpu, memory, networkMode, requiresCompatibilities, runtimePlatform, executionRoleArn, containerDefinitions}' > version.json
aws ecs register-task-definition --cli-input-json file://version.json --output json |
  jq -r '.taskDefinition | "\(.family):\(.revision)"'
