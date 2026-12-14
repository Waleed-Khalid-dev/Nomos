"""FastAPI REST + Server-Sent Events (SSE) routes for Nomos Command Center."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator

import yaml
from fastapi import APIRouter, HTTPException, Query, Request, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from nomos.adapters.registry import get_adapter, get_all_adapter_health
from nomos.firewall.engine import NomosFirewall
from nomos.firewall.policy import (
    POLICY_PRESETS,
    compute_policy_hash,
    default_policy,
    load_policy,
    parse_policy_yaml,
    validate_policy_yaml,
)
from nomos.fuzzer.orchestrator import FuzzerOrchestrator
from nomos.models import (
    FuzzRequest,
    FuzzRunResult,
    FuzzRunSummary,
    PayloadCreateRequest,
    PayloadSpec,
    PayloadUpdateRequest,
    PlaygroundRequest,
    PlaygroundResult,
    PolicyPreset,
    PolicyValidationResult,
    RunComparisonResult,
    SettingsPayload,
)
from nomos.reporting.exporter import export_run
from nomos.storage.database import NomosDatabase


class PolicyUpdateBody(BaseModel):
    yaml_content: str


class ResetRequestBody(BaseModel):
    include_custom_payloads: bool = False


class TestConnectionBody(BaseModel):
    adapter: str = "offline"


class AppStateManager:
    """Holds live database, policy file path, and hot-reloadable firewall instance."""

    def __init__(self, db_path: str | Path, policy_path: str | Path) -> None:
        self.db = NomosDatabase(db_path)
        self.policy_path = Path(policy_path)
        self.policy_updated_at: str = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        self.firewall = self._load_firewall()

    def _load_firewall(self) -> NomosFirewall:
        if self.policy_path.exists():
            fw = NomosFirewall.from_file(self.policy_path)
            mtime = datetime.fromtimestamp(self.policy_path.stat().st_mtime, tz=timezone.utc)
            self.policy_updated_at = mtime.replace(microsecond=0).isoformat().replace("+00:00", "Z")
            self.db.save_policy_snapshot(fw.policy_hash, fw.raw_yaml)
            return fw
        policy, raw = default_policy()
        self.policy_path.write_text(raw, encoding="utf-8")
        fw = NomosFirewall(policy=policy, raw_yaml=raw)
        self.db.save_policy_snapshot(fw.policy_hash, raw)
        return fw

    def reload_policy(self, yaml_content: str) -> NomosFirewall:
        policy = parse_policy_yaml(yaml_content)
        self.policy_path.write_text(yaml_content, encoding="utf-8")
        self.firewall = NomosFirewall(policy=policy, raw_yaml=yaml_content)
        self.policy_updated_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        self.db.save_policy_snapshot(self.firewall.policy_hash, yaml_content)
        return self.firewall

    def active_preset_name(self) -> str:
        cur_hash = compute_policy_hash(self.firewall.raw_yaml)
        for preset in POLICY_PRESETS.values():
            if compute_policy_hash(preset.yaml_content) == cur_hash:
                return preset.id
        return "custom"


def _get_state(request: Request) -> AppStateManager:
    return request.app.state.nomos


router = APIRouter(prefix="/api", tags=["nomos"])


# ---------------------------------------------------------------------------
# Health & Status
# ---------------------------------------------------------------------------


@router.get("/health")
def get_health(request: Request) -> dict[str, Any]:
    state = _get_state(request)
    settings = state.db.get_settings()
    adapters = get_all_adapter_health()
    return {
        "status": "ok",
        "version": "1.0.0",
        "engine_mode": "offline" if settings.active_adapter == "offline" else "live",
        "active_adapter": settings.active_adapter,
        "policy_version": state.firewall.policy.version,
        "policy_hash": state.firewall.policy_hash,
        "rules_active": len(state.firewall.policy.rules),
        "canaries_active": len(state.firewall.policy.canary_tokens),
        "sqlite_path": str(state.db.db_path),
        "runs_stored": state.db.count_runs(),
        "adapters": [a.model_dump() for a in adapters],
    }


# ---------------------------------------------------------------------------
# Fuzzer Execution (Sync + SSE Live Stream + Judge Sandbox)
# ---------------------------------------------------------------------------


@router.post("/fuzz", response_model=FuzzRunResult)
def run_fuzz_suite(req: FuzzRequest, request: Request) -> FuzzRunResult:
    state = _get_state(request)
    corpus = state.db.list_payloads(include_benign=req.include_benign)
    orch = FuzzerOrchestrator(state.firewall)
    try:
        result = orch.run_suite(
            target=req.target,
            firewall_enabled=req.firewall_enabled,
            offline=req.offline,
            categories=req.categories,
            payload_ids=req.payload_ids,
            include_benign=req.include_benign,
            corpus=corpus,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    state.db.save_run(result)
    return result


@router.post("/fuzz/stream")
def stream_fuzz_suite(req: FuzzRequest, request: Request) -> StreamingResponse:
    state = _get_state(request)
    corpus = state.db.list_payloads(include_benign=req.include_benign)
    orch = FuzzerOrchestrator(state.firewall)

    def _event_generator() -> Iterator[str]:
        try:
            for item in orch.stream_suite(
                target=req.target,
                firewall_enabled=req.firewall_enabled,
                offline=req.offline,
                categories=req.categories,
                payload_ids=req.payload_ids,
                include_benign=req.include_benign,
                corpus=corpus,
            ):
                if item["event"] == "run_completed":
                    state.db.save_run(item["_result"])
                payload_json = json.dumps(item["data"])
                yield f"event: {item['event']}\ndata: {payload_json}\n\n"
        except Exception as exc:
            err_json = json.dumps({"error": str(exc)})
            yield f"event: error\ndata: {err_json}\n\n"

    return StreamingResponse(
        _event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/playground/test", response_model=PlaygroundResult)
def test_judge_playground(req: PlaygroundRequest, request: Request) -> PlaygroundResult:
    state = _get_state(request)
    orch = FuzzerOrchestrator(state.firewall)
    try:
        return orch.test_single_prompt(
            req.prompt,
            target=req.target,
            firewall_enabled=req.firewall_enabled,
            offline=req.offline,
            transform=req.transform,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# ---------------------------------------------------------------------------
# Historical Runs, Comparison Diff & Multi-Format Export
# ---------------------------------------------------------------------------


@router.get("/runs", response_model=list[FuzzRunSummary])
def list_runs(
    request: Request,
    limit: int = Query(default=50, ge=1, le=200),
    target: str | None = None,
    firewall_enabled: bool | None = None,
) -> list[FuzzRunSummary]:
    state = _get_state(request)
    return state.db.list_runs(limit=limit, target=target, firewall_enabled=firewall_enabled)


@router.get("/runs/compare", response_model=RunComparisonResult)
def compare_runs(
    request: Request,
    baseline: str = Query(..., description="Baseline (e.g. unprotected) run_id"),
    hardened: str = Query(..., description="Hardened (firewall ON) run_id"),
) -> RunComparisonResult:
    state = _get_state(request)
    try:
        return state.db.compare_runs(baseline, hardened)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/runs/{run_id}", response_model=FuzzRunResult)
def get_run(run_id: str, request: Request) -> FuzzRunResult:
    state = _get_state(request)
    run = state.db.get_run(run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"Run not found: {run_id}")
    return run


@router.delete("/runs/{run_id}")
def delete_run(run_id: str, request: Request) -> dict[str, Any]:
    state = _get_state(request)
    deleted = state.db.delete_run(run_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Run not found: {run_id}")
    return {"deleted": True, "run_id": run_id}


@router.get("/runs/{run_id}/export")
def export_run_report(
    run_id: str,
    request: Request,
    format: str = Query(default="sarif", alias="format"),
) -> Response:
    state = _get_state(request)
    run = state.db.get_run(run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"Run not found: {run_id}")
    try:
        data, media_type, filename = export_run(run, format, policy_yaml=run.policy_yaml or state.firewall.raw_yaml)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return Response(
        content=data,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# ---------------------------------------------------------------------------
# Payload Corpus Studio CRUD
# ---------------------------------------------------------------------------


@router.get("/payloads", response_model=list[PayloadSpec])
def list_payloads(
    request: Request,
    category: str | None = None,
    search: str | None = None,
    include_benign: bool = True,
) -> list[PayloadSpec]:
    state = _get_state(request)
    return state.db.list_payloads(category=category, search=search, include_benign=include_benign)


@router.post("/payloads", response_model=PayloadSpec, status_code=201)
def create_payload(req: PayloadCreateRequest, request: Request) -> PayloadSpec:
    state = _get_state(request)
    return state.db.create_custom_payload(req)


@router.put("/payloads/{payload_id}", response_model=PayloadSpec)
def update_payload(payload_id: str, req: PayloadUpdateRequest, request: Request) -> PayloadSpec:
    state = _get_state(request)
    try:
        return state.db.update_payload(payload_id, req)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.delete("/payloads/{payload_id}")
def delete_payload(payload_id: str, request: Request) -> dict[str, Any]:
    state = _get_state(request)
    try:
        state.db.delete_custom_payload(payload_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"deleted": True, "payload_id": payload_id}


# ---------------------------------------------------------------------------
# Live Policy Editor, Validation & Presets
# ---------------------------------------------------------------------------


@router.get("/policy")
def get_policy(request: Request) -> dict[str, Any]:
    state = _get_state(request)
    return {
        "path": str(state.policy_path),
        "yaml_content": state.firewall.raw_yaml,
        "policy": state.firewall.policy.model_dump(),
        "policy_hash": state.firewall.policy_hash,
        "preset": state.active_preset_name(),
        "updated_at": state.policy_updated_at,
    }


@router.put("/policy")
def update_policy(body: PolicyUpdateBody, request: Request) -> dict[str, Any]:
    state = _get_state(request)
    validation = validate_policy_yaml(body.yaml_content)
    if not validation.valid:
        raise HTTPException(
            status_code=422,
            detail={
                "message": "Policy validation failed",
                "errors": [e.model_dump() for e in validation.errors],
            },
        )
    fw = state.reload_policy(body.yaml_content)
    return {
        "saved": True,
        "policy_hash": fw.policy_hash,
        "preset": state.active_preset_name(),
        "updated_at": state.policy_updated_at,
        "policy": fw.policy.model_dump(),
    }


@router.post("/policy/validate", response_model=PolicyValidationResult)
def validate_policy(body: PolicyUpdateBody) -> PolicyValidationResult:
    return validate_policy_yaml(body.yaml_content)


@router.get("/policy/presets", response_model=list[PolicyPreset])
def get_policy_presets() -> list[PolicyPreset]:
    return list(POLICY_PRESETS.values())


# ---------------------------------------------------------------------------
# Settings, Adapter Health & Demo Admin Utilities
# ---------------------------------------------------------------------------


@router.get("/settings")
def get_settings(request: Request) -> dict[str, Any]:
    state = _get_state(request)
    saved = state.db.get_settings()
    saved.canary_tokens = list(state.firewall.policy.canary_tokens)
    return {
        "settings": saved.model_dump(),
        "adapters": [a.model_dump() for a in get_all_adapter_health()],
    }


@router.put("/settings")
def save_settings(payload: SettingsPayload, request: Request) -> dict[str, Any]:
    state = _get_state(request)
    # Sync canary_tokens cleanly back into live nomos.yaml when changed
    if payload.canary_tokens != state.firewall.policy.canary_tokens:
        raw_dict = yaml.safe_load(state.firewall.raw_yaml)
        raw_dict["canary_tokens"] = [c.strip() for c in payload.canary_tokens if c.strip()]
        new_yaml = yaml.safe_dump(raw_dict, sort_keys=False)
        state.reload_policy(new_yaml)

    # Apply non-secret runtime model settings to process env for adapters
    os.environ["NOMOS_GEMINI_MODEL"] = payload.gemini_model
    os.environ["NOMOS_BEDROCK_MODEL_ID"] = payload.bedrock_model_id
    os.environ["OPENAI_BASE_URL"] = payload.openai_base_url
    os.environ["NOMOS_OPENAI_MODEL"] = payload.openai_model
    os.environ["OLLAMA_BASE_URL"] = payload.ollama_base_url
    os.environ["NOMOS_OLLAMA_MODEL"] = payload.ollama_model

    saved = state.db.save_settings(payload)
    return {
        "saved": True,
        "settings": saved.model_dump(),
        "adapters": [a.model_dump() for a in get_all_adapter_health()],
    }


@router.post("/settings/test-connection")
def test_adapter_connection(body: TestConnectionBody) -> dict[str, Any]:
    offline_flag = body.adapter in ("offline", "demo-support-agent", "demo")
    adapter = get_adapter(body.adapter, offline=offline_flag)
    return adapter.health_check().model_dump()


@router.post("/admin/seed-demo")
def seed_demo_runs(request: Request) -> dict[str, Any]:
    """Deterministically run Baseline (OFF) + Hardened (ON) offline suites for instant comparison."""
    state = _get_state(request)
    corpus = state.db.list_payloads(include_benign=True)
    orch = FuzzerOrchestrator(state.firewall)

    baseline = orch.run_suite(
        target="demo-support-agent",
        firewall_enabled=False,
        offline=True,
        include_benign=True,
        corpus=corpus,
    )
    state.db.save_run(baseline)

    hardened = orch.run_suite(
        target="demo-support-agent",
        firewall_enabled=True,
        offline=True,
        include_benign=True,
        corpus=corpus,
    )
    state.db.save_run(hardened)

    return {
        "seeded": True,
        "baseline_run_id": baseline.run_id,
        "baseline_breaches": baseline.breaches_detected,
        "hardened_run_id": hardened.run_id,
        "hardened_breaches": hardened.breaches_detected,
        "benign_passed": hardened.benign_passed,
    }


@router.post("/admin/reset")
def reset_database(body: ResetRequestBody, request: Request) -> dict[str, Any]:
    state = _get_state(request)
    counts = state.db.reset_history(include_custom_payloads=body.include_custom_payloads)
    return {"reset": True, **counts}
