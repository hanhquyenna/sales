# syntax=docker/dockerfile:1
#
# BeeBlast platform container for the BeeBlast k3s cluster.
# The cluster's generic Helm app chart expects an image serving on
# containerPort 3000 (Service 80 -> targetPort 3000).
#
# Prisma provider: the committed schema targets sqlite for local dev.
# Only the COPY inside this build is flipped to postgresql (same sed the
# Vercel build command uses) — the repo schema, `npm run dev`, and the
# Vercel zip recipe are untouched.

# ---- deps ---------------------------------------------------------------
FROM node:22-alpine AS deps
# libc6-compat + openssl: Prisma engines on Alpine.
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY package.json package-lock.json ./
# Schema must be present before install: package.json postinstall runs
# `prisma generate`.
COPY prisma ./prisma
RUN npm ci

# ---- build --------------------------------------------------------------
FROM node:22-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Flip ONLY this build-stage copy of the schema to Postgres, regenerate the
# client against it, then build the standalone bundle.
RUN sed -i 's/provider = "sqlite"/provider = "postgresql"/' prisma/schema.prisma \
  && npx prisma generate \
  && npm run build

# Self-contained prisma CLI bundle for deploy-time migrations. The CLI's
# dependency closure (@prisma/config -> effect, c12, ...) is NOT part of
# the standalone trace and is too brittle to hand-list, so install the
# CLI alone (version pinned to package.json) and let npm resolve the
# closure into /migrate-tools.
RUN mkdir -p /migrate-tools \
  && cd /migrate-tools \
  && npm init -y >/dev/null \
  && npm install --no-audit --no-fund "prisma@$(node -p "require('/app/package.json').devDependencies.prisma")" \
  && rm -f package.json package-lock.json

# ---- runner -------------------------------------------------------------
FROM node:22-alpine AS runner
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

# Standalone server bundle: server.js + traced node_modules (incl. the
# generated Prisma client for Postgres) + package.json.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
# Blog posts are read at runtime from process.cwd()/content/blog
# (lib/blog.ts); the standalone tracer cannot follow the dynamic readdir,
# so ship the markdown explicitly.
COPY --from=builder --chown=nextjs:nodejs /app/content ./content

# Deploy-time migrations (see docker-entrypoint.sh): the standalone trace
# carries @prisma/client but not the prisma CLI, so copy the (Postgres-
# flipped) schema, the data-migration script, and the self-contained CLI
# bundle from the builder stage. The bundle stays in its own directory so
# its node_modules never collides with the standalone trace.
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/scripts/migrate-div10.mjs ./scripts/migrate-div10.mjs
COPY --from=builder --chown=nextjs:nodejs /migrate-tools/node_modules ./migrate-tools/node_modules

COPY --chown=nextjs:nodejs docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh

USER nextjs
EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
