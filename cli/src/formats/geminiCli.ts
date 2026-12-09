import type { ClientFormat, McpEntry } from './types.js';

/**
 * Gemini CLI — ~/.gemini/settings.json, root `mcpServers`.
 * Gotcha: Gemini CLI uses `httpUrl` for HTTP streaming transport; `url`
 * is reserved for SSE. Our server is HTTP streaming, so we emit `httpUrl`.
 * https://geminicli.com/docs/tools/mcp-server/
 */
interface GeminiCliConfig {
  mcpServers?: Record<
    string,
    { httpUrl?: string; url?: string; headers?: Record<string, string> }
  >;
}

function buildEntry(entry: McpEntry) {
  return {
    httpUrl: entry.url,
    ...(entry.token ? { headers: { Authorization: `Bearer ${entry.token}` } } : {}),
  };
}

export const geminiCli: ClientFormat = {
  id: 'gemini-cli',
  displayName: 'Gemini CLI',
  configPaths: {
    darwin: '~/.gemini/settings.json',
    linux: '~/.gemini/settings.json',
    win32: '%USERPROFILE%\\.gemini\\settings.json',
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
    const cfg = (existing ?? {}) as GeminiCliConfig;
    cfg.mcpServers ??= {};
    cfg.mcpServers[entry.name] = buildEntry(entry);
    return cfg;
  },

  removeFrom(existing: unknown, name: string): unknown {
    const cfg = (existing ?? {}) as GeminiCliConfig;
    if (cfg.mcpServers && name in cfg.mcpServers) {
      delete cfg.mcpServers[name];
    }
    return cfg;
  },
};
