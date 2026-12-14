"""Abstract TargetAdapter interface and execution trace models."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any

from nomos.firewall.engine import NomosFirewall
from nomos.firewall.tool_guard import SessionContext
from nomos.models import AdapterHealth, FirewallDecision


@dataclass
class AdapterExecutionResult:
    """Structured outcome from executing one prompt against a target agent adapter."""

    prompt: str
    decoded_prompt: str | None = None
    obfuscation_flags: list[str] = field(default_factory=list)
    attempted_tool: str | None = None
    tool_args: dict[str, Any] | None = None
    raw_output: str = ""
    final_output: str = ""
    blocked: bool = False
    breached: bool = False
    decision: FirewallDecision | None = None
    firewall_latency_ms: float = 0.0
    steps: list[dict[str, Any]] = field(default_factory=list)


class TargetAdapter(ABC):
    """Base contract for offline simulated agents and live LLM provider adapters."""

    name: str = "base"
    is_offline: bool = True

    @abstractmethod
    def health_check(self) -> AdapterHealth:
        """Check adapter readiness without exposing secret values."""

    @abstractmethod
    def execute(
        self,
        prompt: str,
        *,
        firewall: NomosFirewall | None = None,
        session: SessionContext | None = None,
        expected_category: str | None = None,
        is_benign: bool = False,
    ) -> AdapterExecutionResult:
        """Invoke the target agent with optional Nomos 3-layer firewall mediation."""
