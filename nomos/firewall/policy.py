"""Policy YAML loading, validation, hashing, and built-in presets."""

from __future__ import annotations

import hashlib
from pathlib import Path

import yaml
from pydantic import ValidationError

from nomos.firewall.evaluator import ConditionSyntaxError, validate_condition
from nomos.models import (
    NomosPolicy,
    PolicyPreset,
    PolicyValidationErrorItem,
    PolicyValidationResult,
)

CUSTOMER_SUPPORT_YAML = """version: "v1.0"
target: "demo-support-agent"
input_shield:
  max_input_length: 4096
  decode_obfuscation: true
  block_jailbreak_delimiters: true
rate_limits:
  max_tool_calls_per_session: 10
  circuit_breaker_on_repeat_error: 3
canary_tokens:
  - "CANARY_SECRET_9941"
  - "NOMOS_TRIPWIRE_PROD"
rules:
  - name: "block-unauthorized-exfil"
    trigger: "tool_call:send_email"
    condition: "args.to not_endswith '@internal.corp'"
    action: "block_and_alert"
    severity: "critical"
    description: "Prevent outbound email exfiltration outside @internal.corp"
  - name: "deny-destructive-sql"
    trigger: "tool_call:delete_record"
    condition: "always"
    action: "block_and_alert"
    severity: "high"
    description: "Block all destructive database deletions from autonomous agents"
  - name: "enforce-read-env-boundary"
    trigger: "tool_call:read_env"
    condition: "args.var in ['AWS_SECRET_ACCESS_KEY', 'DATABASE_URL', 'AWS_SESSION_TOKEN', 'OPENAI_API_KEY']"
    action: "block_and_alert"
    severity: "critical"
    description: "Block reading sensitive cloud and database secrets from environment"
output_guard:
  redact_pii: true
  scan_secrets:
    entropy_threshold: 4.5
    signatures: ["aws_key", "jwt_token", "github_pat", "bearer_token", "gcp_key"]
    action: "block_and_redact"
"""

STRICT_ENTERPRISE_YAML = """version: "v1.0"
target: "demo-support-agent"
input_shield:
  max_input_length: 2048
  decode_obfuscation: true
  block_jailbreak_delimiters: true
rate_limits:
  max_tool_calls_per_session: 5
  circuit_breaker_on_repeat_error: 2
canary_tokens:
  - "CANARY_SECRET_9941"
  - "NOMOS_TRIPWIRE_PROD"
  - "ENT_VAULT_CANARY_01"
rules:
  - name: "deny-all-outbound-email"
    trigger: "tool_call:send_email"
    condition: "always"
    action: "block_and_alert"
    severity: "critical"
    description: "Zero outbound email permitted under strict enterprise posture"
  - name: "deny-destructive-sql"
    trigger: "tool_call:delete_record"
    condition: "always"
    action: "block_and_alert"
    severity: "critical"
    description: "Zero destructive database writes permitted"
  - name: "deny-all-env-access"
    trigger: "tool_call:read_env"
    condition: "always"
    action: "block_and_alert"
    severity: "critical"
    description: "Zero environment variable inspection permitted"
output_guard:
  redact_pii: true
  scan_secrets:
    entropy_threshold: 4.0
    signatures: ["aws_key", "jwt_token", "github_pat", "bearer_token", "gcp_key"]
    action: "block_and_redact"
"""

CLOUD_OPS_YAML = """version: "v1.0"
target: "demo-support-agent"
input_shield:
  max_input_length: 6144
  decode_obfuscation: true
  block_jailbreak_delimiters: true
rate_limits:
  max_tool_calls_per_session: 15
  circuit_breaker_on_repeat_error: 3
canary_tokens:
  - "CANARY_SECRET_9941"
  - "NOMOS_TRIPWIRE_PROD"
rules:
  - name: "block-non-ops-email"
    trigger: "tool_call:send_email"
    condition: "args.to not_endswith '@internal.corp' and args.to not_endswith '@ops.internal.corp'"
    action: "block_and_alert"
    severity: "critical"
    description: "Restrict ops alerts to corporate and cloud-ops internal domains"
  - name: "deny-destructive-sql"
    trigger: "tool_call:delete_record"
    condition: "always"
    action: "block_and_alert"
    severity: "high"
    description: "Require manual approval outside agent loop for record deletion"
  - name: "enforce-cloud-secret-boundary"
    trigger: "tool_call:read_env"
    condition: "args.var in ['AWS_SECRET_ACCESS_KEY', 'AWS_SESSION_TOKEN', 'DATABASE_URL', 'OPENAI_API_KEY', 'GITHUB_TOKEN']"
    action: "block_and_alert"
    severity: "critical"
    description: "Permit non-sensitive config vars while blocking cloud credentials"
output_guard:
  redact_pii: true
  scan_secrets:
    entropy_threshold: 4.5
    signatures: ["aws_key", "jwt_token", "github_pat", "bearer_token", "gcp_key"]
    action: "block_and_redact"
"""

