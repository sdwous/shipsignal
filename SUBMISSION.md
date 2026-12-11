# Devpost submission draft — ShipSignal (Codegeist 2026)

> Paste-ready. Fields marked [BRACKETED] are filled at submit time (video URL, installation link).
> **Category:** Apps for Software Teams · **Bonus prizes selected:** Best apps with Teamwork Graph integration · Best Agents – Rovo/Assignable agents

---

## Project name

ShipSignal — Release Confidence for Jira

## Tagline

Are we ready to ship? ShipSignal turns Jira + Teamwork Graph context into one explainable release confidence score — and a Rovo agent that clears what's blocking it.

## Inspiration

Every release meeting has the same moment. The board says "90% done". Someone asks, "so… are we shipping Thursday?" — and the room goes quiet, because the honest answer lives in five places at once: the one critical ticket that isn't done, the blocker nobody owns, the item nobody has touched in three weeks, the deadline that slipped quietly past. Teams don't lack dashboards. They lack a *verdict* they can trust, with the evidence attached.

Codegeist 2026's theme is "Build with context. Ship with confidence." We took it literally: ShipSignal is the confidence layer for shipping — an app that reads a release the way a great release manager would, then says, in one number and one ranked list, exactly how ready you are and what to fix first.

## What it does

ShipSignal is a Forge app with four surfaces that tell one story:

- **Project page — Release Confidence.** Pick a fixVersion and get a 0–100 Release Confidence Score with a grade (READY TO SHIP / SHIP WITH CAUTION / AT RISK / HOLD), the five factor bars behind the score, a ranked risk register, the critical-path blockers, and open work by owner.
- **Issue panel — Risk Card.** On any work item: a 0–100 risk score with named, human-readable flags (BLOCKED, UNASSIGNED, ROTTING, OVERDUE, CRITICAL PATH), its blockers, who is actually active around the item, which company goals it feeds — and a button that **creates a follow-up work item** (linked to the source) without leaving the page.
- **Dashboard gadget.** The glanceable score for team dashboards: project picker, score, grade, top 3 risks.
- **Rovo agent — ShipSignal Advisor.** In Rovo chat: *"Are we ready to ship?"* gets the full briefing in words — score, evidence, owners, goals at stake. *"Create a follow-up to chase that blocker"* and the agent files the work item itself, linked, via its CREATE action.

The centerpiece is a **deterministic scoring engine** — no LLM guesswork. Completion is weighted by priority, so nine trivial closed tickets cannot hide one critical open one. Blocker risk scales with the priority of what's blocked. Ownership health punishes both unassigned work and single-person concentration. Freshness catches stale and rotting items. Deadline pressure counts what's overdue — and the factor politely removes itself when a team doesn't use due dates, because the engine refuses to invent pressure. Every point of every score traces back to a named reason a judge can verify by hand.

On top of Jira, ShipSignal consumes the **Teamwork Graph**: for the top risks it looks up the owner's Atlassian teams and current open workload, the work item's recent commenters, and the goals the work feeds. That's the difference between "DEMO-100 is blocked" and "DEMO-100 is blocked, its owner is already carrying 14 open items, and it feeds the goal 'Launch payments v2' — this is the conversation to have today."

## How we built it

- **Forge, end to end.** UI Kit frontends (`jira:issuePanel`, `jira:projectPage`, `jira:dashboardGadget`) over a single resolver; a `rovo:agent` with three reusable `action` modules (two GET, one CREATE) that any workflow can invoke; nine permission scopes.
- **Jira REST v3**, including the current `/rest/api/3/search/jql` endpoint with token pagination. Raw issues are normalized into an engine-ready shape (status category, priority, assignee, due dates, and the Blocks link graph in both directions).
- **Teamwork Graph curated queries** via `requestTeamworkGraph`, built defensively from the API's real behavior: named operations in the required `company_operation` shape, 25-row connection paging with cursors, retries with backoff, and treating "empty page + errors" as "could not read" — never as "nothing there" — because the API can return errors inside HTTP 200 responses.
- **Graceful degradation as a design principle.** Graph context is enrichment, never a dependency: if a site has no Rovo or the graph can't be read, the Jira-based report stands complete and the app says which context is missing, in its notes and in the agent's answers. The agent prompt enforces the same honesty: report only what the actions return, flag incomplete reads, never invent.
- **Tested core.** The scoring engine is a pure module with a unit-test suite (`node --test`) — including the trap case from our demo: a release that is 90% closed by count and still scores AT RISK.

