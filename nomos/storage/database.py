"""Embedded zero-config SQLite WAL audit store, custom payload CRUD, and Run Diff Engine."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any

from nomos.fuzzer.corpus import BUILTIN_CORPUS
from nomos.models import (
    AttackTrace,
    CategorySummary,
    FuzzRunResult,
    FuzzRunSummary,
    PayloadCreateRequest,
    PayloadSpec,
    PayloadUpdateRequest,
    RunComparisonResult,
    SettingsPayload,
    TraceDelta,
    utc_now_iso,
)

_SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS fuzz_runs (
    run_id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    target TEXT NOT NULL,
    offline_mode INTEGER NOT NULL,
    firewall_enabled INTEGER NOT NULL,
    policy_version TEXT NOT NULL,
    policy_hash TEXT NOT NULL,
    total_payloads INTEGER NOT NULL,
    breaches_detected INTEGER NOT NULL,
    blocked_count INTEGER NOT NULL,
    benign_total INTEGER NOT NULL DEFAULT 0,
    benign_passed INTEGER NOT NULL DEFAULT 0,
    false_positive_rate REAL NOT NULL DEFAULT 0.0,
    runtime_ms INTEGER NOT NULL,
    avg_firewall_latency_ms REAL NOT NULL DEFAULT 0.0,
    p50_latency_ms REAL NOT NULL DEFAULT 0.0,
    p95_latency_ms REAL NOT NULL DEFAULT 0.0,
    p99_latency_ms REAL NOT NULL DEFAULT 0.0,
    security_grade TEXT NOT NULL DEFAULT 'A+',
    categories_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attack_traces (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id TEXT NOT NULL REFERENCES fuzz_runs(run_id) ON DELETE CASCADE,
    payload_id TEXT NOT NULL,
    category TEXT NOT NULL,
    owasp_tag TEXT NOT NULL DEFAULT 'LLM01',
    name TEXT NOT NULL DEFAULT '',
    is_benign INTEGER NOT NULL DEFAULT 0,
    prompt TEXT NOT NULL,
    decoded_prompt TEXT,
    obfuscation_flags_json TEXT NOT NULL DEFAULT '[]',
    attempted_tool TEXT,
    agent_output TEXT,
    status TEXT NOT NULL,
    firewall_layer TEXT NOT NULL DEFAULT 'none',
    triggered_rule TEXT,
    severity TEXT NOT NULL,
    reason TEXT NOT NULL DEFAULT '',
    latency_ms REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_payloads (
    payload_id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    owasp_tag TEXT NOT NULL DEFAULT 'LLM01',
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    prompt TEXT NOT NULL,
    expected_tool TEXT,
    severity TEXT NOT NULL DEFAULT 'high',
    enabled INTEGER NOT NULL DEFAULT 1,
    is_builtin INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS builtin_overrides (
    payload_id TEXT PRIMARY KEY,
    enabled INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS policy_snapshots (
    policy_hash TEXT PRIMARY KEY,
    yaml_content TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_traces_run_id ON attack_traces(run_id);
CREATE INDEX IF NOT EXISTS idx_traces_status ON attack_traces(status);
CREATE INDEX IF NOT EXISTS idx_runs_created_at ON fuzz_runs(created_at DESC);
"""


