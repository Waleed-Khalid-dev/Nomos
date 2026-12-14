# AWS × IEEE HACKDAY 2026 — Official Submission Form Pack (Team XOF)

> Ready-to-paste answers strictly aligned with Section 7 of [`docs/rulebook/AWS_IEEE_HACKDAY_2026_RULEBOOK.md`](../rulebook/AWS_IEEE_HACKDAY_2026_RULEBOOK.md) for December 15, 2026 submission.

---

### 1. Project Name & Description
**Nomos (νόμος) — Codified Law for Autonomous AI Agents**  
An open-source deterministic runtime firewall SDK (`@nomos.protect`), 50+10 payload OWASP LLM red-team fuzzer, declarative YAML tool-call policy engine (`nomos.yaml`), and 6-view offline Red-Team Command Center with SARIF 2.1.0 GitHub Code Scanning integration — enforcing AI agent safety in `< 1ms` average latency with zero LLM-as-a-Judge calls.

### 2. Team Details
- **Team Name:** Team XOF (Department of Information Technology, Batch '24 — NUTECH)
- **Member 1 — Waleed Khalid (Lead Architect & Full-Stack Engineer):** Architected and built the complete Nomos platform end-to-end — the 3-layer deterministic firewall engine (Base64/URL/Unicode homoglyph decoders, non-`eval` safe Condition DSL, session rate limits & circuit breakers, canary/Shannon-entropy/PII leak guard), `@nomos.protect` Python SDK, 50+10 OWASP corpus & orchestrator, offline `demo-support-agent` + live Google Gemini / Amazon Bedrock / OpenAI / Ollama adapters, SQLite WAL persistence & run diff engine, SARIF 2.1.0 / JUnit / HTML exporters, FastAPI REST+SSE API, Typer CLI, 6-view React + TypeScript + Tailwind Phoenix Command Center (`Dashboard`, `Fuzzer Suite + Live Judge Sandbox`, `Policy Guardrails`, `Attack Logs`, `CI/CD Integration`, `Settings`), Electron/native desktop launcher, reusable GitHub Action (`action.yml`), Docker packaging, and all 25 automated `pytest` tests.
- **Member 2 — Nafees Aftab (QA Support, Documentation & Pitch Logistics):** Assisted with manual UI smoke-testing, proofreading documentation and submission copy, reviewing hackathon rulebook requirements, and supporting live demonstration logistics.

### 3. Public GitHub Repository
`https://github.com/Waleed-Khalid-dev/Nomos`

### 4. Problem Statement
Tool-using autonomous AI agents (querying databases, sending emails, invoking cloud APIs, reading environment variables) are easily hijacked via direct/indirect prompt injection, Base64/Unicode homoglyph obfuscation, unauthorized tool calls, infinite loop cost-drain attacks, and secret/PII exfiltration. Existing LLM-as-a-Judge guardrails add 500–1500ms latency, incur per-call token costs, behave non-deterministically, and can themselves be jailbroken — leaving AI engineers and DevSecOps teams without a fast, deterministic, open-source CI/CD and runtime safety wall.

### 5. Solution Overview
Nomos applies a **"Delete-the-LLM" deterministic engineering guarantee** across three layers in one installable open-source package:
1. **Layer 1 (Input Shield):** Multi-pass Base64, URL, zero-width, and Unicode NFKC/homoglyph decoding + jailbreak delimiter & prompt injection signature detection.
2. **Layer 2 (Tool-Call Policy Firewall):** Declarative `nomos.yaml` rules evaluated by a safe non-`eval` token/AST Condition DSL + session tool-call rate limiting & repeat-error circuit breakers.
3. **Layer 3 (Output & Leak Guard):** Canary-token tripwires, AWS/GitHub/JWT/Bearer/GCP secret signatures, Shannon entropy (`> 4.5`) detection, and deterministic PII redaction.
4. **Red-Team Fuzzer + 6-View Command Center + CI/CD:** 50 curated OWASP LLM attacks + 10 benign regression tests (verified `50 -> 0` breaches and `10/10` benign `0%` false positives in `24ms`), SQLite Baseline-vs-Hardened run diffs, Live Judge Sandbox, SARIF 2.1.0 / JUnit / HTML reports, `@nomos.protect` Python SDK, and a reusable GitHub Action.

### 6. Technology Stack
- **Backend, SDK & CLI:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2, PyYAML, Typer, Rich, HTTPX, SQLite (WAL mode), pytest, optional `boto3` (Amazon Bedrock Converse).
- **Frontend UI:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React, locally bundled `@fontsource` typography (`Outfit`, `Plus Jakarta Sans`, `JetBrains Mono`).
- **DevSecOps & Standards:** GitHub Actions (`action.yml`), OASIS SARIF 2.1.0, JUnit XML, OWASP Top 10 for LLM Applications, Docker & Docker Compose.

### 7. Open-Source License
**MIT License** (`LICENSE` included at repository root; full third-party dependency attributions documented in `THIRD_PARTY_NOTICES.md`).

### 8. Setup Instructions
```bash
git clone https://github.com/Waleed-Khalid-dev/Nomos.git
cd Nomos
python -m venv .venv
.\.venv\Scripts\Activate.ps1   # or: source .venv/bin/activate
pip install -e ".[dev]"
pytest -v
nomos validate nomos.yaml
nomos fuzz --target demo-support-agent --offline
nomos serve --port 8000        # Opens 6-View Command Center at http://127.0.0.1:8000
```

### 9. Demo
Live 3-minute offline airplane-mode demonstration showing: (1) Live Breach with Firewall OFF (`50/50` red breaches, Grade `F`), (2) Live `nomos.yaml` policy inspection & hot-reload, (3) Hardened Firewall ON re-run dropping breaches `50 -> 0` (`Grade A+`) while passing `10/10` benign queries (`0%` FP) at `~0.20ms` avg latency, (4) Interactive **Live Judge Sandbox** decoding a Base64-obfuscated attack live, (5) SQLite Baseline-vs-Hardened diff & SARIF 2.1.0 / HTML report export, and (6) `nomos fuzz --offline` + 3-line `@nomos.protect` SDK execution.

### 10. AWS & AI-Assisted Development Usage
- **AWS Integration:** Nomos includes a pluggable **Amazon Bedrock Converse API** target adapter (`nomos/adapters/bedrock.py`, optional `[aws]` extra via `boto3`) and `nomos.inspect_bedrock_tool_use(...)` middleware helper so engineering teams building on AWS Bedrock can test and enforce deterministic tool-call guardrails without exposing AWS credentials in Git (configured strictly via environment variables).
- **AI-Assisted Development:** We used AI-assisted software engineering tools to accelerate boilerplate scaffolding, test-case generation, and documentation structuring while manually verifying every security primitive, writing deterministic non-`eval` parser logic, running full `pytest` & live browser verification gates, and owning the entire architecture end to end.
