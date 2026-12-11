// Jira Cloud REST access for ShipSignal backend functions (as the user).
// All reads are permission-filtered by Jira itself: the app only ever sees
// what the person using it can already see.

const apiModule = require('@forge/api');
const api = apiModule.default;
const { route } = apiModule;

const ISSUE_FIELDS = [
  'summary',
  'status',
  'priority',
  'assignee',
  'reporter',
  'duedate',
  'created',
  'updated',
  'issuelinks',
  'fixVersions',
  'labels',
].join(',');

const PROJECT_KEY_RE = /^[A-Za-z][A-Za-z0-9_]*$/;
function assertProjectKey(projectKey) {
  const key = String(projectKey || '').trim().toUpperCase();
  if (!PROJECT_KEY_RE.test(key)) throw new Error(`Invalid project key: ${projectKey}`);
  return key;
}

const jqlString = (value) => `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

async function jiraJson(res, what) {
  if (!res.ok) throw new Error(`${what} failed (${res.status})`);
  return res.json();
}

// --- Projects & versions ----------------------------------------------------

async function listProjects() {
  const res = await api.asUser().requestJira(route`/rest/api/3/project/search?maxResults=50&orderBy=name`);
  const body = await jiraJson(res, 'Project search');
  return (body.values || []).map((p) => ({ key: p.key, name: p.name }));
}

async function listVersions(projectKey) {
  const key = assertProjectKey(projectKey);
  const res = await api.asUser().requestJira(route`/rest/api/3/project/${key}/versions`);
  const versions = await jiraJson(res, 'Version list');
  return versions
    .filter((v) => !v.archived)
    .map((v) => ({
      id: v.id,
      name: v.name,
      released: !!v.released,
      releaseDate: v.releaseDate || null,
      overdue: !!v.overdue,
    }));
}

// Picks the version a release manager most likely means: an explicit match,
// else the earliest unreleased version with a release date, else the first
// unreleased version, else the most recently released one.
function pickVersion(versions, requested) {
  if (!versions.length) return null;
  if (requested) {
    const want = String(requested).trim().toLowerCase();
    const match = versions.find((v) => v.name.toLowerCase() === want || v.id === String(requested));
    if (match) return match;
  }
  const unreleased = versions.filter((v) => !v.released);
  const dated = unreleased
    .filter((v) => v.releaseDate)
    .sort((a, b) => String(a.releaseDate).localeCompare(String(b.releaseDate)));
  if (dated.length) return dated[0];
  if (unreleased.length) return unreleased[0];
  return versions[versions.length - 1];
}

// --- Issue search (current /search/jql endpoint, token pagination) ---------

async function searchIssues(jql, maxResults = 200) {
  const issues = [];
  let nextPageToken;
  while (issues.length < maxResults) {
    const payload = { jql, fields: ISSUE_FIELDS.split(','), maxResults: Math.min(100, maxResults - issues.length) };
    if (nextPageToken) payload.nextPageToken = nextPageToken;
    const res = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await jiraJson(res, 'Issue search');
    issues.push(...(body.issues || []));
    if (body.isLast === false && body.nextPageToken) nextPageToken = body.nextPageToken;
    else break;
  }
  return issues;
}

async function getIssue(issueKey) {
  const key = encodeURIComponent(String(issueKey).trim().toUpperCase());
  const res = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${key}?fields=${ISSUE_FIELDS}`);
  if (res.status === 404) return null;
  return jiraJson(res, `Read ${issueKey}`);
}

// --- Normalization into the engine's shape ----------------------------------

function normalizeIssue(raw) {
  const f = raw.fields || {};
  const blockedBy = [];
  const blocks = [];
  for (const link of f.issuelinks || []) {
    if (link.type?.name !== 'Blocks') continue;
    if (link.inwardIssue) {
      // The inward issue blocks this one.
      blockedBy.push({
        key: link.inwardIssue.key,
        done: link.inwardIssue.fields?.status?.statusCategory?.key === 'done',
        priority: link.inwardIssue.fields?.priority?.name || null,
      });
    }
    if (link.outwardIssue) blocks.push(link.outwardIssue.key);
  }
  return {
    id: raw.id,
    key: raw.key,
    summary: f.summary || raw.key,
    statusCategory: f.status?.statusCategory?.key || 'new',
    statusName: f.status?.name || 'Unknown',
    priority: f.priority?.name || null,
    assigneeName: f.assignee?.displayName || null,
    assigneeAccountId: f.assignee?.accountId || null,
    reporterName: f.reporter?.displayName || null,
    dueDate: f.duedate || null,
    created: f.created,
    updated: f.updated,
    blockedBy,
    blocks,
    fixVersions: (f.fixVersions || []).map((v) => v.name),
  };
}

function projectKeyOf(issueKey) {
  const m = String(issueKey || '').trim().toUpperCase().match(/^([A-Z][A-Z0-9_]*)-\d+$/);
  return m ? m[1] : null;
}

// --- Writes (used by the agent's CREATE action and the panel button) --------

function textToAdf(text) {
  const paragraphs = String(text || '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: line }],
    }));
  return { type: 'doc', version: 1, content: paragraphs.length ? paragraphs : [{ type: 'paragraph', content: [] }] };
}

async function createFollowUpIssue({ projectKey, summary, description, linkToKey }) {
  const key = assertProjectKey(projectKey);
  const res = await api.asUser().requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        project: { key },
        summary: String(summary).slice(0, 250),
        issuetype: { name: 'Task' },
        ...(description ? { description: textToAdf(description) } : {}),
      },
    }),
  });
  const created = await jiraJson(res, 'Create follow-up issue');
  if (linkToKey) {
    // "Relates" keeps the follow-up visibly attached to the risky item
    // without pretending it blocks or is blocked by it.
    await api.asUser().requestJira(route`/rest/api/3/issueLink`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: { name: 'Relates' },
        inwardIssue: { key: created.key },
        outwardIssue: { key: String(linkToKey).toUpperCase() },
      }),
    }).catch(() => null);
  }
  return { key: created.key, id: created.id };
}

module.exports = { ISSUE_FIELDS, assertProjectKey, listProjects, listVersions, pickVersion, searchIssues, getIssue, normalizeIssue, projectKeyOf, createFollowUpIssue };
