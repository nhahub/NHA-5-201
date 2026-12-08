# DEPI Submission — Matching Checklist

**Project:** Smart Clinic AI Assistant (n8n Telegram clinic booking bot)
**Team:** NHA-5-201 — Team Leader Ahmed Khaled Abdelfattah
**Track:** AI & Data Science, DEPI Round 5
**Repo:** github.com/nhahub/NHA-5-201
**Review date:** 7 Dec 2026
**Requirements source:** R5 Project Documentation, R5 Project Documentation Last Updates,
R5 Projects Instructions (Final, For Trainees), Infographic Template Guide.

Status key: ✅ done · ⚠️ done with caveat · ❌ still missing

## 1. Project Planning & Management (due 16 Oct 2026)

| Required item | File | Status |
|---|---|---|
| Project Proposal | Already in repo (`Smart Clinic AI Assistant — Project Proposal.pdf`); corrections in `corrections-addendum.pdf` | ⚠️ done with caveat — Proposal text still contains the errors listed in the addendum (phone "not implemented", KPI targets unset, 3-hour policy unconfirmed); the addendum gives paste-ready replacements but the Proposal PDF itself was not re-issued |
| Project Plan (Gantt, milestones, resources) | `project-plan.pdf` (8 pp., Gantt chart embedded) | ✅ done |
| Task Assignment & Roles | `task-assignment-and-roles.pdf` (4 pp., RACI matrix; Weeks 5–6 Info Form canonical) | ✅ done |
| Risk Assessment & Mitigation | In Proposal (risk table) + `project-plan.pdf` §6 (same risks + materialised risks) | ⚠️ done with caveat — no standalone risk file; content is covered in the two documents above |
| KPIs | In Proposal (no numeric targets) | ⚠️ done with caveat — numeric targets deliberately NOT invented; addendum states targets to be set from baseline live-test data |

## 2. Lecturer Review / Literature Review (due 16 Oct 2026)

| Required item | File | Status |
|---|---|---|
| Lecturer Review (feedback, improvements, grading criteria) | `lecturer-review.pdf` (9 pp.; grading breakdown labelled PROPOSED — to be confirmed by lecturer; improvements applied listed with evidence) | ✅ done |
| Lecturer feedback content | `lecturer-review.pdf` §5 | ⚠️ done with caveat — section is explicitly marked PENDING; no lecturer feedback has been received yet, none invented |
| Literature Review (related-work review as a separate item in the Last Updates deadlines table) | `../literature-review/literature-review.pdf` (15 pp., 14 sections, 12 numbered references; method, reminders evidence, Arabic/dialect/digits, safety & privacy, comparison table of Vezeeta / Doctolib / Tabbaba / n8n builds, gap analysis) | ✅ done — verified 7 Dec 2026: PDF renders cleanly, TOC page numbers match the actual section pages, no token or API-key patterns in the text; commercial systems are described from public pages and labelled as vendor claims, not evidence |

## 3. Requirements Gathering (due 16 Oct 2026)

| Required item | File | Status |
|---|---|---|
| Stakeholder Analysis, User Stories & Use Cases, Functional & Non-functional Requirements | `requirements-gathering.pdf` (13 pp.; FR1–FR13 from SAD + FR14–FR20 December additions; 11 user stories; UC1–UC10; traceability matrix) | ✅ done |

## 4. System Analysis & Design (due 6 Nov 2026)

| Required item | File | Status |
|---|---|---|
| SAD document | Already in repo (`Smart Clinic AI Assistant — System Analysis and Design.pdf`, 20 pp.) | ⚠️ done with caveat — the SAD is the most complete existing doc but contains content errors (state in n8n static data, physical schema mismatch, phone "planned", no follow-up); all are corrected by paste-ready passages in `corrections-addendum.pdf` (7 corrections) |
| Use Case / Sequence / DFD / Activity / State / Class diagrams, ERD, wireframes, architecture, deployment & component diagrams | In the SAD | ✅ done (existing) |

## 5. Implementation — Source Code & Execution (due 30 Nov 2026)

| Required item | File | Status |
|---|---|---|
| Source code (workflow JSON, token-free) | `../smart-clinic-booking-workflow.json` (current presented workflow; 102 nodes, Switch1 32 rules, booking limit included, no feedback; token replaced by `YOUR_TELEGRAM_BOT_TOKEN` in 12 places) + `../workflows-README.md` | ✅ done — file exists locally; it still has to be placed in a `workflows/` folder on GitHub (upload step, not done by this task) |
| README (install, requirements, config, execution) | `README.md` (updated 8 Dec 2026: real bot @DrClinicDemo_bot, phone collection, follow-up, booking limit; feedback is a parked trial build, not in the presented workflow; honest module status, token-free install steps) | ✅ done |
| Version control / branching | Repo exists (nhahub/NHA-5-201, main branch) | ⚠️ done with caveat — single-branch history; no feature-branch strategy documented |
| Deployed / executable link | Bot @DrClinicDemo_bot (works while the n8n workflow is active) | ⚠️ done with caveat — demo bot, not a production deployment; n8n instance is the team's own |

