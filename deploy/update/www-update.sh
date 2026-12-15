#!/usr/bin/env bash
# Pulls ghcr.io/redii/www:latest and recreates the app container when the image changed.
# Runs from www-update.timer every 5 minutes; lives on the server at /opt/www/update.sh.
set -euo pipefail

cd /opt/www
image=ghcr.io/redii/www:latest

old=$(podman image inspect --format '{{.Id}}' "$image" 2>/dev/null || true)
podman pull --quiet "$image" > /dev/null
new=$(podman image inspect --format '{{.Id}}' "$image")

if [ "$old" != "$new" ]; then
	echo "New image ${new:0:12}, recreating app"
	podman compose up -d --no-deps --force-recreate app
	podman image prune -f > /dev/null
fi
