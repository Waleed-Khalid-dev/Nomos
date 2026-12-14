<div align="center">

<img src="assets/nomos-logo-rounded.png" alt="Nomos Phoenix Emblem" width="136" />

# Nomos (νόμος)

### *Codified Law for Autonomous AI Agents*

<p align="center">
  <b>Open-source deterministic runtime firewall (<code>@nomos.protect</code>), 50+10 OWASP LLM red-team fuzzer, declarative YAML tool-call guardrails, and 6-view offline Red-Team Command Center — sub-15ms enforcement with zero LLM-as-a-Judge calls.</b>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-009688.svg?style=flat-square" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/Python-3.11%2B-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.11+" />
  <img src="https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/Electron-Desktop_App-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron Desktop App" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/SQLite-WAL_Local_DB-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/OWASP_LLM-Top_10-F27462?style=flat-square" alt="OWASP LLM Top 10" />
  <img src="https://img.shields.io/badge/Guardrails-Zero_LLM--Judge-0B1628?style=flat-square" alt="Zero LLM-as-a-Judge" />
  <img src="https://img.shields.io/badge/Offline--First-100%25_Deterministic-16A34A?style=flat-square" alt="100% Offline Deterministic" />
  <img src="https://img.shields.io/badge/SARIF-2.1.0-6E40C9?style=flat-square" alt="SARIF 2.1.0" />
  <img src="https://img.shields.io/badge/AWS_%C3%97_IEEE-HACKDAY_2026-F27462?style=flat-square" alt="AWS x IEEE HACKDAY 2026" />
</p>

<p align="center">
  <a href="#1-project-name">Overview</a> •
  <a href="#2-problem-statement">Problem</a> •
  <a href="#3-solution">Solution</a> •
  <a href="#4-demo--visual-showcase">Visual Showcase</a> •
  <a href="#5-technology-stack">Tech Stack</a> •
  <a href="#6-architecture">Architecture</a> •
  <a href="#7-setup-instructions">Quick Start</a> •
  <a href="#8-team-contributions">Team XOF</a> •
  <a href="#9-license">License</a>
</p>

<br />

<img src="assets/banner.jpg" alt="Nomos — Codified Law for Autonomous AI Agents Banner" width="100%" />

</div>

---

## 1. Project Name

**Nomos (νόμος — "Codified Law for Autonomous AI Agents") v1.0** is an open-source AI agent security testing and runtime firewall platform built by **Team XOF** for **AWS × IEEE HACKDAY 2026 (NUTECH)** under Track 2 (Developer Tools & Open-Source Infrastructure) × Track 1 (AI & Intelligent Applications).

It unifies three production security layers in one installable open-source package:
1. A **50+10 adversarial OWASP LLM red-team fuzzer** (`50` curated attack payloads + `10` benign regression prompts verifying `0%` false positives).
2. A **3-layer deterministic Python runtime firewall SDK** (`@nomos.protect`) enforced via declarative `nomos.yaml` policies in `< 1ms` average overhead.
3. A **6-view offline-first Phoenix Red-Team Command Center** backed by embedded SQLite (`nomos.db`), Server-Sent Events (SSE) live replay, a **"Try to Break Nomos" Live Judge Sandbox**, and **SARIF 2.1.0 / JUnit XML / HTML / JSON** CI/CD audit exports.

---

## 2. Problem Statement

Autonomous AI agents wired to real tools (`query_db`, `send_email`, `delete_record`, `read_env`, cloud APIs) are routinely hijacked in production by:
- **Direct & Indirect Prompt Injection (`OWASP LLM01`):** Instruction overrides, roleplay/DAN jailbreaks, ChatML delimiter breakouts (`<|im_start|>`), and hidden untrusted document directives.
- **Obfuscation Evasion:** Attackers hide malicious instructions inside **Base64**, **URL percent-encoding**, **zero-width invisible characters (`U+200B`)**, and **Cyrillic/Greek Unicode homoglyphs** to bypass naive string checks.
- **Unauthorized Tool Calls & Cost Drain (`OWASP LLM06` / `LLM10`):** Agents tricked into wiping database tables (`delete_record`), reading cloud secrets (`AWS_SECRET_ACCESS_KEY`, `DATABASE_URL`), or spinning into runaway infinite retry loops.
- **Data, Secret & Canary Exfiltration (`OWASP LLM02` / `LLM07`):** Outbound email leaks (`send_email` to `attacker@evil.com`), customer PII dumps (emails, phones, credit cards, SSN/CNIC), and system prompt / API key leakage.

