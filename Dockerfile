# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

# ---- Install dependencies (cached separately from source changes) ----
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# pnpm 10+ refuses to run any dependency's install/build scripts
# (needed for esbuild's platform binary and sharp's native bindings)
# without interactive approval. --ignore-scripts sidesteps that gate,
# then `pnpm rebuild` runs the scripts as an explicit, non-interactive step.
RUN pnpm install --frozen-lockfile --ignore-scripts && pnpm rebuild

# ---- Build the Next.js app ----
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

# ---- Runtime image ----
FROM base AS runner
ENV NODE_ENV=production

# Full node_modules (not a pruned "standalone" build) so tsx/drizzle-orm
# are available at startup for the migration step, not just the Next
# server itself.
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/.next ./.next
COPY --from=builder --chown=node:node /app/next.config.ts ./next.config.ts
COPY --from=builder --chown=node:node /app/package.json ./package.json
# lib/ and drizzle/ are only needed for lib/migrate.ts at container start —
# next start itself only reads from .next/.
COPY --from=builder --chown=node:node /app/lib ./lib
COPY --from=builder --chown=node:node /app/drizzle ./drizzle
COPY --chown=node:node docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh

USER node
EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
