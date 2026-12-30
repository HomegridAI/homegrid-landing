#!/usr/bin/env node
// Put pictures for a pull request in your FORK, on a branch of their own (evidence/<name>), so they never become part of the code.
//   node tools/evidence.mjs <short-name> before.png after.png        shows what would be uploaded
//   node tools/evidence.mjs <short-name> before.png after.png --send uploads and prints the lines for the pull request
import { readFileSync, statSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { spawnSync } from 'node:child_process';

const send = process.argv.includes('--send'), [name, ...files] = process.argv.slice(2).filter((a) => a !== '--send');
const stop = (why) => { console.error(why); process.exit(1); };
if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(name ?? '') || !files.length) stop('usage: node tools/evidence.mjs <short-name> <pictures...> [--send]');
const git = (args, input) => { const r = spawnSync('git', args, { input, maxBuffer: 1 << 28 }); if (r.status !== 0) stop(`git ${args[0]} failed: ${r.stderr}`); return r.stdout.toString().trim(); };
const where = /github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?$/.exec(git(['remote', 'get-url', 'origin']));
if (!where) stop('"origin" is not on GitHub.');
if (where[1].toLowerCase() === 'homegridai') stop('"origin" is the main repository. Work in your own fork.');
const names = new Set(), pictures = files.map((f) => {
  const n = basename(f).toLowerCase().replace(/[^a-z0-9.-]+/g, '-'), size = statSync(f).size, data = readFileSync(f);
  if (!['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(extname(n))) stop(`${f} is not a picture.`);
  if (size > 5e6) stop(`${f} is larger than 5 MB.`);
  if (names.has(n)) stop(`Two pictures are called ${n}.`); names.add(n);
  if (/GPS|<x:xmpmeta|Exif\0/.test(data.toString('latin1', 0, Math.min(size, 200000)))) stop(`${f} carries hidden details (camera, place or program). Save it again as a plain PNG screenshot.`);
  return { n, size, data };
});
console.log(`To ${where[1]}/${where[2]}, branch evidence/${name}. Everyone who can read your fork can see them, the owner too:`);
for (const p of pictures) console.log(`  ${p.n}  ${Math.ceil(p.size / 1024)} KB`);
if (!send) { console.log('Nothing was uploaded. Show the pictures to your person: only made-up names and data? Then run it again with --send.'); process.exit(0); }
const tree = git(['mktree'], pictures.map((p) => `100644 blob ${git(['hash-object', '-w', '--stdin'], p.data)}\t${p.n}\n`).join(''));
const commit = git(['commit-tree', tree, '-m', `Pictures for ${name}`]);
git(['push', '--force-with-lease', 'origin', `${commit}:refs/heads/evidence/${name}`]);
console.log('\nFor the part "Pictures":');
for (const p of pictures) console.log(`![${p.n.replace(/\.[a-z]+$/, '')}](https://github.com/${where[1]}/${where[2]}/blob/${commit}/${p.n}?raw=true)`);
