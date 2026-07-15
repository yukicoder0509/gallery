#!/bin/sh
set -e

# DATABASE_URL must be set in the container environment — both this
# migration step and the Next.js server (lib/db.ts) read it directly.

echo "Running database migrations..."
node_modules/.bin/tsx lib/migrate.ts

echo "Starting server..."
exec node_modules/.bin/next start
