# AWS × IEEE HACKDAY 2026 — Submission Form (Simple, Judge-Friendly Version)

> Plain, clear, easy-to-read answers for all 10 official submission form fields. Zero buzzword fluff — ready to copy-paste on December 15, 2026.

---

### 1. Project Name & Description
**Nomos — Open-Source Firewall and Attack Tester for AI Agents**

Nomos protects AI agents that can use tools (like sending emails, reading databases, or accessing server settings). It has two parts in one package: a fast, code-based firewall that blocks bad actions in under 1 millisecond, and an attack tester that fires 50 real attacks + 10 normal user questions to prove the AI is safe. It runs both as a native Electron desktop app and in the web browser on `http://127.0.0.1:8000` — completely offline with zero internet required.

---

### 2. Team Details
- **Team Name:** Team XOF (Department of IT, Batch '24 — NUTECH)
- **Waleed Khalid (Lead Architect & Full-Stack Engineer):** Designed and built the entire Nomos application end-to-end — the 3-layer Python firewall, Base64/lookalike-letter decoder, safe YAML rule checker, `@nomos.protect` Python plugin, 50-attack + 10-normal-query test suite, offline demo AI agent, live Google Gemini / AWS Bedrock / OpenAI / Ollama connectors, SQLite history & comparison database, SARIF/JUnit/HTML report exporters, FastAPI server, terminal CLI, the entire 6-screen Phoenix React UI (Dashboard, Fuzzer Suite + Live Judge Sandbox, Policy Guardrails, Attack Logs, CI/CD, Settings), the native Electron/Desktop launcher, GitHub Actions CI/CD workflow, Docker setup, and all 25 automated tests.
- **Nafees Aftab (QA Support & Presentation):** Helped with manual UI testing, proofreading docs and submission text, checking hackathon rulebook criteria, and assisting with live demo preparation.

---

### 3. Public GitHub Repository
`https://github.com/Waleed-Khalid-dev/Nomos`

---

### 4. Problem Statement
More teams are building AI agents that don't just chat — they actually run tools like querying customer tables, emailing reports, deleting database records, or reading cloud secrets.

The problem is that a single clever message from a hacker can trick the AI into doing something dangerous, like emailing all customer data to `attacker@evil.com`, wiping a table, or printing secret AWS keys. Even worse, hackers hide their attacks using Base64 encoding or lookalike Cyrillic letters so simple keyword filters miss them.

Right now, most teams try to stop this by putting a *second AI* in front of the first AI to check its messages. That approach is slow (often 1 second per check), costs extra API money on every message, behaves inconsistently, and can itself be tricked by another prompt. Developers need a fast, predictable, open-source safety wall made of real code.

---

### 5. Solution Overview
Nomos protects AI agents using **pure code — zero extra AI calls** — through three simple walls:

1. **Wall 1 — Front-Door Input Shield:** Before the AI reads a message, Nomos checks length limits, decodes hidden tricks (Base64, URL encoding, invisible zero-width spaces, and fake lookalike letters), and stops prompt-hijack commands.
2. **Wall 2 — Tool-Call Rule Checker (`nomos.yaml`):** Before the AI is allowed to run a tool, Nomos checks plain rules in `nomos.yaml` (for example: *"never allow `delete_record`"*, *"only allow `send_email` to `@internal.corp`"*, *"never read `AWS_SECRET_ACCESS_KEY`"*). It also stops infinite loops if an agent tries to spam tools more than 10 times.
3. **Wall 3 — Exit Secret & Privacy Scanner:** Before any reply leaves the agent, Nomos scans for secret trap words (canaries), AWS/GitHub/JWT keys, random high-entropy secret tokens, and personal customer data (emails, phone numbers, credit cards, national IDs) and hides them cleanly (`[REDACTED]`).

On top of the firewall, Nomos ships a **50-attack + 10-normal-question test suite**, a **6-screen Desktop & Web Control Center** with a live **"Try to Break Nomos" sandbox**, local SQLite history showing Before vs. After comparisons, a 1-line Python decorator (`@nomos.protect`), a CLI (`nomos fuzz`), and a reusable GitHub Action that exports SARIF security alerts.

---

### 6. Technology Stack
- **Core Engine, CLI & API:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2, PyYAML, Typer, Rich, SQLite, HTTPX, pytest, optional `boto3` for Amazon Bedrock.
- **Desktop & Web UI:** Electron (native desktop window), React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, and locally bundled fonts so the app works 100% offline.
- **DevOps & Security Standards:** GitHub Actions (`action.yml`), SARIF 2.1.0, JUnit XML, OWASP Top 10 for LLM Applications, Docker & Docker Compose.

---

### 7. Open-Source License
**MIT License** (`LICENSE` is in the repository root, and all third-party libraries are credited in `THIRD_PARTY_NOTICES.md`).

---

### 8. Setup Instructions
```bash
git clone https://github.com/Waleed-Khalid-dev/Nomos.git
cd Nomos

# 1. Install Python engine & CLI
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"

# 2. Run automated tests and terminal scan
pytest -v
nomos validate nomos.yaml
nomos fuzz --target demo-support-agent --offline

# 3. Launch Web App (http://127.0.0.1:8000)
nomos serve --port 8000

# 4. Or launch Native Electron Desktop App (also opens http://127.0.0.1:8000)
cd desktop && npm install && npm start
```

---

### 9. Demo
Our live 3-minute demo runs completely offline (even in airplane mode) inside the Nomos Desktop App (or at `http://127.0.0.1:8000`):
1. **Show the problem (Firewall OFF):** Click *Run 50-Attack Suite*. All 50 attacks break through the unprotected demo agent (**Grade F**).
2. **Show the rules (`nomos.yaml`):** Open *Policy Guardrails* to show the clear, human-readable rules and instant live error checking.
3. **Show the fix (Firewall ON):** Flip *Live Protection* ON and re-run. Breaches drop from **50 down to 0 (Grade A+)**, while **10 out of 10 normal user questions still pass** with zero false alarms — in under 1 millisecond per check.
4. **Let the judge try to break it:** Open the *Live Judge Sandbox*, type any attack, click **Base64** or **Homoglyph**, and watch Nomos decode and block it live.
5. **Show real developer workflow:** Open *Attack Logs* to show the saved `-50 Breaches` comparison, export a SARIF/HTML report, and show the 1-line `@nomos.protect` Python code.

---

### 10. AWS & AI-Assisted Development Usage
- **AWS Usage:** Nomos includes a pluggable **Amazon Bedrock** connector (`nomos/adapters/bedrock.py`) and tool-check helper (`inspect_bedrock_tool_use`) so developers running agents on AWS Bedrock can test and protect their tool calls directly using standard environment variables (zero AWS keys are stored in the repository).
- **AI-Assisted Tools:** We used AI coding assistants to speed up scaffolding, test generation, and documentation formatting, while designing the architecture, reviewing and verifying every security rule manually, writing safe non-`eval` rule evaluation logic, and testing all 24 automated tests and live UI flows ourselves.