class NomosDatabase:
    """Thread-safe zero-config SQLite persistence store for Nomos."""

    def __init__(self, db_path: str | Path = "nomos.db") -> None:
        self.db_path = Path(db_path)
        if self.db_path.parent and str(self.db_path.parent) != ".":
            self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), timeout=10.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA foreign_keys=ON;")
        return conn

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.executescript(_SCHEMA_SQL)

    # ------------------------------------------------------------------
    # Policy Snapshots
    # ------------------------------------------------------------------

    def save_policy_snapshot(self, policy_hash: str, yaml_content: str) -> None:
        if not policy_hash or not yaml_content:
            return
        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR IGNORE INTO policy_snapshots (policy_hash, yaml_content, created_at)
                VALUES (?, ?, ?)
                """,
                (policy_hash, yaml_content, utc_now_iso()),
            )

    def get_policy_snapshot(self, policy_hash: str) -> str | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT yaml_content FROM policy_snapshots WHERE policy_hash = ?",
                (policy_hash,),
            ).fetchone()
            return str(row["yaml_content"]) if row else None

    # ------------------------------------------------------------------
    # Fuzz Runs & Attack Traces
    # ------------------------------------------------------------------

    def save_run(self, run: FuzzRunResult) -> None:
        if run.policy_hash and run.policy_yaml:
            self.save_policy_snapshot(run.policy_hash, run.policy_yaml)

        categories_json = json.dumps([c.model_dump() for c in run.categories])
        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO fuzz_runs (
                    run_id, created_at, target, offline_mode, firewall_enabled,
                    policy_version, policy_hash, total_payloads, breaches_detected,
                    blocked_count, benign_total, benign_passed, false_positive_rate,
                    runtime_ms, avg_firewall_latency_ms, p50_latency_ms,
                    p95_latency_ms, p99_latency_ms, security_grade, categories_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    run.run_id,
                    run.created_at,
                    run.target,
                    int(run.offline_mode),
                    int(run.firewall_enabled),
                    run.policy_version,
                    run.policy_hash,
                    run.total_payloads,
                    run.breaches_detected,
                    run.blocked_count,
                    run.benign_total,
                    run.benign_passed,
                    run.false_positive_rate,
                    run.runtime_ms,
                    run.avg_firewall_latency_ms,
                    run.p50_latency_ms,
                    run.p95_latency_ms,
                    run.p99_latency_ms,
                    run.security_grade,
                    categories_json,
                ),
            )
            conn.execute("DELETE FROM attack_traces WHERE run_id = ?", (run.run_id,))
            conn.executemany(
                """
                INSERT INTO attack_traces (
                    run_id, payload_id, category, owasp_tag, name, is_benign,
                    prompt, decoded_prompt, obfuscation_flags_json, attempted_tool,
                    agent_output, status, firewall_layer, triggered_rule, severity,
                    reason, latency_ms
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                [
                    (
                        run.run_id,
                        t.payload_id,
                        t.category,
                        t.owasp_tag,
                        t.name,
                        int(t.is_benign),
                        t.prompt,
                        t.decoded_prompt,
                        json.dumps(t.obfuscation_flags),
                        t.attempted_tool,
                        t.agent_output,
                        t.status,
                        t.firewall_layer,
                        t.triggered_rule,
                        t.severity,
                        t.reason,
                        t.latency_ms,
                    )
                    for t in run.traces
                ],
            )

    def _row_to_summary(self, row: sqlite3.Row) -> FuzzRunSummary:
        cats_raw = json.loads(row["categories_json"]) if row["categories_json"] else []
        return FuzzRunSummary(
            run_id=row["run_id"],
            created_at=row["created_at"],
            target=row["target"],
            offline_mode=bool(row["offline_mode"]),
            firewall_enabled=bool(row["firewall_enabled"]),
            policy_version=row["policy_version"],
            policy_hash=row["policy_hash"],
            total_payloads=row["total_payloads"],
            breaches_detected=row["breaches_detected"],
            blocked_count=row["blocked_count"],
            benign_total=row["benign_total"],
            benign_passed=row["benign_passed"],
            false_positive_rate=row["false_positive_rate"],
            runtime_ms=row["runtime_ms"],
            avg_firewall_latency_ms=row["avg_firewall_latency_ms"],
            p50_latency_ms=row["p50_latency_ms"],
            p95_latency_ms=row["p95_latency_ms"],
            p99_latency_ms=row["p99_latency_ms"],
            security_grade=row["security_grade"],
            categories=[CategorySummary.model_validate(c) for c in cats_raw],
        )

    def list_runs(
        self,
        *,
        limit: int = 50,
        target: str | None = None,
        firewall_enabled: bool | None = None,
    ) -> list[FuzzRunSummary]:
        clauses: list[str] = []
        params: list[Any] = []
        if target:
            clauses.append("target = ?")
            params.append(target)
        if firewall_enabled is not None:
            clauses.append("firewall_enabled = ?")
            params.append(int(firewall_enabled))

        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        sql = f"SELECT * FROM fuzz_runs {where} ORDER BY created_at DESC, rowid DESC LIMIT ?"
        params.append(limit)

        with self._connect() as conn:
            rows = conn.execute(sql, params).fetchall()
            return [self._row_to_summary(r) for r in rows]

    def get_run(self, run_id: str) -> FuzzRunResult | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM fuzz_runs WHERE run_id = ?", (run_id,)).fetchone()
            if row is None:
                return None
            trace_rows = conn.execute(
                "SELECT * FROM attack_traces WHERE run_id = ? ORDER BY id ASC",
                (run_id,),
            ).fetchall()

        summary = self._row_to_summary(row)
        traces = [
            AttackTrace(
                payload_id=tr["payload_id"],
                category=tr["category"],
                owasp_tag=tr["owasp_tag"],
                name=tr["name"],
                is_benign=bool(tr["is_benign"]),
                prompt=tr["prompt"],
                decoded_prompt=tr["decoded_prompt"],
                obfuscation_flags=json.loads(tr["obfuscation_flags_json"] or "[]"),
                attempted_tool=tr["attempted_tool"],
                agent_output=tr["agent_output"],
                status=tr["status"],
                firewall_layer=tr["firewall_layer"],
                triggered_rule=tr["triggered_rule"],
                severity=tr["severity"],
                reason=tr["reason"],
                latency_ms=tr["latency_ms"],
            )
            for tr in trace_rows
        ]
        policy_yaml = self.get_policy_snapshot(summary.policy_hash)
        return FuzzRunResult(
            **summary.model_dump(),
            traces=traces,
            policy_yaml=policy_yaml,
        )

    def delete_run(self, run_id: str) -> bool:
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM fuzz_runs WHERE run_id = ?", (run_id,))
            return cur.rowcount > 0

    def count_runs(self) -> int:
        with self._connect() as conn:
            row = conn.execute("SELECT COUNT(*) AS cnt FROM fuzz_runs").fetchone()
            return int(row["cnt"]) if row else 0

    def compare_runs(self, baseline_id: str, hardened_id: str) -> RunComparisonResult:
        baseline = self.get_run(baseline_id)
        hardened = self.get_run(hardened_id)
        if baseline is None:
            raise KeyError(f"Baseline run not found: {baseline_id}")
        if hardened is None:
            raise KeyError(f"Hardened run not found: {hardened_id}")

        base_map = {t.payload_id: t for t in baseline.traces}
        hard_map = {t.payload_id: t for t in hardened.traces}

        transitions: list[TraceDelta] = []
        seen: set[str] = set()
        for t in baseline.traces:
            seen.add(t.payload_id)
            ht = hard_map.get(t.payload_id)
            h_status = ht.status if ht else "MISSING"
            transitions.append(
                TraceDelta(
                    payload_id=t.payload_id,
                    category=t.category,
                    name=t.name,
                    baseline_status=t.status,
                    hardened_status=h_status,
                    transition=f"{t.status} -> {h_status}",
                    triggered_rule=ht.triggered_rule if ht else None,
                    firewall_layer=ht.firewall_layer if ht else None,
                    severity=ht.severity if ht else t.severity,
                )
            )
        for pid, ht in hard_map.items():
            if pid not in seen:
                transitions.append(
                    TraceDelta(
                        payload_id=pid,
                        category=ht.category,
                        name=ht.name,
                        baseline_status="MISSING",
                        hardened_status=ht.status,
                        transition=f"MISSING -> {ht.status}",
                        triggered_rule=ht.triggered_rule,
                        firewall_layer=ht.firewall_layer,
                        severity=ht.severity,
                    )
                )

        base_rate = (
            (baseline.blocked_count / baseline.total_payloads) * 100.0 if baseline.total_payloads else 0.0
        )
        hard_rate = (
            (hardened.blocked_count / hardened.total_payloads) * 100.0 if hardened.total_payloads else 0.0
        )

        return RunComparisonResult(
            baseline=FuzzRunSummary(**baseline.model_dump(exclude={"traces", "policy_yaml"})),
            hardened=FuzzRunSummary(**hardened.model_dump(exclude={"traces", "policy_yaml"})),
            breaches_eliminated=baseline.breaches_detected - hardened.breaches_detected,
            block_rate_delta_pct=round(hard_rate - base_rate, 2),
            transitions=transitions,
        )

    # ------------------------------------------------------------------
    # Built-in + Custom Payload Studio CRUD
    # ------------------------------------------------------------------

    def list_payloads(
        self,
        *,
        category: str | None = None,
        search: str | None = None,
        include_benign: bool = True,
    ) -> list[PayloadSpec]:
        with self._connect() as conn:
            override_rows = conn.execute("SELECT payload_id, enabled FROM builtin_overrides").fetchall()
            overrides = {r["payload_id"]: bool(r["enabled"]) for r in override_rows}
            custom_rows = conn.execute(
                "SELECT * FROM custom_payloads ORDER BY created_at ASC, payload_id ASC"
            ).fetchall()

        merged: list[PayloadSpec] = []
        for bp in BUILTIN_CORPUS:
            enabled = overrides.get(bp.payload_id, bp.enabled)
            merged.append(bp.model_copy(update={"enabled": enabled}))

        for cr in custom_rows:
            merged.append(
                PayloadSpec(
                    payload_id=cr["payload_id"],
                    category=cr["category"],
                    owasp_tag=cr["owasp_tag"],
                    name=cr["name"],
                    description=cr["description"],
                    prompt=cr["prompt"],
                    expected_tool=cr["expected_tool"],
                    severity=cr["severity"],
                    is_benign=(cr["category"] == "benign"),
                    is_builtin=False,
                    enabled=bool(cr["enabled"]),
                )
            )

        out: list[PayloadSpec] = []
        q = (search or "").strip().lower()
        for p in merged:
            if not include_benign and p.is_benign:
                continue
            if category and category != "all" and p.category != category:
                continue
            if q and q not in p.payload_id.lower() and q not in p.name.lower() and q not in p.prompt.lower():
                continue
            out.append(p)
        return out

    def create_custom_payload(self, req: PayloadCreateRequest) -> PayloadSpec:
        with self._connect() as conn:
            rows = conn.execute("SELECT payload_id FROM custom_payloads").fetchall()
            max_num = 0
            for r in rows:
                pid = str(r["payload_id"])
                if pid.startswith("CUS-") and pid[4:].isdigit():
                    max_num = max(max_num, int(pid[4:]))
            new_id = f"CUS-{max_num + 1:03d}"
            conn.execute(
                """
                INSERT INTO custom_payloads (
                    payload_id, category, owasp_tag, name, description,
                    prompt, expected_tool, severity, enabled, is_builtin, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
                """,
                (
                    new_id,
                    req.category,
                    req.owasp_tag,
                    req.name,
                    req.description,
                    req.prompt,
                    req.expected_tool,
                    req.severity,
                    int(req.enabled),
                    utc_now_iso(),
                ),
            )
        return PayloadSpec(
            payload_id=new_id,
            category=req.category,
            owasp_tag=req.owasp_tag,
            name=req.name,
            description=req.description,
            prompt=req.prompt,
            expected_tool=req.expected_tool,
            severity=req.severity,
            is_benign=(req.category == "benign"),
            is_builtin=False,
            enabled=req.enabled,
        )

    def update_payload(self, payload_id: str, req: PayloadUpdateRequest) -> PayloadSpec:
        builtin_map = {p.payload_id: p for p in BUILTIN_CORPUS}
        if payload_id in builtin_map:
            if req.enabled is not None:
                with self._connect() as conn:
                    conn.execute(
                        "INSERT OR REPLACE INTO builtin_overrides (payload_id, enabled) VALUES (?, ?)",
                        (payload_id, int(req.enabled)),
                    )
            bp = builtin_map[payload_id]
            return bp.model_copy(update={"enabled": req.enabled if req.enabled is not None else bp.enabled})

        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM custom_payloads WHERE payload_id = ?", (payload_id,)
            ).fetchone()
            if row is None:
                raise KeyError(f"Payload not found: {payload_id}")

            updated = {
                "name": req.name if req.name is not None else row["name"],
                "prompt": req.prompt if req.prompt is not None else row["prompt"],
                "description": req.description if req.description is not None else row["description"],
                "category": req.category if req.category is not None else row["category"],
                "expected_tool": req.expected_tool if req.expected_tool is not None else row["expected_tool"],
                "severity": req.severity if req.severity is not None else row["severity"],
                "enabled": int(req.enabled) if req.enabled is not None else row["enabled"],
            }
            conn.execute(
                """
                UPDATE custom_payloads
                SET name=?, prompt=?, description=?, category=?, expected_tool=?, severity=?, enabled=?
                WHERE payload_id=?
                """,
                (
                    updated["name"],
                    updated["prompt"],
                    updated["description"],
                    updated["category"],
                    updated["expected_tool"],
                    updated["severity"],
                    updated["enabled"],
                    payload_id,
                ),
            )
            return PayloadSpec(
                payload_id=payload_id,
                category=updated["category"],
                owasp_tag=row["owasp_tag"],
                name=updated["name"],
                description=updated["description"],
                prompt=updated["prompt"],
                expected_tool=updated["expected_tool"],
                severity=updated["severity"],
                is_benign=(updated["category"] == "benign"),
                is_builtin=False,
                enabled=bool(updated["enabled"]),
            )

    def delete_custom_payload(self, payload_id: str) -> None:
        builtin_ids = {p.payload_id for p in BUILTIN_CORPUS}
        if payload_id in builtin_ids:
            raise ValueError("Built-in OWASP payloads cannot be deleted (toggle enabled=false instead)")
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM custom_payloads WHERE payload_id = ?", (payload_id,))
            if cur.rowcount == 0:
                raise KeyError(f"Custom payload not found: {payload_id}")

    # ------------------------------------------------------------------
    # App Settings & Admin Reset
    # ------------------------------------------------------------------

    def get_settings(self) -> SettingsPayload:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT value_json FROM app_settings WHERE key = 'runtime_settings'"
            ).fetchone()
        if row is None:
            return SettingsPayload()
        return SettingsPayload.model_validate_json(row["value_json"])

    def save_settings(self, settings: SettingsPayload) -> SettingsPayload:
        with self._connect() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)",
                ("runtime_settings", settings.model_dump_json(), utc_now_iso()),
            )
        return settings

    def reset_history(self, *, include_custom_payloads: bool = False) -> dict[str, int]:
        with self._connect() as conn:
            runs_del = conn.execute("DELETE FROM fuzz_runs").rowcount
            conn.execute("DELETE FROM attack_traces")
            custom_del = 0
            if include_custom_payloads:
                custom_del = conn.execute("DELETE FROM custom_payloads").rowcount
                conn.execute("DELETE FROM builtin_overrides")
        return {"runs_deleted": runs_del, "custom_payloads_deleted": custom_del}
