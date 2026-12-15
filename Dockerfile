# syntax=docker/dockerfile:1
FROM ghcr.io/voidzero-dev/vite-plus:latest

WORKDIR /app

COPY --chown=vp:vp package.json package-lock.json ./
RUN vp install --frozen-lockfile

COPY --chown=vp:vp . .

EXPOSE 5173
CMD ["sh", "-c", "vp dev --host 0.0.0.0 --port 5173 --strictPort"]
