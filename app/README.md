# ShipSignal — Release Confidence for Jira

**ShipSignal answers the question every software team asks before a release — "are we actually ready to ship?" — with evidence instead of gut feel.**

It reads the release the way a great release manager would: every work item in the fixVersion, its blockers, its owners, its staleness and its deadlines — plus the human context only Atlassian's Teamwork Graph holds: who owns the blocker, what else is on their plate, and which company goal the blocked work feeds. All of that becomes one explainable **Release Confidence Score (0–100)**, a ranked risk register, and a Rovo agent that briefs you in chat and creates the follow-up work to fix what's blocking.

Built on **Atlassian Forge** for **Codegeist 2026** — Category: **Apps for Software Teams**. Bonus tracks: **Teamwork Graph integration** and **Best Agents (Rovo)**.

---

## What you get

| Surface | What it does |
|---|---|
| **Project page** — "ShipSignal — Release Confidence" | The decision view: big score + grade, the five factor bars that explain it, a ranked risk register, the critical-path blockers, and open work by owner. Pick any fixVersion. |
| **Issue panel** — "ShipSignal" | A risk card on every work item: risk score 0–100 with named flags (BLOCKED, UNASSIGNED, ROTTING, OVERDUE…), its blockers, who is active around it and which goals it feeds (Teamwork Graph), and a **Create follow-up work item** button. |
| **Dashboard gadget** — "ShipSignal — Release Confidence" | The glanceable version for team dashboards: pick a project, see the score, grade and top 3 risks. |
| **Rovo agent** — "ShipSignal Advisor" | Ask in Rovo chat: *"Are we ready to ship?"*, *"What is blocking the release?"*, *"How risky is SHIP-123?"* — and *"Create a follow-up to chase that blocker"* and it files the work item, linked to the source. |

## How the score works (deterministic — no AI guesswork)

The score is computed by a pure, unit-tested engine (`src/lib/engine.js`) from live Jira data. Same inputs → same score, every time, so anyone can audit it.

**Release score** = weighted mean of five factors, each 0–100:

| Factor | Weight | What it measures |
|---|---|---|
| Completion | 30% | Done share of the release, **weighted by priority** — nine trivial closed tickets can't hide one critical open one. |
| Blocker risk | 25% | Open items blocked by open items; penalty scales with the priority of what's blocked; extra hit when one item holds up 3+ others. |
| Ownership health | 15% | Share of open work with an assignee, minus a concentration penalty when one person carries >45–60% of the open work. |
| Freshness | 15% | Share of open work untouched for >7 days (stale) and >14 days (rotting). |
| Deadline pressure | 15% | Overdue and due-within-48h open items; a release date already passed with work still open. Excluded (weights renormalize) when the team uses no due dates and the version has no release date — the engine refuses to invent pressure. |

**Grades:** ≥85 READY TO SHIP · 65–84 SHIP WITH CAUTION · 40–64 AT RISK · <40 HOLD.

**Per-issue risk** (0–100) combines priority baseline, open blockers (strongest signal), critical-path position, unassigned status, staleness and due dates — returned as named flags so the UI and the agent can explain *why*, not just show a number.

**Teamwork Graph enrichment:** for the top risks, ShipSignal asks the graph (curated queries, as the current user) for the owner's Atlassian teams, their current open workload, the item's recent commenters, and the goals it feeds. Graph data is enrichment, never a dependency: if it can't be read (site without Rovo, scopes not approved, empty graph), the report says so in its notes and the Jira-based score stands complete.

## Tech

- **Forge modules:** `jira:issuePanel`, `jira:projectPage`, `jira:dashboardGadget`, `rovo:agent`, `action` ×3 (GET, GET, CREATE), `function`, resources.
- **APIs:** Jira REST v3 (incl. the current `/rest/api/3/search/jql` endpoint with token pagination), Teamwork Graph curated GraphQL queries via `api.asUser().requestTeamworkGraph` (25-row paging, named operations, retry with backoff — errors can arrive inside HTTP 200 bodies, and the client treats "empty + errors" as "could not read", never as "nothing there").
- **Scopes (9):** `read:jira-work`, `write:jira-work`, `read:jira-user`, `read:graph:issue:jira`, `read:graph:issue-status:jira`, `read:graph:issue-comment:jira`, `read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:goal:atlassian`.
- **No Forge LLM usage** — scoring is deterministic; the only "AI" surface is the Rovo agent itself, which reports engine output and never invents data (enforced in `prompts/prompt.md`).

## Run the tests

```bash
npm install
npm test   # node --test — engine unit tests with fixtures, incl. the
           # "90% closed but AT RISK" trap case
```

## Deploy & install (Atlassian account required)

> These steps need an Atlassian account and are intentionally **not** done by this repo alone.

1. **Site:** create an Atlassian Cloud developer site. For the Rovo agent and Teamwork Graph to light up, the site needs Rovo — use a **Standard/Premium trial** (Rovo is paid-plan only) and make sure you are **organization admin** (required to approve the graph scopes at install).
2. **Register the app:** in the [developer console](https://developer.atlassian.com/console/myapps/), create a Forge app and copy its **app ID** into `manifest.yml`, replacing the placeholder `app.id`.
3. **CLI:** `npm install -g @forge/cli` (v15+, Node ≥ 22), then `forge login` with an Atlassian API token.
4. **Build & ship:**
   ```bash
   npm install
   forge lint
   forge deploy -e production
   forge install -e production   # pick your site + Jira; approve the scopes
   ```
5. **Try it:** open the project page ("ShipSignal — Release Confidence") in a project, the panel on any issue, add the gadget to a dashboard, and ask the **ShipSignal Advisor** in Rovo chat: *"Are we ready to ship?"*
6. **Share with judges:** developer console → your app → **Distribution** → Edit → **Sharing** → fill in the app details → choose **Jira** → copy the **installation link**. (Do not choose "Sharing within organization" — people outside your org cannot install from that link.)

## Demo seed data (for the video / judge walkthrough)

In a fresh project (key e.g. `SHIP`) create a fixVersion `1.4` with a release date a few days out, then:

- 9 × Low-priority items in `1.4`, all Done.
- `SHIP-x` "Payment gateway cutover" — Highest, in `1.4`, **unassigned**, due date 3 days ago, untouched since creation.
- Two open items that **block** the cutover (link type "Blocks"), assigned to the same teammate.
- Optionally: a few healthy in-progress items, and link the cutover to an Atlassian **Goal** so the graph context shows in the demo.

Expected result: the project page shows ~75% "done" by count but a confidence score in the **AT RISK** band, with the cutover as the #1 risk — that's the story the demo tells.

## Project layout

```
manifest.yml            Forge manifest (modules, scopes, app id placeholder)
prompts/prompt.md       Rovo agent prompt (loaded as a resource)
src/index.js            Resolver (UI backend) + the 3 Rovo action handlers
src/lib/engine.js       Deterministic scoring engine (pure, tested)
src/lib/jira.js         Jira REST access + normalization + follow-up creation
src/lib/twg.js          Teamwork Graph client (curated queries, paging, retries)
src/lib/report.js       Report assembly + graph enrichment (best-effort, noted)
src/frontend/           UI Kit: issue-panel.jsx, project-page.jsx, dashboard-gadget.jsx, shared.jsx
test/engine.test.mjs    Engine unit tests
```
