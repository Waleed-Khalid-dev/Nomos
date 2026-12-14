# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :---: |
| `1.0.x` | Yes |

## Security Architecture Guarantees

Nomos enforces strict repository and runtime security hygiene:
- **Zero-Secret Repository Policy:** No API keys, AWS credentials, private keys, or `.env` files are stored in Git. All optional live adapters (`bedrock`, `openai`, `ollama`) read credentials strictly from runtime environment variables.
- **No `eval()` / `exec()`:** Declarative `nomos.yaml` rule conditions are parsed by a deterministic token/AST evaluator (`nomos/firewall/evaluator.py`) that rejects arbitrary Python code execution.
- **Synthetic Test Vectors:** All credential-leak payloads in the OWASP red-team corpus are constructed dynamically as synthetic test fixtures and are never real credentials.

## Reporting a Vulnerability

If you discover a firewall bypass, condition DSL vulnerability, or security issue in Nomos:

1. **Do not** open a public issue with exploit details before triage.
2. Open a private GitHub Security Advisory on `https://github.com/Waleed-Khalid-dev/Nomos/security/advisories` or contact the maintainers directly (`apex.remake@gmail.com`).
3. Include a minimal reproducible payload or `nomos.yaml` snippet and the observed vs. expected firewall decision.
4. Maintainers will acknowledge reports within 48 hours and credit reporters in release notes once patched.
