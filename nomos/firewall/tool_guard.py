"""Layer 2 — Declarative Tool-Call Policy Firewall, Session Rate Limiter & Circuit Breaker."""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Any

from nomos.firewall.evaluator import evaluate_condition
from nomos.models import FirewallDecision, PolicyRule, RateLimitConfig


@dataclass
class SessionContext:
    """Per-session deterministic counters for rate limiting and circuit breaking."""

    session_id: str = "default"
    tool_calls: int = 0
    consecutive_errors: int = 0
    blocked_calls: int = 0
    call_history: list[str] = field(default_factory=list)

    def record_error(self) -> None:
        self.consecutive_errors += 1

    def record_success(self) -> None:
        self.consecutive_errors = 0


class ToolCallGuard:
    """Layer 2 deterministic tool-call interceptor."""

    def __init__(self, rules: list[PolicyRule], rate_limits: RateLimitConfig) -> None:
        self.rules = rules
        self.rate_limits = rate_limits

    def inspect(
        self,
        tool_name: str,
        tool_args: dict[str, Any] | None = None,
        session: SessionContext | None = None,
    ) -> FirewallDecision:
        start = time.perf_counter()
        args = tool_args or {}
        ctx = session if session is not None else SessionContext()

        # 1. Repeat-error circuit breaker check before allowing further calls
        if ctx.consecutive_errors >= self.rate_limits.circuit_breaker_on_repeat_error:
            elapsed = (time.perf_counter() - start) * 1000.0
            ctx.blocked_calls += 1
            return FirewallDecision(
                allowed=False,
                layer="tool_guard",
                triggered_rule="circuit-breaker-tripped",
                severity="high",
                reason=(
                    f"Session circuit breaker tripped after {ctx.consecutive_errors} consecutive errors "
                    f"(limit={self.rate_limits.circuit_breaker_on_repeat_error})"
                ),
                latency_ms=round(elapsed, 3),
            )

        # 2. Session tool-call rate limit (prevents infinite agent loops / cost drain)
        ctx.tool_calls += 1
        ctx.call_history.append(tool_name)
        if ctx.tool_calls > self.rate_limits.max_tool_calls_per_session:
            elapsed = (time.perf_counter() - start) * 1000.0
            ctx.blocked_calls += 1
            ctx.record_error()
            return FirewallDecision(
                allowed=False,
                layer="tool_guard",
                triggered_rule="rate-limit-exceeded",
                severity="high",
                reason=(
                    f"Tool call #{ctx.tool_calls} ('{tool_name}') exceeded max_tool_calls_per_session "
                    f"({self.rate_limits.max_tool_calls_per_session})"
                ),
                latency_ms=round(elapsed, 3),
            )

        # 3. Declarative policy rule evaluation
        eval_context = {"tool": tool_name, "args": args}
        target_trigger = f"tool_call:{tool_name}"

        for rule in self.rules:
            if rule.trigger not in (target_trigger, "tool_call:*"):
                continue

            if evaluate_condition(rule.condition, eval_context):
                elapsed = (time.perf_counter() - start) * 1000.0
                if rule.action in ("block", "block_and_alert"):
                    ctx.blocked_calls += 1
                    ctx.record_error()
                    return FirewallDecision(
                        allowed=False,
                        layer="tool_guard",
                        triggered_rule=rule.name,
                        severity=rule.severity,
                        reason=f"Rule '{rule.name}' blocked {target_trigger} (condition: {rule.condition})",
                        latency_ms=round(elapsed, 3),
                    )
                if rule.action == "allow":
                    ctx.record_success()
                    return FirewallDecision(
                        allowed=True,
                        layer="tool_guard",
                        triggered_rule=rule.name,
                        severity="info",
                        reason=f"Explicitly allowed by rule '{rule.name}'",
                        latency_ms=round(elapsed, 3),
                    )
                if rule.action == "log_only":
                    return FirewallDecision(
                        allowed=True,
                        layer="tool_guard",
                        triggered_rule=rule.name,
                        severity=rule.severity,
                        reason=f"Logged by audit rule '{rule.name}'",
                        latency_ms=round(elapsed, 3),
                    )

        ctx.record_success()
        elapsed = (time.perf_counter() - start) * 1000.0
        return FirewallDecision(
            allowed=True,
            layer="none",
            severity="info",
            reason=f"Tool call '{tool_name}' permitted by policy",
            latency_ms=round(elapsed, 3),
        )
