# Deployment

Every push to `main` builds a container image via GitHub Actions
(`.github/workflows/deploy.yml`) and pushes it to
`ghcr.io/redii/www` (tags `latest` and `sha-<commit>`).
On the server, Watchtower watches the `www` container and restarts it with the
new `latest` image (it checks every 5 minutes).

All configuration is read **at runtime** from environment variables (`$env/dynamic/*`).
The image contains no secrets and runs anywhere.

## One-time server setup

1. Install Docker (incl. the Compose plugin).
2. Website stack:
   ```bash
   mkdir -p /opt/www && cd /opt/www
   # copy deploy/compose.yaml here as compose.yaml
   # create .env based on .env.example (production values)
   docker compose up -d
   ```
3. Watchtower (once per host, independent of the website):
   ```bash
   mkdir -p /opt/watchtower && cd /opt/watchtower
   # copy deploy/watchtower/compose.yaml here as compose.yaml
   docker compose up -d
   ```
4. Point the reverse proxy for `www.akmann.dev` at `127.0.0.1:3000`.
5. Disable the old service: `systemctl --user disable --now www`.

## Notes

- **Image visibility:** if the GHCR package `www` is private, either make it public
  (GitHub → Packages → www → Package settings) or run `docker login ghcr.io` on the
  server and mount `config.json` into Watchtower (see the comment in its compose file).
- **Manual update / rollback:** `docker compose pull && docker compose up -d`, or set
  `image: ghcr.io/redii/www:sha-<commit>` in `compose.yaml`.
- **Health:** the container exposes `/healthz`; `docker ps` shows its status.
- **Running locally:** `docker build -t www . && docker run --rm -p 3000:3000 --env-file .env -e ORIGIN=http://localhost:3000 www`
