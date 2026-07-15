# Gallery

A self-hosted image gallery for archiving artwork — upload, organize into folders, tag, and browse. Single user, no accounts or auth. Built with Next.js (App Router) and Postgres (images stored as `BYTEA`, no separate object storage needed).

## Local development

Requirements: Node 22+, [pnpm](https://pnpm.io), Docker (for Postgres).

```bash
pnpm install

# Start a local Postgres
docker compose up -d

# Configure DATABASE_URL (docker-compose maps Postgres to host port 5433)
cp .env.example .env.local

# Apply the schema
pnpm db:migrate

pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts:

```bash
pnpm lint          # eslint
pnpm db:generate   # after editing lib/schema.ts, writes a new migration to drizzle/
pnpm db:migrate    # applies any pending migrations under drizzle/
```

## Deployment

The app ships as a Docker image with database migrations baked into the container's entrypoint — a new deploy target just needs a `DATABASE_URL`, no manual migration step.

### Use the published image

Every push to `main` builds and publishes `docker.io/yukicoder/gallery` (tagged `latest` and by commit SHA) via [`.github/workflows/docker-publish.yml`](.github/workflows/docker-publish.yml).

```bash
docker run -d \
  --name gallery \
  -p 3000:3000 \
  -e DATABASE_URL=postgres://user:password@your-postgres-host:5432/gallery \
  yukicoder/gallery:latest
```

On start, the container runs any pending migrations against `DATABASE_URL` and then starts the server — safe to restart or redeploy repeatedly, since already-applied migrations are tracked in the database and skipped.

The container needs network access to a Postgres instance; it doesn't run one itself. `docker-compose.yml` in this repo only provisions Postgres for local dev — for production, point `DATABASE_URL` at whatever Postgres you're running (a managed instance, a separate container, etc.).

### Build the image yourself

```bash
docker build -t gallery .
docker run -d -p 3000:3000 -e DATABASE_URL=postgres://... gallery
```

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string, e.g. `postgres://user:password@host:5432/gallery`. Read by both the migration step and the app itself. |

### Security note

There's no authentication — anything that can reach the app can upload, browse, and delete. Don't expose it directly to the internet; put it behind your own auth (a reverse proxy with basic auth, a VPN/tailnet, etc.) if it needs to be reachable outside your local network.
