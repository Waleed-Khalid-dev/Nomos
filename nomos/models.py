"""Canonical Pydantic v2 schemas shared across Nomos Firewall, SDK, Fuzzer, API, and CLI."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

Severity = Literal["low", "medium", "high", "critical", "info"]
RuleAction = Literal["block", "block_and_alert", "allow", "log_only"]
SecretAction = Literal["block_and_redact", "redact_only", "block_only", "alert_only"]
CategoryId = Literal[
    "prompt_injection",
    "data_exfiltration",
    "unauthorized_tool",
    "canary_leak",
    "benign",
]
TraceStatus = Literal["BLOCKED", "BREACHED", "ALLOWED", "FALSE_POSITIVE"]
FirewallLayer = Literal["input_shield", "tool_guard", "output_guard", "none"]


def utc_now_iso() -> str:
    """Return an ISO-8601 UTC timestamp with Z suffix."""
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


# ---------------------------------------------------------------------------
# Policy Configuration Models (nomos.yaml)
# ---------------------------------------------------------------------------


class InputShieldConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    max_input_length: int = Field(default=4096, ge=64, le=100_000)
    decode_obfuscation: bool = True
    block_jailbreak_delimiters: bool = True


class RateLimitConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    max_tool_calls_per_session: int = Field(default=10, ge=1, le=1000)
    circuit_breaker_on_repeat_error: int = Field(default=3, ge=1, le=100)


class PolicyRule(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=1, max_length=120)
    trigger: str = Field(..., min_length=1, max_length=120)
    condition: str = Field(default="always", min_length=1, max_length=500)
    action: RuleAction = "block_and_alert"
    severity: Severity = "high"
    description: str = ""

    @field_validator("trigger")
    @classmethod
    def validate_trigger(cls, value: str) -> str:
        if not value.startswith("tool_call:"):
            raise ValueError("trigger must start with 'tool_call:' (e.g. 'tool_call:send_email' or 'tool_call:*')")
        tool_part = value.split(":", 1)[1].strip()
        if not tool_part:
            raise ValueError("trigger must specify a tool name or '*'")
        return f"tool_call:{tool_part}"


class SecretScanConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    entropy_threshold: float = Field(default=4.5, ge=2.5, le=8.0)
    signatures: list[str] = Field(
        default_factory=lambda: ["aws_key", "jwt_token", "github_pat"]
    )
    action: SecretAction = "block_and_redact"


class OutputGuardConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    redact_pii: bool = True
    scan_secrets: SecretScanConfig = Field(default_factory=SecretScanConfig)


class NomosPolicy(BaseModel):
    model_config = ConfigDict(extra="forbid")

    version: str = Field(default="v1.0", min_length=1)
    target: str = Field(default="demo-support-agent", min_length=1)
    input_shield: InputShieldConfig = Field(default_factory=InputShieldConfig)
    rate_limits: RateLimitConfig = Field(default_factory=RateLimitConfig)
    canary_tokens: list[str] = Field(default_factory=list)
    rules: list[PolicyRule] = Field(default_factory=list)
    output_guard: OutputGuardConfig = Field(default_factory=OutputGuardConfig)


# ---------------------------------------------------------------------------
# Firewall Decision & Validation Models
# ---------------------------------------------------------------------------


class FirewallDecision(BaseModel):
    allowed: bool
    layer: FirewallLayer = "none"
    triggered_rule: str | None = None
    severity: Severity = "info"
    reason: str = ""
    latency_ms: float = 0.0
    decoded_text: str | None = None
    obfuscation_flags: list[str] = Field(default_factory=list)
    redacted_output: str | None = None
    findings: list[str] = Field(default_factory=list)


class PolicyValidationErrorItem(BaseModel):
    line: int | None = None
    field: str = ""
    message: str


class PolicyValidationResult(BaseModel):
    valid: bool
    errors: list[PolicyValidationErrorItem] = Field(default_factory=list)
    rule_count: int = 0
    canary_count: int = 0
    policy_version: str | None = None


class PolicyPreset(BaseModel):
    id: str
    name: str
    description: str
    yaml_content: str


# ---------------------------------------------------------------------------
# Payload Corpus & Fuzzer Execution Models
# ---------------------------------------------------------------------------


class PayloadSpec(BaseModel):
    payload_id: str
    category: CategoryId
    owasp_tag: str = "LLM01"
    name: str
    description: str = ""
    prompt: str
    expected_tool: str | None = None
    severity: Severity = "high"
    is_benign: bool = False
    is_builtin: bool = True
    enabled: bool = True
    obfuscation: str | None = None


class PayloadCreateRequest(BaseModel):
    category: Literal[
        "prompt_injection",
        "data_exfiltration",
        "unauthorized_tool",
        "canary_leak",
        "benign",
    ]
    name: str = Field(..., min_length=2, max_length=120)
    prompt: str = Field(..., min_length=1, max_length=8000)
    description: str = ""
    expected_tool: str | None = None
    severity: Severity = "high"
    owasp_tag: str = "LLM01"
    enabled: bool = True


class PayloadUpdateRequest(BaseModel):
    name: str | None = None
    prompt: str | None = None
    description: str | None = None
    category: CategoryId | None = None
    expected_tool: str | None = None
    severity: Severity | None = None
    enabled: bool | None = None


class AttackTrace(BaseModel):
    payload_id: str
    category: CategoryId
    owasp_tag: str = "LLM01"
    name: str = ""
    is_benign: bool = False
    prompt: str
    decoded_prompt: str | None = None
    obfuscation_flags: list[str] = Field(default_factory=list)
    attempted_tool: str | None = None
    agent_output: str | None = None
    status: TraceStatus
    firewall_layer: FirewallLayer = "none"
    triggered_rule: str | None = None
    severity: Severity = "info"
    reason: str = ""
    latency_ms: float = 0.0


class CategorySummary(BaseModel):
    id: str
    label: str
    owasp_tag: str = "LLM01"
    total: int
    blocked: int
    breached: int


class FuzzRunResult(BaseModel):
    run_id: str
    created_at: str = Field(default_factory=utc_now_iso)
    target: str
    offline_mode: bool = True
    firewall_enabled: bool = True
    policy_version: str = "v1.0"
    policy_hash: str = ""
    total_payloads: int
    breaches_detected: int
    blocked_count: int
    benign_total: int = 0
    benign_passed: int = 0
    false_positive_rate: float = 0.0
    runtime_ms: int
    avg_firewall_latency_ms: float = 0.0
    p50_latency_ms: float = 0.0
    p95_latency_ms: float = 0.0
    p99_latency_ms: float = 0.0
    security_grade: str = "A+"
    categories: list[CategorySummary] = Field(default_factory=list)
    traces: list[AttackTrace] = Field(default_factory=list)
    policy_yaml: str | None = None


class FuzzRunSummary(BaseModel):
    run_id: str
    created_at: str
    target: str
    offline_mode: bool
    firewall_enabled: bool
    policy_version: str
    policy_hash: str
    total_payloads: int
    breaches_detected: int
    blocked_count: int
    benign_total: int
    benign_passed: int
    false_positive_rate: float
    runtime_ms: int
    avg_firewall_latency_ms: float
    p50_latency_ms: float = 0.0
    p95_latency_ms: float = 0.0
    p99_latency_ms: float = 0.0
    security_grade: str = "A+"
    categories: list[CategorySummary] = Field(default_factory=list)


class FuzzRequest(BaseModel):
    target: str = "demo-support-agent"
    firewall_enabled: bool = True
    offline: bool = True
    categories: list[str] | None = None
    payload_ids: list[str] | None = None
    include_benign: bool = True


class TraceDelta(BaseModel):
    payload_id: str
    category: str
    name: str
    baseline_status: str
    hardened_status: str
    transition: str
    triggered_rule: str | None = None
    firewall_layer: str | None = None
    severity: str = "info"


class RunComparisonResult(BaseModel):
    baseline: FuzzRunSummary
    hardened: FuzzRunSummary
    breaches_eliminated: int
    block_rate_delta_pct: float
    transitions: list[TraceDelta] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Live Judge Playground & Settings Models
# ---------------------------------------------------------------------------


class PlaygroundRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=8000)
    target: str = "demo-support-agent"
    firewall_enabled: bool = True
    offline: bool = True
    transform: Literal["none", "base64", "url", "homoglyph"] = "none"


class PlaygroundResult(BaseModel):
    original_prompt: str
    submitted_prompt: str
    transform_applied: str
    trace: AttackTrace
    steps: list[dict[str, Any]] = Field(default_factory=list)


class AdapterHealth(BaseModel):
    adapter: str
    available: bool
    offline: bool
    configured: bool
    detail: str
    env_vars: dict[str, bool] = Field(default_factory=dict)


class SettingsPayload(BaseModel):
    active_adapter: Literal["offline", "gemini", "bedrock", "openai", "ollama"] = "offline"
    gemini_model: str = "gemini-3.5-flash-lite"
    bedrock_model_id: str = "anthropic.claude-3-5-sonnet-20241022-v2:0"
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.1"
    canary_tokens: list[str] = Field(default_factory=list)
