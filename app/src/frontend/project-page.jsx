import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Stack,
  Inline,
  Text,
  Strong,
  Heading,
  Select,
  Button,
  SectionMessage,
  Spinner,
  useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { ScoreHeader, FactorBars, RiskList, Notes } from './shared';

function projectKeyFromContext(context) {
  const ext = context?.extension || {};
  return ext.project?.key || ext.projectKey || null;
}

function App() {
  const context = useProductContext();
  const [projectKey, setProjectKey] = useState(projectKeyFromContext(context));
  const [versions, setVersions] = useState([]);
  const [versionName, setVersionName] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fromContext = projectKeyFromContext(context);
    if (fromContext && !projectKey) setProjectKey(fromContext);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context]);

  useEffect(() => {
    if (!projectKey) return;
    invoke('getVersions', { projectKey })
      .then((res) => setVersions(res.versions || []))
      .catch(() => setVersions([]));
  }, [projectKey]);

  const load = async () => {
    if (!projectKey) return;
    setLoading(true);
    setError(null);
    try {
      const res = await invoke('getReleaseReport', { projectKey, versionName });
      setData(res);
    } catch (e) {
      setError(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectKey) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectKey, versionName]);

  if (!projectKey) {
    return (
      <SectionMessage title="ShipSignal" appearance="warning">
        <Text>Open this page from inside a Jira project to see its release confidence.</Text>
      </SectionMessage>
    );
  }

  const report = data?.report;

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Heading size="large">Release Confidence — {projectKey}</Heading>
        <Inline space="space.100" alignBlock="center">
          <Box>
            <Select
              placeholder="Release (fixVersion)"
              options={versions.map((v) => ({
                label: `${v.name}${v.released ? ' (released)' : ''}${v.releaseDate ? ` — ${v.releaseDate}` : ''}`,
                value: v.name,
              }))}
              onChange={(opt) => setVersionName(opt?.value || null)}
            />
          </Box>
          <Button appearance="primary" onClick={load} isLoading={loading}>
            Refresh score
          </Button>
        </Inline>
        {data?.scope?.type === 'version' ? (
          <Text>
            Scope: fixVersion {data.scope.version.name}
            {data.scope.version.releaseDate ? ` · Release date ${data.scope.version.releaseDate}` : ''}
            {data.scope.version.released ? ' · Already released' : ''}
          </Text>
        ) : null}
        {data?.scope?.type === 'open-work' ? <Text>Scope: all open work (project has no fixVersions).</Text> : null}
      </Stack>

      {error ? (
        <SectionMessage title="Could not build the report" appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      ) : null}
      {loading && !data ? <Spinner label="Reading the release" /> : null}

      {report ? (
        <Stack space="space.300">
          <ScoreHeader
            score={report.score}
            grade={report.grade}
            subtitle={`${report.counts.done} of ${report.counts.total} work items done · ${report.counts.blockedOpen} blocked · ${report.counts.unassignedOpen} unassigned · ${report.counts.staleOpen} stale · ${report.counts.overdueOpen} overdue`}
          />
          <FactorBars factors={report.factors} />

          <Stack space="space.100">
            <Heading size="medium">Risk register</Heading>
            <RiskList risks={report.risks} />
          </Stack>

          {report.criticalBlockers?.length ? (
            <Stack space="space.100">
              <Heading size="medium">Critical path</Heading>
              {report.criticalBlockers.map((b) => (
                <Text key={b.key}>
                  <Strong>{b.key}</Strong> — {b.summary} (owner: {b.owner || 'Unassigned'}) holds up {b.holdsUp}{' '}
                  open items. Clear this first.
                </Text>
              ))}
            </Stack>
          ) : null}

          {report.ownerLoad?.length ? (
            <Stack space="space.100">
              <Heading size="medium">Open work by owner</Heading>
              {report.ownerLoad.map((o) => (
                <Text key={o.owner}>
                  {o.owner}: {o.openCount} open ({o.blockedCount} blocked)
                </Text>
              ))}
            </Stack>
          ) : null}

          <Notes notes={data.notes} />
          <Text>Score computed deterministically from live Jira data — no AI guesswork. Ask the ShipSignal Advisor in Rovo chat for the same briefing in words, or to create the follow-up work.</Text>
        </Stack>
      ) : null}
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
