// Runs last in `npm run build` (and so in CI). Fails the build if any
// prerendered page under dist/personal-portfolio/browser would not be covered
// by the strict CSP that scripts/add-csp.mjs adds:
//
//   - the page has no CSP <meta> tag, or more than one
//   - script-src lacks 'strict-dynamic' (or 'none' on scriptless pages), has
//     'unsafe-inline' without a sha256 hash, or puts frame-ancestors in the
//     meta tag (browsers ignore it there; it belongs in the firebase.json header)
//   - an inline executable <script> is not covered by a hash in the policy
//   - a <script src> is still in the markup (it would be blocked)
//   - an inline on* event handler is in the markup (it would be blocked)
//
// It re-reads the final files and recomputes every hash rather than trusting
// add-csp.mjs, so a reordered build script, a new Angular inline script or a
// skipped step surfaces here. Which scripts count as executable, and how they
// are hashed, comes from csp-html.mjs, shared with add-csp.mjs so the writer
// and the verifier cannot drift apart.
//
// Usage: node scripts/check-csp.mjs [outputDir]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { attr, hash, isExecutable, SCRIPT_RE } from './csp-html.mjs';

const OUT = process.argv[2] ?? 'dist/personal-portfolio/browser';
const META_RE = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/g;

export function pages(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return pages(path);
    return name === 'index.html' || name === 'index.csr.html' || name === '404.html' ? [path] : [];
  });
}

export function problems(html) {
  const found = [];
  const metas = [...html.matchAll(META_RE)];
  if (metas.length !== 1) return [`expected 1 CSP meta tag, found ${metas.length}`];

  const policy = metas[0][1];
  const directives = policy.split(';').map((d) => d.trim()).filter(Boolean);
  const scriptSrc = directives.find((d) => d === 'script-src' || d.startsWith('script-src ')) ?? '';
  const scriptTokens = scriptSrc.split(/\s+/).slice(1);
  if (/frame-ancestors/.test(policy)) found.push('frame-ancestors belongs in the firebase.json header');

  if (/fonts\.(?:googleapis|gstatic)\.com/i.test(policy)) {
    found.push('CSP must not allow Google Fonts (fonts.googleapis.com or fonts.gstatic.com)');
  }
  const markupWithoutCspMeta = html.replace(META_RE, '');
  if (/fonts\.(?:googleapis|gstatic)\.com/i.test(markupWithoutCspMeta)) {
    found.push('markup must not reference Google Fonts (fonts.googleapis.com or fonts.gstatic.com)');
  }
  const fontSrc = directives.find((d) => d === 'font-src' || d.startsWith('font-src ')) ?? '';
  const fontTokens = fontSrc ? fontSrc.split(/\s+/).slice(1) : [];
  if (!fontTokens.includes("'self'")) {
    found.push("font-src must include 'self'");
  }
  if (fontTokens.some((t) => t !== "'self'")) {
    found.push("font-src must not permit origins other than 'self'");
  }

  let executableCount = 0;
  for (const [, attrs, body] of html.matchAll(SCRIPT_RE)) {
    const type = attr(attrs, 'type');
    if (attr(attrs, 'src') !== undefined) {
      if (isExecutable(type)) {
        found.push(`<script${attrs}> loads by src and would be blocked`);
      }
      continue;
    }
    if (!isExecutable(type)) continue;
    executableCount++;
    if (!scriptTokens.includes(hash(body))) {
      found.push(`inline script not in script-src: ${body.trim().slice(0, 60)}…`);
    }
  }

  const hasHash = scriptTokens.some((t) => /^'sha256-[A-Za-z0-9+/=]+'$/.test(t));
  if (scriptTokens.includes("'unsafe-inline'") && !hasHash) {
    found.push("script-src contains 'unsafe-inline' without a sha256 hash");
  }
  if (executableCount === 0) {
    if (!(scriptTokens.length === 1 && scriptTokens[0] === "'none'")) {
      found.push("scriptless page should use script-src 'none'");
    }
  } else if (!scriptTokens.includes("'strict-dynamic'")) {
    found.push("script-src lacks 'strict-dynamic'");
  }

  const tags = html.replace(SCRIPT_RE, '').match(/<[a-z][^>]*\son[a-z]+=[^>]*>/gi) ?? [];
  for (const tag of tags) found.push(`inline event handler would be blocked: ${tag.slice(0, 80)}`);
  return found;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const list = pages(OUT);
  if (!list.length) {
    console.error(`check-csp: no index.html found under ${OUT}; run ng build first`);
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
}
