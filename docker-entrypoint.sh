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
  # The prisma CLI lives in its own bundle (see Dockerfile): the standalone
  # server's node_modules does not contain it.
  echo "[entrypoint] RUN_MIGRATIONS=1: prisma db push..."
  node ./migrate-tools/node_modules/prisma/build/index.js db push --accept-data-loss --schema ./prisma/schema.prisma
  echo "[entrypoint] node scripts/migrate-div10.mjs..."
  node scripts/migrate-div10.mjs
  echo "[entrypoint] migrations done"
fi

exec node server.js
