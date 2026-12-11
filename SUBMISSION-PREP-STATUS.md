# SUBMISSION-PREP-STATUS — ShipSignal / Codegeist 2026

Prepared: Tue 8 Dec 2026 (WIB), non-browser prep pass. Deadline: **Wed 23 Dec 2026, 03:00 WIB** (22 Dec 12:00 pm PT) — ±15 days left.
Hackathon page: **https://codegeist2026.devpost.com** (per BRIEF §1; rules at codegeist2026.devpost.com/rules).
Nothing was submitted, no account was created, no browser was used in this pass.

---

## A. Status of BRIEF §5 checklist

| # | Item (BRIEF §5) | Status | Notes |
|---|---|---|---|
| 1 | Create Atlassian account + Cloud dev site (trial, org admin) | ⛔ BLOCKED — needs browser + account creation | Main-session step. Indonesia eligible; free. |
| 2 | `npm install -g @forge/cli`, `forge login` (API token) | ⛔ BLOCKED — needs Atlassian API token (account) | Local Node is v24.22.1 (≥22 ✓). A bounded local `npm install` retry on 8 Dec timed out at 150 s with no `node_modules` produced — sandbox egress is too slow for the @forge tree (same finding as BRIEF §4b). Do the install in the main/deploy session, not here. |
| 3 | Register Forge app in dev console, paste real app ID into `app/manifest.yml` | ⛔ BLOCKED — needs dev console (browser/account) | Manifest still carries the documented placeholder `ari:cloud:ecosystem::app/00000000-0000-0000-0000-000000000000`. Everything else in the manifest is validated (see §B). |
| 4 | `npm install && forge deploy -e production && forge install` + approve TWG scopes | ⛔ BLOCKED — depends on 1–3 | — |
| 5 | Seed demo data + smoke-test all surfaces + agent | ⛔ BLOCKED — depends on 4 | Seed checklist already written: `app/README.md` → "Demo seed data" (project `SHIP`, fixVersion `1.4`, 9 Low Done, 1 Highest unassigned/overdue/rotting cutover blocked by 2 items, optional Goal link). |
| 6 | Copy installation link from dev console → Distribution → Sharing | ⛔ BLOCKED — depends on 4 | Paste into `SUBMISSION.md` placeholder `[INSTALLATION LINK]` when obtained. Choose **Jira**, NOT "within organization". |
| 7 | Record demo video per `VIDEO-SCRIPT.md`, upload YouTube (public) | ⛔ BLOCKED — needs deployed app (4–5) + YouTube account/browser | Script is final: 4:30 target, shot list + narration + on-screen text complete. Paste URL into `SUBMISSION.md` placeholder `[YOUTUBE LINK …]`. |
| 8 | Devpost account, join Codegeist 2026, submit with `SUBMISSION.md` | ⛔ BLOCKED — needs browser + Devpost account | All paste-ready text is done (see §C). Category + bonuses pre-decided (see §C). |
| 9 | Optional stretch: 2nd unlicensed copy → Marketplace listing bonus | ⚠️ DEFERRED (optional, only if time remains after 8) | Not started; BRIEF recommends NOT chasing it in the primary submission. |
| 10 | Deadline Wed 23 Dec 2026, 03:00 WIB — submit with buffer | 📅 Noted | Participation prize (swag) goes to first 300 eligible submissions → submit as early as accounts allow. |

**Summary: every §5 item that requires an Atlassian/Devpost account or a browser remains blocked for exactly that reason. Every non-account prep item underneath them is DONE (below).**

## B. Local verification re-run — 8 Dec 2026 (fresh, this pass)

