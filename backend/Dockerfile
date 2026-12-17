FROM node:22-alpine AS builder

WORKDIR /app

ENV NODE_ENV=development

COPY package.json package-lock.json* ./
COPY prisma ./prisma
RUN npm install --include=dev --no-audit --no-fund && npm run db:generate

COPY . .
RUN npm run build && node -e "require('node:fs').accessSync('dist/src/main.js')"

FROM node:22-alpine AS runner

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

WORKDIR /app

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
RUN npm prune --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY docker-entrypoint.sh ./

RUN chmod +x docker-entrypoint.sh && \
    chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 4000

ENTRYPOINT ["/app/docker-entrypoint.sh"]