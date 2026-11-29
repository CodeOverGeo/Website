// HTML rules shared by scripts/add-csp.mjs (writes the CSP) and
// scripts/check-csp.mjs (verifies it): which <script> tags a browser runs and
// how their inline text is hashed. Both must agree on these exactly, so there
// is one copy. check-csp still re-reads the final files and recomputes every
// hash itself; only the parsing rules are shared.
import { createHash } from 'node:crypto';

/** Matches a <script> element: group 1 is its attributes, group 2 its inline text. */
export const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

/** The JavaScript MIME type essence strings from the HTML spec. */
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

/** Value of attribute `name` in a tag's attribute string: '' if bare, undefined if absent. */
export function attr(attrs, name) {
  const m = attrs.match(new RegExp(`\\s${name}(?:=(?:"([^"]*)"|'([^']*)'|([^\\s>]+)))?(?=[\\s>]|$)`, 'i'));
  if (!m) return undefined;
  return m[1] ?? m[2] ?? m[3] ?? '';
}

/** Whether a browser executes a <script> with this `type` (JSON-LD, ng-state etc. are not). */
export function isExecutable(type) {
  if (!type) return true;
  const normalized = type.split(';')[0].trim().toLowerCase();
  return normalized === 'module' || JS_MIME_TYPES.has(normalized);
}

/** CSP source for an inline script's text, after the CRLF -> LF the HTML parser applies. */
export function hash(text) {
  return `'sha256-${createHash('sha256').update(text.replace(/\r\n?/g, '\n'), 'utf8').digest('base64')}'`;
}
