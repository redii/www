# Deployment

Every push to `main` builds a container image via GitHub Actions
(`.github/workflows/deploy.yml`) and pushes it to
`ghcr.io/redii/www` (tags `latest` and `sha-<commit>`).
On the server, Watchtower watches the `www` container and restarts it with the
new `latest` image (it checks every 5 minutes).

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
6. Watchtower (`deploy/watchtower/compose.yaml`): with rootless Podman it must run
   as the same user, mount `$XDG_RUNTIME_DIR/podman/podman.sock` instead of
   `/var/run/docker.sock` (`systemctl --user enable --now podman.socket`) and set
   `security_opt: [label=disable]` on SELinux hosts.

Directus is pinned and not updated by Watchtower. To upgrade: read the
[breaking changes](https://directus.com/docs/releases/breaking-changes), back up
`directus/database/data.db`, change the image tag, `podman compose up -d`.

## Notes

- **Image visibility:** if the GHCR package `www` is private, either make it public
  (GitHub → Packages → www → Package settings) or run `docker login ghcr.io` on the
  server and mount `config.json` into Watchtower (see the comment in its compose file).
- **Manual update / rollback:** `docker compose pull && docker compose up -d`, or set
  `image: ghcr.io/redii/www:sha-<commit>` in `compose.yaml`.
- **Health:** the container exposes `/healthz`; `docker ps` shows its status.
- **Running locally:** `docker build -t www . && docker run --rm -p 3000:3000 --env-file .env -e ORIGIN=http://localhost:3000 www`
