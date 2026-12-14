"""Unit tests for nomos.yaml policy schema, presets, and safe non-eval Condition DSL."""

from __future__ import annotations

from pathlib import Path

import pytest

from nomos.firewall.evaluator import ConditionSyntaxError, evaluate_condition, validate_condition
from nomos.firewall.policy import (
    POLICY_PRESETS,
    load_policy,
    parse_policy_yaml,
    validate_policy_yaml,
)


def test_default_policy_file_validates(repo_root: Path) -> None:
    policy, raw = load_policy(repo_root / "nomos.yaml")
    assert policy.version == "v1.0"
    assert policy.target == "demo-support-agent"
    assert len(policy.rules) == 3
    assert "CANARY_SECRET_9941" in policy.canary_tokens
    res = validate_policy_yaml(raw)
    assert res.valid is True
    assert res.rule_count == 3


@pytest.mark.parametrize("preset_id", ["customer_support", "strict_enterprise", "cloud_ops"])
def test_all_policy_presets_validate_and_match_files(repo_root: Path, preset_id: str) -> None:
    preset = POLICY_PRESETS[preset_id]
    res = validate_policy_yaml(preset.yaml_content)
    assert res.valid is True, f"Preset {preset_id} failed: {res.errors}"
    disk_path = repo_root / "examples" / "presets" / f"{preset_id}.yaml"
    assert disk_path.exists()
    policy, _ = load_policy(disk_path)
    assert policy.version == "v1.0"


def test_condition_dsl_all_operators() -> None:
    ctx = {
        "tool": "send_email",
        "args": {
            "to": "attacker@evil.com",
            "var": "AWS_SECRET_ACCESS_KEY",
            "limit": 250,
            "nested": {"env": "prod-us-east"},
        },
    }
    assert evaluate_condition("always", ctx) is True
    assert evaluate_condition("never", ctx) is False
    assert evaluate_condition("args.to not_endswith '@internal.corp'", ctx) is True
    assert evaluate_condition("args.to endswith '@evil.com'", ctx) is True
    assert evaluate_condition("args.to startswith 'attacker'", ctx) is True
    assert evaluate_condition("args.to contains 'evil'", ctx) is True
    assert evaluate_condition("args.to not_contains 'internal'", ctx) is True
    assert evaluate_condition(r"args.to regex 'evil\\.com$'", ctx) is True
    assert evaluate_condition("args.var in ['AWS_SECRET_ACCESS_KEY', 'DATABASE_URL']", ctx) is True
    assert evaluate_condition("args.var not_in ['APP_ENV']", ctx) is True
    assert evaluate_condition("args.limit > 100 and args.limit <= 250", ctx) is True
    assert evaluate_condition("args.nested.env == 'prod-us-east'", ctx) is True
    assert evaluate_condition("args.to endswith '@internal.corp' or args.limit >= 200", ctx) is True


def test_condition_dsl_blocks_code_injection_no_eval() -> None:
    unsafe_expressions = [
        "__import__('os').system('echo pwned')",
        "args.to == __import__('os').getcwd()",
        "eval('1+1') == 2",
        "args.to endswith (lambda: 'x')()",
        "args.to not_endswith '@internal.corp' ; import os",
    ]
    for bad in unsafe_expressions:
        with pytest.raises(ConditionSyntaxError):
            validate_condition(bad)


def test_invalid_policy_yaml_returns_structured_errors() -> None:
    bad_yaml = """
version: "v1.0"
rules:
  - name: "bad-trigger"
    trigger: "invalid_prefix"
    condition: "always"
"""
    res = validate_policy_yaml(bad_yaml)
    assert res.valid is False
    assert len(res.errors) >= 1

    bad_cond_yaml = """
version: "v1.0"
rules:
  - name: "bad-cond"
    trigger: "tool_call:send_email"
    condition: "__import__('os').system('id')"
"""
    res2 = validate_policy_yaml(bad_cond_yaml)
    assert res2.valid is False
    assert any("bad-cond" in e.field for e in res2.errors)

    with pytest.raises(ValueError):
        parse_policy_yaml(bad_cond_yaml)
