import type { ClientFormat, McpEntry } from './types.js';

/**
 * Claude Desktop — JSON config at OS-specific paths, root `mcpServers`.
 *
 * Claude Desktop's `claude_desktop_config.json` ONLY supports stdio MCP
 * servers (`command` + `args`). It does not natively start HTTP MCP
 * servers — that's a Claude Code feature. To talk to a remote HTTP MCP
 * server from Claude Desktop, the documented path is the `mcp-remote`
 * shim, which spawns as stdio and proxies to HTTP.
 *
 * mcp-remote is pinned (bump deliberately, after a test): a minor release can change how it signs in.
 * Claude Desktop also takes remote servers as custom connectors (Settings > Connectors), which needs no shim.
 *
 * The `--header` flag passes the bearer token directly. When the initial
 * authenticated probe to the MCP server returns 200, mcp-remote skips
 * the OAuth flow entirely. (Verified end-to-end against edge with
 * mcp-remote 0.1.38: "Proxy established successfully".)
 *
 * https://modelcontextprotocol.io/quickstart/user
 * https://github.com/geelen/mcp-remote
 */
const MCP_REMOTE_VERSION = '0.18.1';

interface ClaudeDesktopServerEntry {
  command: string;
  args: string[];
}

interface ClaudeDesktopConfig {
  mcpServers?: Record<string, ClaudeDesktopServerEntry>;
}

function buildEntry(entry: McpEntry): ClaudeDesktopServerEntry {
  return {
    command: 'npx',
    args: ['-y', `mcp-remote@${MCP_REMOTE_VERSION}`, entry.url, ...(entry.token ? ['--header', `Authorization: Bearer ${entry.token}`] : [])],
  };
}

export const claudeDesktop: ClientFormat = {
  id: 'claude-desktop',
  displayName: 'Claude Desktop',
  configPaths: {
    darwin:
      '~/Library/Application Support/Claude/claude_desktop_config.json',
    linux: '~/.config/Claude/claude_desktop_config.json',
    win32: '%APPDATA%\\Claude\\claude_desktop_config.json',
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
    const cfg = (existing ?? {}) as ClaudeDesktopConfig;
    cfg.mcpServers ??= {};
    cfg.mcpServers[entry.name] = buildEntry(entry);
    return cfg;
  },

  removeFrom(existing: unknown, name: string): unknown {
    const cfg = (existing ?? {}) as ClaudeDesktopConfig;
    if (cfg.mcpServers && name in cfg.mcpServers) {
      delete cfg.mcpServers[name];
    }
    return cfg;
  },
};
