/**
 * Token + host persistence at ~/.toolbelt/config.json.
 * One tiny JSON file. Atomic writes (tmp + rename).
 */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export interface StoredConfig {
  token?: string;
  host?: string;      // API host (e.g. https://app.toolbelt.ai)
  siteUrl?: string;   // Site host for browser flows (claim, upgrade, cli-auth)
  updatedAt?: string;
}

const configPath = (): string => join(homedir(), '.toolbelt', 'config.json');

export async function load(): Promise<StoredConfig> {
  try {
    const raw = await readFile(configPath(), 'utf8');
    return JSON.parse(raw) as StoredConfig;
  } catch {
    return {};
  }
}

export async function save(next: StoredConfig): Promise<void> {
  const path = configPath();
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  const payload = JSON.stringify({ ...next, updatedAt: new Date().toISOString() }, null, 2);
  await writeFile(tmp, payload, { mode: 0o600 });
  await rename(tmp, path);
}

export async function clear(): Promise<void> {
  await save({});
}
