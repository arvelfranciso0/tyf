# Build from the repo root: docker build -f apps/api/Dockerfile .
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS prune
COPY . .
RUN pnpm dlx turbo@2 prune api --docker

FROM base AS build
COPY --from=prune /app/out/json/ .
RUN pnpm install --frozen-lockfile
COPY --from=prune /app/out/full/ .
COPY tsconfig.base.json ./
RUN pnpm turbo run build --filter=api

FROM base AS run
ENV NODE_ENV=production
COPY --from=build /app .
WORKDIR /app/apps/api
EXPOSE 4000
CMD ["node", "dist/server.js"]
