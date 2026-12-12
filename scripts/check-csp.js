#!/usr/bin/env node
/**
 * Every inline <script> in public/index.html must be allowed by its sha256 in
 * both Content-Security-Policies, the meta tag in index.html and CSP_HEADER in
 * server.js, and neither may allow a hash that matches no script.
 *
 * Why: a CSP hash covers the script's exact text, whitespace included. The
 * theme script was reformatted in 89dfc6a (2026-08-07) and its hash was not
 * updated, so every browser blocked it from then on: the saved theme came on
 * only once app.js ran, and nothing failed, so nothing said so. This fails.
 *
 * Run: npm run check:csp
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
const server = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');

const sha256 = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('base64');
const hashesIn = (policy) =>
  new Set([...policy.matchAll(/'sha256-([A-Za-z0-9+/=]+)'/g)].map((m) => m[1]));

const problems = [];
const meta = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/);
const header = server.match(/const CSP_HEADER = \[([\s\S]*?)\]\.join/);
if (!meta) problems.push('index.html: no Content-Security-Policy meta tag found');
if (!header) problems.push('server.js: no CSP_HEADER array found');

let count = 0;
if (meta && header) {
  const policies = [
    ['the meta CSP in index.html', hashesIn(meta[1])],
    ['CSP_HEADER in server.js', hashesIn(header[1])],
  ];
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
  count = scripts.length;
  const present = new Set();
  for (const m of scripts) {
    const hash = sha256(m[1]);
    present.add(hash);
    const line = html.slice(0, m.index).split('\n').length;
    for (const [where, allowed] of policies)
      if (!allowed.has(hash))
        problems.push(`index.html:${line}: inline script sha256-${hash} is not allowed by ${where}`);
  }
  for (const [where, allowed] of policies)
    for (const hash of allowed)
      if (!present.has(hash))
        problems.push(`${where} allows sha256-${hash}, which matches no inline script`);
}

if (problems.length) {
  console.error('CSP check failed:\n  ' + problems.join('\n  '));
  console.error("Put each inline script's current hash in both policies, and drop any stale one.");
  process.exit(1);
}
console.log(`CSP check: ${count} inline script(s) in index.html, each allowed by its hash in both policies.`);
