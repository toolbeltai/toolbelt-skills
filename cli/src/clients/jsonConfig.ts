/**
 * Shared atomic read-modify-write for JSON config files that hold
 * MCP server entries. Backs the file up on first modification so
 * un-install can restore cleanly if needed.
 */
import { copyFile, mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export async function fileExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * The file's JSON, or `fallback` when the file doesn't exist or is empty. A file that exists but isn't plain JSON
 * (comments, JSON5, a half-written edit) throws: we never overwrite a config we couldn't read.
 */
export async function readJson<T>(path: string, fallback: T): Promise<T> {
  let raw: string;
  try {
    raw = await readFile(path, 'utf8');
  } catch {
    return fallback;
  }
  if (!raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`${path} isn't plain JSON (comments?), so it was left untouched. Add the entry by hand: npx @toolbeltai/cli --client print`);
  }
}

export async function writeJson(path: string, data: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  if (await fileExists(path)) {
    const backup = `${path}.toolbelt-backup`;
    if (!(await fileExists(backup))) await copyFile(path, backup);
  }
  const tmp = `${path}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  await rename(tmp, path);
}
