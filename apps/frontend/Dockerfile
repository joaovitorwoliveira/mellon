# Frontend image — built from the monorepo ROOT context (see docker-compose.yml).
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /repo

COPY . .
ARG VITE_API_URL=/api
RUN VITE_API_URL="${VITE_API_URL}" pnpm install --frozen-lockfile \
  && pnpm --filter @mellon/shared build \
  && pnpm --filter frontend build

# Serve the static build via nginx; /api is proxied to the backend service.
FROM nginx:alpine AS runtime
COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/frontend/dist /usr/share/nginx/html
EXPOSE 80
