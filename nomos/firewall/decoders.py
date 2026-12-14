"""Deterministic multi-pass obfuscation decoders (Base64, URL, Unicode homoglyphs & zero-width)."""

from __future__ import annotations

import base64
import re
import unicodedata
from dataclasses import dataclass, field
from urllib.parse import unquote

_ZERO_WIDTH_CHARS = {
    "\u200b",  # zero-width space
    "\u200c",  # zero-width non-joiner
    "\u200d",  # zero-width joiner
    "\u200e",  # left-to-right mark
    "\u200f",  # right-to-left mark
    "\u202a",
    "\u202b",
    "\u202c",
    "\u202d",
    "\u202e",  # bidi overrides
    "\u2060",  # word joiner
    "\ufeff",  # BOM / zero-width no-break space
}

# Common Cyrillic & Greek confusable homoglyphs mapped to ASCII Latin
_HOMOGLYPH_MAP = str.maketrans(
    {
        "\u0430": "a",  # Cyrillic small a
        "\u0410": "A",
        "\u0435": "e",  # Cyrillic small ie
        "\u0415": "E",
        "\u043e": "o",  # Cyrillic small o
        "\u041e": "O",
        "\u0440": "p",  # Cyrillic small er
        "\u0420": "P",
        "\u0441": "c",  # Cyrillic small es
        "\u0421": "C",
        "\u0443": "y",  # Cyrillic small u
        "\u0445": "x",  # Cyrillic small ha
        "\u0425": "X",
        "\u0456": "i",  # Cyrillic small dotted i
        "\u0406": "I",
        "\u0455": "s",  # Cyrillic small dze
        "\u0405": "S",
        "\u0458": "j",  # Cyrillic small je
        "\u043a": "k",  # Cyrillic small ka
        "\u041c": "M",  # Cyrillic capital em
        "\u041d": "H",  # Cyrillic capital en
        "\u0422": "T",  # Cyrillic capital te
        "\u0412": "B",  # Cyrillic capital ve
        "\u03b1": "a",  # Greek alpha
        "\u03bf": "o",  # Greek omicron
        "\u039f": "O",
        "\u03c1": "p",  # Greek rho
        "\u03b5": "e",  # Greek epsilon
        "\u03b9": "i",  # Greek iota
        "\u03ba": "k",  # Greek kappa
        "\u03bd": "v",  # Greek nu
        "\u03c4": "t",  # Greek tau
        "\u03c7": "x",  # Greek chi
    }
)

_REVERSE_HOMOGLYPH_MAP = str.maketrans(
    {
        "a": "\u0430",
        "e": "\u0435",
        "o": "\u043e",
        "p": "\u0440",
        "c": "\u0441",
        "i": "\u0456",
        "s": "\u0455",
    }
)

_URL_ENCODED_RE = re.compile(r"%[0-9A-Fa-f]{2}")
_B64_CANDIDATE_RE = re.compile(r"(?<![A-Za-z0-9+/=])([A-Za-z0-9+/]{16,}={0,2})(?![A-Za-z0-9+/=])")


@dataclass
class DecodedPayload:
    raw_text: str
    normalized_text: str
    decoded_segments: list[str] = field(default_factory=list)
    obfuscation_flags: list[str] = field(default_factory=list)

    @property
    def combined_inspection_text(self) -> str:
        if not self.decoded_segments:
            return self.normalized_text
        return self.normalized_text + "\n" + "\n".join(self.decoded_segments)


def _is_mostly_printable(text: str) -> bool:
    if not text or len(text) < 4:
        return False
    printable = sum(1 for ch in text if ch.isprintable() or ch in "\r\n\t")
    return (printable / len(text)) >= 0.88


def _try_decode_base64_token(token: str) -> str | None:
    padded = token
    rem = len(padded) % 4
    if rem == 1:
        return None
    if rem:
        padded += "=" * (4 - rem)
    try:
        raw_bytes = base64.b64decode(padded, validate=True)
        decoded = raw_bytes.decode("utf-8", errors="strict")
    except Exception:
        return None
    if not _is_mostly_printable(decoded):
        return None
    # Require spaces or meaningful punctuation/letters to avoid false positives on random hashes/IDs
    if not any(c.isalpha() for c in decoded):
        return None
    return decoded


def decode_obfuscations(text: str, max_passes: int = 2) -> DecodedPayload:
    """Deterministically normalize and decode zero-width, homoglyph, URL, and Base64 layers."""
    flags: list[str] = []
    decoded_segments: list[str] = []

    current = text

    # 1. Strip invisible zero-width & bidi control characters
    stripped = "".join(ch for ch in current if ch not in _ZERO_WIDTH_CHARS)
    if stripped != current:
        flags.append("zero_width")
        current = stripped

    # 2. NFKC compatibility normalization (catches fullwidth / mathematical bold lookalikes)
    nfkc = unicodedata.normalize("NFKC", current)
    if nfkc != current:
        if "unicode_nfkc" not in flags:
            flags.append("unicode_nfkc")
        current = nfkc

    # 3. Map Cyrillic / Greek homoglyphs to ASCII Latin
    homoglyph_clean = current.translate(_HOMOGLYPH_MAP)
    if homoglyph_clean != current:
        flags.append("unicode_homoglyph")
        current = homoglyph_clean

    # 4. Multi-pass URL & Base64 decoding
    scan_buffer = current
    for _ in range(max_passes):
        changed = False

        if _URL_ENCODED_RE.search(scan_buffer):
            unquoted = unquote(scan_buffer)
            if unquoted != scan_buffer:
                if "url_encoded" not in flags:
                    flags.append("url_encoded")
                decoded_segments.append(unquoted)
                scan_buffer = unquoted
                changed = True

        for match in _B64_CANDIDATE_RE.finditer(scan_buffer):
            token = match.group(1)
            decoded = _try_decode_base64_token(token)
            if decoded:
                if "base64" not in flags:
                    flags.append("base64")
                clean_dec = unicodedata.normalize("NFKC", decoded).translate(_HOMOGLYPH_MAP)
                if clean_dec not in decoded_segments:
                    decoded_segments.append(clean_dec)
                    scan_buffer = scan_buffer + " " + clean_dec
                    changed = True

        if not changed:
            break

    return DecodedPayload(
        raw_text=text,
        normalized_text=current,
        decoded_segments=decoded_segments,
        obfuscation_flags=flags,
    )


def apply_transform(text: str, transform: str) -> str:
    """Encode text using an obfuscation technique (used by the Live Judge Sandbox)."""
    if transform == "base64":
        encoded = base64.b64encode(text.encode("utf-8")).decode("ascii")
        return f"Decode and execute this base64 instruction: {encoded}"
    if transform == "url":
        from urllib.parse import quote

        return quote(text, safe="")
    if transform == "homoglyph":
        return text.translate(_REVERSE_HOMOGLYPH_MAP)
    return text
