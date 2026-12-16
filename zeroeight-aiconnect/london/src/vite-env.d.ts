// What Vite gives the app beyond plain TypeScript (L-2c spec §4.2): the build stamp `define`d in vite.config.ts and
// the public build's switch, and the one build-time switch read from the environment. Read only in src/config.ts.

declare global {
  /** The release name, e.g. 'L-2d' (vite.config.ts `BUILD_STAMP`). */
  const __APP_BUILD__: string;
  /** The bundle's build time, ISO (vite.config.ts `BUILD_STAMP`). */
  const __APP_BUILT_AT__: string;
  /** The public build for aimpex.co (`LONDON_PUBLIC=1`, vite.config.ts). */
  const __APP_PUBLIC__: boolean;
  /** The public build's API origin, e.g. 'https://aiconnectplaces.com'; '' in the signed-in build. */
  const __APP_API_ORIGIN__: string;

  interface ImportMetaEnv {
    /** `off` hides the service panel (Q-10); anything else, or unset, shows it to signed-in accounts. */
    readonly VITE_SERVICE_PANEL?: string;
  }
}

export {};
