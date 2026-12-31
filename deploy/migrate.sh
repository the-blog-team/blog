#!/bin/bash
# Changes the tables of one environment, with the numbered files inside the version that is about to go in:
#   deploy/migrate.sh blog-api:12
# It runs once next to the API, with the same secret, while the old version goes on answering. If it fails, the deploy does not start.
set -euo pipefail
version=$1
network=$(aws ecs describe-services --cluster "$CLUSTER" --services "$SERVICE" --query 'services[0].networkConfiguration' --output json)

task=$(aws ecs run-task --cluster "$CLUSTER" --task-definition "$version" --launch-type FARGATE --network-configuration "$network" \
  --overrides '{"containerOverrides": [{"name": "blog-api", "command": ["node", "migrate.js"]}]}' --query 'tasks[0].taskArn' --output text)
echo "$SERVICE: changing the tables with $version"
aws ecs wait tasks-stopped --cluster "$CLUSTER" --tasks "$task"

aws logs get-log-events --log-group-name "/ecs/$SERVICE" --log-stream-name "ecs/blog-api/${task##*/}" --start-from-head --query 'events[].message' --output json | jq -r '.[]'
code=$(aws ecs describe-tasks --cluster "$CLUSTER" --tasks "$task" --query 'tasks[0].containers[0].exitCode' --output text)
echo "$SERVICE: it ended with $code"
[ "$code" = 0 ]
