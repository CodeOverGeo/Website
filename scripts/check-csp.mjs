// Runs last in `npm run build` (and so in CI). Fails the build if any
// prerendered page under dist/personal-portfolio/browser would not be covered
// by the strict CSP that scripts/add-csp.mjs adds:
//
//   - the page has no CSP <meta> tag, or more than one
//   - script-src lacks 'strict-dynamic', or frame-ancestors is in the meta tag
//     (browsers ignore it there; it belongs in the firebase.json header)
//   - an inline executable <script> is not covered by a hash in the policy
//   - a <script src> is still in the markup (it would be blocked)
//   - an inline on* event handler is in the markup (it would be blocked)
//
// It checks the final files independently of add-csp.mjs, so a reordered
// build script, a new Angular inline script or a skipped step surfaces here.
//
// Usage: node scripts/check-csp.mjs [outputDir]
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const OUT = process.argv[2] ?? 'dist/personal-portfolio/browser';
const META_RE = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/g;
const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
const NOT_EXECUTED = /\stype="(?!module"|text\/javascript")[^"]*"/;

function pages(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return pages(path);
    return name === 'index.html' ? [path] : [];
  });
}

function problems(html) {
  const found = [];
  const metas = [...html.matchAll(META_RE)];
  if (metas.length !== 1) return [`expected 1 CSP meta tag, found ${metas.length}`];

  const policy = metas[0][1];
  const scriptSrc = policy.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src ')) ?? '';
  if (!scriptSrc.includes("'strict-dynamic'")) found.push("script-src lacks 'strict-dynamic'");
  if (/frame-ancestors/.test(policy)) found.push('frame-ancestors belongs in the firebase.json header');

  for (const [, attrs, body] of html.matchAll(SCRIPT_RE)) {
    if (/\ssrc=/.test(attrs)) {
      found.push(`<script${attrs}> loads by src and would be blocked`);
      continue;
    }
    if (NOT_EXECUTED.test(attrs)) continue;
    const digest = createHash('sha256').update(body, 'utf8').digest('base64');
    if (!scriptSrc.includes(`'sha256-${digest}'`)) {
      found.push(`inline script not in script-src: ${body.trim().slice(0, 60)}…`);
    }
  }

  const tags = html.replace(SCRIPT_RE, '').match(/<[a-z][^>]*\son[a-z]+=[^>]*>/gi) ?? [];
  for (const tag of tags) found.push(`inline event handler would be blocked: ${tag.slice(0, 80)}`);
  return found;
}

const list = pages(OUT);
if (!list.length) {
  console.error(`check-csp: no index.html under ${OUT}; run ng build first`);
  process.exit(1);
}
let failed = false;
for (const page of list) {
  for (const problem of problems(readFileSync(page, 'utf8'))) {
    failed = true;
    console.error(`check-csp: ${relative(OUT, page)}: ${problem}`);
  }
}
if (failed) process.exit(1);
console.log(`check-csp: ${list.length} prerendered pages carry a strict CSP`);
