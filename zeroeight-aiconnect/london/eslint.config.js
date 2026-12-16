// ESLint flat config: the project's hard rules (spec §9.4) as lint errors, on top of typescript-eslint's strict
// type-checked set and the React hooks rules. What lint cannot see is caught by the §6.7 DevTools checks.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// ---------------------------------------------------------------- hard rules (spec §9.4)

const STORAGE = ['localStorage', 'sessionStorage', 'indexedDB', 'caches'];
const OTHER_NETWORK = ['XMLHttpRequest', 'WebSocket', 'EventSource'];
const WORKERS = ['Worker', 'SharedWorker'];

/** Bans a global by name, with the rule it breaks. */
const bannedGlobal = (name, message) => ({ name, message });

/** Globals nobody may use: nothing is stored in the browser, and the API client is the only way out (c:5-7). */
const BANNED_GLOBALS = [
  ...STORAGE.map((name) =>
    bannedGlobal(name, 'Nothing is stored in the browser except air_jwt (c:7, t:943).'),
  ),
  ...OTHER_NETWORK.map((name) =>
    bannedGlobal(name, 'Requests go only through src/api/client.ts (spec §5.1).'),
  ),
  ...WORKERS.map((name) =>
    bannedGlobal(name, 'A worker of our own needs its own review (spec §1.3).'),
  ),
];
const FETCH_GLOBAL = bannedGlobal('fetch', 'Only src/api/client.ts calls fetch (spec §5.1).');

/** The same things through a global object. */
const GLOBAL_OBJECTS = ['window', 'globalThis', 'self'];
const bannedOnGlobals = (property, message) =>
  GLOBAL_OBJECTS.map((object) => ({ object, property, message }));
const BANNED_PROPERTIES = STORAGE.flatMap((property) =>
  bannedOnGlobals(property, 'Nothing is stored in the browser except air_jwt (c:7, t:943).'),
);
const FETCH_PROPERTIES = bannedOnGlobals(
  'fetch',
  'Only src/api/client.ts calls fetch (spec §5.1).',
);

/**
 * Syntax rules. Markup: no inline styles (CSP style-src 'self'), no injected HTML (t:1392), named exports only
 * (§9.3). Browser APIs the CSP, storage and network rules forbid are matched by member name, whatever the object
 * (`navigator.serviceWorker` and `window.navigator.serviceWorker` alike), and so are the contract's types imported
 * dynamically. Spec §9.4.
 */
const BANNED_SYNTAX = [
  {
    selector: "JSXAttribute[name.name='style']",
    message:
      'No style attributes: use a .module.css class, or a CSS custom property via lib/cssVar.ts (spec §9.3).',
  },
  {
    selector: "CallExpression[callee.property.name='setAttribute'][arguments.0.value='style']",
    message: 'No style attributes: the CSP blocks them (spec §0); use lib/cssVar.ts.',
  },
  {
    selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
    message:
      'AI text is untrusted: render it with ui/Markdown, never as an HTML string (spec §5.7).',
  },
  {
    selector: 'MemberExpression[property.name=/^(innerHTML|outerHTML)$/]',
    message: 'No HTML strings: render with React (spec §5.7).',
  },
  {
    selector: "CallExpression[callee.property.name='insertAdjacentHTML']",
    message: 'No HTML strings: render with React (spec §5.7).',
  },
  {
    selector: "MemberExpression[property.name='serviceWorker']",
    message: 'No service worker (c:5, t:942).',
  },
  {
    selector: "MemberExpression[property.name='sendBeacon']",
    message: 'Requests go only through src/api/client.ts (spec §5.1).',
  },
  {
    selector: "MemberExpression[property.name='createObjectURL']",
    message: 'blob: URLs break the CSP (spec §0).',
  },
  {
    selector: 'NewExpression[callee.property.name=/^(Worker|SharedWorker)$/]',
    message: 'A worker of our own needs its own review (spec §1.3).',
  },
  {
    selector: 'ImportExpression[source.value=/(^|\\/)contract(\\.ts)?$/]',
    message:
      'Only api/mapAdapter.ts and api/endpoints.ts may import the raw contract types (spec §5.3).',
  },
  { selector: 'ExportDefaultDeclaration', message: 'Named exports only (spec §9.3).' },
];

/** `document.cookie` and any other `.cookie`, reads included: only the air_jwt module (spec §0). */
const COOKIE_SYNTAX = {
  selector: "MemberExpression[property.name='cookie']",
  message: 'Only src/auth/token.ts touches document.cookie (air_jwt, spec §0).',
};

/** Contract field names live only in the adapter and the endpoint functions (t:1016, t:1260). */
const CONTRACT_IMPORT = {
  patterns: [
    {
      regex: '(^|/)contract(\\.ts)?$',
      message:
        'Only api/mapAdapter.ts and api/endpoints.ts may import the raw contract types (spec §5.3).',
    },
  ],
};

// ---------------------------------------------------------------- config

export default defineConfig([
  globalIgnores(['dist', 'dist-public', 'public', 'scripts', 'docs', 'node_modules']),

  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },

  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest']],
    languageOptions: { globals: globals.browser },
    rules: {
      // A body on its own line always gets braces; a one-line `if (x) return;` stays as it is.
      curly: ['error', 'multi-line'],
      // A parameter a function must accept but does not use is named with a leading underscore.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'no-restricted-globals': ['error', ...BANNED_GLOBALS, FETCH_GLOBAL],
      'no-restricted-properties': ['error', ...BANNED_PROPERTIES, ...FETCH_PROPERTIES],
      'no-restricted-syntax': ['error', ...BANNED_SYNTAX, COOKIE_SYNTAX],
      'no-restricted-imports': ['error', CONTRACT_IMPORT],
    },
  },

  // The one file that sends requests.
  {
    files: ['src/api/client.ts'],
    rules: {
      'no-restricted-globals': ['error', ...BANNED_GLOBALS],
      'no-restricted-properties': ['error', ...BANNED_PROPERTIES],
    },
  },

  // The one file that reads (and, on Sign out, clears) the air_jwt cookie.
  {
    files: ['src/auth/token.ts'],
    rules: { 'no-restricted-syntax': ['error', ...BANNED_SYNTAX] },
  },

  // The two files that know the contract's field names.
  {
    files: ['src/api/mapAdapter.ts', 'src/api/endpoints.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },

  // Build tooling runs in Node.
  {
    files: ['vite.config.ts', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.js'],
    extends: [js.configs.recommended, tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
]);
