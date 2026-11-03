import { writeFile } from 'node:fs/promises';
import { buildAuditReport, classifyHttpResult, NOT_CREATED, REPOSITORIES } from './audit-core.mjs';

const owner = process.env.GITHUB_OWNER ?? 'connormolloy12';
const token = process.env.BRIGHTDESK_ECOSYSTEM_READ || process.env.GITHUB_TOKEN || '';
const tokenConfigured = Boolean(process.env.BRIGHTDESK_ECOSYSTEM_READ);
const headers = {
  accept: 'application/vnd.github+json',
  'x-github-api-version': '2022-11-28',
  'user-agent': 'Brightdesk-AI-read-only-auditor'
};
if (token) headers.authorization = 'Bearer ' + token;

async function request(path) {
  return fetch('https://api.github.com' + path, { headers });
}
async function inspectRepository(repo) {
  const path = '/repos/' + owner + '/' + repo.name;
  try {
    const response = await request(path);
    const status = classifyHttpResult(response.status);
    if (status !== 'ok') return {
      name: repo.name, status, visibility: 'unknown',
      reason: 'GitHub API returned HTTP ' + response.status
    };
    const metadata = await response.json();
    const rootResponse = await request(path + '/contents?ref=' + encodeURIComponent(metadata.default_branch));
    const rootEntries = rootResponse.ok ? (await rootResponse.json()).map((entry) => entry.name).slice(0, 40) : [];
    return {
      name: repo.name, status: 'ok',
      visibility: metadata.private ? 'private' : 'public',
      defaultBranch: metadata.default_branch,
      archived: metadata.archived,
      updatedAt: metadata.updated_at,
      rootEntries
    };
  } catch (error) {
    return {
      name: repo.name, status: 'error', visibility: 'unknown',
      reason: error instanceof Error ? error.message : 'Unknown network error'
    };
  }
}
const results = [];
for (const repo of REPOSITORIES) results.push(await inspectRepository(repo));
const report = buildAuditReport({
  checkedAt: new Date().toISOString(), results,
  notCreated: NOT_CREATED, tokenConfigured
});
await writeFile('brightdesk-audit-report.md', report, 'utf8');
console.log(report);
if (results.some((item) => item.status === 'error')) process.exitCode = 1;
