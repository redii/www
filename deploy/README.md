# Deployment

Every push to `main` builds a container image via GitHub Actions
(`.github/workflows/deploy.yml`) and pushes it to
`ghcr.io/redii/www` (tags `latest` and `sha-<commit>`).
On the server, a systemd timer (`deploy/update`) checks every 5 minutes for a new
`latest` image and recreates the `app` container when it changed.

All configuration is read **at runtime** from environment variables (`$env/dynamic/*`).
The image contains no secrets and runs anywhere.

## One-time server setup

The stack in `deploy/compose.yaml` contains the website (`app`) and Directus.
It is written for rootless Podman (user `www`, `/opt/www`) but also works with Docker.

1. Files in `/opt/www`:
   - `compose.yaml` ← `deploy/compose.yaml`
   - `directus.env` ← `deploy/directus.env.example` (Directus URL + secret)
   - `www.env` ← `.env.example` from the repo root (website config)
   - `chmod 600 directus.env www.env`
2. Move Directus data from the old server (stop the old Directus first):
   ```bash
   mkdir -p /opt/www/directus
   rsync -a old-server:/opt/services/directus/{database,uploads,extensions} /opt/www/directus/
   # Directus runs as uid 1000 inside the container (rootless Podman: map it once)
   podman unshare chown -R 1000:1000 /opt/www/directus
   ```
3. Start: `podman compose up -d` (or `docker compose up -d`).
4. Reverse proxy: `www.akmann.dev` → `127.0.0.1:8090`, Directus domain → `127.0.0.1:8055`.
5. Rootless Podman only – start containers after a reboot:
   ```bash
   sudo loginctl enable-linger www
   systemctl --user enable --now podman-restart.service
   ```
6. Automatic updates of the website (systemd user timer, as user `www`, from a checkout of this repo):
   ```bash
   cp deploy/update/www-update.sh /opt/www/update.sh && chmod +x /opt/www/update.sh
   mkdir -p ~/.config/systemd/user
   cp deploy/update/www-update.{service,timer} ~/.config/systemd/user/
   systemctl --user daemon-reload
   systemctl --user enable --now www-update.timer
   ```
   Check: `systemctl --user list-timers www-update.timer`, log: `journalctl --user -u www-update`.
   Deploy right away: `systemctl --user start www-update.service`.

Directus is pinned and not updated by the timer. To upgrade: read the
[breaking changes](https://directus.com/docs/releases/breaking-changes), back up
`directus/database/data.db`, change the image tag, `podman compose up -d`.

## Notes

- **Image visibility:** the GHCR package `www` is public. If it is made private, run
  `podman login ghcr.io` once as user `www` so the timer can still pull.
- **Manual update / rollback:** `systemctl --user start www-update.service`, or set
  `image: ghcr.io/redii/www:sha-<commit>` in `compose.yaml`.
- **Health:** the container exposes `/healthz`; `docker ps` shows its status.
- **Running locally:** `docker build -t www . && docker run --rm -p 3000:3000 --env-file .env -e ORIGIN=http://localhost:3000 www`
