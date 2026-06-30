# Backend image — built from the monorepo ROOT context (see docker-compose.yml).
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /repo

# Full workspace copy (respects root .dockerignore), then a frozen install.
COPY . .
ARG DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mellon?schema=public
RUN DATABASE_URL="${DATABASE_URL}" pnpm install --frozen-lockfile \
  && pnpm --filter @mellon/shared build \
  && pnpm --filter backend exec prisma generate \
  && pnpm --filter backend build

WORKDIR /repo/apps/backend
ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && node dist/main.js"]
