# syntax=docker/dockerfile:1.7

# ---- build -----------------------------------------------------------------
FROM node:24.24.0-alpine AS builder
WORKDIR /app
ENV NUXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
# better-sqlite3 membawa binary jadi untuk Alpine, jadi skrip instalasi paket tidak perlu dijalankan.
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts --no-audit --no-fund
COPY . .
# Folder .git tidak ikut ke image; commit untuk sidebar dikirim lewat build arg.
ARG FINS_COMMIT=""
RUN FINS_COMMIT="$FINS_COMMIT" npm run build

# ---- runtime ---------------------------------------------------------------
FROM node:24.24.0-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 FINS_DB_PATH=/app/data/fins.db
RUN mkdir data && chown node:node data
COPY --from=builder /app/.output ./
USER node
EXPOSE 3000
VOLUME ["/app/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node", "server/index.mjs"]
