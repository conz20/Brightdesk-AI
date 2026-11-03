import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyHttpResult, buildAuditReport, normalizeInventory } from '../scripts/audit-core.mjs';

test('inventory records the seven known repositories and four missing app repositories', () => {
  const result = normalizeInventory([
    { name: 'Brightdesk-Pages', private: false, status: 'ok' },
    { name: 'Brightdesk-Sheets', private: true, status: 'ok' }
  ]);
  assert.equal(result.known.length, 7);
  assert.deepEqual(result.notCreated, ['Brightdesk-Lists', 'Brightdesk-Planner', 'Brightdesk-To-Do', 'Brightdesk-Workspace']);
  assert.equal(result.known.find((repo) => repo.name === 'Brightdesk-Pages').private, false);
});
test('classifies forbidden and missing private repositories as inaccessible', () => {
  assert.equal(classifyHttpResult(200), 'ok');
  assert.equal(classifyHttpResult(403), 'inaccessible');
  assert.equal(classifyHttpResult(404), 'inaccessible');
  assert.equal(classifyHttpResult(500), 'error');
});
test('report identifies missing cross-repository access and uncreated repos', () => {
  const report = buildAuditReport({
    checkedAt: '2026-11-03T00:00:00.000Z',
    results: [
      { name: 'Brightdesk-AI', status: 'ok', visibility: 'private', defaultBranch: 'main' },
      { name: 'Brightdesk-Sheets', status: 'inaccessible', visibility: 'unknown', reason: 'HTTP 404' }
    ],
    notCreated: ['Brightdesk-Lists'],
    tokenConfigured: false
  });
  assert.match(report, /Brightdesk-AI/);
  assert.match(report, /Brightdesk-Sheets/);
  assert.match(report, /BRIGHTDESK_ECOSYSTEM_READ/);
  assert.match(report, /Brightdesk-Lists/);
});
