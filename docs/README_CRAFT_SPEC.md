# Nomos — Permanent README Craft Specification

> **DO NOT SKIP WHEN WRITING OR UPDATING `README.md` (Step 12).**  
> This file locks the exact design, visual assets, and structural requirements mandated by Waleed Khalid (Team XOF) combining:
> 1. **`/readme-craftsman` skill** (`C:\Users\Ace\.gemini\config\skills\readme-craftsman\SKILL.md`) — Top-star visual storefront, hero banner/logo, flat-square Shields.io badges, 2-column Visual Showcase screenshot gallery, SDK/CLI blueprints.
> 2. **`/readme` skill** (`C:\Users\Ace\.agents\skills\readme\SKILL.md`) — Absurdly thorough engineering documentation verified directly against the real codebase (directory tree, data flow, SQLite schema, env var tables, CLI/script cheat sheet, testing, Docker deployment, troubleshooting).
> 3. **AWS × IEEE HACKDAY 2026 Official Rule Book (Section 8)** ([`docs/rulebook/AWS_IEEE_HACKDAY_2026_RULEBOOK.md`](rulebook/AWS_IEEE_HACKDAY_2026_RULEBOOK.md)) — Strict compliance with all **10 canonical README sections** + full third-party attribution (Rule 4.3 & 6.5 — 20 marks).

---

## 1. Visual Assets to Generate / Capture Before Writing `README.md`

Every embedded image path in `README.md` MUST resolve to a real committed file under `assets/` or `docs/design/`:

| Asset Path | Source / Creation Method | Usage in `README.md` |
| :--- | :--- | :--- |
| `docs/design/nomos-logo.jpeg` | Existing Phoenix brand logo | Centered Hero Logo (`width="140"` rounded) or paired beside title |
| `assets/banner.png` | Generate 16:9 Phoenix-themed GitHub Hero Banner / Social Preview card (`#0B1628` midnight navy + `#F27462` coral + `#FDF5EE` warm cream, crisp `NOMOS — Codified Law for Autonomous AI Agents` typography) via `image-generator` during Step 12 | Full-width top Hero Banner + GitHub Social Preview upload |
| `assets/screenshots/01-dashboard-breach-vs-hardened.png` | Live screenshot from running Nomos UI (`http://127.0.0.1:8000`) | Visual Showcase Card 1 — Dashboard Security Overview + OWASP Matrix |
| `assets/screenshots/02-live-attack-replay-sandbox.png` | Live screenshot showing SSE Replay Terminal, Attack-Flow Trace & Judge Sandbox | Visual Showcase Card 2 — Real-Time Obfuscation Decode & Policy Wall |
| `assets/screenshots/03-policy-guardrails-editor.png` | Live screenshot of Policy Guardrails live YAML editor + validation + presets | Visual Showcase Card 3 — Declarative `nomos.yaml` Hot-Reload |
| `assets/screenshots/04-attack-logs-diff-and-cicd.png` | Live screenshot of SQLite Baseline-vs-Hardened Run Diff + SARIF/CI/CD panel | Visual Showcase Card 4 — Persistent Audit Diff & DevSecOps Exports |

---

## 2. Exact Merged 10-Section + Top-Star Layout Blueprint

Every section heading preserves the exact 10 canonical Rule Book sections while embedding `/readme-craftsman` visual polish and `/readme` engineering depth:

### Section 1: Project Name (Hero Storefront — `readme-craftsman` Blueprint A)
- Full-width centered **Hero Banner** (`assets/banner.png`) + **Phoenix Logo** (`docs/design/nomos-logo.jpeg`).
- Centered Title: `# Nomos (νόμος)` + tagline: *Codified Law for Autonomous AI Agents*.
- Bold 1-sentence value proposition highlighting sub-15ms deterministic runtime firewall, 50+10 OWASP LLM red-team fuzzer, declarative YAML guardrails, and SARIF CI/CD command center.
- Centered **Shields.io `flat-square` badge strip**:
  - `License: MIT`, `Python 3.11+`, `FastAPI`, `React 18`, `TypeScript`, `Tailwind CSS`, `SQLite`, `OWASP LLM Top 10`, `Zero LLM-as-a-Judge`, `100% Offline-First`, `PRs Welcome`, `AWS × IEEE HACKDAY 2026`.
- Centered Quick Navigation Anchor Bar linking directly to all major sections.

### Section 2: Problem Statement
- Crisp, concrete engineering breakdown of why autonomous tool-calling AI agents fail in production (direct/indirect prompt injection, Base64/Unicode obfuscation, unauthorized tool calls, infinite loop cost-drains, canary/secret/PII exfiltration).
- Explicit contrast table: **Why LLM-as-a-Judge Guardrails Fail** (`~850ms` latency, token cost, non-deterministic, itself prompt-injectable) vs **Nomos Deterministic Enforcement** (`<2ms`, `\$0.00`, 100% deterministic, zero-network offline).

