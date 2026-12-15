#!/usr/bin/env bash
# Pulls ghcr.io/redii/www:latest and recreates the app container when it runs an older image.
# Runs from www-update.timer every 5 minutes; lives on the server at /opt/www/update.sh.
set -euo pipefail

cd /opt/www
image=ghcr.io/redii/www:latest
container=www-app-1

podman pull --quiet "$image" > /dev/null
latest=$(podman image inspect --format '{{.Id}}' "$image")
running=$(podman container inspect --format '{{.Image}}' "$container" 2>/dev/null || true)

if [ "$running" != "$latest" ]; then
	echo "Updating $container to image ${latest:0:12}"
	podman compose up -d --no-deps --force-recreate app
	podman image prune -f > /dev/null
fi
