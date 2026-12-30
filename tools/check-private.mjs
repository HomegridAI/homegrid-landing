#!/usr/bin/env node
// Scan a tree (or a range of commit messages) for things that must not be
// published: private network addresses, tailnet names, key and token shapes,
// private key blocks, e-mail addresses, MAC addresses, AI co-author trailers,
// and any extra words the maintainer keeps outside the repo.
//
// This file carries NO private values. The extra words come from files named in
// the HOMEGRID_PRIVATE_WORDS environment variable (one term per line, '#' starts
// a comment, several files separated by the platform path delimiter). If the
// variable is set and a file is missing, the scan fails closed (exit 2).
//
// Usage:
//   node tools/check-private.mjs [--root DIR] [--only SUBDIR]... [--allow FILE] [--commits RANGE] [--list-rules]
//
// This file is copied into every HomeGrid repo. Its allow file defaults to check-private.allow NEXT TO this script, and its paths are
// relative to --root, so each repo carries its own allow file.
//
// Exit codes: 0 clean, 1 findings, 2 usage or configuration error.
// Findings print file, line number, rule and the line with every match replaced by
// [rule-name]. Matched text itself is never printed.
//
// Allowed lines: FILE (default <root>/tools/check-private.allow if it exists) holds
// one entry per line:   <rule> <path relative to root> <8-hex sha1 of the trimmed line | *> <reason>
// A path ending in '/' matches every file under it; '*' allows every line of the match.
// A hash of '~PREFIX' allows a line whose matches of that rule all start with PREFIX (for invented address blocks).
// The reason is required. Entries that match nothing are reported as stale.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, delimiter, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
function arg(name, fallback) {
  const i = args.indexOf(name);
  if (i === -1) return fallback;
  return args[i + 1];
}
if (args.includes('--list-rules')) {
  for (const r of RULES) console.log(r.name.padEnd(22), r.about);
  process.exit(0);
}

const ROOT = resolve(arg('--root', process.cwd()));
const ONLY = args.flatMap((a, i) => (a === '--only' ? [args[i + 1]] : [])).filter(Boolean);
const COMMITS = arg('--commits', null);

