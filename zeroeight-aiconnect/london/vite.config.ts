// Vite build and dev setup: one base path, a dev proxy to the local AI check mock, and a preview that sends the
// production CSP so violations show up before deployment. Spec §9.5; base path t:941; CSP t:1392.
import react from '@vitejs/plugin-react';
import { defineConfig, type ProxyOptions } from 'vite';

/**
 * The public build for aimpex.co (`LONDON_PUBLIC=1 npm run build`, or `npm run build:public`; docs/map-public-api.md):
 * served at the site's root, into dist-public/ (dist/ stays the signed-in build), reading the API of another origin
 * without a token. Read in src/config.ts as PUBLIC_MODE and API_BASE.
 */
const PUBLIC = process.env.LONDON_PUBLIC === '1';

/** Where the public build's API lives (`LONDON_API_ORIGIN`, no trailing slash); the signed-in build's is its own. */
const API_ORIGIN = PUBLIC
  ? (process.env.LONDON_API_ORIGIN ?? 'https://aiconnectplaces.com').replace(/\/+$/, '')
  : '';

/** The one base-path setting (t:941). Geo files and glyphs are served under it too (O-11). Public: the site's root. */
const BASE = PUBLIC ? '/' : '/admin/london/';

/**
 * The site's CSP (spec §0). Preview sends it so the production build is checked against it locally. The public build
 * also connects to the API's origin.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  PUBLIC ? `connect-src 'self' ${API_ORIGIN}` : "connect-src 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** Same policy as the page's referrer meta (spec §2.1). */
const REFERRER_POLICY = 'no-referrer';

/**
 * The build stamp the service panel shows (L-2c spec §4.2): the release name (`LONDON_BUILD=L-2h npm run build`) and
 * the time of this build. Read in src/config.ts as APP_BUILD and APP_BUILT_AT. Also the public build's switch and its
 * API origin (`__APP_PUBLIC__`, `__APP_API_ORIGIN__`), read in src/config.ts only.
 */
const BUILD_STAMP = {
  __APP_BUILD__: JSON.stringify(process.env.LONDON_BUILD ?? (PUBLIC ? 'L-2m-public' : 'L-2i')),
  __APP_BUILT_AT__: JSON.stringify(new Date().toISOString()),
  __APP_PUBLIC__: JSON.stringify(PUBLIC),
  __APP_API_ORIGIN__: JSON.stringify(API_ORIGIN),
};

/** The local AI check mock (`node ../mock/server.js`); override with LONDON_API_PROXY for another port. */
const apiProxy: ProxyOptions = { target: process.env.LONDON_API_PROXY ?? 'http://localhost:3000' };

/**
 * Built asset names: Vite's default, except that MapLibre's worker (`maplibre-gl-worker.mjs`) is written as `.js`.
 * The worker is a module worker, and browsers refuse to start one unless the server sends a JavaScript MIME type.
 * Many static servers (older nginx and Rack MIME tables among them) don't know `.mjs` and send
 * `application/octet-stream`; every server knows `.js`.
 */
function assetFileName(asset: { names: readonly string[] }): string {
  const isModuleScript = asset.names.some((name) => name.endsWith('.mjs'));
  return isModuleScript ? 'assets/[name]-[hash].js' : 'assets/[name]-[hash][extname]';
}

/**
 * L-2i budget: the JSON data the app imports (lib/placeNames.data.json) goes into the bundle without what the code never
 * needs: the `about` text (for people reading the file) and a list entry's form that repeats its display name (the code
 * reads the display name as a form anyway). About 0.4 KB gzip. The file itself, and AI check's exact copy, keep both.
 */
const slimJsonData = {
  name: 'slim-json-data',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    if (!id.endsWith('.data.json')) return null;
    const json = JSON.parse(code) as Record<string, unknown>;
    delete json.about;
    for (const list of [json.chains, json.stopList]) {
      for (const entry of (list ?? []) as { display: string; forms: string[] }[]) {
        entry.forms = entry.forms.filter((form) => form !== entry.display);
      }
    }
    return { code: JSON.stringify(json), map: null };
  },
};

export default defineConfig({
  base: BASE,
  plugins: [slimJsonData, react()],
  define: BUILD_STAMP,
  server: {
    // The API, the mock's dev login, Devise's sign-in/out, and AI check's own pages (its /admin/authorized page
    // writes the air_jwt cookie). Everything under London's base path stays with Vite.
    proxy: {
      '/api/v2': apiProxy,
      '/dev': apiProxy,
      '/users': apiProxy,
      '^/admin/(?!london(?:/|$))': apiProxy,
    },
  },
  preview: {
    // preview.proxy defaults to server.proxy, so the production build can be signed in against the mock too.
    headers: {
      'Content-Security-Policy': CONTENT_SECURITY_POLICY,
      'Referrer-Policy': REFERRER_POLICY,
    },
  },
  build: {
    target: 'es2022',
    // The public build never overwrites the signed-in one (the AI check zips ship dist/).
    outDir: PUBLIC ? 'dist-public' : 'dist',
    // Never inline assets as data: URIs: the CSP has no font-src data: (spec §9.5).
    assetsInlineLimit: 0,
    // L-2i: no modulepreload polyfill (about 0.6 KB gzip of app JS). Every browser the es2022 target runs in but old
    // Safari (before 17) supports <link rel="modulepreload">; there the lazy chunks still load, only without the early
    // fetch.
    modulePreload: { polyfill: false },
    sourcemap: false,
    // MapView-*.js measured 1,111 kB raw on 21 Nov 2026 (L-2a); the real budget is L-2 spec §12's gzip check.
    chunkSizeWarningLimit: 1120,
    rolldownOptions: {
      output: {
        assetFileNames: assetFileName,
        // L-2e: everything the first screen imports statically goes into one chunk beside the entry, so lazy chunks
        // that share a small module with it (a store, the copy, a date helper) no longer split the start into many
        // small modulepreloaded files (L-2d had 8, L-2e without this 14). Lazy-only code stays in its own chunks.
        codeSplitting: { groups: [{ name: 'start', tags: ['$initial'] }] },
      },
    },
  },
});
