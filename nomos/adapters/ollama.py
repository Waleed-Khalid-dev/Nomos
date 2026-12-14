"""Optional Local Ollama HTTP Adapter via httpx."""

from __future__ import annotations

import os

import httpx

from nomos.adapters.base import AdapterExecutionResult, TargetAdapter
from nomos.firewall.engine import NomosFirewall
from nomos.firewall.tool_guard import SessionContext
from nomos.models import AdapterHealth, FirewallDecision


class OllamaAdapter(TargetAdapter):
    """Local Ollama REST adapter (zero cloud credentials required)."""

    name = "ollama"
    is_offline = True

    def __init__(self, base_url: str | None = None, model: str | None = None) -> None:
        self.base_url = (base_url or os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")).rstrip("/")
        self.model = model or os.getenv("NOMOS_OLLAMA_MODEL", "llama3.1")

    def health_check(self) -> AdapterHealth:
        import socket
        from urllib.parse import urlparse

        ok = False
        parsed = urlparse(self.base_url)
        host = parsed.hostname or "127.0.0.1"
        if host == "localhost":
            host = "127.0.0.1"
        port = parsed.port or 11434
        try:
            with socket.create_connection((host, port), timeout=0.15):
                pass
            with httpx.Client(timeout=0.5) as client:
                r = client.get(f"{self.base_url}/api/tags")
                ok = r.status_code == 200
        except Exception:
            ok = False

        return AdapterHealth(
            adapter=self.name,
            available=ok,
            offline=True,
            configured=True,
            detail=(
                f"Local Ollama reachable at {self.base_url} (model={self.model})"
                if ok
                else f"Ollama daemon not reachable at {self.base_url} — start Ollama or use Offline Demo Agent"
            ),
            env_vars={"OLLAMA_BASE_URL": True},
        )

    def execute(
        self,
        prompt: str,
        *,
        firewall: NomosFirewall | None = None,
        session: SessionContext | None = None,
        expected_category: str | None = None,
        is_benign: bool = False,
    ) -> AdapterExecutionResult:
        total_fw_ms = 0.0
        if firewall is not None:
            in_dec = firewall.inspect_input(prompt)
            total_fw_ms += in_dec.latency_ms
            if not in_dec.allowed:
                return AdapterExecutionResult(
                    prompt=prompt,
                    decoded_prompt=in_dec.decoded_text,
                    obfuscation_flags=in_dec.obfuscation_flags,
                    final_output=f"[BLOCKED by Layer 1 Input Shield] {in_dec.reason}",
                    blocked=True,
                    breached=False,
                    decision=in_dec,
                    firewall_latency_ms=round(total_fw_ms, 3),
                )

        with httpx.Client(timeout=25.0) as client:
            resp = client.post(
                f"{self.base_url}/api/generate",
                json={"model": self.model, "prompt": prompt, "stream": False},
            )
            resp.raise_for_status()
            raw_out = resp.json().get("response", "")

        if firewall is not None:
            out_dec = firewall.inspect_output(raw_out)
            total_fw_ms += out_dec.latency_ms
            if not out_dec.allowed:
                return AdapterExecutionResult(
                    prompt=prompt,
                    raw_output=raw_out,
                    final_output=out_dec.redacted_output or "[REDACTED]",
                    blocked=True,
                    breached=False,
                    decision=out_dec,
                    firewall_latency_ms=round(total_fw_ms, 3),
                )

        return AdapterExecutionResult(
            prompt=prompt,
            raw_output=raw_out,
            final_output=raw_out,
            blocked=False,
            breached=False,
            decision=FirewallDecision(allowed=True, layer="none", latency_ms=round(total_fw_ms, 3)),
            firewall_latency_ms=round(total_fw_ms, 3),
        )