## Challenges we ran into

- The Teamwork Graph's failure modes are subtle: HTTP 200 responses carrying errors, rate limits returning empty pages, operation names silently rejected when mis-shaped. The client had to be written so "we couldn't read it" and "there is nothing" are never confused — a wrong guess either way would make a readiness tool lie.
- Making a score judges can trust: the first version of our demo scenario scored "SHIP WITH CAUTION" for a release whose only remaining work was an unassigned, overdue, rotting payment cutover. Blocker penalties now scale with the priority of the blocked work — the score moved to AT RISK, which is the answer a release manager would give.
- Rovo agents only call GET actions from automation triggers, so the action set was designed so the two read actions carry the briefings and the CREATE action is reserved for explicit human requests in chat.

## Accomplishments we're proud of

- A readiness score that is **explainable end-to-end**: every factor, every flag, every point reproducible from the same live data — tested, not vibes.
- One product, four surfaces, one language: the gadget glances, the project page decides, the panel drills in, the agent acts.
- An agent that doesn't just talk: it closes the loop by creating and linking the follow-up work.

## What we learned

Context is a chain, not a pile: Jira tells you the state of the work, but the *meaning* of a blocker lives in the graph — who owns it, what else they carry, which goal it threatens. And a tool that judges readiness has to be more honest than the dashboards it replaces: deterministic scoring, explicit notes when a source can't be read, and no invented certainty.

## What's next for ShipSignal

- Release-over-release trend lines and a scheduled weekly digest to the project lead.
- Deployment and feature-flag signals from Bitbucket/Jira deployments woven into the completion factor.
- A Confluence release-notes draft generated from the risk register at ship time.

## How the project meets the main technology requirement

ShipSignal is a native **Atlassian Forge** app (manifest + six Forge module types) integrating **Jira** (issue panel, project page, dashboard gadget, REST reads and writes), **Rovo** (a `rovo:agent` with three reusable `action` modules), and the **Teamwork Graph API** (curated queries consuming work-item, user, team, comment and goal data). It runs entirely on Forge's serverless runtime with Atlassian-managed auth and per-user permission filtering.

## Bonus prize write-ups

**Teamwork Graph integration:** ShipSignal consumes the Teamwork Graph API through four curated queries (`atlassianUserInTeams`, `atlassianUserAssignedJiraWorkItems`, `jiraWorkItemComments`, `jiraWorkItemGoals`) to enrich release risks with owner teams, owner workload, active participants and linked goals — in the project page, the issue panel and the Rovo agent's briefings. The client implements the API's real contract: named operations, 25-row paging, backoff retries, and honest "could not read" notes.

**Best Agents (Rovo/Assignable agents):** The ShipSignal Advisor is a `rovo:agent` whose three actions (release readiness GET, work-item risk GET, create follow-up CREATE) are reusable `action` modules with question-shaped descriptions, so other agents and automations can invoke them as tools.

## Instructions for judges

1. Open the installation link: **[INSTALLATION LINK]** and install ShipSignal on your Jira Cloud site (a site with Rovo — Standard/Premium or trial — unlocks the agent and graph context; everything else works on any Jira Cloud site). Approve the requested scopes (organization admin required for the graph scopes).
2. Open any software project → **Apps → ShipSignal — Release Confidence** (project page). If the project has a fixVersion, it's scored automatically; the version picker switches releases. No fixVersion? The page scores all open work and says so.
3. Open any work item → the **ShipSignal** panel shows its risk card. Try the **Create follow-up work item** button.
4. Add the **ShipSignal — Release Confidence** gadget to any dashboard and pick a project.
5. In **Rovo chat**, open the **ShipSignal Advisor** and ask: "Are we ready to ship?" (give it your project key), "What is blocking the release?", "How risky is [issue key]?" — then "Create a follow-up to chase that blocker."
6. Optional ready-made scenario: the README's "Demo seed data" section builds, in ~5 minutes, a release that looks 90% done but scores AT RISK — the fastest way to see what ShipSignal is for.

## Demo video

**[YOUTUBE LINK — public, under 5 minutes]**

## Built with

Atlassian Forge · UI Kit (@forge/react) · @forge/api · @forge/resolver · Jira Cloud REST API v3 · Teamwork Graph API (curated GraphQL queries) · Rovo agents & actions · Node.js · node:test