// Each rule: name, regex (global), what it means. Documentation ranges are not flagged.
const RULES = [
  {
    name: 'private-ipv4',
    about: 'RFC1918 or tailnet (CGNAT 100.64/10) address; documentation ranges are allowed',
    re: /(?<![\d.])(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3})(?![\d]|\.\d)(?!\/(?:8|10|12|16)\b)/g,
  },
  {
    name: 'tailnet-name',
    about: 'tailnet machine id (tailXXXXXX) or a name under one; the bare public suffix .ts.net is not private',
    re: /\btail[0-9a-f]{6}\b|\.tail[0-9a-f]{6}\.ts\.net\b/g,
  },
  {
    name: 'mac-address',
    about: 'hardware (MAC) address written with : or -',
    re: /(?<![0-9A-Fa-f:])(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}(?![0-9A-Fa-f:])/g,
  },
  {
    name: 'key-block',
    about: 'PEM private key block',
    re: /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/g,
  },
  {
    name: 'key-token',
    about: 'shape of a known API key, token or JWT',
    re: /\bsk-ant-[A-Za-z0-9_-]{20,}|\bsk-[A-Za-z0-9]{32,}|\bsk_(?:live|test)_[A-Za-z0-9]{16,}|\bAKIA[0-9A-Z]{16}\b|\bxox[abposr]-[0-9A-Za-z-]{10,}|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{20,}|\bAIza[0-9A-Za-z_-]{30,}|\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
  },
  {
    name: 'secret-assignment',
    about: 'a key, token, secret or password assigned a long literal value',
    re: /(?:api[_-]?key|secret|token|password|passwd)["']?\s*[:=]\s*["'][^"'\s]{16,}["']/gi,
  },
  {
    name: 'email-address',
    about: 'e-mail address (example domains and placeholders are allowed)',
    re: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@(?!example\.|invalid\b|localhost\b)[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g,
  },
];

const TRAILER_RULE = {
  name: 'ai-coauthor-trailer',
  about: 'AI co-author or "generated with" line in a commit message',
  re: /^\s*co-authored-by:.*\b(?:claude|anthropic|copilot|openai|chatgpt|gpt|gemini|cursor)\b|generated with \[?claude|noreply@anthropic\.com/gim,
};

// Extra words from files outside the repo.
function loadWords() {
  const spec = process.env.HOMEGRID_PRIVATE_WORDS;
  if (!spec) return { terms: [], files: 0 };
  const terms = [];
  const files = spec.split(delimiter).filter(Boolean);
  for (const f of files) {
    let text;
    try {
      text = readFileSync(f, 'utf8');
    } catch (e) {
      console.error(`check-private: cannot read word list named in HOMEGRID_PRIVATE_WORDS (${e.code || 'error'}); refusing to pass`);
      process.exit(2);
    }
    for (const raw of text.split(/\r?\n/)) {
      const t = raw.trim();
      if (!t || t.startsWith('#')) continue;
      terms.push(t);
    }
  }
  return { terms: [...new Set(terms)], files: files.length };
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildWordRule(terms) {
  if (!terms.length) return null;
  // Longest first so a long term wins over a shorter term inside it.
  const sorted = [...terms].sort((a, b) => b.length - a.length);
  const alt = sorted.map(escapeRe).join('|');
  return { name: 'private-word', about: 'term from the private word list', re: new RegExp(`(?<![A-Za-z0-9])(?:${alt})(?![A-Za-z0-9])`, 'gi') };
}

function listFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules' || name === '.next') continue;
    const p = join(dir, name);
    const st = statSync(p, { throwIfNoEntry: false });
    if (!st) continue;
    if (st.isDirectory()) listFiles(p, out);
    else if (st.isFile()) out.push(p);
  }
  return out;
}

function sha8(s) {
  return createHash('sha1').update(s).digest('hex').slice(0, 8);
}

function loadAllow(file) {
  const entries = [];
  if (!file || !existsSync(file)) return entries;
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((raw, i) => {
    const t = raw.trim();
    if (!t || t.startsWith('#')) return;
    const m = t.match(/^(\S+)\s+(\S+)\s+([0-9a-f]{8}|\*|~\S+)\s+(.+)$/);
    if (!m) {
      console.error(`check-private: bad allow entry at ${file}:${i + 1} (need: rule path hash8 reason)`);
      process.exit(2);
    }
    entries.push({ rule: m[1], path: m[2], hash: m[3], reason: m[4], used: false, at: i + 1 });
  });
  return entries;
}

const DOC_MAC_LINE = /\b(?:0{2}(?:[:-]0{2}){5}|02(?:[:-]00){4}[:-][0-9A-Fa-f]{2})\b/;
function hasRealMac(line) {
  const re = /(?<![0-9A-Fa-f:])(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}(?![0-9A-Fa-f:])/g;
  for (const m of line.matchAll(re)) {
    const v = m[0].toLowerCase().replace(/-/g, ':');
    if (!/^(00:00:00:00:00:00|02:00:00:00:00:[0-9a-f]{2})$/.test(v)) return true;
  }
  return false;
}

// True when every match of rule `name` on the line starts with `prefix` (used for invented address blocks).
function allMatchesStartWithAny(line, rules, name, prefixes) {
  const r = rules.find((x) => x.name === name);
  if (!r) return false;
  r.re.lastIndex = 0;
  let m, any = false;
  while ((m = r.re.exec(line)) !== null) {
    if (m[0].length === 0) { r.re.lastIndex++; continue; }
    any = true;
    if (!prefixes.some((p) => m[0].startsWith(p))) return false;
  }
  return any;
}

function maskLine(line, rules) {
  const spans = [];
  for (const r of rules) {
    r.re.lastIndex = 0;
    let m;
    while ((m = r.re.exec(line)) !== null) {
      if (m[0].length === 0) { r.re.lastIndex++; continue; }
      spans.push([m.index, m.index + m[0].length, r.name]);
    }
  }
  if (!spans.length) return { masked: line, names: [] };
  spans.sort((a, b) => a[0] - b[0]);
  let out = '';
  let pos = 0;
  const names = new Set();
  for (const [s, e, n] of spans) {
    if (s < pos) continue;
    out += line.slice(pos, s) + `[${n}]`;
    names.add(n);
    pos = e;
  }
  out += line.slice(pos);
  return { masked: out, names: [...names] };
}

function main() {
  if (!existsSync(ROOT)) {
    console.error('check-private: root does not exist');
    process.exit(2);
  }
  const { terms, files: wordFiles } = loadWords();
  const wordRule = buildWordRule(terms);
  const rules = wordRule ? [...RULES, wordRule] : RULES;

  const allowFile = arg('--allow', join(dirname(fileURLToPath(import.meta.url)), 'check-private.allow'));
  const allow = loadAllow(allowFile);

  const findings = [];
  const allowed = [];
  const allFiles = ONLY.length ? ONLY.flatMap((d) => (existsSync(join(ROOT, d)) ? listFiles(join(ROOT, d)) : [])) : listFiles(ROOT);
  for (const file of allFiles) {
    const rel = relative(ROOT, file).split(sep).join('/');
    const buf = readFileSync(file);
    // Binary files are scanned as latin1 too (catches ASCII strings in metadata); they
    // are also counted so a reviewer checks images and archives by eye.
    const text = buf.toString('latin1');
    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      if (line.length === 0) return;
      const { masked, names: raw } = maskLine(line, rules);
      // Documentation MACs (all zeros, or the 02:00:00:00:00:xx example) are not hardware.
      const names = raw.filter((n) => n !== 'mac-address' || !DOC_MAC_LINE.test(line) || hasRealMac(line));
      if (!names.length) return;
      const trimmed = line.trim();
      for (const n of names) {
        const pathOk = (a) => a.rule === n && (a.path.endsWith('/') ? rel.startsWith(a.path) : a.path === rel);
        const prefixes = allow.filter((a) => pathOk(a) && a.hash.startsWith('~')).map((a) => a.hash.slice(1));
        const byPrefix = prefixes.length && allMatchesStartWithAny(line, rules, n, prefixes) ? allow.find((a) => pathOk(a) && a.hash.startsWith('~')) : null;
        if (byPrefix) for (const a of allow) if (pathOk(a) && a.hash.startsWith('~')) a.used = true;
        const hit = byPrefix || allow.find((a) => pathOk(a) && (a.hash === '*' || a.hash === sha8(trimmed)));
        if (hit) {
          hit.used = true;
          allowed.push({ rel, line: i + 1, rule: n, reason: hit.reason });
        } else {
          findings.push({ rel, line: i + 1, rule: n, text: masked.trim().slice(0, 180) });
        }
      }
    });
  }

  const binaries = allFiles.filter((f) => /[\x00]/.test(readFileSync(f).subarray(0, 8000).toString('latin1')));
  const stale = allow.filter((a) => !a.used);

  // Commit messages in a range.
  const commitFindings = [];
  if (COMMITS) {
    const log = spawnSync('git', ['-C', ROOT, 'log', '--format=%H%x1f%B%x1e', COMMITS], { encoding: 'utf8' });
    if (log.status !== 0) {
      console.error(`check-private: git log failed for range ${COMMITS}`);
      process.exit(2);
    }
    for (const rec of log.stdout.split('\x1e')) {
      const [sha, body] = rec.split('\x1f');
      if (!sha || !sha.trim()) continue;
      const bodyRe = TRAILER_RULE.re;
      bodyRe.lastIndex = 0;
      if (bodyRe.test(body || '')) commitFindings.push({ sha: sha.trim().slice(0, 12), rule: TRAILER_RULE.name });
      bodyRe.lastIndex = 0;
    }
  }

  const summary = `scanned ${allFiles.length} files, ${binaries.length} binary, ${terms.length} private terms from ${wordFiles} file(s), ${allowed.length} allowed line hit(s)`;
  for (const f of findings) console.log(`${f.rel}:${f.line}  ${f.rule}  ${f.text}`);
  for (const c of commitFindings) console.log(`commit ${c.sha}  ${c.rule}`);
  for (const s of stale) console.log(`stale allow entry at ${relative(ROOT, allowFile)}:${s.at} (${s.rule} ${s.path}) matches nothing`);
  if (binaries.length) {
    console.log('binary files (review by eye, content not shown):');
    for (const b of binaries) console.log('  ' + relative(ROOT, b).split(sep).join('/'));
  }
  const bad = findings.length + commitFindings.length + stale.length;
  console.log(bad ? `FAIL: ${bad} finding(s); ${summary}` : `OK: ${summary}`);
  process.exit(bad ? 1 : 0);
}

main();
