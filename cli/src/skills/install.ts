/**
 * Copies the Toolbelt skill bundled with this CLI (dist/skills/toolbelt, built from ../skills in the repo) into a
 * client's user-level skills folder, flat per the Agent Skills spec: <skillsDir>/toolbelt/SKILL.md. Replaces any
 * earlier copy, so running the CLI again is how you upgrade the skill. Removes skill folders that older versions
 * of this CLI installed under other names.
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = 'toolbelt';

// Folder names earlier releases installed; gone since 1.0.
const LEGACY = [
  'run-toolbelt', 'sql-analyst', 'data-blend', 'vector-search', 'knowledge-graph', 'geo-analyst', 'streaming-analyst',
  'multi-agent-workspace', 'toolbelt-start', 'toolbelt-analyze', 'toolbelt-find', 'toolbelt-entities', 'toolbelt-geo',
  'toolbelt-stream', 'toolbelt-invite',
];

/** Where the bundled skill sits: next to the built index.js, or the repo's skills/ when run from source. */
export function bundledSkillDir(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  for (const candidate of [join(here, 'skills', SKILL), join(here, '..', '..', '..', 'skills', SKILL), join(here, '..', '..', 'skills', SKILL)]) {
    if (existsSync(join(candidate, 'SKILL.md'))) return candidate;
  }
  throw new Error('the bundled skill is missing from this build');
}

export async function installSkill(skillsDir: string): Promise<string> {
  const src = bundledSkillDir();
  mkdirSync(skillsDir, { recursive: true });
  for (const name of LEGACY) rmSync(join(skillsDir, name), { recursive: true, force: true });
  const dst = join(skillsDir, SKILL);
  rmSync(dst, { recursive: true, force: true });
  cpSync(src, dst, { recursive: true });
  return dst;
}

export async function removeSkill(skillsDir: string): Promise<boolean> {
  const dst = join(skillsDir, SKILL);
  if (!existsSync(dst)) return false;
  rmSync(dst, { recursive: true, force: true });
  return true;
}
