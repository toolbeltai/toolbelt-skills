/**
 * Contract for an MCP-host integration.
 *
 * Every client implements the same shape. Adding Cursor, Windsurf, Cline
 * later is one new file that satisfies this interface — no changes
 * elsewhere. Keeps the install command trivially extensible.
 */
export interface McpEntry {
  name: string;      // key in the config (e.g. "toolbelt")
  url: string;       // MCP server URL (HTTP transport)
  /** Bearer token; without one the client signs in with OAuth on first use. */
  token?: string;
}

export interface McpClient {
  id: string;
  displayName: string;
  /** True if this client looks installed on the current machine. */
  detect(): Promise<boolean>;
  /** Upsert the MCP server entry in the client's config file. */
  install(entry: McpEntry): Promise<{ configPath: string }>;
  /** Remove the MCP entry. No-op if absent. */
  remove(name: string): Promise<void>;
  /** The user-level folder it reads Agent Skills from, if any. */
  skillsDir?: string;
}
