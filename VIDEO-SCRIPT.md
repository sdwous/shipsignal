# Demo video script — ShipSignal (Codegeist 2026)

**Target runtime: 4:30** (hard limit 5:00 — judges are not required to watch beyond 5 minutes, so the full story lands by 4:00 and the last 30s are recap).
**Format:** screen recording, 1080p, English voiceover (or captions + TTS), no copyrighted music (silent or royalty-free bed at low volume). Upload to YouTube, **public**.
**Setup before recording:** dev site seeded per `app/README.md` → "Demo seed data": project `SHIP`, fixVersion `1.4` (release date = this Friday), 9 Low items Done, the "Payment gateway cutover" (Highest, unassigned, overdue, untouched 20 days) blocked by two open items owned by the same teammate, cutover linked to a Goal. Rovo enabled. Browser zoom ~110% so panel text is legible.

---

### 0:00–0:25 — The hook: the meeting

*On screen: Jira board / version view showing "9 of 12 done" for release 1.4.*

> **VO:** "Every release meeting has this moment. The board says ninety percent done. Someone asks: 'So — are we shipping Thursday?' And the room goes quiet. Because 'done' was never the real question. The real question is: what's still open, who owns it, and what is it quietly blocking?"

*On-screen text:* **90% done ≠ ready to ship**

### 0:25–0:50 — Meet ShipSignal

*On screen: project page loading — "ShipSignal — Release Confidence".*

> **VO:** "This is ShipSignal, a Forge app that answers that question with evidence. One score, computed live from your Jira data — and from the Teamwork Graph, Atlassian's map of who works on what, and why it matters."

*On-screen text:* **ShipSignal — Release Confidence for Jira**

### 0:50–1:50 — The verdict (project page)

*On screen: score **58/100 — AT RISK**, factor bars. Cursor lingers on Completion vs Blocker risk.*

> **VO:** "Release 1.4 scores fifty-eight — AT RISK. Completion looks fine… until you notice it's weighted by priority, so nine trivial tickets can't hide the one that matters. Blocker risk is where this release is bleeding: the payment gateway cutover — highest priority — is blocked by two open items. It's also unassigned, it hasn't been touched in twenty days, and it was due three days ago. ShipSignal doesn't just count your release. It cross-examines it."

*On-screen text (as each is mentioned):* **Priority-weighted completion** · **Blocker risk** · **Ownership** · **Freshness** · **Deadline pressure**

### 1:50–2:35 — The risk register + graph context (project page, scroll)

*On screen: risk register — cutover at #1 with flags; owner context line "Carrying 14 open items · Team: Platform"; critical path section.*

> **VO:** "The risk register ranks what's left by danger, not by age. And here's where the Teamwork Graph earns its place: the cutover's blockers belong to one teammate who is already carrying fourteen open items — and the cutover feeds the company goal 'Launch payments v2'. This isn't a ticket problem. It's a conversation the team needs to have today, with a name and a goal attached."

*On-screen text:* **Context from the Teamwork Graph: people, workload, goals**

### 2:35–3:10 — Drill in (issue panel)

*On screen: open the cutover issue → ShipSignal panel: risk 92, flags BLOCKED / UNASSIGNED / ROTTING / OVERDUE, blockers listed, active people. Click **Create follow-up work item** → success message with the new key.*

> **VO:** "Every work item gets the same treatment in its own panel — a risk score with the reasons spelled out. And ShipSignal doesn't stop at diagnosis: one click creates the follow-up work item, already linked, ready to assign. From insight to action without leaving the issue."

*On-screen text:* **Diagnose → act, in one click**

### 3:10–4:00 — The agent (Rovo chat)

*On screen: Rovo chat with ShipSignal Advisor. Type: "Are we ready to ship release 1.4 of SHIP?" → agent answers with score, top risks, owner context, goal. Then type: "Create a follow-up to chase the blocker" → agent confirms the created key.*

> **VO:** "And because not everything happens in a dashboard, the same brain lives in Rovo. Ask the ShipSignal Advisor if you're ready to ship, and it briefs you like a release manager — verdict first, evidence second, the one next action last. Ask it to chase the blocker, and it files the follow-up itself. Same deterministic engine underneath — the agent reports the score; it never makes one up."

*On-screen text:* **ShipSignal Advisor — Rovo agent with reusable actions**

### 4:00–4:30 — Recap + close

*On screen: dashboard gadget on a team dashboard (score at a glance), then back to project page. End card.*

> **VO:** "ShipSignal: a deterministic, explainable confidence score for every release — on the project page, on every issue, on your dashboard, and in chat. Build with context. Ship with confidence. That's ShipSignal."

*On-screen text (end card):* **ShipSignal — Release Confidence for Jira** · *Forge · Jira · Rovo · Teamwork Graph* · **Codegeist 2026 — Apps for Software Teams**

---

## Recording notes

- Show the app **working early** (score on screen by 0:50) — judges may stop watching at any point; the verdict must land in minute one.
- Keep cursor movements slow; pause 1s on each number before narrating it.
- If the graph context (teams/workload/goals) fails to load on recording day, the notes line in the UI explains why — narrate it as designed behavior ("…and when a source can't be read, ShipSignal says so instead of guessing") rather than re-recording.
- Do not show any real customer data, trademarks, or the Atlassian/Devpost account emails on screen.
- Export at 1080p, check total length ≤ 4:45 before upload.
