// Posts the Board check report as one pull request comment, and updates it on each push.
// Public repositories only. Never fails the job: if it can't comment, it says why and moves on.
'use strict';
const fs = require('fs');
const path = require('path');

const MARKER = '<!-- impedora-board-check -->';
const MAX = 60000; // GitHub's comment limit is 65536 characters
const SITE = 'https://impedora.com/board-check/';
const notice = (m) => console.log(`::notice title=Board check comment::${m}`);

async function main() {
  const event = process.env.GITHUB_EVENT_NAME;
  if (event !== 'pull_request' && event !== 'pull_request_target') return;
  const payload = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const pr = payload.pull_request;
  if (!pr) return;
  if (payload.repository && payload.repository.private) {
    console.log('Board check: private repository, no pull request comment.');
    return;
  }
  const token = process.env.IMPEDORA_TOKEN;
  if (!token) {
    notice('No token, so the report was not posted on the pull request.');
    return;
  }

  const dir = process.env.REPORT_DIR;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
  let reports = files
    .map((f) =>
      fs.readFileSync(path.join(dir, f), 'utf8')
        .split('\n')
        .filter((l) => !l.startsWith('::'))
        .join('\n')
        .trim()
    )
    .filter(Boolean)
    .join('\n\n---\n\n');
  if (!reports) return;

  const repo = process.env.GITHUB_REPOSITORY;
  const server = process.env.GITHUB_SERVER_URL || 'https://github.com';
  const run = `${server}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`;
  if (reports.length > MAX) {
    reports = reports.slice(0, MAX) + `\n\n…the rest is in the [run summary](${run}).`;
  }
  const footer =
    `<sub>Checked by [Impedora Board check](${SITE}?utm_source=github&utm_medium=pr_comment) on every push. ` +
    `Free to add to your own KiCad repo: [impedora/board-check](https://github.com/impedora/board-check)</sub>`;
  const body = `${MARKER}\n${reports}\n\n${footer}\n`;

  const api = process.env.GITHUB_API_URL || 'https://api.github.com';
  const headers = {
    authorization: `Bearer ${token}`,
    accept: 'application/vnd.github+json',
    'content-type': 'application/json',
    'user-agent': 'impedora-board-check',
    'x-github-api-version': '2022-11-28',
  };
  const issue = `${api}/repos/${repo}/issues/${pr.number}/comments`;

  let existing = null;
  for (let page = 1; page <= 10 && !existing; page++) {
    const r = await fetch(`${issue}?per_page=100&page=${page}`, { headers });
    if (!r.ok) break;
    const list = await r.json();
    existing = list.find((c) => c.body && c.body.startsWith(MARKER) && c.user && c.user.type === 'Bot');
    if (list.length < 100) break;
  }

  const r = existing
    ? await fetch(`${api}/repos/${repo}/issues/comments/${existing.id}`, { method: 'PATCH', headers, body: JSON.stringify({ body }) })
    : await fetch(issue, { method: 'POST', headers, body: JSON.stringify({ body }) });

  if (r.ok) {
    console.log(`Board check: ${existing ? 'updated' : 'posted'} the report on pull request #${pr.number}.`);
  } else if (r.status === 403 || r.status === 404) {
    const fork = pr.head && pr.base && pr.head.repo && pr.head.repo.full_name !== pr.base.repo.full_name;
    notice(
      fork
        ? 'Pull requests from forks get a read-only token, so the report is in the run summary instead of a comment.'
        : 'To get the report as a pull request comment, add "permissions: pull-requests: write" to the workflow.'
    );
  } else {
    notice(`Could not comment on the pull request (HTTP ${r.status}). The report is in the run summary.`);
  }
}

main().catch((e) => notice(`Could not comment on the pull request: ${e.message}`));
