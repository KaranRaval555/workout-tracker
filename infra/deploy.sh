#!/usr/bin/env bash
set -euo pipefail

IMAGE_TAG="${1:?image tag required}"
cd /opt/workout-tracker

ECR_REGISTRY="$(sed -n 's/^ECR_REGISTRY=//p' .env | head -n1)"
if [ -z "$ECR_REGISTRY" ]; then
  echo "ECR_REGISTRY missing from /opt/workout-tracker/.env" >&2
  exit 1
fi

if grep -q '^IMAGE_TAG=' .env; then
  sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=${IMAGE_TAG}/" .env
else
  printf 'IMAGE_TAG=%s\n' "$IMAGE_TAG" >> .env
fi

aws ecr get-login-password --region us-east-1 \
  | docker login --username AWS --password-stdin "$ECR_REGISTRY"

docker compose pull
docker compose up -d --remove-orphans
docker image prune -f --filter "until=24h" >/dev/null || true
docker compose ps
