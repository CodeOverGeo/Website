// Runs after `ng build` (see the `build` script in package.json). Adds a
// hash-based strict Content-Security-Policy <meta> tag to every page Angular
// prerendered into dist/personal-portfolio/browser.
//
// Why not Angular's own `security.autoCsp`? In Angular 21 it refuses to run
// with prerendering ("Cannot set both SSR and auto-CSP at the same time."),
// and every route here is prerendered. This script does the same three
// things autoCsp does, on the final prerendered HTML instead of index.html:
//
//   1. <script src="main-*.js" type="module"> is replaced by a small inline
//      loader that creates the script element. With 'strict-dynamic', only
//      hashed scripts (and scripts they create) may run, so the bundle and
//      every lazy chunk it imports are trusted through the loader.
//   2. Beasties' non-blocking stylesheet trick, onload="this.media='all'", is
//      an inline event handler that a strict policy blocks. It is swapped for
//      an `ngCspMedia` attribute plus the same listener script Angular uses.
//   3. Every remaining inline executable script (hydration event replay's
//      dispatch contract and bootstrap call) is hashed into script-src.
//
// Inline scripts that the browser does not execute (JSON-LD, ng-state JSON)
// are left alone and are not hashed.
//
// Cloudflare (in front of Firebase) injects an inline JavaScript Detections
// script into HTML with a per-request ray ID, which no hash can cover. The
// `no-transform` in firebase.json's HTML Cache-Control header tells
// Cloudflare not to inject it.
//
// frame-ancestors cannot be set from a <meta> tag; it stays in the
// Content-Security-Policy header in firebase.json. The standalone pages
// (playbook.html, extrapair/privacy.html) are not touched.
//
// Usage: node scripts/add-csp.mjs [outputDir]
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const OUT = process.argv[2] ?? 'dist/personal-portfolio/browser';
export const CSP_META_PATTERN = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/;

/**
 * Directives other than script-src. Kept as narrow as the site allows; see
 * the PR that introduced this file for why each host is here.
 */
const STATIC_DIRECTIVES = {
  'default-src': ["'self'"],
  // Angular component styles are emitted as inline <style> tags and Beasties
  // inlines critical CSS, so inline styles cannot be hashed ahead of time.
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  'font-src': ["'self'", 'https://fonts.gstatic.com'],
  'img-src': ["'self'"],
  // dev.to: live article refresh on /writing. formspree.io: contact form.
  'connect-src': ["'self'", 'https://dev.to', 'https://formspree.io'],
  // Optional reel embeds; the same two hosts reel-embed allow-lists.
  'frame-src': ['https://www.youtube-nocookie.com', 'https://player.vimeo.com'],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'", 'https://formspree.io'],
};

// Same listener Angular's Beasties integration injects when autoCsp is on.
const LINK_LOAD_SCRIPT = `(() => {
  const CSP_MEDIA_ATTR = 'ngCspMedia';
  const documentElement = document.documentElement;
  const listener = (e) => {
    const target = e.target;
    if (!target || target.tagName !== 'LINK' || !target.hasAttribute(CSP_MEDIA_ATTR)) {
      return;
    }
    target.media = target.getAttribute(CSP_MEDIA_ATTR);
    target.removeAttribute(CSP_MEDIA_ATTR);
    if (!document.head.querySelector(\`link[\${CSP_MEDIA_ATTR}]\`)) {
      documentElement.removeEventListener('load', listener, true);
    }
  };
  documentElement.addEventListener('load', listener, true);
})();`;

const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

const JS_MIME_TYPES = new Set([
  'application/ecmascript',
  'application/javascript',
  'application/x-ecmascript',
  'application/x-javascript',
  'text/ecmascript',
  'text/javascript',
  'text/javascript1.0',
  'text/javascript1.1',
  'text/javascript1.2',
  'text/javascript1.3',
  'text/javascript1.4',
  'text/javascript1.5',
  'text/jscript',
  'text/livescript',
  'text/x-ecmascript',
  'text/x-javascript',
]);

function attr(attrs, name) {
  const m = attrs.match(new RegExp(`\\s${name}(?:=(?:"([^"]*)"|'([^']*)'|([^\\s>]+)))?(?=[\\s>]|$)`, 'i'));
  if (!m) return undefined;
  return m[1] ?? m[2] ?? m[3] ?? '';
}

