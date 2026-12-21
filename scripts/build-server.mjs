/**
 * Cross-platform self-contained backend bundler (Linux / macOS / Windows cmd.exe).
 * Bundles Express, Zod, all transitive runtime dependencies, and server/shared modules
 * into a single pure-ESM dist/server.mjs that needs ZERO node_modules and ZERO package.json.
 * Only Node.js 22+ built-ins (node:*) and dev-only dynamic import('vite') stay external.
 */
import path from 'node:path';
import { build } from 'esbuild';

await build({
  entryPoints: [path.resolve('server.ts')],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  external: ['vite', 'node:*'],
  banner: {
    js: "import { createRequire as __mdcpCreateRequire } from 'node:module'; const require = __mdcpCreateRequire(import.meta.url);",
  },
  outfile: path.resolve('dist/server.mjs'),
  logLevel: 'info',
});