## 6. Testing & Quality Assurance

| Required item | File | Status |
|---|---|---|
| Test cases & test plan (T1–T16) | SAD §9.2 (plan) + `testing-and-qa-report.pdf` (14 pp.; honest status per test: 5 passed live, 1 code-review, 1 partial, 2 simulated, 4 not tested, 1 not verified, 2 not applicable — daily report not in main workflow; feedback is a parked trial build, not in the presented workflow) | ✅ done |
| Bug reports | `testing-and-qa-report.pdf` §5 (B1–B10 in GitHub-Issue format) | ⚠️ done with caveat — written as issue-format reports inside the PDF; not yet filed as live GitHub Issues on the repo |
| Automated testing | `tests/run-tests.js` + `tests/test-data.json` + `tests/README.md` (run 7 Dec 2026: **44 passed, 0 failed**; static checks + exact JS6/JS3/JS9/eligibility code run in Node; live Telegram / Gemini / reminder checks stay manual, as in the QA report) + `tests/simulate-feedback.js` (run 7 Dec 2026: **79 passed, 0 failed**; trial feedback build: due-filter, callback parsing, sentiment mapping, state check, clean-copy checks) | ✅ done |

## 7. Final Presentation & Reports (due 4 Dec 2026)

| Required item | File | Status |
|---|---|---|
| User Manual | `user-manual.pdf` (9 pp.; patient guide, FAQ, troubleshooting; 4 items flagged to-confirm with the clinic) | ✅ done |
| Technical Documentation | `technical-documentation.pdf` (22 pp.; architecture, workflow inventory, actual sheet columns, APIs, security, deployment, version history) | ✅ done |
| Project Presentation | `presentation.pptx` (14 slides, 16:9, infographic embedded on slide 12) | ✅ done |
| Project Infographic | `../infographic/infographic.png` (already built; 2560×1440, one slide, DEPI header, track AI & Data Science) | ✅ done — file exists locally; needs uploading to the repo |
| Video demonstration | — | ❌ still missing — optional per the R5 docs; no demo video was recorded |

## 8. Other required items

| Required item | File | Status |
|---|---|---|
| Project Info Forms (weekly deliverables) | Already in repo (v2, Weeks 3–4, Weeks 5–6) + `Smart Clinic AI Assistant — Project Info Form (Final).pdf` (3 pp., 7 Dec 2026) | ✅ done — final form added as an addition, the old three stay as-is; it covers the real 8-week build period (~mid-Oct 2026 – 7 Dec 2026, program week 21) with dated milestones, honest statuses (daily report still not in main workflow; reminders in workflow, live test pending; limit/feedback simulated only; follow-up rule tentative) |
| Corrections to existing Proposal/SAD errors | `corrections-addendum.pdf` (6 pp.; 7 numbered corrections with original + replacement passages) | ✅ done |

## Security verification (run 7 Dec 2026)

- Grepped every file in `depi-submission/` (including `tests/simulate-feedback.js`) and `../workflows-README.md` for Telegram bot-token pattern (`digits:35-char secret`) and Google API-key pattern (`AIza…`): **0 matches** in all files, re-verified 8 Dec 2026 after the rename to the presented workflow. The Literature Review PDF (`../literature-review/literature-review.pdf`) was scanned the same way on 7 Dec 2026: **0 matches**.
- Only the placeholder `YOUR_TELEGRAM_BOT_TOKEN` appears (README install instructions; corrections addendum).
- Note: the strings `1240497834` (the team leader's own Telegram chat id) and `01065634112` (the test phone number) appear in the lecturer-review and testing-report PDFs as live-test evidence. They are the user's own test identifiers, not credentials. No credential values are present.

## Summary

- **Done (new this round):** Project Plan, Task Assignment & Roles, Requirements Gathering,
  Lecturer Review, Testing & QA Report, User Manual, Technical Documentation, Presentation,
  Updated README, Corrections Addendum, Literature Review, Final Project Info Form — 12 files.
- **Done (previously built):** token-free workflow JSON (102 nodes, booking limit included, no feedback), infographic PNG.
- **Done with caveat:** Proposal & SAD (errors corrected only via the addendum, not re-issued);
  Risk Assessment (inside Proposal + Plan, no standalone file); KPIs (no numeric targets, by design);
  grading-criteria percentages (proposed, to be confirmed); bug reports (in PDF, not filed as GitHub Issues);
  branching strategy (single branch); deployment (demo bot only).
- **Still missing:** (1) demo video — optional per R5 docs, not recorded;
  (2) GitHub upload itself — all files are built locally under `depi-submission/` (plus
  `../literature-review/literature-review.pdf`, `../infographic/infographic.png` and the clean
  workflow JSON) and must be uploaded to nhahub/NHA-5-201 (workflows/ folder for the JSON,
  root/docs for the rest).
  Automated test scripts are now done (`tests/`, 44 passed, 0 failed, 7 Dec 2026).
- **Deadlines:** all dated R5 deadlines (16 Oct, 6 Nov, 30 Nov, 4 Dec 2026) had already passed at the
  7 Dec 2026 review; discussion is week 21.
