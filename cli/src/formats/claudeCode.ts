import type { ClientFormat, McpEntry } from './types.js';

/**
 * Claude Code — user-scoped MCP servers in ~/.claude.json under `mcpServers`.
 * Claude Code expects `type: 'http'` for remote HTTP servers.
 * https://code.claude.com/docs/en/mcp
 */
interface ClaudeCodeConfig {
  mcpServers?: Record<
    string,
    { type?: string; url?: string; headers?: Record<string, string> }
  >;
}

function buildEntry(entry: McpEntry) {
  return {
    type: 'http',
    url: entry.url,
    ...(entry.token ? { headers: { Authorization: `Bearer ${entry.token}` } } : {}),
  };
}

export const claudeCode: ClientFormat = {
  id: 'claude-code',
  displayName: 'Claude Code',
  configPaths: {
    darwin: '~/.claude.json',
    linux: '~/.claude.json',
    win32: '%USERPROFILE%\\.claude.json',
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
    const cfg = (existing ?? {}) as ClaudeCodeConfig;
    cfg.mcpServers ??= {};
    cfg.mcpServers[entry.name] = buildEntry(entry);
    return cfg;
  },

  removeFrom(existing: unknown, name: string): unknown {
    const cfg = (existing ?? {}) as ClaudeCodeConfig;
    if (cfg.mcpServers && name in cfg.mcpServers) {
      delete cfg.mcpServers[name];
    }
    return cfg;
  },
};
