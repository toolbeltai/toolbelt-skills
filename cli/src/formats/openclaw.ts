import type { ClientFormat, McpEntry } from './types.js';

/**
 * OpenClaw — root key is `mcp.servers` (nested), NOT `mcpServers`.
 * https://docs.openclaw.ai/skills
 */
interface OpenClawConfig {
  mcp?: {
    servers?: Record<
      string,
      { transport?: string; url?: string; headers?: Record<string, string> }
    >;
  };
}

function buildEntry(entry: McpEntry) {
  return {
    url: entry.url,
    transport: 'streamable-http',
    ...(entry.token ? { headers: { Authorization: `Bearer ${entry.token}` } } : {}),
  };
}

export const openclaw: ClientFormat = {
  id: 'openclaw',
  displayName: 'OpenClaw',
  configPaths: {
    darwin: '~/.openclaw/openclaw.json',
    linux: '~/.openclaw/openclaw.json',
    win32: '%USERPROFILE%\\.openclaw\\openclaw.json',
  },
  configLanguage: 'json',

  render(entry: McpEntry): string {
    return JSON.stringify(
      { mcp: { servers: { [entry.name]: buildEntry(entry) } } },
      null,
      2,
    );
  },

  upsertInto(existing: unknown, entry: McpEntry): unknown {
    const cfg = (existing ?? {}) as OpenClawConfig;
    cfg.mcp ??= {};
    cfg.mcp.servers ??= {};
    cfg.mcp.servers[entry.name] = buildEntry(entry);
    return cfg;
  },

  removeFrom(existing: unknown, name: string): unknown {
    const cfg = (existing ?? {}) as OpenClawConfig;
    if (cfg.mcp?.servers && name in cfg.mcp.servers) {
      delete cfg.mcp.servers[name];
    }
    return cfg;
  },
};
