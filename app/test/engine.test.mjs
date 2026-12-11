import { test } from 'node:test';
import assert from 'node:assert/strict';
import engine from '../src/lib/engine.js';
const { releaseReport, issueRisk, gradeFor } = engine;

const NOW = Date.parse('2026-12-10T12:00:00Z');
const daysAgo = (n) => new Date(NOW - n * 24 * 60 * 60 * 1000).toISOString();
const inDays = (n) => new Date(NOW + n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

let seq = 0;
function issue(overrides = {}) {
  seq += 1;
  return {
    key: `DEMO-${seq}`,
    summary: `Issue ${seq}`,
    statusCategory: 'indeterminate',
    statusName: 'In Progress',
    priority: 'Medium',
    assigneeName: 'Alex Dev',
    assigneeAccountId: 'acc-alex',
    reporterName: 'Pat Lead',
    dueDate: null,
    created: daysAgo(20),
    updated: daysAgo(1),
    blockedBy: [],
    blocks: [],
    fixVersions: ['1.4'],
    ...overrides,
  };
}
const done = (o = {}) => issue({ statusCategory: 'done', statusName: 'Done', ...o });

test('healthy release scores READY TO SHIP', () => {
  const issues = [
    done({ priority: 'Highest' }),
    done({ priority: 'High' }),
    done(),
    done(),
    issue({ priority: 'Low', updated: daysAgo(0), dueDate: inDays(10) }),
  ];
  const r = releaseReport(issues, { now: NOW, releaseDate: inDays(5) });
  assert.equal(r.counts.total, 5);
  assert.equal(r.counts.done, 4);
  assert.ok(r.score >= 85, `expected >=85, got ${r.score}`);
  assert.equal(r.grade, 'READY TO SHIP');
});

test('the demo trap: 90% closed by count still scores AT RISK', () => {
  // Nine trivial tickets are done. The one open item is the critical one:
  // Highest priority, blocked by two open issues, unassigned, untouched for
  // 20 days, and overdue. A count-based dashboard says "90% ready".
  const blockerA = issue({ key: 'DEMO-101', priority: 'High', assigneeName: 'Sam Ops' });
  const blockerB = issue({ key: 'DEMO-102', priority: 'Medium', assigneeName: 'Sam Ops' });
  const critical = issue({
    key: 'DEMO-100',
    summary: 'Payment gateway cutover',
    priority: 'Highest',
    assigneeName: null,
    assigneeAccountId: null,
    updated: daysAgo(20),
    dueDate: inDays(-3),
    blockedBy: [
      { key: 'DEMO-101', done: false, priority: 'High' },
      { key: 'DEMO-102', done: false, priority: 'Medium' },
    ],
  });
  blockerA.blocks = ['DEMO-100'];
  blockerB.blocks = ['DEMO-100'];
  const trivial = Array.from({ length: 9 }, () => done({ priority: 'Low' }));

  const r = releaseReport([critical, blockerA, blockerB, ...trivial], {
    now: NOW,
    releaseDate: inDays(2),
  });

  assert.equal(r.counts.total, 12);
  assert.equal(r.counts.done, 9);
  assert.ok(r.score < 65, `expected <65, got ${r.score}`);
  assert.ok(r.grade === 'AT RISK' || r.grade === 'HOLD', `grade was ${r.grade}`);
  const top = r.risks[0];
  assert.equal(top.key, 'DEMO-100');
  const codes = top.flags.map((f) => f.code);
  for (const code of ['BLOCKED', 'UNASSIGNED', 'ROTTING', 'OVERDUE']) {
    assert.ok(codes.includes(code), `missing flag ${code}`);
  }
});

test('done issues have zero risk', () => {
  const r = issueRisk(done({ priority: 'Highest' }), NOW);
  assert.equal(r.score, 0);
  assert.deepEqual(r.flags, []);
});

test('empty release is NO DATA, never a fake score', () => {
  const r = releaseReport([], { now: NOW });
  assert.equal(r.score, null);
  assert.equal(r.grade, 'NO DATA');
});

test('deadline factor is excluded when no due dates and no release date exist', () => {
  const r = releaseReport([issue({ dueDate: null })], { now: NOW, releaseDate: null });
  assert.equal(r.factors.deadline, undefined);
  assert.ok(r.score !== null);
});

test('critical path: an issue blocking 3+ open items is surfaced', () => {
  const hub = issue({ key: 'DEMO-200', priority: 'High' });
  const a = issue({ key: 'DEMO-201', blockedBy: [{ key: 'DEMO-200', done: false, priority: 'High' }] });
  const b = issue({ key: 'DEMO-202', blockedBy: [{ key: 'DEMO-200', done: false, priority: 'High' }] });
  const c = issue({ key: 'DEMO-203', blockedBy: [{ key: 'DEMO-200', done: false, priority: 'High' }] });
  hub.blocks = ['DEMO-201', 'DEMO-202', 'DEMO-203'];
  const r = releaseReport([hub, a, b, c], { now: NOW });
  assert.equal(r.criticalBlockers.length, 1);
  assert.equal(r.criticalBlockers[0].key, 'DEMO-200');
  assert.equal(r.criticalBlockers[0].holdsUp, 3);
});

test('grade bands', () => {
  assert.equal(gradeFor(100), 'READY TO SHIP');
  assert.equal(gradeFor(85), 'READY TO SHIP');
  assert.equal(gradeFor(84), 'SHIP WITH CAUTION');
  assert.equal(gradeFor(65), 'SHIP WITH CAUTION');
  assert.equal(gradeFor(64), 'AT RISK');
  assert.equal(gradeFor(40), 'AT RISK');
  assert.equal(gradeFor(39), 'HOLD');
  assert.equal(gradeFor(null), 'NO DATA');
});
