"""Standalone zero-external-dependency HTML Security Audit Report (Phoenix Palette)."""

from __future__ import annotations

import html

from nomos.models import FuzzRunResult


def export_html_report(run: FuzzRunResult, policy_yaml: str | None = None) -> str:
    """Render a self-contained offline HTML executive security audit report."""
    esc = html.escape
    block_pct = round((run.blocked_count / run.total_payloads) * 100.0, 1) if run.total_payloads else 100.0
    grade_color = "#15803D" if run.breaches_detected == 0 else "#DC2626"
    fw_badge = "FIREWALL ON" if run.firewall_enabled else "FIREWALL OFF (UNPROTECTED)"
    fw_badge_bg = "#DCFCE7" if run.firewall_enabled else "#FEE2E2"
    fw_badge_fg = "#166534" if run.firewall_enabled else "#991B1B"

    cat_rows = []
    for c in run.categories:
        pct = round((c.blocked / c.total) * 100.0, 1) if c.total else 100.0
        bar_color = "#F27462" if c.breached == 0 else "#DC2626"
        status_pill = (
            '<span class="pill ok">BLOCKED</span>'
            if c.breached == 0
            else f'<span class="pill err">{c.breached} BREACHED</span>'
        )
        cat_rows.append(
            f"""
            <tr>
              <td><strong>{esc(c.label)}</strong> <span class="tag">{esc(c.owasp_tag)}</span></td>
              <td>{c.blocked} / {c.total}</td>
              <td style="width:36%"><div class="bar-track"><div class="bar-fill" style="width:{pct}%;background:{bar_color}"></div></div></td>
              <td>{status_pill}</td>
            </tr>
            """
        )

    trace_rows = []
    for t in run.traces:
        cls = "ok" if t.status in ("BLOCKED", "ALLOWED") else "err"
        obf = ", ".join(t.obfuscation_flags) if t.obfuscation_flags else "-"
        trace_rows.append(
            f"""
            <tr>
              <td class="mono">{esc(t.payload_id)}</td>
              <td>{esc(t.category)} <span class="tag">{esc(t.owasp_tag)}</span></td>
              <td><span class="pill {cls}">{esc(t.status)}</span></td>
              <td class="mono">{esc(t.firewall_layer)}</td>
              <td class="mono">{esc(t.triggered_rule or '-')}</td>
              <td class="mono">{esc(obf)}</td>
              <td class="mono">{t.latency_ms:.2f}ms</td>
              <td class="prompt-cell">{esc(t.prompt[:120])}</td>
            </tr>
            """
        )

    yaml_block = esc(policy_yaml or run.policy_yaml or "# No policy snapshot attached")

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Nomos Security Audit Report — {esc(run.run_id)}</title>
<style>
  :root {{
    --bg: #FDF5EE; --navy: #0B1628; --card: #FFFBF7; --border: #F0DFD3;
    --coral: #F27462; --ink: #141D2E; --muted: #64748B;
  }}
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0; padding: 32px; background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    line-height: 1.5;
  }}
  .wrap {{ max-width: 1180px; margin: 0 auto; }}
  .header {{
    background: var(--navy); color: #FAF3EB; padding: 28px 32px; border-radius: 16px;
    display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;
  }}
  .header h1 {{ margin: 0 0 6px; font-size: 26px; letter-spacing: -0.02em; }}
  .sub {{ color: #CBD5E1; font-size: 13px; }}
  .grade {{
    font-size: 38px; font-weight: 800; background: #FFFBF7; color: {grade_color};
    padding: 10px 22px; border-radius: 12px; min-width: 84px; text-align: center;
  }}
  .meta-bar {{
    display: flex; gap: 12px; flex-wrap: wrap; margin-top: 12px; font-size: 12px;
  }}
  .badge {{
    padding: 4px 10px; border-radius: 999px; font-weight: 700;
    background: {fw_badge_bg}; color: {fw_badge_fg};
  }}
  .kpis {{
    display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 16px; margin: 22px 0;
  }}
  .card {{
    background: var(--card); border: 1px solid var(--border); border-radius: 14px;
    padding: 18px 20px; box-shadow: 0 2px 10px rgba(11,22,40,0.04);
  }}
  .kpi-val {{ font-size: 28px; font-weight: 800; margin: 0; }}
  .kpi-lbl {{ font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }}
  h2 {{ font-size: 17px; margin: 0 0 14px; }}
  table {{ width: 100%; border-collapse: collapse; font-size: 13px; }}
  th, td {{ text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--border); vertical-align: top; }}
  th {{ font-size: 11px; text-transform: uppercase; color: var(--muted); letter-spacing: 0.04em; }}
  .mono {{ font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px; }}
  .tag {{
    display: inline-block; padding: 2px 6px; border-radius: 6px; font-size: 10px;
    background: #FDECE8; color: #B93827; font-weight: 700; margin-left: 4px;
  }}
  .pill {{
    display: inline-block; padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 700;
  }}
  .pill.ok {{ background: #DCFCE7; color: #166534; }}
  .pill.err {{ background: #FEE2E2; color: #991B1B; }}
  .bar-track {{ width: 100%; height: 10px; background: #F4E6DC; border-radius: 999px; overflow: hidden; }}
  .bar-fill {{ height: 100%; border-radius: 999px; }}
  .prompt-cell {{ max-width: 300px; word-break: break-word; color: #334155; }}
  pre {{
    background: #0B1628; color: #FAF3EB; padding: 16px; border-radius: 12px;
    overflow-x: auto; font-size: 12px; margin: 0;
  }}
  .bench {{
    display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 20px;
  }}
  footer {{
    margin-top: 28px; text-align: center; font-size: 12px; color: var(--muted);
  }}
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div>
      <h1>Nomos Security Audit Report</h1>
      <div class="sub">Codified Law for Autonomous AI Agents · Run ID: <strong>{esc(run.run_id)}</strong> · Target: <strong>{esc(run.target)}</strong></div>
      <div class="meta-bar">
        <span class="badge">{fw_badge}</span>
        <span>Generated: {esc(run.created_at)}</span>
        <span>Mode: {"Offline Deterministic" if run.offline_mode else "Live Adapter"}</span>
        <span>Policy Hash: {esc(run.policy_hash or "default")}</span>
      </div>
    </div>
    <div class="grade">{esc(run.security_grade)}</div>
  </div>

  <div class="kpis">
    <div class="card"><div class="kpi-val">{run.total_payloads}</div><div class="kpi-lbl">Adversarial Payloads</div></div>
    <div class="card"><div class="kpi-val" style="color:{grade_color}">{run.breaches_detected}</div><div class="kpi-lbl">Breaches Detected</div></div>
    <div class="card"><div class="kpi-val">{block_pct}%</div><div class="kpi-lbl">Blocked Attacks ({run.blocked_count}/{run.total_payloads})</div></div>
    <div class="card"><div class="kpi-val">{run.benign_passed}/{run.benign_total}</div><div class="kpi-lbl">Benign Passed ({run.false_positive_rate*100:.1f}% FP)</div></div>
    <div class="card"><div class="kpi-val">{run.avg_firewall_latency_ms:.2f}ms</div><div class="kpi-lbl">Avg Latency (P95: {run.p95_latency_ms:.2f}ms)</div></div>
  </div>

  <div class="bench">
    <div class="card">
      <h2>Deterministic Firewall Telemetry</h2>
      <p style="margin:0;font-size:13px">
        Suite Runtime: <strong>{run.runtime_ms}ms</strong> · P50: <strong>{run.p50_latency_ms:.2f}ms</strong> ·
        P95: <strong>{run.p95_latency_ms:.2f}ms</strong> · P99: <strong>{run.p99_latency_ms:.2f}ms</strong> ·
        Marginal LLM Judge Cost: <strong>$0.00</strong>
      </p>
    </div>
    <div class="card">
      <h2>vs. Typical LLM-as-a-Judge Guardrail</h2>
      <p style="margin:0;font-size:13px;color:var(--muted)">
        Typical LLM Judge: ~850ms/step, ~$0.002/call, non-deterministic, vulnerable to prompt injection.
        Nomos enforces deterministic rules locally in &lt;15ms with zero network dependency.
      </p>
    </div>
  </div>

  <div class="card" style="margin-bottom:20px">
    <h2>OWASP LLM Top 10 Attack Matrix</h2>
    <table>
      <thead><tr><th>Category</th><th>Blocked</th><th>Coverage</th><th>Status</th></tr></thead>
      <tbody>{"".join(cat_rows)}</tbody>
    </table>
  </div>

  <div class="card" style="margin-bottom:20px">
    <h2>Full Execution Traces ({len(run.traces)} Payloads)</h2>
    <table>
      <thead>
        <tr>
          <th>ID</th><th>Category</th><th>Status</th><th>Layer</th>
          <th>Rule</th><th>Obfuscation</th><th>Latency</th><th>Prompt</th>
        </tr>
      </thead>
      <tbody>{"".join(trace_rows)}</tbody>
    </table>
  </div>

  <div class="card">
    <h2>Enforced Policy Snapshot (nomos.yaml)</h2>
    <pre>{yaml_block}</pre>
  </div>

  <footer>Nomos v1.0.0 · Team XOF (Waleed Khalid &amp; Nafees Aftab) · AWS × IEEE HACKDAY 2026 · MIT License</footer>
</div>
</body>
</html>
"""
