# AWS × IEEE HACKDAY 2026 — Official Rule Book & Judging Criteria (Reference Copy)

> **Event:** AWS × IEEE HACKDAY 2026  
> **Event Day:** 15th December 2026 (NUTECH, 10:00 AM)  
> **Organizers:** AWS SBG NUTECH in collaboration with IEEE Student Branch NUTECH  
> **Document Version:** Version 1.0 | Participants' Copy  
> **Core Motto:** *Build Something Meaningful. Open It to Everyone. — Build. Open. Share.*

---

## Rules at a Glance
Build something original. Publish it in a public GitHub repository under a recognized open-source license (MIT, Apache 2.0, BSD, or GPL). Show a working prototype. Never expose secrets or credentials. Describe your own contribution honestly.

---

## 1. About the Hackathon
- Hands-on project-building competition bringing together students, developers, and technology enthusiasts to build innovative software solutions, explore open-source development, and demonstrate technical skills through practical projects.
- **Core Principle:** Build something useful, make it open source, and demonstrate its value.

## 2. The Challenge — Three Core Requirements
1. **Build something original:** Team must contribute meaningful development work rather than simply copying an existing project.
2. **Make it open source:** Publish the project in a public GitHub repository under a recognized open-source license (e.g., MIT License or Apache License 2.0).
3. **Demonstrate its value:** Present a working implementation and explain the problem it solves, how it works, and what makes it useful.
- *Rulebook Note:* Projects do not need to be production-ready. A functional, well-executed prototype with a clear purpose is preferable to an ambitious project that cannot be demonstrated.

## 3. Suggested Project Tracks (Themes — All Evaluated on Same Rubric)
- **Track 1: AI & Intelligent Applications** — AI-powered assistants, document processing, AI-assisted productivity/automation, ML analysis, tools making AI more accessible, useful, or efficient.
- **Track 2: Developer Tools & Open-Source Infrastructure** *(Nomos Primary Fit)* — Developer productivity & workflow automation, **testing, debugging, monitoring, and deployment utilities**, tools for GitHub repos/issues/PRs/docs, OSS management, tools simplifying cloud infrastructure & dev workflows.
- **Track 3: Education & Accessibility**
- **Track 4: Community & Social Impact**
- **Track 5: Productivity & Business Solutions**
- **Open Innovation:** Teams are not restricted to suggested tracks as long as mandatory requirements are met.

---

## 4. Mandatory Project Requirements (Eligibility Gates)
Failure to meet any requirement below can mark a submission **ineligible before scoring**:
1. **4.1 Original Work:** Meaningful team development work; legitimate open-source libraries, frameworks, APIs, and SDKs are allowed, but copying a tutorial, renaming a repo, or cosmetic edits do not qualify. Clearly identify original contributions.
2. **4.2 Public GitHub Repository:** Publicly accessible to judges without special permissions, with sufficient information to understand and evaluate.
3. **4.3 Open-Source License (Mandatory):** Must include a recognized OSS license (`MIT`, `Apache 2.0`, `BSD`, or `GPL`) and respect third-party dependency licenses.
4. **4.4 Meaningful Functionality:** Working core feature or functional prototype demonstrable to judges.
5. **4.5 Documentation:** Clear `README.md` explaining the project, problem, main features, setup/test steps, and acknowledgements of major third-party libraries, frameworks, models, datasets, and resources.
6. **4.6 Responsible Development:**
   - Respect applicable licenses and attribution requirements.
   - **Zero exposed passwords, API keys, private tokens, AWS access keys, credentials, or sensitive info.**
   - Accurately represent team work and each member's contributions.

---

## 5. Building with AWS & Kiro (Optional)
- **AWS Services:** Encouraged where they fit (compute, storage, DB, AI/ML — e.g., Amazon Bedrock). Optional; does not affect eligibility.
- **Kiro (AWS AI-assisted dev tool):** Optional; not using Kiro is never grounds for disqualification. Teams using AWS or Kiro should briefly explain how they contributed in their submission.
- **Security Reminder:** Never commit AWS access keys or secrets to a public repo; use env vars / secrets manager and `.gitignore`.

---

## 6. Official Judging Criteria (100 Marks Total)

