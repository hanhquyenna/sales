#!/bin/sh
# Container entrypoint.
#
# With RUN_MIGRATIONS=1 (set on exactly one replica / the deploy job),
# bring the database schema and data up to date before serving — the same
# pair the Vercel build command runs:
#   1. prisma db push        (schema sync, Postgres-flipped schema copy)
#   2. scripts/migrate-div10.mjs  (marker-guarded one-time data phases;
#      a no-op once every marker is recorded, throws loudly on failure)
# Then hand over to the standalone Next server.
set -e

if [ "$RUN_MIGRATIONS" = "1" ]; then
  echo "[entrypoint] RUN_MIGRATIONS=1: prisma db push..."
  npx prisma db push --accept-data-loss
  echo "[entrypoint] node scripts/migrate-div10.mjs..."
  node scripts/migrate-div10.mjs
  echo "[entrypoint] migrations done"
fi

exec node server.js
