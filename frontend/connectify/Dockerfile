FROM oven/bun:1.4.0-alpine

WORKDIR /app

COPY package.json bun.lock turbo.json tsconfig.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/ui/package.json packages/ui/package.json

RUN bun install --frozen-lockfile

COPY apps apps
COPY packages packages

EXPOSE 3000

CMD ["bun", "run", "--filter=web", "dev", "--", "--host", "0.0.0.0", "--port", "3000"]