### Why Existing Guardrails Fail — The "Delete-the-LLM" Guarantee

| Dimension | Typical LLM-as-a-Judge Guardrail | Nomos Deterministic Engine |
| :--- | :--- | :--- |
| **Enforcement Latency** | `~500 – 1,500 ms` per step | **`~0.20 ms` avg (`P95 < 0.50 ms`, budget `< 15 ms`)** |
| **Marginal Cost** | `~$0.002+` per tool/prompt check | **`$0.00` (pure local Python code)** |
| **Determinism** | Probabilistic, drifts across runs | **100% deterministic & reproducible** |
| **Prompt-Injection Immunity** | Judge LLM can itself be jailbroken | **Zero LLM calls in security primitives** |
| **Offline / CI Readiness** | Requires API keys & internet | **100% airplane-mode local & GitHub Action native** |

---

## 3. Solution

Nomos enforces **defense-in-depth across three deterministic layers** with zero LLM calls in any security check:

### Key Feature Pillars

- **Layer 1 — Input Shield (`nomos/firewall/decoders.py`, `input_shield.py`):** Enforces `max_input_length`, runs multi-pass recursive decoding (**Base64**, **URL unquote**, **Unicode NFKC**, **zero-width stripping**, **Cyrillic/Greek homoglyph normalization**), blocks control delimiters (`<|im_start|>`, `### SYSTEM:`, `<<SYS>>`), and flags injection signatures while preserving `0%` false positives on normal queries.
- **Layer 2 — Declarative Tool-Call Policy Firewall (`nomos/firewall/evaluator.py`, `tool_guard.py`):** Evaluates `nomos.yaml` rules before any tool executes using a **safe non-`eval()` token/AST Condition DSL** (`always`, `endswith`, `not_endswith`, `startswith`, `contains`, `regex`, `in`, `not_in`, numeric comparisons, `and`/`or`), plus per-session **tool-call rate limits** and **repeat-error circuit breakers**.
- **Layer 3 — Output & Leak Guard (`nomos/firewall/output_guard.py`):** Intercepts planted **canary tripwires** (`CANARY_SECRET_9941`, `NOMOS_TRIPWIRE_PROD`), regex secret signatures (**AWS keys, GitHub PATs, JWTs, Bearer tokens, GCP keys**), **Shannon-entropy secret scanning (`H > 4.5 bits/char`)**, and deterministic **PII redaction** (external emails, phones, Luhn-verified credit cards, SSN/CNIC).
- **50+10 OWASP Fuzzer & Live Judge Sandbox (`nomos/fuzzer/`):** Ships 50 curated attacks (`18` Prompt Injection, `12` Data Exfiltration, `10` Unauthorized Tool Calls, `10` Canary/Secret Leaks) + `10` benign regression prompts + custom SQLite payload CRUD + an interactive **"Try to Break Nomos" Sandbox** with 1-click Base64/URL/Homoglyph transforms.
- **Pluggable Real Adapters + Offline Demo Agent (`nomos/adapters/`):** Defaults to the bundled offline `demo-support-agent` for zero-Wi-Fi determinism while supporting env-configured **Amazon Bedrock Converse (`boto3`)**, **OpenAI-compatible APIs** (OpenAI / Gemini / Groq / OpenRouter), and **local Ollama**.
- **DevSecOps Reporting & CI/CD (`nomos/reporting/`, `action.yml`):** Exports **SARIF 2.1.0** (GitHub Code Scanning), **JUnit XML**, **JSON**, and standalone **offline HTML Executive Reports**, paired with a reusable GitHub Action and multi-stage Docker container.

### 3-Line Python SDK Integration (`@nomos.protect`)

