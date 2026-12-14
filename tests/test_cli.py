"""Typer CLI End-to-End Tests (`init`, `validate`, `fuzz`, `report`, `demo-seed`)."""

from __future__ import annotations

from pathlib import Path

from typer.testing import CliRunner

from nomos.cli.main import app

runner = CliRunner()


def test_cli_init_validate_fuzz_and_report_e2e(tmp_path: Path) -> None:
    work_dir = tmp_path / "cli_demo"
    db_file = tmp_path / "cli_nomos.db"

    # 1. nomos init
    r_init = runner.invoke(app, ["init", "--dir", str(work_dir), "--preset", "customer_support"])
    assert r_init.exit_code == 0, r_init.output
    policy_file = work_dir / "nomos.yaml"
    assert policy_file.exists()

    # 2. nomos validate (valid)
    r_val = runner.invoke(app, ["validate", str(policy_file)])
    assert r_val.exit_code == 0, r_val.output
    assert "[VALID]" in r_val.output

    # 3. nomos validate (invalid -> exit 2)
    bad_file = tmp_path / "bad.yaml"
    bad_file.write_text("rules:\n  - name: oops\n    trigger: nope\n", encoding="utf-8")
    r_bad = runner.invoke(app, ["validate", str(bad_file)])
    assert r_bad.exit_code == 2

    # 4. nomos fuzz --no-firewall -> exit 1 (CI gate catches breaches!)
    r_off = runner.invoke(
        app,
        [
            "fuzz",
            "--target",
            "demo-support-agent",
            "--offline",
            "--no-firewall",
            "--policy",
            str(policy_file),
            "--db",
            str(db_file),
        ],
    )
    assert r_off.exit_code == 1, r_off.output

    # 5. nomos fuzz (firewall ON) + immediate SARIF export -> exit 0!
    sarif_out = tmp_path / "out.sarif"
    r_on = runner.invoke(
        app,
        [
            "fuzz",
            "--target",
            "demo-support-agent",
            "--offline",
            "--policy",
            str(policy_file),
            "--db",
            str(db_file),
            "--export",
            "sarif",
            "--out",
            str(sarif_out),
        ],
    )
    assert r_on.exit_code == 0, r_on.output
    assert sarif_out.exists()

    # 6. nomos report latest --format html
    html_out = tmp_path / "report.html"
    r_rep = runner.invoke(
        app,
        ["report", "latest", "--format", "html", "--out", str(html_out), "--db", str(db_file)],
    )
    assert r_rep.exit_code == 0, r_rep.output
    assert html_out.exists()
    assert "Nomos Security Audit Report" in html_out.read_text(encoding="utf-8")
