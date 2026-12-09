/**
 * Binds a config descriptor (../formats) to the filesystem: resolves the per-OS path, reads, upserts and writes the
 * file (a backup is kept beside it the first time), and removes the entry on uninstall.
 */
import { homedir, platform } from 'node:os';
import { join } from 'node:path';
import type { ClientFormat } from '../formats/index.js';
import { fileExists, readJson, writeJson } from './jsonConfig.js';
import { readText, writeText } from './textConfig.js';
import type { McpClient, McpEntry } from './types.js';

/**
 * Expand `~` and `%USERPROFILE%` to an absolute path for the current OS.
 */
function resolveConfigPath(format: ClientFormat): string {
  const p =
    platform() === 'darwin'
      ? format.configPaths.darwin
      : platform() === 'win32'
        ? format.configPaths.win32
        : format.configPaths.linux;

  if (p.startsWith('~/')) return join(homedir(), p.slice(2));
  if (p.startsWith('%APPDATA%')) {
    const appData = process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming');
    return join(appData, ...p.slice('%APPDATA%'.length).split(/[\\/]+/).filter(Boolean));
  }
  if (p.startsWith('%USERPROFILE%')) {
    const home = process.env.USERPROFILE ?? homedir();
    // Normalize the Windows-style backslashes after the env var.
    return join(home, ...p.slice('%USERPROFILE%'.length).split(/[\\/]+/).filter(Boolean));
  }
  return p;
}

export interface AdapterOpts {
  /** Shared descriptor from @toolbeltai/mcp-config. */
  format: ClientFormat;
  /** Installed when any of these exists (a config folder is a better sign than the config file). */
  detectPaths: string[];
  /** The user-level folder it reads Agent Skills from, if it reads them from disk. */
  skillsDir?: string;
}

export function makeAdapter(opts: AdapterOpts): McpClient {
  const configPath = resolveConfigPath(opts.format);

  return {
    id: opts.format.id,
    displayName: opts.format.displayName,
    skillsDir: opts.skillsDir,
    async detect() {
      for (const p of opts.detectPaths) if (await fileExists(p)) return true;
      return false;
    },

    async install(entry: McpEntry) {
      if (opts.format.configLanguage === 'json') {
        const cfg = await readJson<unknown>(configPath, {});
        const updated = opts.format.upsertInto!(cfg, entry);
        await writeJson(configPath, updated);
      } else {
        const existing = await readText(configPath, '');
        const updated = opts.format.upsertToml!(existing, entry);
        await writeText(configPath, updated);
      }
      return { configPath };
    },

    async remove(name: string) {
      if (!(await fileExists(configPath))) return;
      if (opts.format.configLanguage === 'json') {
        const cfg = await readJson<unknown>(configPath, {});
        const updated = opts.format.removeFrom!(cfg, name);
        await writeJson(configPath, updated);
      } else {
        const existing = await readText(configPath, '');
        const updated = opts.format.removeFromToml!(existing, name);
        await writeText(configPath, updated);
      }
    },
  };
}