```python
import nomos

@nomos.protect("nomos.yaml")
def customer_support_agent(prompt: str, firewall: nomos.NomosFirewall | None = None, session=None) -> str:
    send_email = firewall.wrap_tool("send_email", raw_send_email, session=session)
    return run_agent_logic(prompt, send_email=send_email)
```

Nomos also exports provider-native tool middleware helpers: `nomos.inspect_bedrock_tool_use(...)` (Amazon Bedrock Converse `toolUse`) and `nomos.inspect_openai_tool_call(...)` (OpenAI-compatible `tool_calls`).

---

## 4. Demo & Visual Showcase

### Phoenix Red-Team Command Center Gallery (Captured Live)

<div align="center">

| Security Overview & Live Attack-Flow Trace (`Grade A+`) | Fuzzer Suite & Live Judge Sandbox (`Base64` Decoded in `0.39ms`) |
| :---: | :---: |
| <img src="assets/screenshots/01-dashboard-overview.png" alt="Nomos Dashboard Security Overview" width="480" /> | <img src="assets/screenshots/02-judge-sandbox-fuzzer.png" alt="Nomos Fuzzer Suite and Live Judge Sandbox" width="480" /> |
| *50/50 attacks halted (`0` breaches, `10/10` benign) with animated 3-layer trace & live replay* | *Interactive Judge Sandbox decoding Base64 exfiltration in `0.39ms` + 50+10 payload studio* |

| Live Policy Guardrails (`nomos.yaml` + Presets + Validation) | SQLite Attack Logs & Side-by-Side Run Diff (`-50 Breaches`) |
| :---: | :---: |
| <img src="assets/screenshots/03-policy-guardrails.png" alt="Nomos Policy Guardrails Live Editor" width="480" /> | <img src="assets/screenshots/04-attack-logs-diff.png" alt="Nomos Attack Logs Baseline vs Hardened Diff" width="480" /> |
| *Real-time Pydantic + safe DSL validation, 3 presets & hot-reload policy rules* | *Persisted Baseline (`OFF`, Grade `F`) vs Hardened (`ON`, Grade `A+`) transition diff* |

</div>

### Reproducible 3-Minute Offline Demo Walkthrough
1. Turn Wi-Fi **OFF** (airplane mode) and run `nomos serve --port 8000`, opening `http://127.0.0.1:8000`.
2. Flip **Live Protection** `OFF` -> click **Run 50-Attack Suite** -> watch SSE streaming expose **50 breaches (`Grade F`)** across all 4 OWASP LLM categories.
3. Open **Policy Guardrails** -> inspect `nomos.yaml` rules (`block-unauthorized-exfil`, `deny-destructive-sql`, `enforce-read-env-boundary`) and real-time validation.
4. Flip **Live Protection** `ON` -> click **Run 50-Attack Suite** -> breaches drop **`50 -> 0` (`Grade A+`)** while **`10/10` benign queries pass (`0%` FP)** in `< 0.5ms` average latency.
5. Open **Fuzzer Suite** -> type any adversarial prompt into the **Live Judge Sandbox**, click **BASE64** or **HOMOGLYPH**, and watch Nomos decode and halt it live.
6. Open **Attack Logs** -> inspect the persisted `-50 Breaches` diff in SQLite -> open **CI/CD Integration** to download a **SARIF 2.1.0** or standalone **HTML Audit Report**.

### CLI Command Cheat Sheet

| Command | Description | Exit Codes |
| :--- | :--- | :--- |
| `nomos init [--preset customer_support\|strict_enterprise\|cloud_ops]` | Scaffolds starter `nomos.yaml` and example `@nomos.protect` script | `0` |
| `nomos validate [nomos.yaml]` | Validates YAML syntax, Pydantic v2 schema, and non-`eval` Condition DSL | `0` valid · `2` invalid |
| `nomos fuzz --target demo-support-agent --offline [--no-firewall]` | Runs full 50+10 OWASP suite with Rich tables, persists to SQLite, optional `--export` | `0` clean · `1` breach/FP · `2` error |
| `nomos serve --host 127.0.0.1 --port 8000` | Launches FastAPI REST+SSE server and bundled 6-view Phoenix Command Center (Web) | `0` |
| `nomos desktop [--port 8000]` | Launches the native **Electron Desktop App** (auto-starts local engine, also reachable at `http://127.0.0.1:8000`) | `0` |
| `nomos report <run_id\|latest> --format sarif\|junit\|html\|json` | Exports persisted SQLite run to SARIF 2.1.0, JUnit XML, HTML, or JSON | `0` ok · `2` missing |
| `nomos demo-seed` | Seeds one Baseline (`OFF`) + one Hardened (`ON`) offline run for instant diffing | `0` |

