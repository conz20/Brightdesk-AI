export const REPOSITORIES = Object.freeze([
  { name: 'Brightdesk-suite', app: 'Suite', private: true },
  { name: 'Brightdesk-Pages', app: 'Pages', private: false },
  { name: 'Brightdesk-Sheets', app: 'Sheets', private: true },
  { name: 'Brightdesk-Decks', app: 'Decks', private: true },
  { name: 'Brightdesk-Notes', app: 'Notes', private: true },
  { name: 'Brightdesk-Database', app: 'Database', private: true },
  { name: 'Brightdesk-Forms', app: 'Forms', private: true }
]);
export const NOT_CREATED = Object.freeze([
  'Brightdesk-Lists', 'Brightdesk-Planner', 'Brightdesk-To-Do', 'Brightdesk-Workspace'
]);
export function classifyHttpResult(status) {
  if (status >= 200 && status < 300) return 'ok';
  if (status === 403 || status === 404) return 'inaccessible';
  return 'error';
}
export function normalizeInventory(results) {
  const byName = new Map(results.map((item) => [item.name, item]));
  return {
    known: REPOSITORIES.map((repo) => ({ ...repo, ...(byName.get(repo.name) ?? { status: 'not-checked' }) })),
    notCreated: [...NOT_CREATED]
  };
}
export function buildAuditReport({ checkedAt, results, notCreated, tokenConfigured }) {
  const lines = ['# Brightdesk ecosystem audit', '', 'Checked: ' + checkedAt, '',
    'Cross-repository read credential: ' + (tokenConfigured ? 'configured' : 'NOT CONFIGURED'), ''];
  for (const item of results) {
    const detail = item.status === 'ok'
      ? 'private=' + (item.visibility === 'private') + '; default branch=' + item.defaultBranch + '; root files=' + ((item.rootEntries ?? []).join(', ') || 'none')
      : (item.reason ?? 'No further detail');
    lines.push('- **' + item.name + '** — ' + item.status + ': ' + detail);
  }
  lines.push('', '## Repositories not yet created');
  for (const name of notCreated) lines.push('- ' + name);
  if (!tokenConfigured) lines.push('', '## Required setup',
    'Add a fine-grained, read-only GitHub token as the BRIGHTDESK_ECOSYSTEM_READ Actions secret in this private repository.',
    'Grant access only to the Brightdesk repositories that should be audited, with Contents: Read-only and Metadata: Read-only.',
    'Until then, private repositories other than this repository cannot be inspected by this workflow.');
  lines.push('', '## Safety',
    'This audit only reads repository metadata and root directory listings. It does not clone, change files, open pull requests, merge, publish, or access secrets.');
  return lines.join('\n') + '\n';
}
