import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

let registered = false;

const KNOWN_EXTENSIONS = ['.ts', '.js', '.mjs', '.cjs', '.json'];

/**
 * Registers synchronous Node module hooks (`registerHooks`) so build scripts can
 * import pure TypeScript modules under `src/app/` (including extensionless relative
 * imports of `./content.models`) with zero warnings and zero new dependencies.
 */
export function registerTsLoader() {
  if (registered) return;
  registered = true;

  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (
        context.parentURL?.startsWith('file:') &&
        context.parentURL.endsWith('.ts') &&
        (specifier.startsWith('./') || specifier.startsWith('../')) &&
        !KNOWN_EXTENSIONS.some((ext) => specifier.endsWith(ext))
      ) {
        const directTs = new URL(`${specifier}.ts`, context.parentURL);
        if (existsSync(fileURLToPath(directTs))) {
          return { url: directTs.href, shortCircuit: true };
        }
        const indexTs = new URL(`${specifier}/index.ts`, context.parentURL);
        if (existsSync(fileURLToPath(indexTs))) {
          return { url: indexTs.href, shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },

    load(url, context, nextLoad) {
      if (url.startsWith('file:') && url.endsWith('.ts')) {
        const fileName = fileURLToPath(url);
        const source = readFileSync(fileName, 'utf8');
        const { outputText } = ts.transpileModule(source, {
          fileName,
          compilerOptions: {
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2022,
            isolatedModules: true
          }
        });
        return {
          format: 'module',
          shortCircuit: true,
          source: outputText
        };
      }
      return nextLoad(url, context);
    }
  });
}
