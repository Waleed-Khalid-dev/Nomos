"""Nomos (νόμος) — Codified Law for Autonomous AI Agents."""

from nomos.firewall.engine import NomosBlockedError, NomosFirewall
from nomos.firewall.policy import load_policy, parse_policy_yaml, validate_policy_yaml
from nomos.sdk.decorator import (
    inspect_bedrock_tool_use,
    inspect_openai_tool_call,
    protect,
)

__version__ = "1.0.0"

__all__ = [
    "__version__",
    "NomosFirewall",
    "NomosBlockedError",
    "protect",
    "load_policy",
    "parse_policy_yaml",
    "validate_policy_yaml",
    "inspect_openai_tool_call",
    "inspect_bedrock_tool_use",
]
