import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Stack,
  Inline,
  Text,
  Strong,
  Select,
  Button,
  SectionMessage,
  Spinner,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { ScoreHeader, Notes } from './shared';

function App() {
  const [projects, setProjects] = useState([]);
  const [projectKey, setProjectKey] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    invoke('getProjects')
      .then((res) => setProjects(res.projects || []))
      .catch(() => setProjects([]));
  }, []);

  const load = async (key) => {
    const target = key || projectKey;
    if (!target) return;
    setLoading(true);
    setError(null);
    try {
      setData(await invoke('getReleaseReport', { projectKey: target }));
    } catch (e) {
      setError(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  const report = data?.report;

  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <Box>
          <Select
            placeholder="Choose a project"
            options={projects.map((p) => ({ label: `${p.name} (${p.key})`, value: p.key }))}
            onChange={(opt) => {
              setProjectKey(opt?.value || null);
              if (opt?.value) load(opt.value);
            }}
          />
        </Box>
        <Button onClick={() => load()} isLoading={loading}>
          Refresh
        </Button>
      </Inline>

      {error ? (
        <SectionMessage title="Could not build the report" appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      ) : null}
      {loading && !data ? <Spinner label="Scoring the release" /> : null}

      {report ? (
        <Stack space="space.150">
          <ScoreHeader
            score={report.score}
            grade={report.grade}
            subtitle={`${data.projectKey}${data.scope?.version ? ` · ${data.scope.version.name}` : ''} — ${report.counts.done}/${report.counts.total} done, ${report.counts.blockedOpen} blocked, ${report.counts.overdueOpen} overdue`}
          />
          {report.risks?.slice(0, 3).map((r) => (
            <Text key={r.key}>
              Top risk: <Strong>{r.key}</Strong> — {r.summary} (risk {r.risk}, owner: {r.owner || 'Unassigned'})
            </Text>
          ))}
          <Notes notes={data.notes} />
        </Stack>
      ) : (
        <Text>Pick a project to see its release confidence at a glance. Open the ShipSignal project page for the full risk register.</Text>
      )}
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