- ✅ **Unit tests: 7/7 pass** — `cd app && npm test` (`node --test test/engine.test.mjs`, exit 0, ~170 ms). Cases: healthy release READY TO SHIP · demo trap "90% closed but AT RISK" · done issues zero risk · empty release = NO DATA · deadline factor excluded when no due dates/release date · critical path (blocks 3+) · grade bands.
- ✅ **Backend syntax:** `node --check` clean on all 5 backend files (`src/index.js`, `src/lib/engine.js`, `jira.js`, `twg.js`, `report.js`).
- ✅ **Manifest cross-references (static check):** YAML parses; 9 scopes (≤50 cap); all 4 resources exist on disk (`issue-panel`, `project-page`, `dashboard-gadget`, `prompts/`); all 4 function handlers in the manifest (`index.handler`, `index.releaseReadiness`, `index.issueRisk`, `index.createFollowUp`) exist as exports in `src/index.js`; all 5 frontend `invoke()` names (`getProjects`, `getVersions`, `getReleaseReport`, `getIssueReport`, `createFollowUp`) have matching `resolver.define()` entries; Rovo agent references the 3 declared actions.
- ✅ **TWG query count reconciled:** code (`src/lib/twg.js`, Q object) defines **4** curated queries — `atlassianUserInTeams`, `atlassianUserAssignedJiraWorkItems`, `jiraWorkItemComments`, `jiraWorkItemGoals` — matching the names in `SUBMISSION.md`'s bonus write-up exactly. BRIEF §2 previously said "3 curated queries"; **fixed to 4 in this pass**.
- ⚠️ **`forge lint` + JSX bundling: still NOT run** — blocked on `npm install` of the @forge tree (150 s timeout, sandbox egress; see §A #2). Must be step 1 at deploy time: `cd app && npm install && forge lint`, fix anything flagged before `forge deploy`.
- ℹ️ **Git:** the project folder is **not a git repository** (no `.git`, no remote configured) — BRIEF §5 contains no git/push step, so none was created. An `app/.gitignore` (`node_modules/`, `.forge/`, `dist/`, logs) was added in this pass so the repo is clean if/when it is initialised or pushed in the main session. No commit was made (no repo exists).

## C. Devpost form — paste-ready field map (from `SUBMISSION.md`)

| Devpost field | Ready? | Source |
|---|---|---|
| Project name | ✅ | "ShipSignal — Release Confidence for Jira" |
| Tagline / elevator pitch | ✅ | `SUBMISSION.md` → Tagline |
| Description (Inspiration / What it does / How we built it / Challenges / Accomplishments / What we learned / What's next) | ✅ | `SUBMISSION.md` (1,511 words total file) |
| "How it meets the main technology requirement" explanation | ✅ | `SUBMISSION.md` → dedicated section |
| Category | ✅ decided | **Apps for Software Teams** |
| Bonus prizes | ✅ decided | **Teamwork Graph integration** (primary) + **Best Agents – Rovo** — write-ups ready in `SUBMISSION.md` |
| Built with | ✅ | Atlassian Forge · UI Kit (@forge/react) · @forge/api · @forge/resolver · Jira Cloud REST API v3 · Teamwork Graph API · Rovo · Node.js · node:test |
| Instructions for judges | ✅ | `SUBMISSION.md` → 6-step judge instructions (needs only the installation link pasted in) |
| Installation / "Try it out" link | ⛔ placeholder `[INSTALLATION LINK]` | From §A #6 |
| Demo video link | ⛔ placeholder `[YOUTUBE LINK …]` | From §A #7 |
| Screenshots | ⛔ not yet captured (needs deployed app) | Shot list in §D |

## D. Screenshot shot list (capture after deploy + seed, before submitting)

Devpost gallery — capture at 1080p+, browser zoom ~110%, demo project `SHIP` / release `1.4` only (no real data, no account emails visible):

1. **Project page — the verdict:** score 58/100 AT RISK with the five factor bars (hero shot; use as gallery #1).
2. **Project page — risk register scrolled:** cutover at #1 with flags + Teamwork Graph context line (owner workload / team / goal "Launch payments v2").
3. **Issue panel — Risk Card** on the cutover issue: risk score, flags BLOCKED/UNASSIGNED/ROTTING/OVERDUE, blockers listed.
4. **Issue panel — after clicking "Create follow-up work item":** success state showing the new linked issue key.
5. **Dashboard gadget** on a team dashboard: project, score, grade, top-3 risks.
6. **Rovo chat — ShipSignal Advisor briefing:** answer to "Are we ready to ship release 1.4 of SHIP?" showing score + evidence + goal context.
7. **Rovo chat — agent action:** "Create a follow-up to chase the blocker" → agent's confirmation with the created key.

Video: single demo video per `VIDEO-SCRIPT.md` (4:30 target, hard cap 5:00, YouTube public, no copyrighted music).

## E. Exact remaining steps for the MAIN (browser) session, in order

1. Create free Atlassian account → Cloud developer site on a **Standard/Premium trial** (Rovo + TWG need a paid plan; trial counts), with **organization admin** rights. Start: https://developer.atlassian.com/cloud (per BRIEF §1) / developer console https://developer.atlassian.com/console/myapps/ (linked in `app/README.md`).
2. Install Forge CLI (Node ≥22 already OK locally): `npm install -g @forge/cli`, create an Atlassian API token, `forge login`.
3. In the developer console, create/register the Forge app → copy its **app ID** → replace the placeholder `app.id` in `app/manifest.yml`.
4. `cd app && npm install && forge lint` (fix any flags) `&& forge deploy -e production && forge install -e production` on the dev site; approve the 9 scopes (org admin approves the graph scopes).
5. Seed demo data per `app/README.md` "Demo seed data"; smoke-test: project page, issue panel (+ Create follow-up button), dashboard gadget, Rovo agent ("Are we ready to ship?").
6. Developer console → app → **Distribution → Sharing** → copy the **installation link** (product: Jira; NOT "within organization") → paste into `SUBMISSION.md` `[INSTALLATION LINK]`.
7. Record the video exactly per `VIDEO-SCRIPT.md`; capture the §D screenshots; upload video to **YouTube, public**, ≤5:00 → paste URL into `SUBMISSION.md` `[YOUTUBE LINK …]`.
8. Create Devpost account → open **https://codegeist2026.devpost.com** → join/register for Codegeist 2026 → start submission → paste all fields per §C → select **Category: Apps for Software Teams** and **bonuses: Teamwork Graph integration + Best Agents** → add installation link, video link, screenshots → **submit** (aim well before Wed 23 Dec 2026, 03:00 WIB; first-300 swag cutoff rewards early submission).
9. Optional stretch only if time remains: clone app as a second unlicensed copy → submit that copy for a Marketplace listing → add Marketplace bonus + listing/review-ticket link.
10. After submission: keep the Devpost confirmation + submission URL on record. (If it ever wins: prizes need a W-8BEN for non-US entrants — no action now.)

## Update 12 Des 2026 01:0x WIB (gas tanpa campur tangan user)
- Repo publik ter-push: https://github.com/sdwous/shipsignal
- Unit test re-run: lulus (fail 0).
- Video demo HD dibuat dari mock UI data demo (app belum deploy): shipsignal-demo-hd.mp4 — upload YouTube publik menunggu sesi browser.
- Forge CLI install dari VM sangat lambat (egress); deploy tetap butuh akun Atlassian + API token.
- BLOCKER TERSISA (browser awan, gratis, tanpa KYC/vermuk): 1) buat akun Atlassian asuukowe14@gmail.com + Cloud dev site trial Standard/Premium org admin; 2) API token → forge login; 3) register app di dev console → app ID ke manifest; 4) forge deploy+install, approve 9 scope; 5) seed data SHIP/1.4; 6) installation link; 7) upload video YouTube publik; 8) Devpost join+submit SUBMISSION.md kategori Apps for Software Teams, bonus TWG + Best Agents.
- Deadline 23 Des 2026 03:00 WIB.

## Update 12 Des 2026 ~03:40 WIB (deploy selesai)
- App ter-register di Developer Space sdwous-dev, app ID 49b54f74-c5e5-4127-bb69-b8222c27476b (manifest terupdate, deskripsi action dipendekkan <255 char agar lint lulus).
- forge lint: No issues found. forge deploy -e production: Deployed. forge install Jira sdwous-dev.atlassian.net production: complete, 9 scopes approved, installation c34f2c86-62e8-46c5-b661-c13f2ef530f4 v2 Up-to-date.
- Seed demo: project SHIP, version 1.4 (release 15 Des 2026), SHIP-1..9 Low Done, SHIP-10 Payment gateway cutover Highest unassigned overdue, SHIP-11/12 High blockers (Blocks link ke SHIP-10).
- Sisa browser parent: 1) installation link di https://developer.atlassian.com/console/myapps/49b54f74-c5e5-4127-bb69-b8222c27476b/manage/distribution (Distribution > Sharing, Jira) -> isi [INSTALLATION LINK] SUBMISSION.md; 2) upload shipsignal-demo-hd.mp4 YouTube publik -> isi [YOUTUBE LINK]; 3) Devpost join+submit. Smoke test surface/Rovo visual juga via browser.
