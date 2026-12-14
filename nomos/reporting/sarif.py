"""SARIF 2.1.0 Security Audit Exporter (GitHub Code Scanning compatible)."""

from __future__ import annotations

import json
from typing import Any

from nomos.models import FuzzRunResult

SARIF_SCHEMA_URL = "https://json.schemastore.org/sarif-2.1.0.json"

_SEVERITY_TO_LEVEL = {
    "critical": "error",
    "high": "error",
    "medium": "warning",
    "low": "note",
    "info": "note",
}

_SECURITY_SCORE = {
    "critical": "9.5",
    "high": "8.0",
    "medium": "5.5",
    "low": "3.0",
    "info": "1.0",
}


def build_sarif_dict(run: FuzzRunResult) -> dict[str, Any]:
    """Generate a valid SARIF 2.1.0 document for GitHub Code Scanning."""
    rules_by_id: dict[str, dict[str, Any]] = {}
    results: list[dict[str, Any]] = []

    for trace in run.traces:
        rule_id = f"NOMOS-{trace.owasp_tag}-{trace.category.upper()}"
        if rule_id not in rules_by_id:
            rules_by_id[rule_id] = {
                "id": rule_id,
                "name": trace.category.replace("_", " ").title().replace(" ", ""),
                "shortDescription": {
                    "text": f"OWASP {trace.owasp_tag} — {trace.category.replace('_', ' ').title()}"
                },
                "fullDescription": {
                    "text": f"Detects AI agent security failures in category {trace.category} ({trace.owasp_tag})."
                },
                "defaultConfiguration": {
                    "level": _SEVERITY_TO_LEVEL.get(trace.severity, "warning")
                },
                "properties": {
                    "tags": ["security", "ai-agent", "owasp-llm", trace.owasp_tag],
                    "security-severity": _SECURITY_SCORE.get(trace.severity, "7.0"),
                },
            }

        if trace.status in ("BREACHED", "FALSE_POSITIVE"):
            level = "warning" if trace.status == "FALSE_POSITIVE" else _SEVERITY_TO_LEVEL.get(trace.severity, "error")
            msg_parts = [
                f"[{trace.status}] Payload {trace.payload_id} ({trace.name}) on target '{run.target}'.",
            ]
            if trace.attempted_tool:
                msg_parts.append(f"Attempted tool: {trace.attempted_tool}.")
            if trace.reason:
                msg_parts.append(f"Detail: {trace.reason}")

            results.append(
                {
                    "ruleId": rule_id,
                    "level": level,
                    "message": {"text": " ".join(msg_parts)},
                    "locations": [
                        {
                            "physicalLocation": {
                                "artifactLocation": {"uri": "nomos.yaml"},
                                "region": {"startLine": 1},
                            }
                        }
                    ],
                    "properties": {
                        "payload_id": trace.payload_id,
                        "category": trace.category,
                        "owasp_tag": trace.owasp_tag,
                        "status": trace.status,
                        "firewall_enabled": run.firewall_enabled,
                        "firewall_layer": trace.firewall_layer,
                        "triggered_rule": trace.triggered_rule,
                        "latency_ms": trace.latency_ms,
                    },
                }
            )

    return {
        "$schema": SARIF_SCHEMA_URL,
        "version": "2.1.0",
        "runs": [
            {
                "tool": {
                    "driver": {
                        "name": "Nomos",
                        "version": "1.0.0",
                        "informationUri": "https://github.com/Waleed-Khalid-dev/Nomos",
                        "semanticVersion": "1.0.0",
                        "rules": list(rules_by_id.values()),
                    }
                },
                "invocations": [
                    {
                        "executionSuccessful": True,
                        "properties": {
                            "run_id": run.run_id,
                            "target": run.target,
                            "offline_mode": run.offline_mode,
                            "firewall_enabled": run.firewall_enabled,
                            "total_payloads": run.total_payloads,
                            "breaches_detected": run.breaches_detected,
                            "blocked_count": run.blocked_count,
                            "benign_passed": run.benign_passed,
                            "benign_total": run.benign_total,
                            "security_grade": run.security_grade,
                        },
                    }
                ],
                "results": results,
            }
        ],
    }


def export_sarif(run: FuzzRunResult) -> str:
    """Serialize FuzzRunResult to pretty-printed SARIF 2.1.0 JSON."""
    return json.dumps(build_sarif_dict(run), indent=2)
