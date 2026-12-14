# =============================================================================
# Nomos v1.0 — Multi-Stage Production Container (React Phoenix UI + FastAPI)
# =============================================================================

# Stage 1: Build offline-font React Command Center
FROM node:22-alpine AS ui-builder
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Minimal Python runtime serving API + bundled React SPA on port 8000
FROM python:3.12-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    NOMOS_DB_PATH=/data/nomos.db \
    NOMOS_POLICY_PATH=/app/nomos.yaml

WORKDIR /app
RUN mkdir -p /data

COPY pyproject.toml nomos.yaml README.md LICENSE ./
COPY nomos/ ./nomos/
COPY examples/ ./examples/
COPY --from=ui-builder /ui/dist ./nomos/api/static_dist

RUN pip install --no-cache-dir --upgrade pip && pip install --no-cache-dir .

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health')" || exit 1

CMD ["nomos", "serve", "--host", "0.0.0.0", "--port", "8000", "--policy", "/app/nomos.yaml", "--db", "/data/nomos.db"]
