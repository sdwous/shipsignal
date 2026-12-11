import React from 'react';
import { Box, Stack, Inline, Text, Strong, Heading, Lozenge, ProgressBar } from '@forge/react';

// One score language across every surface: same grade words, same colors.
export function gradeAppearance(grade) {
  switch (grade) {
    case 'READY TO SHIP':
      return 'success';
    case 'SHIP WITH CAUTION':
      return 'inprogress';
    case 'AT RISK':
      return 'moved';
    case 'HOLD':
      return 'removed';
    default:
      return 'default';
  }
}

export function GradeBadge({ grade }) {
  return (
    <Lozenge appearance={gradeAppearance(grade)} isBold>
      {grade}
    </Lozenge>
  );
}

export function ScoreHeader({ score, grade, subtitle }) {
  return (
    <Stack space="space.100">
      <Inline space="space.100" alignBlock="center">
        <Heading size="xlarge">{score === null || score === undefined ? '—' : `${score}/100`}</Heading>
        <GradeBadge grade={grade} />
      </Inline>
      {subtitle ? <Text>{subtitle}</Text> : null}
      <ProgressBar
        value={(score || 0) / 100}
        appearance={grade === 'HOLD' ? 'danger' : grade === 'READY TO SHIP' ? 'success' : 'default'}
      />
    </Stack>
  );
}

const FACTOR_LABELS = {
  completion: 'Completion (priority-weighted)',
  blockers: 'Blocker risk',
  ownership: 'Ownership health',
  freshness: 'Freshness',
  deadline: 'Deadline pressure',
};

export function FactorBars({ factors }) {
  const names = Object.keys(FACTOR_LABELS).filter((k) => factors && factors[k] !== undefined);
  if (!names.length) return null;
  return (
    <Stack space="space.100">
      <Heading size="small">Why this score</Heading>
      {names.map((name) => (
        <Box key={name}>
          <Inline spread="space-between">
            <Text>{FACTOR_LABELS[name]}</Text>
            <Text>{factors[name]}/100</Text>
          </Inline>
          <ProgressBar
            value={factors[name] / 100}
            appearance={factors[name] < 40 ? 'danger' : factors[name] >= 85 ? 'success' : 'default'}
          />
        </Box>
      ))}
    </Stack>
  );
}

export function RiskList({ risks, showContext = true }) {
  if (!risks?.length) return <Text>No open risks in scope. </Text>;
  return (
    <Stack space="space.150">
      {risks.map((r) => (
        <Box key={r.key}>
          <Inline space="space.100" alignBlock="center">
            <Lozenge appearance={r.risk >= 70 ? 'removed' : r.risk >= 45 ? 'moved' : 'default'} isBold>
              {`RISK ${r.risk}`}
            </Lozenge>
            <Text>
              <Strong>{r.key}</Strong> — {r.summary}
            </Text>
          </Inline>
          <Text>
            Owner: {r.owner || 'Unassigned'}
            {showContext && r.context?.teams?.length ? ` · Team: ${r.context.teams.join(', ')}` : ''}
            {showContext && r.context?.openAssigned !== undefined
              ? ` · Carrying ${r.context.openAssigned} open items`
              : ''}
          </Text>
          {r.flags?.length ? (
            <Inline space="space.050">
              {r.flags.map((f) => (
                <Lozenge key={f.code} appearance="new">
                  {f.label}
                </Lozenge>
              ))}
            </Inline>
          ) : null}
          {r.goals?.length ? <Text>Feeds goal: {r.goals.map((g) => g.name).join(', ')}</Text> : null}
        </Box>
      ))}
    </Stack>
  );
}

export function Notes({ notes }) {
  if (!notes?.length) return null;
  return (
    <Stack space="space.050">
      {notes.map((n, i) => (
        <Text key={i}>Note: {n}</Text>
      ))}
    </Stack>
  );
}
