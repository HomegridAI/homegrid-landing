import test from 'node:test';
import assert from 'node:assert/strict';
import { check, comment } from './check-pr.mjs';
const rules = { ui: ['^site/'], bones: ['^compose\\.yml$'], code: ['\\.m?js$'], tests: ['\\.test\\.js$'], install: ['^docs/INSTALL\\.md$'] };
const body = ({ kind = 'fix', pictures = 'No visible change.', bones = 'Not touched.', tested = 'macOS 27: `npm test`, 12 pass; the new test failed before.', tick = 'x' } = {}) => `Kind: ${kind}
Made by: a person

## What was wrong or missing
The port was taken and the start failed without a reason.
## Why this is the right change
It says which program uses the port, on every system.
## What I changed
One check before the start, one line in the guide.
## How it was tested
${tested}
## Not tested
Windows.
## Pictures
${pictures}
## Bones
${bones}
## Before sending
${Array(6).fill(`- [${tick}] a`).join('\n')}
`;
const js = [{ path: 'a.js', status: 'modified' }, { path: 'a.test.js', status: 'added' }];
const run = (o, files = js, title = '[hgcode] x') => check({ title, body: body(o), files, rules });
const has = (r, re) => assert.ok(r.problems.some((p) => re.test(p)), JSON.stringify(r.problems));

test('a complete fix is ready and tagged', () => { const r = run(); assert.deepEqual(r.problems, []); assert.deepEqual(r.labels, ['hgcode-direct', 'fix', 'ready-for-review']); });
test('a person\'s pull request is not tagged as an agent\'s', () => assert.ok(!run({}, js, 'x').labels.includes('hgcode-direct')));
test('the empty template is refused', async () => {
  const { readFileSync } = await import('node:fs');
  const r = check({ title: '', body: readFileSync(new URL('../pull_request_template.md', import.meta.url), 'utf8'), files: js, rules });
  for (const s of ['Kind', 'What was wrong', 'Why this', 'What I changed', 'How it was tested', 'Not tested', 'Pictures', 'Before sending']) has(r, new RegExp(s));
  assert.ok(r.labels.includes('needs-evidence'));
});
test('no text at all does not crash', () => assert.ok(check({ title: null ?? '', body: null, files: [], rules }).problems.length > 5));
test('text hidden in a comment does not count', () => { const r = check({ title: '', body: body().replace('Windows.', '<!-- Windows. -->'), files: js, rules }); has(r, /Not tested/); });
test('code needs a test, removed tests do not count', () => { has(run({}, [js[0]]), /without a new or changed test/); has(run({}, [js[0], { path: 'a.test.js', status: 'removed' }]), /without/); });
test('screens need two pictures', () => {
  const f = [{ path: 'site/index.html', status: 'modified' }]; has(run({}, f), /two pictures/); has(run({ pictures: '![b](x.png)' }, f), /two pictures/);
  const r = run({ pictures: '![before](a.png)\n![after](b.png)' }, f); assert.deepEqual(r.problems, []); assert.ok(r.labels.includes('changes-screens'));
});
test('bones must be explained', () => { const f = [{ path: 'compose.yml', status: 'modified' }]; const r = run({}, f); has(r, /Bones/); assert.ok(r.labels.includes('touches-bones')); assert.deepEqual(run({ bones: 'The ports line. The owner agreed in #4.' }, f).problems, []); });
test('an install fix needs the note and the corrected step', () => {
  const note = { path: 'docs/install-fixes/2026-12-30-port.md', status: 'added' }, step = { path: 'docs/INSTALL.md', status: 'modified' };
  has(run({ kind: 'install-fix' }, [step]), /new file/); has(run({ kind: 'install-fix' }, [note]), /correct the step/); assert.deepEqual(run({ kind: 'install-fix' }, [note, step]).problems, []);
});
test('unticked boxes, missing commands and unknown kinds are refused', () => { has(run({ tick: ' ' }), /ticked/); has(run({ tested: 'I tried it and it was fine for me.' }), /no command/); has(run({ kind: 'idea' }), /Kind/); });
test('the comment never repeats the text of the pull request', () => assert.ok(!comment(run({ kind: '@everyone <script>' })).includes('script')));
