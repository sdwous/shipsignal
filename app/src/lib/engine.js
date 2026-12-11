// ShipSignal scoring engine.
//
// Pure, deterministic, dependency-free. Every number the UI and the Rovo
// agent show comes out of this file, so a judge can reproduce any score by
// hand from the same inputs. No LLM is involved in scoring.
//
// Normalized issue shape (produced by lib/jira.js):
// {
//   key, summary,
//   statusCategory: 'new' | 'indeterminate' | 'done',
//   statusName, priority: 'Highest'|'High'|'Medium'|'Low'|'Lowest'|null,
//   assigneeName, assigneeAccountId, reporterName,
//   dueDate: 'YYYY-MM-DD' | null, created: ISO string, updated: ISO string,
//   blockedBy: [{ key, done, priority }],   // issues that block this one
//   blocks: [key],                          // issues this one blocks
//   fixVersions: [name]
// }

const DAY_MS = 24 * 60 * 60 * 1000;

const PRIORITY_WEIGHT = { Highest: 4, High: 3, Medium: 2, Low: 1, Lowest: 0.5 };
const DEFAULT_PRIORITY_WEIGHT = 2;

const FACTOR_WEIGHTS = {
  completion: 0.3,
  blockers: 0.25,
  ownership: 0.15,
  freshness: 0.15,
  deadline: 0.15,
};

const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));
const isDone = (issue) => issue.statusCategory === 'done';
const priorityWeight = (p) => PRIORITY_WEIGHT[p] ?? DEFAULT_PRIORITY_WEIGHT;

function daysSince(iso, now) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return 0;
  return Math.max(0, (now - t) / DAY_MS);
}

function daysUntil(dateStr, now) {
  if (!dateStr) return null;
  const t = Date.parse(`${dateStr}T23:59:59Z`);
  if (Number.isNaN(t)) return null;
  return (t - now) / DAY_MS;
}

function openBlockersOf(issue) {
  return (issue.blockedBy || []).filter((b) => !b.done);
}

// How many still-open issues in the set does this issue block?
function openBlocksCount(issue, byKey) {
  return (issue.blocks || []).filter((k) => {
    const target = byKey.get(k);
    return target && !isDone(target);
  }).length;
}

// ---------------------------------------------------------------------------
// Per-issue risk: 0 (safe) .. 100 (critical). Done issues score 0.
// ---------------------------------------------------------------------------
function issueRisk(issue, now = Date.now(), byKey = null) {
  if (isDone(issue)) return { score: 0, flags: [] };

  let score = 0;
  const flags = [];
  const add = (points, code, label) => {
    score += points;
    flags.push({ code, label });
  };

  // Priority baseline.
  const base = { Highest: 25, High: 18, Medium: 10, Low: 4, Lowest: 0 }[issue.priority] ?? 8;
  score += base;
  if (issue.priority === 'Highest' || issue.priority === 'High') {
    flags.push({ code: 'PRIORITY', label: `${issue.priority} priority` });
  }

  // Open blockers are the strongest single risk signal.
  const blockers = openBlockersOf(issue);
  if (blockers.length > 0) {
    add(
      Math.min(44, 22 * blockers.length),
      'BLOCKED',
      `Blocked by ${blockers.map((b) => b.key).join(', ')}`,
    );
  }

  // Critical path: this issue holds up other open work.
  if (byKey) {
    const holds = openBlocksCount(issue, byKey);
    if (holds >= 2) add(12, 'CRITICAL_PATH', `Blocks ${holds} other open items`);
    else if (holds === 1) add(6, 'CRITICAL_PATH', 'Blocks 1 other open item');
  }

  if (!issue.assigneeName) add(18, 'UNASSIGNED', 'No assignee');

  const staleDays = daysSince(issue.updated, now);
  if (staleDays > 14) add(18, 'ROTTING', `No update in ${Math.floor(staleDays)} days`);
  else if (staleDays > 7) add(10, 'STALE', `No update in ${Math.floor(staleDays)} days`);
  else if (staleDays > 3) add(4, 'QUIET', `No update in ${Math.floor(staleDays)} days`);

  const due = daysUntil(issue.dueDate, now);
  if (due !== null && due < 0) add(20, 'OVERDUE', `Overdue by ${Math.ceil(-due)} day(s)`);
  else if (due !== null && due <= 2) add(10, 'DUE_SOON', 'Due within 48 hours');

  return { score: clamp(score), flags };
}

// ---------------------------------------------------------------------------
// Release report: factor scores, overall score, grade, risk register.
// ---------------------------------------------------------------------------
function gradeFor(score) {
  if (score === null || score === undefined) return 'NO DATA';
  if (score >= 85) return 'READY TO SHIP';
  if (score >= 65) return 'SHIP WITH CAUTION';
  if (score >= 40) return 'AT RISK';
  return 'HOLD';
}

