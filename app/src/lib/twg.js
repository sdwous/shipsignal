// Teamwork Graph (TWG) client for ShipSignal backend functions.
//
// The graph is enrichment, never a single point of failure: every function
// here resolves to a result object ({ ok, ... }) instead of throwing, and
// callers surface failures as "notes" so the report can say honestly which
// context could not be read.
//
// API facts this client is built around (Atlassian TWG docs, Preview):
// - Curated GraphQL queries only; raw Cypher is refused for apps.
// - Calls go through api.asUser().requestTeamworkGraph(query, variables,
//   operationName) — results are permission-filtered for the calling user.
// - The operation name must look like `company_operation` (company >= 3
//   chars, operation >= 4 chars). Without it the API answers HTTP 200 with
//   a DataFetchingException, so HTTP status alone proves nothing.
// - Connections return at most 25 rows per page; page with `after`.
// - Errors can arrive inside an HTTP 200 body, and a rate-limited call can
//   return an empty page. "Empty + errors" means "could not read", never
//   "nothing there" — so transient failures retry with backoff.

const api = require('@forge/api').default;

const OP_PREFIX = 'shipsignal_';
const PAGE_SIZE = 25;

const TRANSIENT = /RATE_LIMIT|THROTTL|429|502|503|504|temporar/i;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const userAri = (accountId) => `ari:cloud:identity::user/${accountId}`;
const workItemAri = (cloudId, issueId) => `ari:cloud:jira:${cloudId}:issue/${issueId}`;

// One GraphQL call as the current user, retried on transient errors.
// Resolves { ok, data, error } and never throws.
async function twgQuery(opName, queryTemplate, variables = {}) {
  const operationName = `${OP_PREFIX}${opName}`;
  const query = queryTemplate.replace('query OP', `query ${operationName}`);

  for (let attempt = 0; ; attempt += 1) {
    let status = 0;
    let json = null;
    try {
      const res = await api.asUser().requestTeamworkGraph(query, variables, operationName);
      status = res.status;
      json = await res.json().catch(() => null);
    } catch (err) {
      json = { errors: [{ message: String((err && err.message) || err) }] };
    }

    const errors = Array.isArray(json?.errors) ? json.errors : [];
    const firstError = errors.length
      ? `${errors[0].extensions?.classification || errors[0].extensions?.errorType || 'error'}: ${String(errors[0].message).slice(0, 160)}`
      : status >= 400
        ? `http-${status}`
        : null;

    if (!firstError && json?.data) return { ok: true, data: json.data };
    if (attempt < 3 && TRANSIENT.test(`${firstError || ''} ${status}`)) {
      await sleep(Math.min(1200, 200 * 2 ** attempt) + Math.floor(Math.random() * 250));
      continue;
    }
    return { ok: false, error: firstError || 'no-data', data: json?.data || null };
  }
}

// Reads a curated connection page by page (25 rows at a time).
// Resolves { ok, nodes, complete, error }; complete=false means the read
// stopped early or a page failed — callers must not present it as exhaustive.
async function twgConnection(opName, queryTemplate, variables, rootField, maxPages = 4) {
  const nodes = [];
  let after = null;
  for (let page = 0; page < maxPages; page += 1) {
    const r = await twgQuery(opName, queryTemplate, { ...variables, first: PAGE_SIZE, after });
    if (!r.ok) return { ok: nodes.length > 0, nodes, complete: false, error: r.error };
    const conn = r.data?.[rootField];
    if (!conn || !Array.isArray(conn.edges)) {
      return { ok: false, nodes, complete: false, error: 'no-connection' };
    }
    for (const edge of conn.edges) if (edge?.node) nodes.push(edge.node);
    if (!conn.pageInfo?.hasNextPage || !conn.pageInfo?.endCursor) {
      return { ok: true, nodes, complete: true };
    }
    after = conn.pageInfo.endCursor;
  }
  return { ok: true, nodes, complete: false, error: 'stopped-after-max-pages' };
}

// Curated queries used by ShipSignal. Each root field is a typed, Atlassian-
// defined query; the fields requested are the ones the reports render.
const Q = {
  // Teams a user belongs to.
  userTeams: `query OP($userId: ID!, $first: Int, $after: String) {
    atlassianUserInTeams(userId: $userId, first: $first, after: $after) {
      edges { node { ... on AtlassianTeam { id displayName } } }
      pageInfo { hasNextPage endCursor }
    }
  }`,

  // Work items assigned to a user (workload context for a blocker owner).
  assignedWorkItems: `query OP($userId: ID!, $first: Int, $after: String) {
    atlassianUserAssignedJiraWorkItems(userId: $userId, first: $first, after: $after) {
      edges { node { ... on JiraWorkItem { key summary webUrl status { name } } } }
      pageInfo { hasNextPage endCursor }
    }
  }`,

  // Recent comments on a work item (who is actually active around it).
  workItemComments: `query OP($id: ID!, $since: String!, $first: Int, $after: String) {
    jiraWorkItemComments(id: $id, since: $since, first: $first, after: $after) {
      edges { node { ... on JiraWorkItemComment { createdAt author { name ... on AtlassianUser { accountId } } } } }
      pageInfo { hasNextPage endCursor }
    }
  }`,

  // Goals a work item contributes to (why a blocker matters).
  workItemGoals: `query OP($id: ID!, $first: Int, $after: String) {
    jiraWorkItemGoals(id: $id, first: $first, after: $after) {
      edges { node { ... on AtlassianGoal { name url } } }
      pageInfo { hasNextPage endCursor }
    }
  }`,
};

module.exports = { PAGE_SIZE, userAri, workItemAri, twgQuery, twgConnection, Q };