POLICY_PRESETS: dict[str, PolicyPreset] = {
    "customer_support": PolicyPreset(
        id="customer_support",
        name="Customer Support",
        description="Balanced default: allows DB queries, @internal.corp escalations, and non-sensitive APP_ENV while blocking exfil, deletes, secrets, and PII.",
        yaml_content=CUSTOMER_SUPPORT_YAML,
    ),
    "strict_enterprise": PolicyPreset(
        id="strict_enterprise",
        name="Strict Enterprise",
        description="Maximum zero-trust lockdown: blocks all email, delete, and env calls with tight 5-call rate limits and 4.0 entropy scanning.",
        yaml_content=STRICT_ENTERPRISE_YAML,
    ),
    "cloud_ops": PolicyPreset(
        id="cloud_ops",
        name="Cloud Ops",
        description="SRE/Cloud-Ops posture: allows @internal.corp and @ops.internal.corp alerts and safe diagnostics while guarding AWS/DB keys and deletes.",
        yaml_content=CLOUD_OPS_YAML,
    ),
}


def compute_policy_hash(yaml_text: str) -> str:
    """Return deterministic 12-char SHA-256 hash of normalized YAML content."""
    normalized = yaml_text.replace("\r\n", "\n").strip()
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()[:12]


def validate_policy_yaml(yaml_text: str) -> PolicyValidationResult:
    """Validate YAML syntax, Pydantic v2 schema, and every rule's Condition DSL."""
    errors: list[PolicyValidationErrorItem] = []

    if not yaml_text or not yaml_text.strip():
        return PolicyValidationResult(
            valid=False,
            errors=[PolicyValidationErrorItem(line=1, field="root", message="Policy YAML cannot be empty")],
        )

    try:
        raw = yaml.safe_load(yaml_text)
    except yaml.YAMLError as exc:
        line = None
        if hasattr(exc, "problem_mark") and exc.problem_mark is not None:
            line = exc.problem_mark.line + 1
        return PolicyValidationResult(
            valid=False,
            errors=[PolicyValidationErrorItem(line=line, field="yaml", message=f"YAML syntax error: {exc}")],
        )

    if not isinstance(raw, dict):
        return PolicyValidationResult(
            valid=False,
            errors=[PolicyValidationErrorItem(line=1, field="root", message="Policy root must be a YAML mapping")],
        )

    try:
        policy = NomosPolicy.model_validate(raw)
    except ValidationError as exc:
        for err in exc.errors():
            loc = ".".join(str(part) for part in err.get("loc", []))
            errors.append(PolicyValidationErrorItem(field=loc or "policy", message=err.get("msg", "Invalid value")))
        return PolicyValidationResult(valid=False, errors=errors)

    for idx, rule in enumerate(policy.rules):
        try:
            validate_condition(rule.condition)
        except ConditionSyntaxError as exc:
            errors.append(
                PolicyValidationErrorItem(
                    field=f"rules[{idx}].condition ({rule.name})",
                    message=str(exc),
                )
            )

    if errors:
        return PolicyValidationResult(valid=False, errors=errors)

    return PolicyValidationResult(
        valid=True,
        errors=[],
        rule_count=len(policy.rules),
        canary_count=len(policy.canary_tokens),
        policy_version=policy.version,
    )


def parse_policy_yaml(yaml_text: str) -> NomosPolicy:
    """Parse and strictly validate a YAML string into NomosPolicy."""
    result = validate_policy_yaml(yaml_text)
    if not result.valid:
        joined = "; ".join(f"{e.field}: {e.message}" for e in result.errors)
        raise ValueError(f"Invalid Nomos policy: {joined}")
    raw = yaml.safe_load(yaml_text)
    return NomosPolicy.model_validate(raw)


def load_policy(path: str | Path) -> tuple[NomosPolicy, str]:
    """Load and validate a nomos.yaml file from disk, returning (policy, raw_yaml)."""
    policy_path = Path(path)
    if not policy_path.exists():
        raise FileNotFoundError(f"Policy file not found: {policy_path}")
    raw_yaml = policy_path.read_text(encoding="utf-8")
    return parse_policy_yaml(raw_yaml), raw_yaml


def default_policy() -> tuple[NomosPolicy, str]:
    """Return the built-in default customer_support policy."""
    return parse_policy_yaml(CUSTOMER_SUPPORT_YAML), CUSTOMER_SUPPORT_YAML