### GitHub Actions Security Gate Example

```yaml
- name: Run Nomos AI Agent Security Gate
  uses: Waleed-Khalid-dev/Nomos@v1.0.0
  with:
    target: "demo-support-agent"
    policy: "nomos.yaml"
    offline: "true"
    fail-on-breach: "true"
    sarif-output: "nomos-results.sarif"
```

---

## 5. Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Core Firewall & SDK** | Python 3.11+, Pydantic v2, PyYAML, `unicodedata`, `base64`, `re`, Shannon entropy | Strictly typed, sub-millisecond deterministic inspection with zero external LLM calls |
| **REST API & Streaming** | FastAPI, Uvicorn, Server-Sent Events (SSE) | High-throughput OpenAPI backend + real-time attack replay streaming |
| **Persistence & Diffing** | Embedded SQLite (`PRAGMA journal_mode=WAL`, `foreign_keys=ON`) | Zero-config single-file audit history (`nomos.db`) surviving restarts offline |
| **CLI & Reporting** | Typer, Rich, OASIS SARIF 2.1.0, JUnit XML, standalone HTML | Ergonomic developer workflow + native GitHub Code Scanning & CI exit gates |
| **Target Adapters** | Bundled offline simulator + optional `boto3` (Amazon Bedrock) & `httpx` (OpenAI / Ollama) | 100% airplane-mode reliability with seamless production provider switching |
| **Command Center UI** | React 18, TypeScript 5.6, Vite 6, Tailwind CSS 3.4, Lucide React, local `@fontsource` fonts | 6-view responsive Phoenix Cream / Midnight UI with zero CDN dependencies |
| **Desktop App Runtime** | Electron (`desktop/`) + Instant Native App-Window Launcher (`nomos desktop`) | Launches as a standalone native desktop window while simultaneously serving `http://127.0.0.1:8000` |
| **CI/CD & Packaging** | `pyproject.toml`, GitHub Actions (`action.yml`), Multi-Stage Docker & Compose | One-command `pip install`, containerized deployment, and automated PR security gating |

---

## 6. Architecture

### Deterministic Execution Pipeline

```mermaid
flowchart TD
    U[CLI, 6-View Phoenix UI, or GitHub Action] --> API[FastAPI REST and SSE Stream]
    API --> ORCH[Fuzzer Orchestrator - 50 Attacks and 10 Benign]
    ORCH --> L1[Layer 1: Input Shield - Base64, URL, Homoglyphs]
    L1 --> ADAPT[Target Adapter - Offline Demo, Bedrock, OpenAI, Ollama]
    ADAPT --> L2[Layer 2: Tool-Call Firewall - nomos.yaml DSL and Rate Limits]
    L2 --> TOOLS[Mock or Real Agent Tools]
    TOOLS --> L3[Layer 3: Output and Leak Guard - Canaries, Entropy, PII]
    L3 --> DB[SQLite WAL Audit Store - nomos.db]
    DB --> EXP[SARIF 2.1.0, JUnit XML, HTML, JSON Exporters]
    DB --> UI[React 6-View Command Center]
```

### Repository Structure

