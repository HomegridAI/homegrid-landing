#!/usr/bin/env node
// Is a pull request complete? Checks the text and the list of changed files. It never runs anything from the pull request.
//   node .github/scripts/check-pr.mjs --body pr.md [--title "[hgcode] ..."] [--base upstream/main]     on your computer, before sending
//   node .github/scripts/check-pr.mjs --github                                                        in the workflow: also labels and comments
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const KINDS = ['install-fix', 'fix', 'feature'];
export const OURS = ['hgcode-direct', ...KINDS, 'touches-bones', 'changes-screens', 'needs-evidence', 'ready-for-review'];
const SECTIONS = ['What was wrong or missing', 'Why this is the right change', 'What I changed', 'How it was tested', 'Not tested', 'Pictures', 'Bones', 'Before sending'];
const FILLER = ['System and version, the commands, and their real output. For program code: the new test failing before and passing after.',
  'Before and after for anything people see, or: No visible change.', '(Or: which one, why, and where the owner agreed.)'];

/** rules: { ui, bones, code, tests, install }: lists of regular expressions for paths. files: [{ path, status }] */
export function check({ title = '', body = '', files = [], rules = {} }) {
  const problems = [], labels = new Set();
  const text = String(body ?? '').replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
  const hit = (name) => files.filter((f) => (rules[name] ?? []).some((r) => new RegExp(r).test(f.path)));
  const parts = {};
  for (const block of text.split(/^## /m).slice(1)) { const [head, ...rest] = block.split('\n'); parts[head.trim()] = rest.join('\n').trim(); }
  const said = (name) => FILLER.reduce((t, f) => t.replace(f, ''), parts[name] ?? '').trim();

  if (/^\s*\[hgcode\]/i.test(title)) labels.add('hgcode-direct');
  const kind = /^Kind:[ \t]*(.*)$/m.exec(text)?.[1].trim().toLowerCase();
  if (KINDS.includes(kind)) labels.add(kind); else problems.push(`"Kind:" must be one of: ${KINDS.join(', ')}.`);

  for (const name of SECTIONS) {
    if (!(name in parts)) problems.push(`The part "${name}" is missing.`);
    else if (name !== 'Before sending' && said(name).length < (name === 'Bones' || name === 'Not tested' || name === 'Pictures' ? 3 : 20)) problems.push(`The part "${name}" is empty or too short.`);
  }
  if (said('How it was tested') && !/`/.test(said('How it was tested'))) problems.push('"How it was tested" shows no command or output. Put them between back quotes.');
  const open = (parts['Before sending'] ?? '').match(/- \[ \]/g)?.length ?? 0, done = (parts['Before sending'] ?? '').match(/- \[x\]/gi)?.length ?? 0;
  if (open || done < 6) problems.push('Not every box under "Before sending" is ticked.');

  const pictures = (said('Pictures').match(/!\[[^\]]*\]\([^)\s]+\)|<img\s[^>]*src=/g) ?? []).length;
  if (hit('ui').length) {
    labels.add('changes-screens');
    if (pictures < 2) problems.push('Files that people see were changed: "Pictures" needs at least two pictures (before and after, or phone and desktop for a new screen).');
  }
  if (hit('bones').length) {
    labels.add('touches-bones');
    if (/^not touched\.?$/i.test(said('Bones'))) problems.push(`"Bones" says not touched, but this changes: ${hit('bones').slice(0, 5).map((f) => f.path).join(', ')}. Say why, and where the owner agreed.`);
  }
  const code = hit('code').filter((f) => f.status !== 'removed' && !hit('tests').includes(f));
  if (code.length && !hit('tests').some((f) => f.status !== 'removed')) problems.push('Program code was changed without a new or changed test.');
  if (kind === 'install-fix') {
    if (!files.some((f) => f.status === 'added' && /^docs\/install-fixes\/\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md$/.test(f.path))) problems.push('An install fix needs a new file docs/install-fixes/YYYY-MM-DD-short-name.md.');
    if (!hit('install').length) problems.push('An install fix must also correct the step itself (guide, prompt or script), not only the notes.');
  }
  labels.add(problems.length ? 'needs-evidence' : 'ready-for-review');
  return { problems, labels: [...labels] };
}

export const comment = ({ problems }) => '<!-- homegrid-pr-check -->\n' + (problems.length
  ? `**Not complete yet.** AGENTS.md says what each part needs.\n\n${problems.map((p) => `- ${p}`).join('\n')}\n\nEdit the text or push to the same branch; this check runs again by itself.`
  : '**Complete.** The text, tests and pictures asked for are there. That is not a review: the owner reads the change and decides.');

const rulesFile = () => JSON.parse(readFileSync(new URL('../pr-rules.json', import.meta.url), 'utf8'));
const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? undefined : process.argv[i + 1]; };

async function github() {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')), pr = event.pull_request, repo = event.repository.full_name;
  const api = async (path, method = 'GET', data) => {
    const r = await fetch(`${process.env.GITHUB_API_URL}/repos/${repo}${path}`, { method, headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' }, body: data && JSON.stringify(data) });
    if (!r.ok && !(method === 'DELETE' && r.status === 404)) throw new Error(`${method} ${path}: ${r.status}`);
    return r.status === 204 ? null : r.json();
  };
  const all = async (path) => { const out = []; for (let p = 1; p <= 30; p++) { const page = await api(`${path}?per_page=100&page=${p}`); out.push(...page); if (page.length < 100) break; } return out; };
  const files = (await all(`/pulls/${pr.number}/files`)).map((f) => ({ path: f.filename, status: f.status }));
  const result = check({ title: pr.title, body: pr.body, files, rules: rulesFile() });
  const have = (await all(`/issues/${pr.number}/labels`)).map((l) => l.name);
  for (const l of have.filter((l) => OURS.includes(l) && !result.labels.includes(l))) await api(`/issues/${pr.number}/labels/${encodeURIComponent(l)}`, 'DELETE');
  const add = result.labels.filter((l) => !have.includes(l)); if (add.length) await api(`/issues/${pr.number}/labels`, 'POST', { labels: add });
  const mine = (await all(`/issues/${pr.number}/comments`)).find((c) => c.user?.type === 'Bot' && c.body?.startsWith('<!-- homegrid-pr-check -->'));
  if (!mine) await api(`/issues/${pr.number}/comments`, 'POST', { body: comment(result) });
  else if (mine.body !== comment(result)) await api(`/issues/comments/${mine.id}`, 'PATCH', { body: comment(result) });
  return result;
}

function local() {
  const base = arg('--base') ?? 'upstream/main', bodyFile = arg('--body');
  if (!bodyFile) { console.error('usage: check-pr.mjs --body FILE [--title TEXT] [--base upstream/main]'); process.exit(2); }
  const git = spawnSync('git', ['diff', '--name-status', '--no-renames', `${base}...HEAD`], { encoding: 'utf8' });
  if (git.status !== 0) { console.error(`git could not compare with ${base}. Run "git fetch upstream", or name another with --base.`); process.exit(2); }
  const files = git.stdout.trim().split('\n').filter(Boolean).map((l) => { const [s, ...p] = l.split('\t'); return { path: p.join('\t'), status: s === 'A' ? 'added' : s === 'D' ? 'removed' : 'modified' }; });
  return check({ title: arg('--title') ?? '[hgcode]', body: readFileSync(bodyFile, 'utf8'), files, rules: rulesFile() });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = process.argv.includes('--github') ? await github() : local();
  console.log(r.problems.length ? r.problems.map((p) => `- ${p}`).join('\n') : 'Complete.'); console.log(`Labels: ${r.labels.join(', ')}`);
  process.exit(r.problems.length ? 1 : 0);
}
