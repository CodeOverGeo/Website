// Runs after `ng build` and before `add-csp.mjs` (see `package.json`).
// Copies the prerendered `/404` route output (`404/index.html`) to `404.html`
// at the root of `dist/personal-portfolio/browser` for Firebase Hosting.
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] ?? 'dist/personal-portfolio/browser';
const src = join(OUT, '404', 'index.html');
const dest = join(OUT, '404.html');

if (!existsSync(src)) {
  console.error(`copy-404: ${src} not found; ensure the /404 route is prerendered`);
  process.exit(1);
}

copyFileSync(src, dest);
console.log(`copy-404: copied ${src} to ${dest}`);
