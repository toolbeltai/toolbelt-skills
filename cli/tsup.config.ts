import { cpSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { defineConfig } from 'tsup';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

// One file, so `npx @toolbeltai/cli` starts fast; dependencies are inlined. The skill from ../skills is copied in
// next to it, so the CLI always installs the skill from the same commit it was built from.
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'node20',
  clean: true,
  splitting: false,
  shims: true,
  noExternal: [/.*/],
  define: { __VERSION__: JSON.stringify(version) },
  banner: { js: "#!/usr/bin/env node\nimport { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  onSuccess: async () => {
    // The skills repo builds from its ../skills; a vendored copy in ./skills is used elsewhere.
    const src = existsSync('../skills/toolbelt/SKILL.md') ? '../skills' : 'skills';
    rmSync('dist/skills', { recursive: true, force: true });
    cpSync(src, 'dist/skills', { recursive: true });
  },
});
