# BRIEF — Codegeist 2026 entry: **ShipSignal**

Prepared: Sat 5 Dec 2026 (WIB). Deadline: **Tue 22 Dec 2026, 12:00 pm Pacific = Wed 23 Dec 2026, 03:00 WIB** (±17 days left).
Status of this package: app fully built + locally tested; **not** deployed, **no** Atlassian/Devpost account created, **not** submitted (account + submit handled separately, per instructions).

---

## 1. Verified official rules (source: codegeist2026.devpost.com + /rules, read 5 Dec 2026)

- **Sponsor / admin:** Atlassian Pty Ltd (Sydney) / Devpost, Inc. (New York).
- **Theme:** "Build with context. Ship with confidence." Build a **Forge** app integrating **≥1** of: Jira, Confluence, Jira Service Management, Bitbucket, **Teamwork Graph**, **Rovo**.
- **Period:** Registration + submission 27 Oct 2026 9:00 am PT → **22 Dec 2026 12:00 pm PT**. Judging 5 Jan – 3 Feb 2027. Winners on/around 15 Feb 2027.
- **Entry:** free, no purchase necessary. Entrant must be age of majority where they reside. **Excluded residencies:** Brazil, Quebec, Russia, Belarus, Crimea, Cuba, Iran, North Korea, Syria, Sudan, Myanmar + OFAC-sanctioned countries. **Indonesia is eligible.** Employees/agents of Sponsor/Administrator and judges are excluded.
- **Needs:** free Atlassian Cloud developer license (developer.atlassian.com/cloud) to access Forge.
- **Project requirements:**
  - Must be **newly created** during the submission period, or an existing project **updated/rebuilt on Forge** after 27 Oct 2026; must include a **Forge manifest + ≥1 Forge module**.
  - Must be **installable by judges via an installation link** ("Start sharing your app"), run consistently, and function as depicted in the video/description.
  - Multiple submissions allowed, each unique/substantially different.
- **Categories (pick 1)** — each pays **1st $15,000 · 2nd $8,000 · 3rd $5,000**:
  1. Apps for Software Teams
  2. Apps for Business Teams
  3. Apps for Specialized Industries
- **Bonus prizes — $1,500 × 6 winners each** (a submission can win **max 1 grand prize + 1 bonus prize** → ceiling $16,500):
  - **Best Agents – Rovo/Assignable agents:** app includes `rovo:agent`, `rovo:agentConnector`, or reusable `rovo:skill`/`rovo:action` modules.
  - **Best app with Atlassian MCP:** app exposes tools via the Atlassian MCP server using the `rovo:mcp` module.
  - **Best apps with Teamwork Graph integration:** app connects data into the graph **and/or consumes data from the Teamwork Graph API**.
  - **Best Marketplace published app:** published to Marketplace **or submitted for listing**; provide listing link or Marketplace review-ticket link.
- **Participation prize:** Atlassian dev swag pack — first 300 eligible submissions (max 4 per submission). → Submit early once accounts exist.
- **Submission requirements (Devpost form):**
  1. **Installation link** + all instructions judges need to get the app working.
  2. **Demo video < 5 minutes**, uploaded to **YouTube, public**; judges are not required to watch beyond 5:00; no third-party trademarks/copyrighted music without permission.
  3. **Text description** explaining features/functionality.
  4. **Explanation** of how the project meets the main technology requirement.
  5. **Category + bonus prize selection** (+ any bonus write-up).
  6. All materials in **English** (or with English translation).
- **Judging:** Stage 1 = pass/fail (fits theme, reasonably applies required APIs). Stage 2 = five **equally weighted (20%)** criteria:
  1. **Technological Implementation** — genuine, working, non-trivial; not a shallow wrapper or single hardcoded demo path. *(Also the first tie-breaker.)*
  2. **Design** — complete, coherent product experience, not just a proof of concept.
  3. **Potential Impact** — credible, specific case for a real problem for a real audience, addressed by what's demonstrated.
  4. **Innovation/Idea** — creative, novel, differs from existing concepts.
  5. **Presentation** — video shows the project working end-to-end; pitch is clear (problem, audience, why it matters).
