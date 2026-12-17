import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// Relative base: the built files are loaded from inside the .ehpk package.
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
});
