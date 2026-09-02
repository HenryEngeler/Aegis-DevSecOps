FROM mcr.microsoft.com/bun:1 AS builder

WORKDIR /app

COPY package.json bun.lockb* ./

RUN bun install --frozen-lockfile --production=false

COPY tsconfig.json ./
COPY .eslintrc.json ./
COPY src ./src

RUN bun run typecheck
RUN bun run lint
RUN bun run build

FROM alpine:3.20 AS runner

LABEL org.opencontainers.image.title="aegis-devsecops-template" \
      org.opencontainers.image.description="Bun + Hono DevSecOps Golden Path reference service" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.source="https://gitlab.com/aegis-devsecops-template" \
      org.opencontainers.image.vendor="Platform Engineering" \
      org.opencontainers.image.version="1.0.0"

RUN apk add --no-cache ca-certificates && \
    addgroup -S bun && \
    adduser -S bun -G bun

COPY --from=builder /app/package.json /app/package.json
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/src /app/src

WORKDIR /app

USER bun

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/livez >/dev/null 2>&1 || exit 1

CMD ["bun", "run", "src/index.ts"]
