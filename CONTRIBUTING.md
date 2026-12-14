# Contributing to Nomos

Thank you for helping make autonomous AI agents safer. Nomos is MIT-licensed and built around the **Delete-the-LLM** security guarantee: every security primitive must remain 100% deterministic, fast (`<15ms`), and offline-testable.

## Local Development Setup

```bash
# 1. Clone and create virtual environment
git clone https://github.com/Waleed-Khalid-dev/Nomos.git
cd Nomos
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1  |  macOS/Linux: source .venv/bin/activate
pip install -e ".[dev]"

# 2. Install frontend dependencies
cd frontend
npm install
cd ..
```

## Running Verification Gates

Every pull request must pass all automated gates with zero regressions:

```bash
# Backend, Firewall, SDK, Persistence, Exporters, API & CLI tests (Gates G1–G6)
pytest -v

# Policy validation
nomos validate nomos.yaml

# Frontend strict TypeScript & production build
cd frontend && npx tsc --noEmit && npm run build
```

## Contribution Guidelines

1. **Zero LLM Calls in Security Primitives:** Do not introduce LLM-as-a-Judge checks into `nomos/firewall/`.
2. **Zero `eval()` / `exec()`:** Extend `nomos/firewall/evaluator.py` using explicit, safe AST/token operators only.
3. **Zero False Positives:** Any change to Layer 1 signatures or Layer 3 entropy thresholds must keep `BEN-001`..`BEN-010` at `10/10` pass (`0%` FP).
4. **Zero Hardcoded Secrets:** Never commit `.env` files, real API keys, or bare regex-matching mock credentials (assemble synthetic test vectors dynamically in tests/corpus).
5. **Adding Custom Payloads:** Add new OWASP LLM test vectors in `nomos/fuzzer/corpus.py` or test them live via the Fuzzer Suite UI (`POST /api/payloads`).

## Pull Request Flow

1. Branch from `main` using a descriptive name (`feat/...`, `fix/...`, `docs/...`).
2. Keep commits atomic and scoped.
3. Run `pytest -v` and `npm run build` before opening a PR.
4. Fill out the PR checklist template completely.