function releaseReport(issues, { now = Date.now(), releaseDate = null, released = false } = {}) {
  const byKey = new Map(issues.map((i) => [i.key, i]));
  const open = issues.filter((i) => !isDone(i));
  const done = issues.filter(isDone);

  const counts = {
    total: issues.length,
    done: done.length,
    open: open.length,
    blockedOpen: open.filter((i) => openBlockersOf(i).length > 0).length,
    unassignedOpen: open.filter((i) => !i.assigneeName).length,
    staleOpen: open.filter((i) => daysSince(i.updated, now) > 7).length,
    overdueOpen: open.filter((i) => {
      const d = daysUntil(i.dueDate, now);
      return d !== null && d < 0;
    }).length,
  };

  if (issues.length === 0) {
    return {
      score: null,
      grade: gradeFor(null),
      factors: {},
      counts,
      risks: [],
      ownerLoad: [],
      criticalBlockers: [],
      generatedAt: new Date(now).toISOString(),
    };
  }

  // Factor 1 — completion, weighted by priority so nine trivial closed
  // tickets cannot hide one critical open one.
  const totalWeight = issues.reduce((s, i) => s + priorityWeight(i.priority), 0);
  const doneWeight = done.reduce((s, i) => s + priorityWeight(i.priority), 0);
  const completion = totalWeight > 0 ? (doneWeight / totalWeight) * 100 : 100;

  // Factor 2 — blocker risk. The penalty scales with the priority of the
  // blocked work: a blocked Highest-priority item endangers the release far
  // more than a blocked Low one.
  let blockerScore = 100;
  for (const issue of open) {
    const n = openBlockersOf(issue).length;
    if (n > 0) {
      blockerScore -= Math.min(30, (14 + 5 * (n - 1)) * (priorityWeight(issue.priority) / 2));
    }
  }
  const criticalBlockers = open
    .map((i) => ({ key: i.key, summary: i.summary, owner: i.assigneeName, holdsUp: openBlocksCount(i, byKey) }))
    .filter((b) => b.holdsUp >= 3)
    .sort((a, b) => b.holdsUp - a.holdsUp);
  if (criticalBlockers.length > 0) blockerScore -= 10;
  blockerScore = clamp(blockerScore);

  // Factor 3 — ownership health (coverage + concentration).
  let ownership;
  if (open.length === 0) {
    ownership = 100;
  } else {
    const assignedRatio = (open.length - counts.unassignedOpen) / open.length;
    ownership = assignedRatio * 100;
    const load = ownerLoadOf(open);
    const topShare = load.length > 0 ? load[0].openCount / open.length : 0;
    if (topShare > 0.6) ownership -= 15;
    else if (topShare > 0.45) ownership -= 8;
    ownership = clamp(ownership);
  }

  // Factor 4 — freshness.
  let freshness;
  if (open.length === 0) {
    freshness = 100;
  } else {
    const staleRatio = open.filter((i) => daysSince(i.updated, now) > 7).length / open.length;
    const rottingRatio = open.filter((i) => daysSince(i.updated, now) > 14).length / open.length;
    freshness = clamp(100 - staleRatio * 70 - rottingRatio * 30);
  }

  // Factor 5 — deadline pressure. Null when the team uses no due dates and
  // the version has no release date: the engine refuses to invent pressure.
  let deadline = null;
  const hasDueDates = open.some((i) => i.dueDate);
  if (hasDueDates || releaseDate) {
    deadline = 100;
    deadline -= Math.min(56, counts.overdueOpen * 14);
    const dueSoon = open.filter((i) => {
      const d = daysUntil(i.dueDate, now);
      return d !== null && d >= 0 && d <= 2;
    }).length;
    deadline -= Math.min(18, dueSoon * 6);
    if (releaseDate && !released) {
      const d = daysUntil(releaseDate, now);
      if (d !== null && d < 0 && open.length > 0) deadline -= 15;
    }
    deadline = clamp(deadline);
  }

  const rawFactors = {
    completion: clamp(completion),
    blockers: blockerScore,
    ownership,
    freshness,
    deadline,
  };

  // Weighted mean over the factors that exist; weights renormalize.
  let weightSum = 0;
  let weighted = 0;
  const factors = {};
  for (const [name, value] of Object.entries(rawFactors)) {
    if (value === null) continue;
    factors[name] = value;
    weightSum += FACTOR_WEIGHTS[name];
    weighted += value * FACTOR_WEIGHTS[name];
  }
  const score = weightSum > 0 ? clamp(weighted / weightSum) : null;

  const risks = open
    .map((i) => {
      const r = issueRisk(i, now, byKey);
      return {
        key: i.key,
        summary: i.summary,
        status: i.statusName,
        priority: i.priority,
        owner: i.assigneeName,
        risk: r.score,
        flags: r.flags,
      };
    })
    .sort((a, b) => b.risk - a.risk)
    .slice(0, 10);

  return {
    score,
    grade: gradeFor(score),
    factors,
    counts,
    risks,
    ownerLoad: ownerLoadOf(open),
    criticalBlockers,
    generatedAt: new Date(now).toISOString(),
  };
}

function ownerLoadOf(openIssues) {
  const map = new Map();
  for (const issue of openIssues) {
    const name = issue.assigneeName || 'Unassigned';
    const row = map.get(name) || { owner: name, openCount: 0, blockedCount: 0, keys: [] };
    row.openCount += 1;
    if (openBlockersOf(issue).length > 0) row.blockedCount += 1;
    row.keys.push(issue.key);
    map.set(name, row);
  }
  return [...map.values()].sort((a, b) => b.openCount - a.openCount);
}

module.exports = { PRIORITY_WEIGHT, FACTOR_WEIGHTS, daysSince, daysUntil, issueRisk, gradeFor, releaseReport, ownerLoadOf };
