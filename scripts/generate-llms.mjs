// Runs after `ng build` (see the `build` script in package.json). Generates
// `dist/personal-portfolio/browser/llms.txt` directly from `src/app/content/`
// so AI crawler metadata never drifts from canonical site copy.
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerTsLoader } from './ts-loader.mjs';

const OUT = process.argv[2] ?? 'dist/personal-portfolio/browser';

if (!existsSync(OUT)) {
  console.error(`llms: ${OUT} not found; run ng build first`);
  process.exit(1);
}

registerTsLoader();
const { buildLlmsTxt } = await import('../src/app/seo/llms-txt.ts');
const content = buildLlmsTxt();

if (content.includes('\u2014')) {
  console.error('llms: generated output contains forbidden em dash (U+2014)');
  process.exit(1);
}

const outPath = join(OUT, 'llms.txt');
writeFileSync(outPath, content, 'utf8');
console.log(`llms: generated ${outPath} (${content.length} bytes)`);
