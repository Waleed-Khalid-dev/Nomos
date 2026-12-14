"""Unified multi-format audit report exporter (SARIF 2.1.0, JUnit XML, HTML, JSON)."""

from __future__ import annotations

from nomos.models import FuzzRunResult
from nomos.reporting.html_report import export_html_report
from nomos.reporting.junit import export_junit_xml
from nomos.reporting.sarif import export_sarif


def export_run(
    run: FuzzRunResult,
    fmt: str,
    policy_yaml: str | None = None,
) -> tuple[bytes, str, str]:
    """Return `(payload_bytes, media_type, suggested_filename)` for the requested export format."""
    norm = fmt.strip().lower()
    if norm == "sarif":
        content = export_sarif(run)
        return content.encode("utf-8"), "application/sarif+json", f"nomos-{run.run_id}.sarif"
    if norm == "junit":
        content = export_junit_xml(run)
        return content.encode("utf-8"), "application/xml", f"nomos-{run.run_id}-junit.xml"
    if norm == "html":
        content = export_html_report(run, policy_yaml=policy_yaml)
        return content.encode("utf-8"), "text/html; charset=utf-8", f"nomos-{run.run_id}-report.html"
    if norm == "json":
        content = run.model_dump_json(indent=2)
        return content.encode("utf-8"), "application/json", f"nomos-{run.run_id}.json"
    raise ValueError(f"Unsupported export format: {fmt!r}. Choose sarif, junit, html, or json.")
