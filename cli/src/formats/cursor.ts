import type { ClientFormat, McpEntry } from './types.js';

/**
 * Cursor — mcpServers root, two scopes (global and project).
 * We point at the global scope here (~/.cursor/mcp.json). Project scope
 * (.cursor/mcp.json inside a repo) uses the same shape; the CLI adapter
 * can choose based on --scope flag later.
 * https://cursor.com/docs/context/mcp
 */
interface CursorConfig {
  mcpServers?: Record<
    string,
    { url?: string; headers?: Record<string, string> }
  >;
}

function buildEntry(entry: McpEntry) {
  return {
    url: entry.url,
    ...(entry.token ? { headers: { Authorization: `Bearer ${entry.token}` } } : {}),
  };
}

export const cursor: ClientFormat = {
  id: 'cursor',
  displayName: 'Cursor',
  configPaths: {
    darwin: '~/.cursor/mcp.json',
    linux: '~/.cursor/mcp.json',
    win32: '%USERPROFILE%\\.cursor\\mcp.json',
  },
  configLanguage: 'json',

  render(entry: McpEntry): string {
    return JSON.stringify(
      { mcpServers: { [entry.name]: buildEntry(entry) } },
      null,
      2,
    );
  },

  upsertInto(existing: unknown, entry: McpEntry): unknown {
    const cfg = (existing ?? {}) as CursorConfig;
    cfg.mcpServers ??= {};
    cfg.mcpServers[entry.name] = buildEntry(entry);
    return cfg;
  },

  removeFrom(existing: unknown, name: string): unknown {
    const cfg = (existing ?? {}) as CursorConfig;
    if (cfg.mcpServers && name in cfg.mcpServers) {
      delete cfg.mcpServers[name];
    }
    return cfg;
  },
};
