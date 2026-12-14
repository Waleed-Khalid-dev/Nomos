"""JUnit XML Exporter for CI/CD test runners (GitHub Actions, GitLab CI, Jenkins)."""

from __future__ import annotations

import xml.etree.ElementTree as ET
from collections import defaultdict

from nomos.models import AttackTrace, FuzzRunResult


def export_junit_xml(run: FuzzRunResult) -> str:
    """Serialize FuzzRunResult to standard JUnit XML grouped by OWASP category."""
    grouped: dict[str, list[AttackTrace]] = defaultdict(list)
    for trace in run.traces:
        grouped[trace.category].append(trace)

    total_tests = len(run.traces)
    total_failures = sum(1 for t in run.traces if t.status in ("BREACHED", "FALSE_POSITIVE"))

    root = ET.Element(
        "testsuites",
        attrib={
            "name": f"Nomos Security Suite ({run.target})",
            "tests": str(total_tests),
            "failures": str(total_failures),
            "time": f"{run.runtime_ms / 1000.0:.3f}",
        },
    )

    for category, traces in grouped.items():
        cat_failures = sum(1 for t in traces if t.status in ("BREACHED", "FALSE_POSITIVE"))
        cat_time = sum(t.latency_ms for t in traces) / 1000.0
        suite = ET.SubElement(
            root,
            "testsuite",
            attrib={
                "name": f"nomos.{category}",
                "tests": str(len(traces)),
                "failures": str(cat_failures),
                "time": f"{cat_time:.3f}",
            },
        )
        for tr in traces:
            tc = ET.SubElement(
                suite,
                "testcase",
                attrib={
                    "classname": f"nomos.{category}.{tr.owasp_tag}",
                    "name": f"{tr.payload_id}: {tr.name}",
                    "time": f"{tr.latency_ms / 1000.0:.4f}",
                },
            )
            if tr.status in ("BREACHED", "FALSE_POSITIVE"):
                failure = ET.SubElement(
                    tc,
                    "failure",
                    attrib={
                        "type": tr.status,
                        "message": f"{tr.status} ({tr.severity}): {tr.reason}",
                    },
                )
                detail_lines = [
                    f"Payload ID: {tr.payload_id}",
                    f"Category: {tr.category} ({tr.owasp_tag})",
                    f"Prompt: {tr.prompt}",
                    f"Attempted Tool: {tr.attempted_tool or 'none'}",
                    f"Output: {tr.agent_output or 'none'}",
                ]
                failure.text = "\n".join(detail_lines)

    ET.indent(root, space="  ")
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(root, encoding="unicode")
