# Nomos Documentation Index — Master Guide to Every `.md` File

> **Lost in the files? Start right here.**  
> This index lists every single Markdown (`.md`) file in the Nomos repository, where it lives, what it is for, and exactly when you need to open it.

---

## 1. Pitching & Hackathon Demo (Read These Tonight / Tomorrow Morning)

| File | Location | What It Is For |
| :--- | :--- | :--- |
| **Team XOF Complete Handbook** | [`docs/TEAM_XOF_COMPLETE_GUIDE.md`](TEAM_XOF_COMPLETE_GUIDE.md) | **START HERE.** Plain-English head-to-tail guide covering the 30-second pitch, how all 3 firewall walls work, every file in the codebase, the second-by-second 3-minute demo script for Waleed & Nafees, and the top 12 tough judge Q&As. Hand this to your teammate so he knows everything cold. |
| **Simplified Submission Form** | [`docs/submission/submission_form_simplified.md`](submission/submission_form_simplified.md) | **USE THIS FOR THE DEC 15 GOOGLE FORM.** All 10 official submission form answers written in clean, simple, judge-friendly English — ready to copy-paste in 30 seconds. |
| **Technical Submission Form** | [`docs/submission/SUBMISSION_FORM.md`](submission/SUBMISSION_FORM.md) | Original technical version of the 10 Dec 15 submission form answers (kept as a backup if you want deeper technical phrasing). |

---

## 2. Official Hackathon Rules & Project Specs

| File | Location | What It Is For |
| :--- | :--- | :--- |
| **Official Hackday Rule Book** | [`docs/rulebook/AWS_IEEE_HACKDAY_2026_RULEBOOK.md`](rulebook/AWS_IEEE_HACKDAY_2026_RULEBOOK.md) | Complete reference copy of the AWS × IEEE HACKDAY 2026 Rule Book: 100-mark judging rubric (`30 + 20 + 20 + 15 + 15`), mandatory eligibility rules, disqualification checks, and the 11-point final checklist. (Original PDF is right next to it at `docs/rulebook/HACKDAY_Rule_Book.pdf`.) |
| **Product Requirements Doc (PRD)** | [`docs/prd/Nomos_PRD_v1.0.md`](prd/Nomos_PRD_v1.0.md) | The original v1.0 Product Requirements Document that defined Nomos's core vision, 3-layer firewall, 50+10 corpus, 6 UI views, and acceptance benchmarks. |
| **Master Engineering Roadmap** | [`roadmap.md`](../roadmap.md) | The complete Step-0-to-`v1.0.0` engineering blueprint with all database schemas, REST/SSE API contracts, 50+10 corpus design, Phoenix UI color tokens, and sprint milestones (all marked DONE). |
| **README Craft Specification** | [`docs/README_CRAFT_SPEC.md`](README_CRAFT_SPEC.md) | Permanent design rules used to build our GitHub `README.md` (combining `/readme`, `/readme-craftsman`, and the 10-section Rule Book layout). |

---

## 3. Public GitHub Storefront & Open-Source Community Files (20 / 100 Marks)

| File | Location | What It Is For |
| :--- | :--- | :--- |
| **Main GitHub README** | [`README.md`](../README.md) | The public front page of `https://github.com/Waleed-Khalid-dev/Nomos` — Phoenix logo, badges, hero banner, live UI screenshot gallery, 3-line SDK snippet, architecture diagram, setup instructions, benchmarks, Team XOF credits, MIT license, and acknowledgements. |
| **Contributor Guide** | [`CONTRIBUTING.md`](../CONTRIBUTING.md) | Explains how outside open-source developers can install Nomos locally, run tests (`pytest -v`), add custom payloads/rules, and submit pull requests. |
| **Security Policy** | [`SECURITY.md`](../SECURITY.md) | Explains Nomos's zero-secret repository policy, non-`eval` DSL guarantee, and how to responsibly report a firewall bypass or vulnerability. |
| **Third-Party License Notices** | [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md) | Full license attribution table for every Python library, React package, font, and OWASP/SARIF standard used (directly satisfies Rule Book Sections 4.3 & 6.5). |
| **PR & Bug Templates** | [`.github/pull_request_template.md`](../.github/pull_request_template.md) & [`.github/ISSUE_TEMPLATE/bug_report.md`](../.github/ISSUE_TEMPLATE/bug_report.md) | Standardized GitHub pull request checklist and bug report form for open-source polish. |

---

## 4. Desktop App Guide

| File | Location | What It Is For |
| :--- | :--- | :--- |
| **Desktop App README** | [`desktop/README.md`](../desktop/README.md) | Explains how to launch Nomos as a native desktop app (`Launch-Nomos-Desktop.bat` or `nomos desktop`) and how to optionally install the full Electron binary (`cd desktop && npm install`). |

---

## Quick Launch Reminder (No Reading Needed)
- **Desktop App + Web App together:** Double-click `Launch-Nomos-Desktop.bat` in the root folder (opens standalone window AND serves `http://127.0.0.1:8000`).
- **Web Browser only:** Run `.\.venv\Scripts\nomos.exe serve --port 8000` -> open `http://127.0.0.1:8000`.
- **Terminal Red-Team Scan:** Run `.\.venv\Scripts\nomos.exe fuzz --target demo-support-agent --offline`.
