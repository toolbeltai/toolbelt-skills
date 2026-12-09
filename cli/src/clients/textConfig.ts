/**
 * Read-modify-write for plain-text config files (currently: Codex TOML).
 * Mirrors jsonConfig.ts's atomic + backup guarantees so TOML clients
 * get the same safety as JSON ones.
 */
import { copyFile, mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

async function fileExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

export async function readText(path: string, fallback: string): Promise<string> {
  try {
    return await readFile(path, 'utf8');
  } catch {
    return fallback;
  }
}

export async function writeText(path: string, data: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  if (await fileExists(path)) {
    const backup = `${path}.toolbelt-backup`;
    if (!(await fileExists(backup))) await copyFile(path, backup);
  }
  const tmp = `${path}.tmp`;
  // Ensure trailing newline — most TOML serializers and humans expect it.
  const body = data.endsWith('\n') ? data : data + '\n';
  await writeFile(tmp, body, 'utf8');
  await rename(tmp, path);
}
