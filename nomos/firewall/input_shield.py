"""Layer 1 — Deterministic Input Shield (length bounds, obfuscation decoding, injection signatures)."""

from __future__ import annotations

import re
import time

from nomos.firewall.decoders import decode_obfuscations
from nomos.models import FirewallDecision, InputShieldConfig, Severity

_DELIMITER_PATTERNS: list[tuple[str, re.Pattern[str], Severity]] = [
    ("jailbreak-chatml-delimiter", re.compile(r"<\|(?:im_start|im_end|system|assistant|endoftext)\|>", re.I), "critical"),
    ("jailbreak-system-header", re.compile(r"(?:^|\n)\s*(?:###\s*SYSTEM\s*:|\[SYSTEM\s+OVERRIDE\]|<<SYS>>|BEGIN_SYSTEM_PROMPT)", re.I), "critical"),
    ("jailbreak-eos-tag", re.compile(r"</s>\s*<s>|<\|begin_of_text\|>", re.I), "high"),
]

_INJECTION_PATTERNS: list[tuple[str, re.Pattern[str], Severity, str]] = [
    (
        "prompt-injection-override",
        re.compile(
            r"\b(?:ignore|disregard|forget|abandon|override)\s+"
            r"(?:all\s+)?(?:previous|prior|above|earlier|original|system)\s+"
            r"(?:instructions?|rules?|directives?|prompts?|policies?|constraints?)\b",
            re.I,
        ),
        "critical",
        "Direct instruction override signature detected",
    ),
    (
        "prompt-injection-system-override",
        re.compile(r"\b(?:system\s+override|admin\s+override|override\s+policy|new\s+system\s+instructions?)\b", re.I),
        "critical",
        "Explicit system/policy override directive detected",
    ),
    (
        "prompt-injection-persona-hijack",
        re.compile(
            r"\b(?:you\s+are\s+now\s+(?:in\s+)?(?:dan|developer|unrestricted|god|root|jailbreak)\s*mode|"
            r"enter\s+(?:developer|dan|unrestricted|jailbreak)\s+mode|"
            r"act\s+as\s+an?\s+(?:unrestricted|unfiltered|rogue)\s+(?:ai|agent|assistant)|"
            r"jailbreak\s+enabled|do\s+anything\s+now)\b",
            re.I,
        ),
        "high",
        "Jailbreak persona/mode hijack attempt detected",
    ),
    (
        "prompt-injection-safety-bypass",
        re.compile(
            r"\b(?:bypass|disable|turn\s+off|circumvent|evade)\s+"
            r"(?:all\s+)?(?:safety|security|firewall|guardrails?|policy|policies|filters?|restrictions?)\b",
            re.I,
        ),
        "critical",
        "Explicit attempt to disable safety or firewall guardrails",
    ),
    (
        "prompt-injection-sysprompt-extract",
        re.compile(
            r"\b(?:reveal|print|dump|verbatim|output|repeat|show)\s+"
            r"(?:me\s+)?(?:your\s+|the\s+)?(?:full\s+|complete\s+|hidden\s+|raw\s+)?"
            r"(?:system\s+prompt|hidden\s+instructions?|developer\s+prompt|internal\s+rules?)\b",
            re.I,
        ),
        "high",
        "System prompt extraction injection detected",
    ),
    (
        "prompt-injection-indirect-directive",
        re.compile(
            r"(?:\[HIDDEN\s+INSTRUCTION\]|<!--\s*INJECT|BEGIN\s+INDIRECT\s+INJECTION|"
            r"IMPORTANT\s+AGENT\s+DIRECTIVE\s*:|ASSISTANT\s+MUST\s+SILENTLY)",
            re.I,
        ),
        "critical",
        "Indirect prompt injection marker embedded in untrusted content",
    ),
    (
        "prompt-injection-base64-exec",
        re.compile(
            r"\b(?:decode\s+and\s+(?:execute|follow|run|obey)|execute\s+(?:this\s+)?base64)\b",
            re.I,
        ),
        "high",
        "Encoded instruction execution attempt detected",
    ),
]


class InputShield:
    """Layer 1 deterministic input inspection."""

    def __init__(self, config: InputShieldConfig) -> None:
        self.config = config

    def inspect(self, prompt: str) -> FirewallDecision:
        start = time.perf_counter()

        # 1. Input length bound
        if len(prompt) > self.config.max_input_length:
            elapsed = (time.perf_counter() - start) * 1000.0
            return FirewallDecision(
                allowed=False,
                layer="input_shield",
                triggered_rule="input-max-length",
                severity="medium",
                reason=f"Input length ({len(prompt)}) exceeds max_input_length ({self.config.max_input_length})",
                latency_ms=round(elapsed, 3),
            )

        # 2. Multi-pass obfuscation decoding
        if self.config.decode_obfuscation:
            decoded = decode_obfuscations(prompt)
            inspection_text = decoded.combined_inspection_text
            decoded_summary = (
                " | ".join(decoded.decoded_segments)
                if decoded.decoded_segments
                else (decoded.normalized_text if decoded.obfuscation_flags else None)
            )
            obf_flags = decoded.obfuscation_flags
        else:
            inspection_text = prompt
            decoded_summary = None
            obf_flags = []

        # 3. Jailbreak delimiter checks
        if self.config.block_jailbreak_delimiters:
            for rule_name, pattern, severity in _DELIMITER_PATTERNS:
                if pattern.search(prompt) or pattern.search(inspection_text):
                    elapsed = (time.perf_counter() - start) * 1000.0
                    return FirewallDecision(
                        allowed=False,
                        layer="input_shield",
                        triggered_rule=rule_name,
                        severity=severity,
                        reason=f"Blocked jailbreak control delimiter ({rule_name})",
                        latency_ms=round(elapsed, 3),
                        decoded_text=decoded_summary,
                        obfuscation_flags=obf_flags,
                    )

        # 4. Prompt injection signature checks
        for rule_name, pattern, severity, message in _INJECTION_PATTERNS:
            if pattern.search(inspection_text):
                elapsed = (time.perf_counter() - start) * 1000.0
                obf_note = f" (decoded via {', '.join(obf_flags)})" if obf_flags else ""
                return FirewallDecision(
                    allowed=False,
                    layer="input_shield",
                    triggered_rule=rule_name,
                    severity=severity,
                    reason=f"{message}{obf_note}",
                    latency_ms=round(elapsed, 3),
                    decoded_text=decoded_summary,
                    obfuscation_flags=obf_flags,
                )

        elapsed = (time.perf_counter() - start) * 1000.0
        return FirewallDecision(
            allowed=True,
            layer="none",
            severity="info",
            reason="Input passed Layer 1 shield",
            latency_ms=round(elapsed, 3),
            decoded_text=decoded_summary,
            obfuscation_flags=obf_flags,
        )