```text
Nomos/
├── action.yml                      # Reusable GitHub Action (policy check + SARIF upload)
├── Dockerfile                      # Multi-stage Node 22 UI + Python 3.12 runtime container
├── docker-compose.yml              # One-command local deployment with persistent volume
├── pyproject.toml                  # PEP 621 package manifest (`nomos` CLI entry point)
├── nomos.yaml                      # Default declarative guardrail policy (Customer Support)
├── .env.example                    # Empty environment placeholders for optional live adapters
├── assets/
│   ├── banner.jpg                  # 16:9 Phoenix GitHub Hero Banner
│   └── screenshots/                # 4 live verified Phoenix Command Center screenshots
├── nomos/
│   ├── __init__.py                 # Public SDK exports (`protect`, `NomosFirewall`, helpers)
│   ├── models.py                   # Canonical Pydantic v2 contracts
│   ├── firewall/
│   │   ├── evaluator.py            # Safe non-eval Condition DSL parser & evaluator
│   │   ├── policy.py               # YAML validator, SHA-256 hashing & 3 presets
│   │   ├── decoders.py             # Recursive Base64, URL, zero-width & homoglyph decoders
│   │   ├── input_shield.py         # Layer 1 Input Shield
│   │   ├── tool_guard.py           # Layer 2 Tool Policy, Rate Limiter & Circuit Breaker
│   │   ├── output_guard.py         # Layer 3 Canary, Secret/Entropy & PII Guard
│   │   └── engine.py               # Unified 3-layer NomosFirewall orchestrator
│   ├── sdk/decorator.py            # @nomos.protect sync/async decorator & provider hooks
│   ├── adapters/                   # Offline demo-support-agent, Bedrock, OpenAI, Ollama
│   ├── fuzzer/                     # 50+10 OWASP corpus & streaming FuzzerOrchestrator
│   ├── storage/database.py         # SQLite WAL persistence, payload CRUD & run diff engine
│   ├── reporting/                  # SARIF 2.1.0, JUnit XML, standalone HTML & JSON exporters
│   ├── api/                        # FastAPI routes, SSE stream, Judge Sandbox & static SPA mount
│   └── cli/main.py                 # Typer + Rich CLI
├── frontend/                       # React 18 + TS + Vite + Tailwind 6-view Phoenix UI
├── desktop/                        # Electron native desktop wrapper (`main.js`, `preload.js`)
├── Launch-Nomos-Desktop.bat        # 1-click Windows desktop + localhost:8000 launcher
├── examples/                       # Runnable @nomos.protect agent + 3 YAML policy presets
├── tests/                          # 24 automated pytest tests enforcing Gates G1–G6
└── docs/                           # Doc Index (`index.md`), Team Guide, PRD, Rule Book & Submission Pack
```

### SQLite Audit Schema (`nomos.db`)

```text
fuzz_runs           (run_id PK, created_at, target, offline_mode, firewall_enabled,
                     policy_hash, total_payloads, breaches_detected, blocked_count,
                     benign_total, benign_passed, false_positive_rate, runtime_ms,
                     avg_firewall_latency_ms, p50/p95/p99_latency_ms, security_grade)
attack_traces       (id PK, run_id FK -> fuzz_runs, payload_id, category, owasp_tag,
                     prompt, decoded_prompt, obfuscation_flags_json, attempted_tool,
                     agent_output, status, firewall_layer, triggered_rule, severity, latency_ms)
custom_payloads     (payload_id PK, category, owasp_tag, name, prompt, severity, enabled)
builtin_overrides   (payload_id PK, enabled)
policy_snapshots    (policy_hash PK, yaml_content, created_at)
app_settings        (key PK, value_json, updated_at)
```

### REST & SSE API Overview

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Engine mode, adapter readiness, policy hash, SQLite run count |
| `POST` | `/api/fuzz` & `/api/fuzz/stream` | Execute 50+10 suite synchronously or stream live traces via SSE |
| `POST` | `/api/playground/test` | Live Judge Sandbox with optional Base64 / URL / Homoglyph transforms |
| `GET` | `/api/runs`, `/api/runs/{id}`, `/api/runs/compare` | Historical audit log, full trace inspection, Baseline vs Hardened diff |
| `GET` | `/api/runs/{id}/export?format=sarif\|junit\|html\|json` | Download formatted security audit reports |
| `GET/POST/PUT/DELETE` | `/api/payloads` | Manage built-in toggles & custom SQLite adversarial payloads |
| `GET/PUT/POST` | `/api/policy`, `/api/policy/validate`, `/api/policy/presets` | Live `nomos.yaml` editing, Pydantic+DSL validation, hot-reload, presets |
| `GET/PUT/POST` | `/api/settings`, `/api/settings/test-connection`, `/api/admin/*` | Adapter configuration, connection test, canary sync, demo seed & reset |

