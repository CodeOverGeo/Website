import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';
import { applyCsp, CSP_META_PATTERN, hash, htmlPages } from './add-csp.mjs';
import { pages, problems } from './check-csp.mjs';
import { attr, isExecutable } from './csp-html.mjs';

const SAMPLE_PAGE = `<!DOCTYPE html><html lang="en"><head>
  <meta charset="utf-8">
  <title>Test</title>
  <script type="application/ld+json">{"@type":"Person"}</script>
  <link rel="stylesheet" href="styles-ABC.css" media="print" onload="this.media='all'">
</head><body>
  <app-root></app-root>
  <script type="text/javascript" id="ng-event-dispatch-contract">window.__contract=1;</script>
  <script>window.__jsaction_bootstrap(document.body);</script>
  <script id="ng-state" type="application/json">{"html":"</body>"}</script>
  <script src="main-ABC.js" type="module"></script>
</body></html>`;

describe('add-csp and check-csp', () => {
  it('rewrites a prerendered Angular page and passes check-csp', () => {
    const out = applyCsp(SAMPLE_PAGE);
    assert.deepEqual(problems(out), []);

    const match = out.match(CSP_META_PATTERN);
    assert.ok(match, 'CSP meta tag inserted');
    const policy = match[1];
    assert.match(policy, /^script-src 'strict-dynamic' (?:'sha256-[^']+' ){4}https: 'unsafe-inline';/);
    assert.ok(policy.includes("style-src 'self' 'unsafe-inline';"));
    assert.ok(policy.includes("font-src 'self';"));
    assert.ok(!policy.includes('fonts.googleapis.com'));
    assert.ok(!policy.includes('fonts.gstatic.com'));
    assert.ok(!policy.includes('frame-ancestors'));

    // Beasties onload replaced and capture listener properly removed with capture=true.
    assert.ok(out.includes('ngCspMedia="all"'));
    assert.ok(!out.includes('onload='));
    assert.ok(out.includes("removeEventListener('load', listener, true)"));

    // Non-executable scripts untouched and unhashed.
    assert.ok(out.includes('<script type="application/ld+json">{"@type":"Person"}</script>'));
    assert.ok(!policy.includes(hash('{"@type":"Person"}')));
    assert.ok(!policy.includes(hash('{"html":"</body>"}')));

    // Loader inserted before the final </body>, not inside ng-state JSON.
    assert.ok(out.includes('{"html":"</body>"}'));
    assert.match(out, /<script>\[\["main-ABC\.js","module",false,false\]\]\.forEach\([\s\S]*<\/script><\/body><\/html>$/);
  });

  it("emits script-src 'none' without 'unsafe-inline' on scriptless redirect pages", () => {
    const redirectStub = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <title>Redirecting</title>
    <meta http-equiv="refresh" content="0; url=/engineering">
  </head>
  <body><pre>Redirecting</pre></body>
</html>`;

    const out = applyCsp(redirectStub);
    assert.deepEqual(problems(out), []);
    const policy = out.match(CSP_META_PATTERN)?.[1] ?? '';
    const scriptSrc = policy.split(';')[0];
    assert.equal(scriptSrc, "script-src 'none'");
    assert.ok(!scriptSrc.includes("'unsafe-inline'"));
    assert.ok(!scriptSrc.includes("'strict-dynamic'"));
  });

  it('normalizes CRLF line endings identically in add-csp and check-csp', () => {
    const crlf = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script>const a = 1;\r\nconst b = 2;\r\n</script></body></html>';
    const out = applyCsp(crlf);
    assert.deepEqual(problems(out), []);
  });

  it('inserts into <head> with attributes when <meta charset> is absent and throws if neither exists', () => {
    const withHeadAttr = '<!DOCTYPE html><html><head data-x="1"><title>Hi</title></head><body></body></html>';
    const out = applyCsp(withHeadAttr);
    assert.deepEqual(problems(out), []);
    assert.ok(out.startsWith('<!DOCTYPE html><html><head data-x="1"><meta http-equiv="Content-Security-Policy"'));

    assert.throws(() => applyCsp('<html><body>no head</body></html>'), /neither <meta charset> nor <head>/);
  });

  it('handles $& replacement tokens in script URLs safely', () => {
    const page = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script src="app-$&-1.js" type="module"></script></body></html>';
    const out = applyCsp(page);
    assert.deepEqual(problems(out), []);
    assert.ok(out.includes('app-$&-1.js'));
  });

  it('rejects pages with existing CSP, inline event handlers, or <script src> with inline body', () => {
    const already = applyCsp('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>');
    assert.throws(() => applyCsp(already), /already has a CSP/);
    assert.throws(
      () => applyCsp('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><button onclick="x()">Hi</button></body></html>'),
      /inline event handler/,
    );
    assert.throws(
      () => applyCsp('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script src="a.js">alert(1)</script></body></html>'),
      /has inline content/,
    );
  });

  it('check-csp flags unsafe-inline without hashes, alternate JS MIME types, uppercase tags, and frame-ancestors', () => {
    const unsafeNoHash = `<html><head><meta http-equiv="Content-Security-Policy" content="script-src 'strict-dynamic' https: 'unsafe-inline'; frame-ancestors 'none'"></head><body></body></html>`;
    const errs1 = problems(unsafeNoHash);
    assert.ok(errs1.some((e) => e.includes("'unsafe-inline' without a sha256 hash")));
    assert.ok(errs1.some((e) => e.includes('frame-ancestors')));
    assert.ok(errs1.some((e) => e.includes("script-src 'none'")));

    const altTypes = `<html><head><meta http-equiv="Content-Security-Policy" content="script-src 'strict-dynamic'"></head><body>
      <script type="application/javascript">a()</script>
      <script type="text/javascript; charset=utf-8">b()</script>
      <script type='module'>c()</script>
      <SCRIPT>d()</SCRIPT>
      <script src="x.js"></script>
      <div onclick="e()"></div>
    </body></html>`;
    const errs2 = problems(altTypes);
    assert.equal(errs2.filter((e) => e.includes('inline script not in script-src')).length, 4);
    assert.equal(errs2.filter((e) => e.includes('loads by src')).length, 1);
    assert.equal(errs2.filter((e) => e.includes('inline event handler')).length, 1);
  });

  it('check-csp rejects Google Fonts references in CSP or markup and enforces strict font-src', () => {
    const cspWithGoogleFonts = `<html><head><meta http-equiv="Content-Security-Policy" content="script-src 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com"></head><body></body></html>`;
    const cspErrs = problems(cspWithGoogleFonts);
    assert.ok(cspErrs.some((e) => e.includes('CSP must not allow Google Fonts')));
    assert.ok(cspErrs.some((e) => e.includes("font-src must not permit origins other than 'self'")));

    const linkWithGoogleFonts = `<html><head><meta http-equiv="Content-Security-Policy" content="script-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk"></head><body></body></html>`;
    const linkErrs = problems(linkWithGoogleFonts);
    assert.ok(linkErrs.some((e) => e.includes('markup must not reference Google Fonts')));

    const preconnectWithGstatic = `<html><head><meta http-equiv="Content-Security-Policy" content="script-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin></head><body></body></html>`;
    const gstaticErrs = problems(preconnectWithGstatic);
    assert.ok(gstaticErrs.some((e) => e.includes('markup must not reference Google Fonts')));

    const missingFontSelf = `<html><head><meta http-equiv="Content-Security-Policy" content="script-src 'none'; font-src https://example.com"></head><body></body></html>`;
    const fontErrs = problems(missingFontSelf);
    assert.ok(fontErrs.some((e) => e.includes("font-src must include 'self'")));
    assert.ok(fontErrs.some((e) => e.includes("font-src must not permit origins other than 'self'")));
  });

  it('shared helpers classify script types and read attributes the way browsers do', () => {
    for (const type of [undefined, '', 'module', 'text/javascript', 'TEXT/JavaScript', 'application/javascript; charset=utf-8', 'text/ecmascript']) {
      assert.equal(isExecutable(type), true, `executable: ${type}`);
    }
    for (const type of ['application/json', 'application/ld+json', 'text/template', 'text/plain']) {
      assert.equal(isExecutable(type), false, `not executable: ${type}`);
    }
    assert.equal(attr(' type="module" src="a.js"', 'src'), 'a.js');
    assert.equal(attr(" src='b.js'", 'src'), 'b.js');
    assert.equal(attr(' src=c.js async', 'src'), 'c.js');
    assert.equal(attr(' async src="d.js"', 'async'), '');
    assert.equal(attr(' data-src="e.js"', 'src'), undefined);
  });

  it('discovers and covers 404.html alongside index.html while skipping standalone pages', () => {
    const dir = mkdtempSync(join(tmpdir(), 'csp-pages-'));
    try {
      mkdirSync(join(dir, '404'), { recursive: true });
      mkdirSync(join(dir, 'extrapair'), { recursive: true });

      writeFileSync(join(dir, 'index.html'), SAMPLE_PAGE);
      writeFileSync(join(dir, 'index.csr.html'), SAMPLE_PAGE);
      writeFileSync(join(dir, '404', 'index.html'), SAMPLE_PAGE);
      writeFileSync(join(dir, '404.html'), SAMPLE_PAGE);
      writeFileSync(join(dir, 'playbook.html'), SAMPLE_PAGE);
      writeFileSync(join(dir, 'extrapair', 'privacy.html'), SAMPLE_PAGE);

      const rel = (list) => list.map((p) => relative(dir, p).replaceAll('\\', '/')).sort();
      const expected = ['404.html', '404/index.html', 'index.csr.html', 'index.html'];

      assert.deepEqual(rel(htmlPages(dir)), expected);
      assert.deepEqual(rel(pages(dir)), expected);

      const page404 = join(dir, '404.html');
      assert.ok(problems(readFileSync(page404, 'utf8')).length > 0);
      const processed404 = applyCsp(readFileSync(page404, 'utf8'));
      writeFileSync(page404, processed404);
      assert.deepEqual(problems(readFileSync(page404, 'utf8')), []);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