| Criterion | Marks | What Judges Evaluate | Key Rulebook Notes |
| :--- | :---: | :--- | :--- |
| **6.1 Technical Implementation** | **30** | Works as intended, code quality & maintainability, appropriate tech stack, technical depth & complexity relative to problem, effectiveness for use case | *"A smaller, well-executed solution can score higher than a complex project with incomplete or unreliable functionality."* |
| **6.2 Creativity & Originality** | **20** | Originality of concept/implementation, creative problem-solving, meaningful improvements over existing solutions, thoughtful tech, independent thinking | *"Building on existing open-source tools is allowed, but the team's own contribution must be clear."* |
| **6.3 Social Impact & Problem Relevance** | **15** | Clear problem identification, genuine need, relevance to intended users, practical / educational / community / business value | *"Projects do not need to be nonprofit or charitable to score well. A useful developer tool or business application can demonstrate impact by solving a real problem effectively."* |
| **6.4 User Experience & Demonstration** | **15** | Ease of use & clarity of interface/workflow, understandable core functionality, quality & completeness of demo, clear explanation of decisions & results | *"Visual polish is valuable, but functionality and clarity matter more than appearance alone."* |
| **6.5 Open-Source Quality & Collaboration** | **20** | Quality & organization of public GitHub repo, completeness & clarity of README, appropriate OSS license, quality of original contributions, maintainability, third-party license attribution, **evidence that team members contributed meaningfully** | *"Open-sourcing a project is not simply publishing the code. Teams should make a genuine effort to help others understand, use, and build upon their work."* |
| **TOTAL** | **100** | | |

---

## 7. Submission Form Requirements (10 Mandatory Fields — Submit Dec 15)
1. **Project Name & Description:** Concise explanation of the solution.
2. **Team Details:** Names of team members and their respective contributions.
3. **Public GitHub Repository:** Link to the source code.
4. **Problem Statement:** Problem addressed and intended users.
5. **Solution Overview:** Main features, functionality, and technical approach.
6. **Technology Stack:** Languages, frameworks, libraries, APIs, and important technologies.
7. **Open-Source License:** Identification of the license included in the repository.
8. **Setup Instructions:** Steps required to run or test the project.
9. **Demo:** Working demonstration or organizer-specified format.
10. **Kiro / AWS Usage (if applicable):** Brief explanation of how Kiro or AWS services supported development.

---

## 8. Recommended GitHub README Structure (10 Sections)
1. **Project Name** — Name and short description.
2. **Problem Statement** — What you are solving and why it matters.
3. **Solution** — Approach and features implemented.
4. **Technology Stack** — Languages, frameworks, libraries, major dependencies.
5. **Architecture** — Brief explanation or diagram showing how the system works.
6. **Setup Instructions** — Steps to install, configure, and run.
7. **Demo** — Screenshots, demo video, or example outputs.
8. **Team Contributions** — Team members and their respective contributions.
9. **License** — Project's open-source license.
10. **Acknowledgements** — Major third-party tools, libraries, and resources used.

---

## 9. Originality, Dependencies & Team Contributions

| Permitted Practices (+) | Unacceptable Practices (-) |
| :--- | :--- |
| Using open-source libraries, frameworks, and SDKs | Copying a project with minimal or no meaningful changes |
| Using legitimate APIs and dev tools, including AWS services | Submitting someone else's work as your own |
| Using AI-assisted development tools, including Kiro | Misrepresenting team contributions |
| Building upon existing projects when original work is clearly documented | Ignoring third-party licenses or attribution requirements |
| Combining different technologies to create a new solution | Publishing code containing exposed credentials or sensitive info |

- All team members must contribute meaningfully and be prepared to explain their implementation and identify the work they completed.

---

## 10. Timeline
- **Project Building Period:** December 13th to December 15th, 2026
- **Project Readiness:** Complete, working project ready to demonstrate on event day
- **Project Submission:** Via official form link shared in participants' group on **December 15th**
- **Pre-Judging Review:** Organizers screen submissions — baseline criterion is a working build
- **Event Day Evaluation:** **15th December 2026, NUTECH, 10:00 AM**

---

## 11. Potential Grounds for Disqualification
- No accessible public GitHub repository
- No recognized open-source license
- No meaningful original contribution
- Substantial copying or misrepresentation of another project's work
- Violations of applicable third-party licenses
- Exposed secrets, credentials, or other serious security risks
- Misrepresentation of authorship or team contributions
*(Note: Not using Kiro is NOT grounds for disqualification.)*

---

## 12. Official 11-Point Final Participant Checklist
- [ ] We have built a project with meaningful original contributions.
- [ ] Our project addresses a clear problem or use case.
- [ ] Our source code is available in a public GitHub repository.
- [ ] Our repository contains a recognized open-source license (`LICENSE`).
- [ ] Our `README.md` explains the project and how to run it.
- [ ] We have acknowledged major third-party dependencies.
- [ ] We have checked that our repository contains no exposed secrets or credentials (including AWS keys).
- [ ] Our project has a functional feature or demonstrable prototype.
- [ ] Our team can explain its implementation and contributions.
- [ ] We have prepared our project demonstration.
- [ ] If we used Kiro or AWS services, we can explain how they contributed.

---

## 13. Key FAQs Summary
- **Tracks optional?** Yes, all projects compete on the same 100-mark rubric.
- **AI required?** Optional.
- **AWS required?** Encouraged, optional.
- **Open source required?** Mandatory (public GitHub repo + recognized OSS license).
- **Production-ready required?** No — functional, reliable, well-explained prototype beats broken complexity.
- **Can a team win without Kiro?** Yes — scored purely on overall marks.
