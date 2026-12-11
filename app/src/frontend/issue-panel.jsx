import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Stack,
  Inline,
  Text,
  Heading,
  Lozenge,
  Button,
  SectionMessage,
  Spinner,
  useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { Notes } from './shared';

function issueKeyFromContext(context) {
  const ext = context?.extension || {};
  return ext.issue?.key || ext.issueKey || context?.issueKey || null;
}

function App() {
  const context = useProductContext();
  const issueKey = issueKeyFromContext(context);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [createdKey, setCreatedKey] = useState(null);

  useEffect(() => {
    if (!issueKey) return;
    invoke('getIssueReport', { issueKey })
      .then(setData)
      .catch((e) => setError(String(e?.message || e)));
  }, [issueKey]);

  if (!issueKey) {
    return (
      <SectionMessage title="ShipSignal" appearance="warning">
        <Text>Open this panel from a Jira work item to see its ShipSignal risk card.</Text>
      </SectionMessage>
    );
  }
  if (error) {
    return (
      <SectionMessage title="ShipSignal could not read this item" appearance="error">
        <Text>{error}</Text>
      </SectionMessage>
    );
  }
  if (!data) return <Spinner label="Scoring this work item" />;
  if (data.error) {
    return (
      <SectionMessage title="ShipSignal" appearance="warning">
        <Text>{data.error}</Text>
      </SectionMessage>
    );
  }

  const { issue, risk, flags, blockedBy } = data;
  const createFollowUp = async () => {
    setCreating(true);
    try {
      const res = await invoke('createFollowUp', {
        projectKey: data.projectKey,
        linkToKey: issue.key,
        summary: `Follow up: de-risk ${issue.key} (${issue.summary})`,
        description: `Created from the ShipSignal risk card on ${issue.key}. Risk score ${risk}/100. Flags: ${flags
          .map((f) => f.label)
          .join('; ') || 'none'}.`,
      });
      setCreatedKey(res.created.key);
    } catch (e) {
      setError(String(e?.message || e));
    } finally {
      setCreating(false);
    }
  };

  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <Heading size="medium">ShipSignal risk: {risk}/100</Heading>
        <Lozenge appearance={risk >= 70 ? 'removed' : risk >= 45 ? 'moved' : risk > 0 ? 'inprogress' : 'success'} isBold>
          {risk >= 70 ? 'CRITICAL' : risk >= 45 ? 'HIGH' : risk > 0 ? 'GUARDED' : 'CLEAR'}
        </Lozenge>
      </Inline>

      <Text>
        {issue.status}
        {issue.priority ? ` · ${issue.priority} priority` : ''}
        {issue.dueDate ? ` · Due ${issue.dueDate}` : ''}
        {issue.fixVersions?.length ? ` · Fix version: ${issue.fixVersions.join(', ')}` : ''}
      </Text>
      <Text>
        Assignee: {issue.assignee || 'Unassigned'} · Reporter: {issue.reporter || '—'}
      </Text>

      {flags.length ? (
        <Stack space="space.050">
          <Heading size="small">Why this score</Heading>
          <Inline space="space.050">
            {flags.map((f) => (
              <Lozenge key={f.code} appearance="new">
                {f.label}
              </Lozenge>
            ))}
          </Inline>
        </Stack>
      ) : (
        <Text>No risk flags on this item right now.</Text>
      )}

      {blockedBy?.length ? (
        <Stack space="space.050">
          <Heading size="small">Blocked by</Heading>
          {blockedBy.map((b) => (
            <Text key={b.key}>
              {b.key} — {b.done ? 'done' : 'still open'}
              {b.priority ? ` (${b.priority})` : ''}
            </Text>
          ))}
        </Stack>
      ) : null}

      {data.people?.length ? (
        <Stack space="space.050">
          <Heading size="small">Active around this item (Teamwork Graph)</Heading>
          {data.people.map((p) => (
            <Text key={p.name}>
              {p.name} — {p.comments} comment(s) in the last 90 days
            </Text>
          ))}
        </Stack>
      ) : null}

      {data.goals?.length ? (
        <Text>Feeds goal: {data.goals.map((g) => g.name).join(', ')}</Text>
      ) : null}

      {createdKey ? (
        <SectionMessage title="Follow-up created" appearance="success">
          <Text>{createdKey} was created and linked to {issue.key}.</Text>
        </SectionMessage>
      ) : (
        <Box>
          <Button appearance="primary" onClick={createFollowUp} isLoading={creating}>
            Create follow-up work item
          </Button>
        </Box>
      )}

      <Notes notes={data.notes} />
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