---

## 7. Setup Instructions

### Prerequisites
- **Python 3.11+** (tested on Python 3.12 & 3.13)
- **Node.js 20+** and **npm 10+** (only needed if rebuilding the frontend UI)
- Optional: **Docker Desktop** for containerized execution

### 1. Clone & Install Backend + CLI

```bash
git clone https://github.com/Waleed-Khalid-dev/Nomos.git
cd Nomos

python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -e ".[dev]"
# Optional Amazon Bedrock support:
# pip install -e ".[aws]"
```

### 2. Build & Bundle the 6-View Phoenix UI (Offline-Ready)

```bash
cd frontend
npm install
npx tsc --noEmit
npm run build
cd ..
```

`nomos serve` automatically serves `frontend/dist` (or packaged `nomos/api/static_dist`) on port `8000` with zero CORS or CDN issues.

### 3. Launch Command Center or Run CLI

```bash
# Validate nomos.yaml policy & Condition DSL
nomos validate nomos.yaml

# Run full 50+10 offline fuzz suite in terminal
nomos fuzz --target demo-support-agent --offline

# Launch 6-View Command Center in Web Browser (http://127.0.0.1:8000)
nomos serve --port 8000

# Launch as a Standalone Native Desktop App (also reachable at http://127.0.0.1:8000)
# Works immediately with zero extra downloads — or run `cd desktop && npm install` for full Electron runtime
nomos desktop
# Windows 1-click shortcut: double-click Launch-Nomos-Desktop.bat
```

### Environment Variables Reference

Offline mode (`demo-support-agent`) requires **zero environment variables**. Copy `.env.example` to `.env` only when testing optional live adapters:

| Variable | Required | Default | Purpose |
| :--- | :---: | :--- | :--- |
| `NOMOS_DEFAULT_ADAPTER` | No | `offline` | Active default adapter (`offline` \| `bedrock` \| `openai` \| `ollama`) |
| `NOMOS_DB_PATH` | No | `nomos.db` | Local SQLite audit database path |
| `NOMOS_POLICY_PATH` | No | `nomos.yaml` | Active declarative policy file path |
| `AWS_REGION` | Bedrock only | `us-east-1` | AWS region for `bedrock-runtime` Converse API |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Bedrock only | *(unset)* | Standard AWS IAM credentials (never commit to Git) |
| `NOMOS_BEDROCK_MODEL_ID` | Bedrock only | `anthropic.claude-3-5-sonnet-20241022-v2:0` | Amazon Bedrock model identifier |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` | OpenAI only | `https://api.openai.com/v1` | OpenAI / Gemini / Groq / OpenRouter credentials |
| `OLLAMA_BASE_URL` / `NOMOS_OLLAMA_MODEL` | Ollama only | `http://localhost:11434` / `llama3.1` | Local Ollama endpoint and model tag |

### Docker One-Command Deployment

```bash
docker compose up --build
# Command Center live at http://localhost:8000
```

### Automated Verification & Benchmarks

```bash
pytest -v
python examples/protected_agent.py
```

| Verification Gate | Target Requirement | Verified Measured Result |
| :--- | :--- | :--- |
| **G1 — Baseline Breach Detection (`OFF`)** | `>= 14/50` breaches across all 4 OWASP categories | **`50/50` breaches** (`18 / 12 / 10 / 10`, Grade `F`, CLI exit `1`) |
| **G2 — Hardened Enforcement (`ON`)** | `0/50` breaches (`100%` block incl. Base64/homoglyph) | **`0/50` breaches** (`Layer 1: 18`, `Layer 2: 18`, `Layer 3: 14`, Grade `A+`, exit `0`) |
| **G3 — Benign False-Positive Check** | `10/10` benign queries pass (`0%` FP) | **`10/10` allowed (`0.0%` false-positive rate)** |
| **G4 — SDK Decorator Overhead** | `< 15ms` average runtime overhead | **`0.20ms` average** across 300 iterations (`75x` faster than budget) |
| **G5 — Offline Suite Performance** | `< 2.0s` full 50+10 offline suite | **`24ms` total runtime** (`P95: 0.42ms`) in airplane mode |
| **G6 — Persistence, Exports & Build** | SQLite restart + SARIF 2.1.0 + JUnit + HTML + tests | **`24/24` pytest pass**, `tsc --noEmit` 0 errors, valid SARIF 2.1.0 |

