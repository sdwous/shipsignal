// Report assembly: Jira REST data -> engine scores -> Teamwork Graph context.
//
// Enrichment policy: the graph adds *people and goals* context to the top
// risks (who owns the blocker, what else they carry, which goal is at
// stake). It is strictly best-effort — any graph failure lands in `notes`
// and the Jira-based report is returned complete without it.

const { releaseReport, issueRisk } = require('./engine.js');
const {
  assertProjectKey,
  listVersions,
  pickVersion,
  searchIssues,
  getIssue,
  normalizeIssue,
  projectKeyOf,
} = require('./jira.js');
const { twgConnection, Q, userAri, workItemAri } = require('./twg.js');

const OPEN_STATUS = /^(done|closed|resolved|complete)/i;

async function enrichRiskOwners(risks, issuesByKey, notes) {
  // Only the top 3 risks get graph context: enough to brief a human,
  // bounded enough to stay fast and inside graph rate limits.
  const targets = risks.slice(0, 3).filter((r) => issuesByKey.get(r.key)?.assigneeAccountId);
  await Promise.all(
    targets.map(async (risk) => {
      const issue = issuesByKey.get(risk.key);
      const accountId = issue.assigneeAccountId;
      const [teams, assigned] = await Promise.all([
        twgConnection('ownerTeams', Q.userTeams, { userId: userAri(accountId) }, 'atlassianUserInTeams', 2),
        twgConnection('ownerWorkload', Q.assignedWorkItems, { userId: userAri(accountId) }, 'atlassianUserAssignedJiraWorkItems', 4),
      ]);
      const context = {};
      if (teams.ok) context.teams = teams.nodes.map((t) => t.displayName).filter(Boolean);
      else notes.push(`Teamwork Graph: teams for ${risk.owner} could not be read (${teams.error}).`);
      if (assigned.ok) {
        context.openAssigned = assigned.nodes.filter((n) => !OPEN_STATUS.test(n.status?.name || '')).length;
        if (!assigned.complete) context.openAssignedNote = 'count covers the first pages only';
      } else {
        notes.push(`Teamwork Graph: workload for ${risk.owner} could not be read (${assigned.error}).`);
      }
      if (Object.keys(context).length) risk.context = context;
    }),
  );
}

async function enrichGoals(risk, issue, cloudId, notes) {
  if (!cloudId || !issue?.id) return;
  const ari = workItemAri(cloudId, issue.id);
  const goals = await twgConnection('riskGoals', Q.workItemGoals, { id: ari }, 'jiraWorkItemGoals', 2);
  if (goals.ok && goals.nodes.length) {
    risk.goals = goals.nodes.map((g) => ({ name: g.name, url: g.url || null }));
  } else if (!goals.ok) {
    notes.push(`Teamwork Graph: goals for ${risk.key} could not be read (${goals.error}).`);
  }
}

async function buildReleaseReport({ projectKey, versionName }, context = {}) {
  const key = assertProjectKey(projectKey);
  const versions = await listVersions(key);
  const version = pickVersion(versions, versionName);
  const notes = [];

  let jql;
  let scope;
  if (version) {
    jql = `project = ${key} AND fixVersion = "${version.name.replace(/"/g, '\\"')}" ORDER BY priority DESC, updated ASC`;
    scope = { type: 'version', version };
  } else {
    // No versions on the project: fall back to the open backlog so the app
    // still says something true instead of failing.
    jql = `project = ${key} AND statusCategory != Done ORDER BY priority DESC, updated ASC`;
    scope = { type: 'open-work' };
    notes.push('This project has no fixVersions, so the report covers all open work instead of a release.');
  }

  const raw = await searchIssues(jql, 200);
  const issues = raw.map(normalizeIssue);
  const byKey = new Map(issues.map((i) => [i.key, i]));
  const report = releaseReport(issues, {
    now: Date.now(),
    releaseDate: version?.releaseDate || null,
    released: version?.released || false,
  });
  if (raw.length >= 200) notes.push('Report covers the first 200 work items in scope.');

  await enrichRiskOwners(report.risks, byKey, notes);
  if (report.risks.length) {
    const top = report.risks[0];
    await enrichGoals(top, byKey.get(top.key), context.cloudId, notes);
  }

  return { projectKey: key, scope, report, notes };
}

async function buildIssueReport({ issueKey }, context = {}) {
  const raw = await getIssue(issueKey);
  if (!raw) return { error: `${issueKey} does not exist or is not visible to you.` };
  const issue = normalizeIssue(raw);
  const byKey = new Map([[issue.key, issue]]);
  const { score, flags } = issueRisk(issue, Date.now(), byKey);
  const notes = [];

  const result = {
    issue: {
      key: issue.key,
      summary: issue.summary,
      status: issue.statusName,
      priority: issue.priority,
      assignee: issue.assigneeName,
      reporter: issue.reporterName,
      dueDate: issue.dueDate,
      updated: issue.updated,
      fixVersions: issue.fixVersions,
    },
    risk: score,
    flags,
    blockedBy: issue.blockedBy,
    projectKey: projectKeyOf(issue.key),
    notes,
  };

  // Graph context: who is active around this item, and which goals it feeds.
  if (context.cloudId && raw.id) {
    const ari = workItemAri(context.cloudId, raw.id);
    // TWG `since` is an ISO-8601 duration lookback, not a timestamp
    // (a timestamp fails with "Invalid duration string format").
    const since = 'P90D';
    const [comments, goals] = await Promise.all([
      twgConnection('issueComments', Q.workItemComments, { id: ari, since }, 'jiraWorkItemComments', 4),
      twgConnection('issueGoals', Q.workItemGoals, { id: ari }, 'jiraWorkItemGoals', 2),
    ]);
    if (comments.ok) {
      const byAuthor = new Map();
      for (const c of comments.nodes) {
        const name = c.author?.name || 'unknown';
        const row = byAuthor.get(name) || { name, comments: 0, lastAt: null };
        row.comments += 1;
        if (!row.lastAt || c.createdAt > row.lastAt) row.lastAt = c.createdAt;
        byAuthor.set(name, row);
      }
      result.people = [...byAuthor.values()].sort((a, b) => b.comments - a.comments).slice(0, 5);
    } else {
      notes.push(`Teamwork Graph: recent commenters could not be read (${comments.error}).`);
    }
    if (goals.ok) result.goals = goals.nodes.map((g) => ({ name: g.name, url: g.url || null }));
    else notes.push(`Teamwork Graph: goals could not be read (${goals.error}).`);
  } else {
    notes.push('Teamwork Graph context unavailable in this invocation; showing Jira data only.');
  }

  return result;
}

module.exports = { buildReleaseReport, buildIssueReport };
