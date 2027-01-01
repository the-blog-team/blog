#!/bin/bash
# Puts one version in production as a plan says, and tells what ECS does:
#   deploy/release.sh blog-api:12 deploy/canary.json      one reader in ten for some minutes, then everybody
#   deploy/release.sh blog-api:11 deploy/at-once.json     everybody at once: the way back
# ECS moves the readers, looks at the alarm of the plan, and goes back by itself. Before the first reader it stops and asks us.
set -euo pipefail
version=$1 plan=$2
service=(--cluster "$CLUSTER" --service "$SERVICE")

# If the alarm is already sounding when a release starts, ECS does not look at it again until the release is over.
alarm=$(jq -r '.alarms.alarmNames[0] // empty' "$plan")
if [ -n "$alarm" ] && [ "$(aws cloudwatch describe-alarms --alarm-names "$alarm" --query 'MetricAlarms[0].StateValue' --output text)" != OK ]; then
  echo "$SERVICE: $alarm is not quiet, nobody would watch this release" >&2
  exit 1
fi

old=$(aws ecs describe-services --cluster "$CLUSTER" --services "$SERVICE" --query 'services[0].taskDefinition' --output text)
echo "$SERVICE: from ${old##*/} to $version"
newest() { aws ecs list-service-deployments "${service[@]}" --query 'serviceDeployments[0].serviceDeploymentArn' --output text; }
before=$(newest)
aws ecs update-service "${service[@]}" --task-definition "$version" --deployment-configuration "file://$plan" --output json > /dev/null

# ECS takes some seconds to write the new release in its list. Until then the newest one is the release before.
release=$before
for _ in {1..30}; do
  [ "$release" = "$before" ] || break
  sleep 2
  release=$(newest)
done
[ "$release" != "$before" ] || { echo "$SERVICE: ECS did not start a release" >&2; exit 1; }

said=
while true; do
  now=$(aws ecs describe-service-deployments --service-deployment-arns "$release" --query 'serviceDeployments[0]' --output json)
  status=$(jq -r .status <<<"$now")
  says=$(jq -r '"\(.status) \(.lifecycleStage // ""), new version \(.targetServiceRevision.requestedProductionTrafficWeight // 0)% of the readers"' <<<"$now")
  [ "$says" = "$said" ] || echo "$(date -u +%T) $says"
  said=$says

  # Nobody has it yet, and it has a door of its own.
  hook=$(jq -r '.lifecycleHookDetails // [] | .[] | select(.status == "AWAITING_ACTION") | .hookId' <<<"$now")
  if [ -n "$hook" ]; then
    if ./deploy/smoke.sh "$NEW_VERSION_URL"; then answer=CONTINUE; else answer=ROLLBACK; fi
    echo "$SERVICE: we answer $answer"
    aws ecs continue-service-deployment --service-deployment-arn "$release" --hook-id "$hook" --action "$answer" --output json > /dev/null
  fi

  case $status in
    SUCCESSFUL)
      echo "To go back: the workflow \"Roll back\" with ${old##*/}"
      exit 0 ;;
    STOPPED | ROLLBACK_SUCCESSFUL | ROLLBACK_FAILED)
      jq -r '"\(.statusReason // "")\nalarm: \(.alarms.status // "not used") \(.alarms.triggeredAlarmNames // [] | join(" "))"' <<<"$now"
      echo "$SERVICE: $version did not stay" >&2
      exit 1 ;;
  esac
  sleep 5
done