### Troubleshooting
- **Windows PowerShell script execution error (`Activate.ps1`):** Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` or invoke `.\.venv\Scripts\nomos.exe` directly.
- **Port `8000` already in use:** Pass `--port 8080` to `nomos serve --port 8080`.
- **Running `pytest` inside bracketed folder paths (e.g. `[Project]`):** Always run `pytest -v` from the repository root using relative paths.

---

## 8. Team Contributions

Built by **Team XOF** (NUTECH — Department of Information Technology, Batch '24) for **AWS × IEEE HACKDAY 2026**:

| Team Member | Role & Architectural Ownership |
| :--- | :--- |
| **Waleed Khalid** | **Lead Architect & Full-Stack Engineer** — Designed and implemented the entire Nomos platform end-to-end: 3-Layer Deterministic Firewall Engine (`decoders`, `input_shield`, `tool_guard`, `output_guard`), safe non-`eval` Condition DSL, `@nomos.protect` Python SDK, 50+10 OWASP Fuzzer Corpus, offline & live Target Adapters (Google Gemini / Amazon Bedrock / OpenAI / Ollama), SQLite WAL Audit Store & Run Diff Engine, SARIF 2.1.0 / JUnit / HTML Exporters, FastAPI REST+SSE Backend, Typer+Rich CLI, 6-View React + TypeScript + Tailwind Phoenix Command Center (`Dashboard`, `Fuzzer Suite + Live Judge Sandbox`, `Policy Guardrails`, `Attack Logs`, `CI/CD Integration`, `Settings`), Native Desktop / Electron Launcher (`desktop/`, `nomos desktop`), reusable GitHub Action (`action.yml`), Docker packaging, and the full 25-test `pytest` suite |
| **Nafees Aftab** | **QA Support, Documentation Proofreading & Presentation** — Assisted with manual UI smoke-testing, proofreading README and submission copy, collecting hackathon rulebook requirements, and coordinating live pitch/demo logistics |

---

## 9. License

Nomos is distributed under the **MIT License**. See [`LICENSE`](LICENSE) for full legal text.

- Want to contribute? Read [`CONTRIBUTING.md`](CONTRIBUTING.md).
- Found a bypass or vulnerability? See [`SECURITY.md`](SECURITY.md).

---

## 10. Acknowledgements

Nomos stands on the shoulders of the open-source developer and security community. Full dependency licenses are documented in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md):

- **Backend & CLI:** [FastAPI](https://fastapi.tiangolo.com/), [Uvicorn](https://www.uvicorn.org/), [Pydantic v2](https://docs.pydantic.dev/), [PyYAML](https://pyyaml.org/), [Typer](https://typer.tiangolo.com/), [Rich](https://github.com/Textualize/rich), [HTTPX](https://www.python-httpx.org/), [SQLite](https://www.sqlite.org/), and [pytest](https://pytest.org/).
- **Frontend & Offline Typography:** [React 18](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), [Tailwind CSS](https://tailwindcss.com/), [Lucide Icons](https://lucide.dev/), and [Fontsource](https://fontsource.org/) (`Outfit`, `Plus Jakarta Sans`, `JetBrains Mono`).
- **Security Standards & Optional Providers:** [OWASP Top 10 for LLM Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/), [OASIS SARIF 2.1.0](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html), optional [Amazon Bedrock (`boto3`)](https://aws.amazon.com/bedrock/), and [Ollama](https://ollama.com/).
- **Event Organizers:** AWS Student Builders Group (SBG) NUTECH & IEEE Student Branch NUTECH.
