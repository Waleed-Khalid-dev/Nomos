"""Target adapter factory and readiness status aggregator."""

from __future__ import annotations

from nomos.adapters.base import TargetAdapter
from nomos.adapters.bedrock import BedrockAdapter
from nomos.adapters.demo_agent import DemoSupportAgentAdapter
from nomos.adapters.gemini import GeminiAdapter
from nomos.adapters.ollama import OllamaAdapter
from nomos.adapters.openai_compat import OpenAICompatAdapter
from nomos.models import AdapterHealth


def get_adapter(target: str = "demo-support-agent", *, offline: bool = True) -> TargetAdapter:
    """Resolve a TargetAdapter instance; falls back cleanly to demo-support-agent in offline mode."""
    normalized = (target or "demo-support-agent").strip().lower()
    if offline or normalized in ("demo-support-agent", "offline", "demo"):
        return DemoSupportAgentAdapter()
    if normalized in ("gemini", "google-gemini", "google"):
        return GeminiAdapter()
    if normalized in ("bedrock", "amazon-bedrock", "aws-bedrock"):
        return BedrockAdapter()
    if normalized in ("openai", "openai-compatible", "groq", "openrouter"):
        return OpenAICompatAdapter()
    if normalized == "ollama":
        return OllamaAdapter()
    return DemoSupportAgentAdapter()


def get_all_adapter_health() -> list[AdapterHealth]:
    """Return non-secret readiness status across all supported adapters."""
    adapters: list[TargetAdapter] = [
        DemoSupportAgentAdapter(),
        GeminiAdapter(),
        BedrockAdapter(),
        OpenAICompatAdapter(),
        OllamaAdapter(),
    ]
    return [adapter.health_check() for adapter in adapters]