- **Forge LLMs** are optional; not needed to enter/win; no credits provided (we don't use them — the Rovo agent + deterministic engine carry the app, zero LLM cost).
- **Prize notes:** prizes paid to the Entrant/Representative after winner affidavit + tax forms (W-9 US / **W-8BEN** non-US), within 60 days of completed forms; winners bear their own taxes/fees.

### Practical gotchas (verified from Atlassian docs + a live-tested TWG tutorial, dev.to, Nov 2026)
- Rovo and the Teamwork Graph need a **paid-plan site** (Standard/Premium/Enterprise — a trial includes Rovo). A free dev site alone won't surface the agent/TWG. Judges test via the installation link on their own environment; our app must **degrade gracefully** when TWG/Rovo data is absent (it does — see §3).
- Installing an app with TWG scopes requires an **organization admin** to approve the graph scopes.
- TWG API facts (Preview since 15 Oct 2026): curated GraphQL queries only (raw Cypher refused for apps); call via `api.asUser().requestTeamworkGraph(query, variables, operationName)`; **operation name must match `[company]_[operation]`** (company ≥3 chars, operation ≥4) or the API returns HTTP 200 with a DataFetchingException; connections page at **max 25 rows** (`first`/`after`); errors can arrive with HTTP 200 and rate limits can return empty pages → client must retry with backoff and treat "empty + errors" as "could not read", never as "nothing there"; per-object scopes (`read:graph:issue:jira`, `read:graph:team:atlassian`, …), broad `read:graph:jira` is being retired; Forge caps an app at 50 scopes.
- **Marketplace bonus trap:** an app submitted for Marketplace listing **cannot also be shared via installation link**. Chasing that bonus requires a second, unlicensed copy of the app for the judges' link. → We do **not** chase Marketplace in the primary submission (keeps one clean app + link); it's an optional stretch (§5).

---

## 2. Chosen category & idea

**Category: Apps for Software Teams.**
**App: ShipSignal — Release Confidence for Jira.**

> Before a team ships, ShipSignal reads the release the way a release manager wishes they could: every work item in the fixVersion, its blockers, its owners, its staleness, its deadlines — plus the human context only the Teamwork Graph holds (who owns the blocker, what else is on their plate, which company goal the blocked work feeds). It turns that into one explainable **Release Confidence Score (0–100)**, a ranked risk register, and a Rovo agent that can answer "are we ready to ship?" in chat and **create the follow-up work** to fix what's blocking — without leaving Jira.

### Why this wins (mapped to the judging criteria)
- **Theme fit is literal:** the hackathon's own tagline is "Ship with confidence." ShipSignal *is* the confidence layer for shipping. Stage-1 pass is unambiguous, and every judge immediately gets the problem.
- **Technological Implementation (20%, tie-break #1):** three Jira UI surfaces (issue panel, project page, dashboard gadget) + a Rovo agent with 3 actions (incl. a CREATE action that writes real Jira issues + links) + Jira REST (current `/rest/api/3/search/jql` endpoint) + Teamwork Graph curated queries with paging/retry/ARI handling + a **deterministic, unit-tested scoring engine** (no LLM hand-waving — the score is reproducible, which judges can verify by testing). This is the opposite of a "shallow wrapper".
- **Design (20%):** one coherent product story across surfaces: gadget (glance) → project page (decide) → issue panel (drill in) → agent (act). Native UI Kit rendering, consistent score/grade language everywhere.
- **Potential Impact (20%):** every software team shipping from Jira faces "is this version actually ready?" today answered by gut feel and stale dashboards. Specific audience (release managers, tech leads, PMs), specific pain, demonstrated fix.
- **Innovation/Idea (20%):** existing "release dashboard" apps show counts; none combine (a) blocker-graph analysis, (b) staleness/ownership concentration, and (c) **Teamwork Graph people-and-goals context** ("this blocker threatens Goal X and its owner already carries 14 open items") into a single explainable score with an agent that acts on it.
- **Presentation (20%):** the demo writes itself as a story: a release that *looks* 90% done but scores 58 — the agent explains why, creates the follow-ups, score recovers. Script in `VIDEO-SCRIPT.md` (4:30 target).

### Bonus-prize strategy
- The app **qualifies for two bonus tracks**: Best Agents (rovo:agent + reusable actions) and Best TWG integration (consumes TWG API). Only one bonus can be won; at submission we select **both** (selection is allowed; award is capped at one) — recommended primary: **Teamwork Graph integration**, because TWG is this year's headline capability and our consumption is deep (4 curated queries — verified against `app/src/lib/twg.js` Q object, 8 Dec 2026, paging, retries), with Agents as the second selection.
- Deliberately **not** chasing: MCP bonus (extra module surface with unverified manifest risk; only one bonus is winnable anyway) and Marketplace bonus (conflicts with installation-link sharing — see gotchas).

### Alternatives considered and rejected
- *Business Teams onboarding buddy (Confluence/Rovo)* — softer category competition, but weaker "non-trivial implementation" story and demo depends on rich people data judges may not have.
- *JSM incident triage* — good, but crowded "AI triage" concept space; less differentiated.
- *Specialized industry (clinical/finance handover)* — least crowded, but impact credibility is hard to demonstrate without domain data.

---

## 3. Architecture (as built — see `app/`)

```
┌─ Jira Cloud ─────────────────────────────────────────────────────────┐
│ UI Kit frontends (src/frontend/)                                     │
│  • jira:issuePanel      → per-issue Risk Card (score, flags,         │
│                            blockers, owner context, goals,           │
│                            [Create follow-up] button)                │
│  • jira:projectPage     → Release Confidence dashboard (score,       │
│                            factor bars, risk register, owner load)   │
│  • jira:dashboardGadget → glanceable score for any project           │
│        │ invoke()                                                    │
│ Backend functions (src/)                                             │
│  • resolver (index.handler) — serves the three UIs                   │
│  • Rovo actions: releaseReadiness · issueRisk · createFollowUp       │
│  • lib/engine.js  — deterministic scoring engine (PURE, unit-tested) │
│  • lib/jira.js    — Jira REST: versions, JQL search (/search/jql),   │
│                     issue fetch, create issue + link                 │
│  • lib/twg.js     — Teamwork Graph client (curated queries, paging,  │
│                     backoff, notes-on-failure)                       │
│  • lib/report.js  — assembles release + issue reports (Jira + TWG)   │
│ Rovo agent (rovo:agent, prompts/prompt.md)                           │
│  "ShipSignal Advisor" — answers readiness questions via the actions, │
│  cites keys/owners/goals, never invents data, acts via createFollowUp│
└──────────────────────────────────────────────────────────────────────┘
```

**Scoring engine (deterministic, explainable — every point traceable):**
- *Release score* = weighted mean of 5 factors, each 0–100:
  Completion 30% · Blocker risk 25% · Ownership health 15% · Freshness 15% · Deadline pressure 15%.
- Grades: ≥85 **READY TO SHIP** · 65–84 **SHIP WITH CAUTION** · 40–64 **AT RISK** · <40 **HOLD**.
- *Per-issue risk* (0–100): open blockers, priority, unassigned, staleness, overdue — returned as named flags so the UI/agent can explain *why*, not just show a number.
- Full spec + worked example in `app/README.md`; engine covered by `app/test/` (node:test, fixtures incl. a release that looks 90% done but scores AT RISK).

**Data & permissions (9 scopes, ≤50 cap):**
`read:jira-work`, `write:jira-work`, `read:jira-user`, `read:graph:issue:jira`, `read:graph:issue-status:jira`, `read:graph:issue-comment:jira`, `read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:goal:atlassian`.

**Graceful degradation (judge-proofing):** TWG/Rovo context is *enrichment*. If the graph returns nothing or errors (free site, scopes not approved, empty org), the report still computes from Jira REST and carries a `notes` entry saying which context could not be read — the app never hard-fails and never fabricates. Same pattern the agent prompt enforces in chat.

---

## 4. Submission package (in this folder)

| File | Contents |
|---|---|
| `BRIEF.md` | This file: verified rules, idea, architecture, remaining steps. |
| `app/manifest.yml` | Forge manifest: 3 Jira UI modules, rovo:agent, 3 actions, functions, resources, 9 scopes. |
| `app/src/` | Backend: resolver + actions + `lib/` (engine, jira, twg, report). |
| `app/src/frontend/` | UI Kit: `issue-panel.jsx`, `project-page.jsx`, `dashboard-gadget.jsx`. |
| `app/prompts/prompt.md` | Rovo agent prompt (resource). |
| `app/test/` | Local unit tests for the engine + helpers (run: `npm test`). |
| `app/README.md` | Full readme: what it does, scoring spec, **deploy/install instructions** (also reused as judge instructions). |
| `SUBMISSION.md` | Ready-to-paste Devpost description (rich, layered) + technology-requirement explanation + bonus write-ups + judge setup instructions. |
| `VIDEO-SCRIPT.md` | Demo video script <5 min (shot list, narration, on-screen text, timing). |
| `SUBMISSION-PREP-STATUS.md` | Added 8 Dec 2026: per-item §5 status, fresh test results, Devpost field map, screenshot shot list, exact remaining main-session (browser) steps. |

## 4b. Local verification status (5 Dec 2026; re-verified 8 Dec 2026)

- ✅ Engine unit tests: **7/7 pass** (`cd app && npm test`, no dependencies needed). Re-run 8 Dec 2026: 7/7 pass, exit 0.
- ✅ Backend syntax: `node --check` clean on all 5 backend files (re-checked 8 Dec 2026).
- ✅ Manifest: YAML parses; all cross-references resolve (agent→actions, actions→functions, modules→resources/resolver); 9 scopes; agent name 18/30 chars. Re-checked statically 8 Dec 2026: all 4 resources exist, all 4 manifest handlers are exported by `src/index.js`, all 5 frontend `invoke()` names have matching resolver definitions, TWG query count reconciled to **4** (see §2 fix).
- ⚠️ `forge lint` + JSX bundling **not yet run**: `npm install` of the @forge dependency tree did not complete through this sandbox's egress proxy in the build session (registry reachable — @forge/api latest confirmed 8.5.1 — but the CLI tree download is very slow). A bounded retry on 8 Dec 2026 timed out at 150 s with no `node_modules` produced — same conclusion. First step at deploy time: `cd app && npm install && forge lint` and fix anything it flags before `forge deploy`. Package versions in `package.json` are ranges set from the versions current in Dec 2026 (@forge/api ^8.4.0 — 8.5.1 is latest, CLI ^15, @forge/react ^11).
- ℹ️ Git (8 Dec 2026): this folder is **not** a git repository and no remote is configured; §5 has no git/push step, so none was created. `app/.gitignore` added in the 8 Dec prep pass. Full prep status: `SUBMISSION-PREP-STATUS.md`.

## 5. Remaining steps (require the Atlassian + Devpost accounts — handled separately)

> **Status update — 8 Dec 2026 (non-browser prep pass):** items 1–8 all remain **BLOCKED on account/browser work** (none can be done without creating Atlassian/Devpost accounts or using a browser); item 9 is deferred-optional; item 10 is the standing deadline. All non-account prep underneath them is **DONE**: tests re-run 7/7, manifest/handlers/invoke cross-refs statically verified, TWG query count fixed to 4, Devpost field map + screenshot shot list + exact main-session step list written in `SUBMISSION-PREP-STATUS.md`. `SUBMISSION.md` is paste-ready except two placeholders (`[INSTALLATION LINK]`, `[YOUTUBE LINK …]`) that only steps 6–7 can fill.

1. Create free **Atlassian account + Cloud developer site** (Standard/Premium **trial** so Rovo + TWG work), org-admin rights.
2. `npm install -g @forge/cli` (v15+, Node ≥22), `forge login` (API token).
3. In the developer console, create the Forge app to obtain its **app ID**; paste it into `app/manifest.yml` (`app.id`), replacing the placeholder.
4. `cd app && npm install && forge deploy -e production && forge install -e production` on the dev site; approve the TWG scopes as org admin.
5. Seed the demo data (checklist in `app/README.md`: project + fixVersion + blockers + a linked Goal), smoke-test all surfaces + the agent.
6. Developer console → Distribution → **Sharing** → copy the **installation link** (choose Jira; do *not* pick "within organization" sharing).
7. Record the demo video per `VIDEO-SCRIPT.md`, upload to **YouTube (public)**.
8. Create the **Devpost** account, join Codegeist 2026, submit with `SUBMISSION.md` contents + installation link + video link; select **Category: Apps for Software Teams** and **bonuses: Teamwork Graph integration + Best Agents**.
9. Optional stretch (only if time remains): clone the app as a second unlicensed copy → submit that copy for a Marketplace listing to also enter the Marketplace bonus.
10. **Deadline: Wed 23 Dec 2026, 03:00 WIB.** Submit with buffer — do not cut it to the last hours.