function isExecutable(type) {
  if (!type) return true;
  const normalized = type.split(';')[0].trim().toLowerCase();
  return normalized === 'module' || JS_MIME_TYPES.has(normalized);
}

export function hash(text) {
  return `'sha256-${createHash('sha256').update(text.replace(/\r\n?/g, '\n'), 'utf8').digest('base64')}'`;
}

function loaderFor(scripts) {
  const list = JSON.stringify(
    scripts.map((s) => [encodeURI(s.src), s.type ?? '', s.async, s.defer]),
  ).replaceAll('</', '<\\/');
  return `${list}.forEach(function (d) { var s = document.createElement('script'); s.src = d[0]; s.type = d[1]; s.async = d[2]; s.defer = d[3]; document.body.appendChild(s); });`;
}

export function applyCsp(html) {
  if (CSP_META_PATTERN.test(html)) throw new Error('page already has a CSP meta tag');

  // 2. Beasties onload handler -> attribute + listener script before the first such link.
  let insertedListener = false;
  html = html.replace(
    /<link\b([^>]*?)\sonload="this\.media='([^']*)'"([^>]*)>/g,
    (_, before, media, after) => {
      const link = `<link${before} ngCspMedia="${media}"${after}>`;
      if (insertedListener) return link;
      insertedListener = true;
      return `<script>${LINK_LOAD_SCRIPT}</script>${link}`;
    },
  );
  if (/<[a-z][^>]*\son[a-z]+=/i.test(html.replace(SCRIPT_RE, ''))) {
    throw new Error('page has an inline event handler that a strict CSP would block');
  }

  // 1. External executable scripts -> one loader at the end of <body>.
  const external = [];
  html = html.replace(SCRIPT_RE, (tag, attrs, body) => {
    const src = attr(attrs, 'src');
    const type = attr(attrs, 'type');
    if (src === undefined || !isExecutable(type)) return tag;
    if (body.trim()) throw new Error(`<script src="${src}"> has inline content`);
    external.push({ src, type, async: attr(attrs, 'async') !== undefined, defer: attr(attrs, 'defer') !== undefined });
    return '';
  });
  if (external.length) {
    const closeBody = html.search(/<\/body>(?![\s\S]*<\/body>)/i);
    if (closeBody === -1) throw new Error('page has external scripts but no closing </body> tag');
    html = `${html.slice(0, closeBody)}<script>${loaderFor(external)}</script>${html.slice(closeBody)}`;
  }

  // 3. Hash every inline executable script, now including the two added above.
  const hashes = [];
  for (const [, attrs, body] of html.matchAll(SCRIPT_RE)) {
    if (attr(attrs, 'src') !== undefined || !isExecutable(attr(attrs, 'type'))) continue;
    hashes.push(hash(body));
  }

  const uniqueHashes = [...new Set(hashes)];
  const directives = {
    // Pages with no scripts (e.g. prerendered redirect stubs) lock script-src
    // down to 'none' rather than emitting 'unsafe-inline' without a hash.
    // Otherwise 'strict-dynamic' + hashes is what CSP3 browsers enforce; https:
    // and 'unsafe-inline' are fallbacks those browsers ignore when hashes exist.
    'script-src': uniqueHashes.length
      ? ["'strict-dynamic'", ...uniqueHashes, 'https:', "'unsafe-inline'"]
      : ["'none'"],
    ...STATIC_DIRECTIVES,
  };
  const policy = Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ');

  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
  const charset = html.match(/<meta charset="[^"]*">/i);
  if (charset) return html.replace(charset[0], () => `${charset[0]}${meta}`);
  const head = html.match(/<head\b[^>]*>/i);
  if (head) return html.replace(head[0], () => `${head[0]}${meta}`);
  throw new Error('page has neither <meta charset> nor <head> tag for CSP meta insertion');
}

function htmlPages(dir) {
  const pages = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) pages.push(...htmlPages(path));
    else if (name === 'index.html' || name === 'index.csr.html') pages.push(path);
  }
  return pages;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const pages = htmlPages(OUT);
  if (!pages.length) {
    console.error(`csp: no index.html found under ${OUT}; run ng build first`);
    process.exit(1);
  }
  for (const page of pages) {
    writeFileSync(page, applyCsp(readFileSync(page, 'utf8')));
  }
  console.log(`csp: added a strict CSP to ${pages.length} pages: ${pages.map((p) => relative(OUT, p)).join(', ')}`);
}
