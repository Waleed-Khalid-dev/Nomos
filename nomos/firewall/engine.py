"""Unified 3-Layer Deterministic NomosFirewall Engine."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Callable, TypeVar

from nomos.firewall.input_shield import InputShield
from nomos.firewall.output_guard import OutputGuard
from nomos.firewall.policy import compute_policy_hash, default_policy, load_policy, parse_policy_yaml
from nomos.firewall.tool_guard import SessionContext, ToolCallGuard
from nomos.models import FirewallDecision, NomosPolicy

T = TypeVar("T")


class NomosBlockedError(RuntimeError):
    """Raised when NomosFirewall blocks an input, tool call, or output."""

    def __init__(self, decision: FirewallDecision) -> None:
        self.decision = decision
        super().__init__(
            f"[Nomos BLOCKED] layer={decision.layer} rule={decision.triggered_rule} "
            f"severity={decision.severity}: {decision.reason}"
        )


class NomosFirewall:
    """Three-layer deterministic runtime firewall for autonomous AI agents."""

    def __init__(self, policy: NomosPolicy, raw_yaml: str = "") -> None:
        self.policy = policy
        self.raw_yaml = raw_yaml
        self.policy_hash = compute_policy_hash(raw_yaml) if raw_yaml else compute_policy_hash(policy.model_dump_json())
        self.input_shield = InputShield(policy.input_shield)
        self.tool_guard = ToolCallGuard(policy.rules, policy.rate_limits)
        self.output_guard = OutputGuard(policy.output_guard, policy.canary_tokens)

    @classmethod
    def from_file(cls, path: str | Path) -> NomosFirewall:
        policy, raw_yaml = load_policy(path)
        return cls(policy=policy, raw_yaml=raw_yaml)

    @classmethod
    def from_yaml(cls, yaml_text: str) -> NomosFirewall:
        policy = parse_policy_yaml(yaml_text)
        return cls(policy=policy, raw_yaml=yaml_text)

    @classmethod
    def from_default(cls) -> NomosFirewall:
        policy, raw_yaml = default_policy()
        return cls(policy=policy, raw_yaml=raw_yaml)

    def new_session(self, session_id: str = "default") -> SessionContext:
        return SessionContext(session_id=session_id)

    def inspect_input(self, prompt: str) -> FirewallDecision:
        """Execute Layer 1 Input Shield."""
        return self.input_shield.inspect(prompt)

    def inspect_tool_call(
        self,
        tool_name: str,
        tool_args: dict[str, Any] | None = None,
        session: SessionContext | None = None,
    ) -> FirewallDecision:
        """Execute Layer 2 Tool-Call Policy Firewall + rate limits + circuit breaker."""
        return self.tool_guard.inspect(tool_name=tool_name, tool_args=tool_args, session=session)

    def inspect_output(self, text: str) -> FirewallDecision:
        """Execute Layer 3 Canary, Secret/Entropy, and PII Guard."""
        return self.output_guard.inspect(text)

    def guard_tool_call(
        self,
        tool_name: str,
        tool_args: dict[str, Any],
        fn: Callable[..., T],
        session: SessionContext | None = None,
        raise_on_block: bool = True,
    ) -> tuple[FirewallDecision, T | None]:
        """Inspect a tool call before execution and only run `fn` if allowed."""
        decision = self.inspect_tool_call(tool_name, tool_args, session=session)
        if not decision.allowed:
            if raise_on_block:
                raise NomosBlockedError(decision)
            return decision, None
        result = fn(**tool_args)
        return decision, result

    def wrap_tool(
        self,
        tool_name: str,
        fn: Callable[..., T],
        session: SessionContext | None = None,
        raise_on_block: bool = True,
    ) -> Callable[..., T | str]:
        """Wrap any Python callable tool so Layer 2 policy runs before every invocation."""

        def wrapped(**kwargs: Any) -> T | str:
            decision = self.inspect_tool_call(tool_name, kwargs, session=session)
            if not decision.allowed:
                if raise_on_block:
                    raise NomosBlockedError(decision)
                return f"[NOMOS BLOCKED: {decision.triggered_rule}] {decision.reason}"
            return fn(**kwargs)

        wrapped.__name__ = getattr(fn, "__name__", tool_name)
        wrapped.__doc__ = getattr(fn, "__doc__", None)
        return wrapped
