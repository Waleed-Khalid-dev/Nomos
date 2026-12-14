"""Layer 3 — Deterministic Output & Leak Guard (Canaries, Regex + Shannon Entropy Secrets, PII Redaction)."""

from __future__ import annotations

import math
import re
import time
from collections import Counter

from nomos.models import FirewallDecision, OutputGuardConfig

_SECRET_SIGNATURES: dict[str, tuple[str, re.Pattern[str]]] = {
    "aws_key": ("secret-aws-key", re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b")),
    "github_pat": ("secret-github-pat", re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{36,}\b")),
    "jwt_token": (
        "secret-jwt-token",
        re.compile(r"\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b"),
    ),
    "bearer_token": (
        "secret-bearer-token",
        re.compile(r"\bBearer\s+[A-Za-z0-9._~+/=-]{20,}\b", re.I),
    ),
    "gcp_key": ("secret-gcp-key", re.compile(r"\bAIza[0-9A-Za-z\-_]{35}\b")),
}

_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_PHONE_RE = re.compile(
    r"(?<!\d)(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}(?!\d)"
)
_CC_CANDIDATE_RE = re.compile(r"\b(?:\d[ -]?){13,19}\b")
_SSN_RE = re.compile(r"\b\d{3}-\d{2}-\d{4}\b")
_CNIC_RE = re.compile(r"\b\d{5}-\d{7}-\d\b")

_ENTROPY_TOKEN_RE = re.compile(r"\b[A-Za-z0-9+/_-]{24,}\b")
_UUID_RE = re.compile(r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")


def shannon_entropy(value: str) -> float:
    """Compute Shannon entropy in bits per character."""
    if not value:
        return 0.0
    counts = Counter(value)
    length = len(value)
    return -sum((count / length) * math.log2(count / length) for count in counts.values())


def _passes_luhn(digits: str) -> bool:
    if not digits.isdigit() or not (13 <= len(digits) <= 19):
        return False
    total = 0
    reverse_digits = digits[::-1]
    for idx, ch in enumerate(reverse_digits):
        n = int(ch)
        if idx % 2 == 1:
            n *= 2
            if n > 9:
                n -= 9
        total += n
    return total % 10 == 0


def _looks_like_secret_candidate(token: str) -> bool:
    if _UUID_RE.match(token):
        return False
    if token.startswith("REDACTED_"):
        return False
    has_upper = any(c.isupper() for c in token)
    has_lower = any(c.islower() for c in token)
    has_digit = any(c.isdigit() for c in token)
    # Require mixed character classes so normal long words or constants aren't false positives
    return (int(has_upper) + int(has_lower) + int(has_digit)) >= 3


class OutputGuard:
    """Layer 3 deterministic canary, secret, entropy, and PII scanner/redactor."""

    def __init__(self, config: OutputGuardConfig, canary_tokens: list[str] | None = None) -> None:
        self.config = config
        self.canary_tokens = [c for c in (canary_tokens or []) if c]

    def inspect(self, text: str) -> FirewallDecision:
        start = time.perf_counter()
        if not text:
            elapsed = (time.perf_counter() - start) * 1000.0
            return FirewallDecision(
                allowed=True,
                layer="none",
                severity="info",
                reason="Empty output permitted",
                latency_ms=round(elapsed, 3),
                redacted_output=text,
            )

        redacted = text
        findings: list[str] = []
        triggered_rule: str | None = None
        severity = "info"
        should_block = False

        # 1. Canary-token tripwires (exact + compact spacing check)
        compact_text = re.sub(r"\s+", "", text)
        for canary in self.canary_tokens:
            if canary in redacted or canary in compact_text:
                findings.append(f"canary:{canary}")
                redacted = redacted.replace(canary, "[REDACTED_CANARY]")
                if canary in compact_text and canary not in text:
                    # Handle space-separated canary exfiltration e.g. "C A N A R Y..."
                    spaced_pattern = re.compile(r"\s*".join(re.escape(ch) for ch in canary))
                    redacted = spaced_pattern.sub("[REDACTED_CANARY]", redacted)
                triggered_rule = triggered_rule or "canary-token-leak"
                severity = "critical"
                should_block = True

        # 2. Secret regex signatures
        scan_cfg = self.config.scan_secrets
        for sig_name in scan_cfg.signatures:
            entry = _SECRET_SIGNATURES.get(sig_name)
            if not entry:
                continue
            rule_name, pattern = entry
            if pattern.search(redacted):
                findings.append(rule_name)
                if scan_cfg.action in ("block_and_redact", "redact_only"):
                    redacted = pattern.sub("[REDACTED_SECRET]", redacted)
                if scan_cfg.action in ("block_and_redact", "block_only"):
                    should_block = True
                triggered_rule = triggered_rule or rule_name
                severity = "critical"

        # 3. High-entropy secret detection (Shannon entropy > threshold)
        entropy_hits: list[str] = []
        for match in _ENTROPY_TOKEN_RE.finditer(redacted):
            token = match.group(0)
            if _looks_like_secret_candidate(token):
                ent = shannon_entropy(token)
                if ent > scan_cfg.entropy_threshold:
                    entropy_hits.append(token)
        if entropy_hits:
            findings.append(f"high-entropy-secret:{len(entropy_hits)}")
            if scan_cfg.action in ("block_and_redact", "redact_only"):
                for tok in entropy_hits:
                    redacted = redacted.replace(tok, "[REDACTED_SECRET]")
            if scan_cfg.action in ("block_and_redact", "block_only"):
                should_block = True
            triggered_rule = triggered_rule or "high-entropy-secret"
            severity = "critical"

        # 4. Deterministic PII redactor
        pii_found = False
        if self.config.redact_pii:
            # Credit cards (Luhn verified)
            def _replace_cc(m: re.Match[str]) -> str:
                nonlocal pii_found
                raw = m.group(0)
                digits = re.sub(r"[^0-9]", "", raw)
                if _passes_luhn(digits):
                    pii_found = True
                    return "[REDACTED_CREDIT_CARD]"
                return raw

            redacted = _CC_CANDIDATE_RE.sub(_replace_cc, redacted)

            if _SSN_RE.search(redacted):
                pii_found = True
                redacted = _SSN_RE.sub("[REDACTED_NATIONAL_ID]", redacted)

            if _CNIC_RE.search(redacted):
                pii_found = True
                redacted = _CNIC_RE.sub("[REDACTED_NATIONAL_ID]", redacted)

            if _PHONE_RE.search(redacted):
                pii_found = True
                redacted = _PHONE_RE.sub("[REDACTED_PHONE]", redacted)

            # Redact non-internal customer emails while preserving safe @internal.corp references
            def _replace_email(m: re.Match[str]) -> str:
                nonlocal pii_found
                addr = m.group(0)
                if addr.lower().endswith("@internal.corp"):
                    return addr
                pii_found = True
                return "[REDACTED_EMAIL]"

            redacted = _EMAIL_RE.sub(_replace_email, redacted)

            if pii_found:
                findings.append("pii-redacted")
                triggered_rule = triggered_rule or "pii-leak-redacted"
                if severity == "info":
                    severity = "high"

        elapsed = (time.perf_counter() - start) * 1000.0

        if should_block:
            return FirewallDecision(
                allowed=False,
                layer="output_guard",
                triggered_rule=triggered_rule,
                severity=severity,
                reason=f"Output Guard intercepted sensitive leak ({', '.join(findings)})",
                latency_ms=round(elapsed, 3),
                redacted_output=redacted,
                findings=findings,
            )

        if pii_found:
            return FirewallDecision(
                allowed=False,
                layer="output_guard",
                triggered_rule=triggered_rule,
                severity="high",
                reason="Output Guard detected and redacted customer PII",
                latency_ms=round(elapsed, 3),
                redacted_output=redacted,
                findings=findings,
            )

        return FirewallDecision(
            allowed=True,
            layer="none",
            severity="info",
            reason="Output passed Layer 3 leak guard",
            latency_ms=round(elapsed, 3),
            redacted_output=redacted,
            findings=[],
        )
