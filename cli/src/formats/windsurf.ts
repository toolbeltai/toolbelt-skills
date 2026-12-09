import type { ClientFormat, McpEntry } from './types.js';

/**
 * Windsurf — mcpServers root. Docs accept both `url` and `serverUrl` for
 * the endpoint; we emit `url` for consistency with other clients.
 * https://docs.windsurf.com/windsurf/cascade/mcp
 */
interface WindsurfConfig {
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

export const windsurf: ClientFormat = {
  id: 'windsurf',
  displayName: 'Windsurf',
  configPaths: {
    darwin: '~/.codeium/windsurf/mcp_config.json',
    linux: '~/.codeium/windsurf/mcp_config.json',
    win32: '%USERPROFILE%\\.codeium\\windsurf\\mcp_config.json',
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
    const cfg = (existing ?? {}) as WindsurfConfig;
    cfg.mcpServers ??= {};
    cfg.mcpServers[entry.name] = buildEntry(entry);
    return cfg;
  },

  removeFrom(existing: unknown, name: string): unknown {
    const cfg = (existing ?? {}) as WindsurfConfig;
    if (cfg.mcpServers && name in cfg.mcpServers) {
      delete cfg.mcpServers[name];
    }
    return cfg;
  },
};
