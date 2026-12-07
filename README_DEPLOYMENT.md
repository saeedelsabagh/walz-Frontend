# Walz: existing shared Caddy deployment

This layout matches the `vps-deployment-config` branch. Backend: Java 17,
8083, 512 MiB container / 256 MiB maximum heap. Frontend: Caddy serving Vite
assets, 64 MiB. MySQL 8.4: 768 MiB with a 128 MiB InnoDB buffer pool.
Application behavior and Hibernate initialization are unchanged.

## Files and layout

Keep sibling checkouts `walz-Frontend` and `walz-Backend`, or set
`WALZ_BACKEND_CONTEXT` to the backend path relative to this Compose file.
Run commands from the frontend checkout. The actual VPS deployment directory
is `/root/Walz-deploy`; confirm its checkout layout before using commands.

Copy `deploy/compose.env.example` to `.env` only for a NEW installation.
For an existing deployment, preserve its `.env` and database/admin credentials.
Set independent `WALZ_DB_PASSWORD`, `WALZ_DB_ROOT_PASSWORD`, `WALZ_ADMIN_KEY`.
Never commit `.env`. Changing MySQL initialization variables does not change
passwords in an existing database. The stored admin key remains authoritative.

Volumes remain `walz_mysql` and `walz_uploads`. The private database network
is `walz_data`; frontend/backend share `walz-edge` with the central proxy.
No application or database ports are published to the host.

## Central reverse proxy

`deploy/vps.Caddyfile` contains ONLY the Walz domain block for the existing
central `/root/portfolio-proxy/Caddyfile`. Preserve all other domain blocks.
The central Caddy container must already join `walz-edge`; this Compose file
does not create a second public proxy. The frontend Caddy listens internally
on port 80 only. Central Caddy retains its existing certificate volumes.

`/api`, `/api/*`, `/uploads`, `/uploads/*` are forwarded to
`walz-backend:8083` with their prefixes intact. Everything else goes to
`walz-frontend:80`, including SPA fallback. API calls use same-origin `/api`.
No application source, CORS policy or X-Admin-Key authentication was changed
for this deployment merge. Do not replace the shared proxy configuration
with this single-domain snippet or reload it without separate approval.

## Notifications

Backend Compose now passes `WALZ_PUSH_PUBLIC_KEY`, `WALZ_PUSH_PRIVATE_KEY`,
and `WALZ_PUSH_SUBJECT`. Keep an existing matching pair whenever possible.
For a new installation, generate a pair into `.env` without displaying it:

```sh
chmod 600 .env
node deploy/configure-push.mjs .env mailto:YOUR_EMAIL
```

If Node is unavailable, an approved Docker equivalent from this directory is:

```sh
docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges -v "$PWD:/config" -w /config node:24-alpine node deploy/configure-push.mjs .env mailto:YOUR_EMAIL
```

The image must already be available or Docker will download it. This helper
updates push settings only, refuses incomplete/mismatched pairs and does not
restart services. Do not regenerate keys on every deployment. If the old keys
or subscription database were lost, enable notifications again on the phone.
On iPhone, open the Home Screen installed app (iOS 16.4+) and allow notifications.
Use the admin test button; local tests do not prove actual device delivery.

## Validate, deploy and update (after server approval)

```sh
docker compose --env-file .env config --quiet
docker compose --env-file .env build
docker compose --env-file .env up -d
docker compose ps
docker compose logs --tail 80 backend frontend
curl -I https://walz-99.duckdns.org
curl -fsS https://walz-99.duckdns.org/api/products -o /dev/null
```

For a source update, update both checkouts to the reviewed commits and rebuild
only `backend frontend`, then `up -d --no-deps backend frontend`. Avoid `pull`
over uncommitted local work. Existing volumes are retained. To restart only an
application service use `docker compose restart backend` or `frontend`.
For rollback, rebuild/redeploy the previously recorded source commits with
the same `.env` and volumes. A source rollback cannot undo database migrations;
this change introduces no schema changes. Never use `down -v` or volume prune.

## Manual backup and isolated restore

No automatic backup or retention deletion is installed. Before an approved
database backup, use `umask 077` and a private directory with sufficient space.
Do not put backups in Git or upload them without approval.

```sh
docker compose exec -T database sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysqldump -u "$MYSQL_USER" --single-transaction --no-tablespaces "$MYSQL_DATABASE"' | gzip > database.sql.gz
docker compose exec -T backend tar -C /app/uploads -czf - . > uploads.tar.gz
gzip -t database.sql.gz
tar -tzf uploads.tar.gz > /dev/null
sha256sum database.sql.gz uploads.tar.gz > SHA256SUMS
```

Enable shell `pipefail` so database dump failures cannot appear successful.
Upload archives require a quiescent upload window for cross-file consistency.
Store `.env` and proxy/Compose configuration separately under restricted,
encrypted storage; do not print them. Test SQL restoration into a separate
MySQL 8.4 instance with a fresh volume and no production networks/ports, and
extract uploads into a separate test directory. Check row counts and files
before claiming recovery works. Never restore over the running database.
