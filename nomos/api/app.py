"""FastAPI application factory with CORS and bundled React SPA static serving."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from nomos.api.routes import AppStateManager, router


def _resolve_static_dir() -> Path | None:
    """Locate compiled React UI bundle (`nomos/api/static_dist` or `frontend/dist`)."""
    pkg_static = Path(__file__).resolve().parent / "static_dist"
    if (pkg_static / "index.html").exists():
        return pkg_static

    repo_frontend = Path(__file__).resolve().parents[2] / "frontend" / "dist"
    if (repo_frontend / "index.html").exists():
        return repo_frontend

    return None


def create_app(
    *,
    db_path: str | Path | None = None,
    policy_path: str | Path | None = None,
) -> FastAPI:
    """Create and configure the Nomos FastAPI application."""
    load_dotenv(override=False)
    resolved_db = Path(db_path or os.getenv("NOMOS_DB_PATH", "nomos.db"))
    resolved_policy = Path(policy_path or os.getenv("NOMOS_POLICY_PATH", "nomos.yaml"))

    app = FastAPI(
        title="Nomos — AI Agent Security Fuzzer & Deterministic Runtime Firewall",
        version="1.0.0",
        description="Codified Law for Autonomous AI Agents (AWS x IEEE HACKDAY 2026)",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:8000",
            "http://127.0.0.1:8000",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.state.nomos = AppStateManager(db_path=resolved_db, policy_path=resolved_policy)
    app.include_router(router)

    static_dir = _resolve_static_dir()
    if static_dir is not None:
        assets_dir = static_dir / "assets"
        if assets_dir.exists():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

        @app.get("/{full_path:path}", include_in_schema=False)
        def serve_spa(full_path: str):
            # Never hijack /api/* paths
            if full_path.startswith("api/"):
                return JSONResponse(status_code=404, content={"detail": "Not found"})
            candidate = (static_dir / full_path).resolve()
            if full_path and candidate.is_file() and str(candidate).startswith(str(static_dir.resolve())):
                return FileResponse(str(candidate))
            return FileResponse(str(static_dir / "index.html"))
    else:

        @app.get("/", include_in_schema=False)
        def root_info():
            return {
                "name": "Nomos API v1.0.0",
                "docs": "/docs",
                "health": "/api/health",
                "ui_status": "Frontend bundle not built yet. Run `cd frontend && npm run build`.",
            }

    return app


app = create_app()
