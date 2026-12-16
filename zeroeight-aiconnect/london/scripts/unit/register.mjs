// Loads the app's own TypeScript modules in Node for the unit tests (L-2c spec §10 "Unit tests for the pure modules").
// Node 24 strips the types itself; these hooks add what Vite gives the app: extensionless relative imports resolve to
// `.ts`, and src/config.ts's Vite-only values (import.meta.env, the build stamp) get fixed test values.
// Use: node --import ./scripts/unit/register.mjs --test scripts/unit/*.test.mjs   (npm run test:unit)
// LONDON_PUBLIC=1 (and LONDON_API_ORIGIN) in the environment load the public build's values instead, as vite.config.ts
// does; scripts/unit/publicMode.test.mjs starts a child Node that way.
import { registerHooks } from 'node:module';

const PUBLIC = process.env.LONDON_PUBLIC === '1';
const API_ORIGIN = PUBLIC ? (process.env.LONDON_API_ORIGIN ?? 'https://aiconnectplaces.com') : '';

/** What src/config.ts reads from Vite, as the tests see it. */
const VITE_VALUES = [
  [/import\.meta\.env\.BASE_URL/g, PUBLIC ? "'/'" : "'/admin/london/'"],
  [/import\.meta\.env\.VITE_SERVICE_PANEL/g, 'undefined'],
  [/__APP_BUILD__/g, "'test'"],
  [/__APP_BUILT_AT__/g, "'2026-11-30T00:00:00.000Z'"],
  [/__APP_PUBLIC__/g, String(PUBLIC)],
  [/__APP_API_ORIGIN__/g, JSON.stringify(API_ORIGIN)],
];

registerHooks({
  resolve(specifier, context, nextResolve) {
    // Vite's `?url` import (an emitted file's URL): a module whose default export is the file's URL.
    if (specifier.endsWith('?url')) {
      return { url: `${new URL(specifier, context.parentURL).href}`, shortCircuit: true };
    }
    const relative = specifier.startsWith('./') || specifier.startsWith('../');
    const bare = relative && !/\.([cm]?[jt]sx?|json)$/.test(specifier);
    return nextResolve(bare ? `${specifier}.ts` : specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith('?url')) {
      const source = `export default ${JSON.stringify(url.slice(0, -4))};`;
      return { format: 'module', source, shortCircuit: true };
    }
    const loaded = nextLoad(url, context);
    if (!url.endsWith('/src/config.ts')) return loaded;
    let source = String(loaded.source);
    for (const [pattern, value] of VITE_VALUES) source = source.replace(pattern, value);
    return { ...loaded, source };
  },
});