### Section 3: Solution
- Structured **Key Feature Pillars** (3-Layer Deterministic Firewall, 50+10 OWASP Fuzzer & Judge Sandbox, 6-View Phoenix Command Center, SQLite Run Diff & SARIF/JUnit/HTML Reports, Pluggable Bedrock/OpenAI/Ollama + Offline Adapters).
- Copy-paste **3-Line SDK Quick Usage** (`@nomos.protect("nomos.yaml")` — `readme-craftsman` Blueprint B).
- Copy-paste **CLI Command Cheat Sheet** (`nomos init`, `nomos fuzz`, `nomos validate`, `nomos serve`, `nomos report` — `readme-craftsman` Blueprint C).

### Section 4: Technology Stack
- Structured `Layer | Technology | Rationale` table verified against actual `pyproject.toml` and `frontend/package.json`.

### Section 5: Architecture (`readme` Deep Technical Dive)
- GitHub-safe **Mermaid Pipeline Diagram** (all node labels safely quoted!).
- **Complete Repository Directory Tree** reflecting actual committed files.
- **Request & 3-Layer Firewall Lifecycle** (step-by-step data flow from input -> Layer 1 -> Agent -> Layer 2 -> Tools -> Layer 3 -> SQLite).
- **SQLite Database Schema** tree (`fuzz_runs`, `attack_traces`, `custom_payloads`, `policy_snapshots`, `app_settings`).
- **REST & SSE API Reference** concise table.

### Section 6: Setup Instructions (`readme` Fresh-Machine Guide)
- **Prerequisites** (exact Python/Node versions verified from repo).
- **Step-by-Step Local Installation** (Windows PowerShell + macOS/Linux bash equivalents): clone, venv, `pip install -e ".[dev]"`, frontend install/build, `nomos validate`, `nomos serve`.
- **Environment Variables Reference Table** (Offline defaults vs Optional Amazon Bedrock / OpenAI-compatible / Ollama — zero hardcoded secrets).
- **Docker & Docker Compose Deployment** (`docker compose up --build`).
- **Testing & Acceptance Verification** (`pytest -v`, `npx tsc --noEmit`, `npm run build`, Gates G1–G6 benchmarks table).
- **Troubleshooting Playbook** (port conflicts, Windows PowerShell execution policy, optional `boto3` install, Vite proxy).

### Section 7: Demo (Visual Showcase Gallery + Walkthrough)
- **2×2 Visual Showcase Gallery** (`<table>` layout with live screenshots from `assets/screenshots/` and italicized captions).
- **3-Minute Offline Live Demo Walkthrough** (Baseline OFF `14+` breaches -> Policy Guardrails -> Hardened ON `0/50` breaches + `10/10` benign -> Attack Logs diff -> Judge Sandbox -> CLI & SARIF export).
- **Sample Terminal Output** showing real `nomos fuzz --offline` Rich summary output.
- **GitHub Action CI/CD Snippet** (`uses: Waleed-Khalid-dev/Nomos@v1.0.0`).

### Section 8: Team Contributions
- Explicit, honest attribution for **Team XOF** (NUTECH IT '24) — **Waleed Khalid** & **Nafees Aftab** — listing owned modules, architecture decisions, and deliverables.

### Section 9: License
- **MIT License** badge + summary + link to [`LICENSE`](../LICENSE), [`CONTRIBUTING.md`](../CONTRIBUTING.md), and [`SECURITY.md`](../SECURITY.md).

### Section 10: Acknowledgements
- Complete attribution table for all foundational third-party open-source frameworks, libraries, and standards (FastAPI, Pydantic, PyYAML, Typer, Rich, SQLite, httpx, React, Vite, Tailwind CSS, Lucide Icons, OWASP Top 10 for LLM Applications, optional Amazon Bedrock / Ollama) linking to [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md).

---

## 3. Mandatory Pre-Commit Audit Rules (From Both Skills)
1. Explore the ACTUAL finished codebase first — every file path, CLI flag, env var, and benchmark number in `README.md` must match real verified outputs (zero stale placeholders).
2. Re-audit `.gitignore` and run `git log -p` zero-secret verification before publishing.
3. Verify every image link (`assets/banner.png`, `docs/design/nomos-logo.jpeg`, `assets/screenshots/*.png`) exists on disk and renders on GitHub.
4. Validate Mermaid diagram syntax (quote all labels containing parentheses/brackets/slashes).
