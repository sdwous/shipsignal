// ShipSignal backend: one resolver serving the three Jira UI surfaces, plus
// the three Rovo agent actions. All scoring comes from lib/engine.js; all
// data access goes through lib/jira.js (REST) and lib/twg.js (graph).

const Resolver = require('@forge/resolver').default;
const { buildReleaseReport, buildIssueReport } = require('./lib/report.js');
const { listProjects, listVersions, createFollowUpIssue, projectKeyOf } = require('./lib/jira.js');

const resolver = new Resolver();

resolver.define('getProjects', async () => ({ projects: await listProjects() }));

resolver.define('getVersions', async ({ payload }) => ({
  versions: await listVersions(payload.projectKey),
}));

resolver.define('getReleaseReport', async ({ payload, context }) =>
  buildReleaseReport(
    { projectKey: payload.projectKey, versionName: payload.versionName },
    { cloudId: context.cloudId },
  ),
);

resolver.define('getIssueReport', async ({ payload, context }) =>
  buildIssueReport({ issueKey: payload.issueKey }, { cloudId: context.cloudId }),
);

resolver.define('createFollowUp', async ({ payload }) => {
  const created = await createFollowUpIssue({
    projectKey: payload.projectKey || projectKeyOf(payload.linkToKey),
    summary: payload.summary,
    description: payload.description,
    linkToKey: payload.linkToKey,
  });
  return { created };
});

const handler = resolver.getDefinitions();

// ---------------------------------------------------------------------------
// Rovo agent actions. Payloads carry the action inputs at the top level and
// the invocation context under `context` (accountId, cloudId, and — when the
// chat happens on an issue — context.jira.issueKey).
// ---------------------------------------------------------------------------

async function releaseReadiness(payload) {
  const projectKey = String(payload?.projectKey || '').trim();
  if (!projectKey) {
    return { error: 'Tell me a Jira project key (for example SHIP) and I will score its next release.' };
  }
  try {
    const { scope, report, notes } = await buildReleaseReport(
      { projectKey, versionName: payload?.version || undefined },
      { cloudId: payload?.context?.cloudId },
    );
    if (report.score === null) {
      return {
        projectKey,
        scope: scope.type,
        message: 'No work items found in scope, so there is nothing to score yet.',
        notes,
      };
    }
    return {
      projectKey,
      scope: scope.type,
      version: scope.version?.name || null,
      score: report.score,
      grade: report.grade,
      counts: report.counts,
      factors: report.factors,
      topRisks: report.risks.slice(0, 5).map((r) => ({
        key: r.key,
        summary: r.summary,
        owner: r.owner,
        risk: r.risk,
        why: r.flags.map((f) => f.label),
        teams: r.context?.teams || undefined,
        ownerOpenItems: r.context?.openAssigned,
        goals: r.goals?.map((g) => g.name) || undefined,
      })),
      criticalBlockers: report.criticalBlockers,
      notes,
    };
  } catch (err) {
    return { error: `Could not build the release report for ${projectKey}: ${err.message}` };
  }
}

async function issueRisk(payload) {
  const issueKey = String(payload?.issueKey || payload?.context?.jira?.issueKey || '').trim();
  if (!issueKey) return { error: 'Which work item? Give me a key such as SHIP-123.' };
  try {
    return await buildIssueReport({ issueKey }, { cloudId: payload?.context?.cloudId });
  } catch (err) {
    return { error: `Could not assess ${issueKey}: ${err.message}` };
  }
}

async function createFollowUp(payload) {
  const issueKey = String(payload?.issueKey || payload?.context?.jira?.issueKey || '').trim();
  const summary = String(payload?.summary || '').trim();
  if (!issueKey) return { error: 'I need the work item the follow-up belongs to (a key such as SHIP-123).' };
  if (!summary) return { error: 'I need a one-line summary for the follow-up work item.' };
  try {
    const created = await createFollowUpIssue({
      projectKey: projectKeyOf(issueKey),
      summary,
      description: payload?.description || `Follow-up created by ShipSignal from ${issueKey}.`,
      linkToKey: issueKey,
    });
    return { created: created.key, linkedTo: issueKey };
  } catch (err) {
    return { error: `Could not create the follow-up: ${err.message}` };
  }
}

module.exports = { handler, releaseReadiness, issueRisk, createFollowUp };
