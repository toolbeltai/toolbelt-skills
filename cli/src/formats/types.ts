/**
 * Shared MCP client config descriptors.
 *
 * A descriptor tells both the CLI (install flow) and atlas UI (Connect picker)
 * exactly what each MCP client expects for config:
 *   - Where the config file lives on disk
 *   - What format it uses (JSON or TOML)
 *   - How to render a copy-pasteable snippet
 *   - How to write/upsert an entry into an existing config file
 *
 * Adding a new client = one new file in src/clients/. Everything else (CLI
 * adapter, Atlas picker UI, tests) consumes this descriptor without change.
 */

export type ClientId =
  | 'claude-code'
  | 'claude-desktop'
  | 'openclaw'
  | 'cursor'
  | 'windsurf'
  | 'codex'
  | 'gemini-cli'
  | 'antigravity'
  | 'copilot'
  | 'devin';

/**
 * The MCP server entry we're registering. Same across all clients.
 * - `name`: the key under which the entry lives in the client's config
 * - `url`: HTTP MCP endpoint
 * - `token`: bearer token sent as Authorization header
 */
export interface McpEntry {
  name: string;
  url: string;
  /** Bearer token; without one the client signs in with OAuth on first use. */
  token?: string;
}

/**
 * Per-OS absolute config path (tilde-expanded by consumer).
 * We keep the tilde form here so snippets shown in UI read naturally.
 */
export interface ConfigPaths {
  darwin: string;
  linux: string;
  win32: string;
}

/**
 * ClientFormat is the single source of truth for one MCP client.
 * Render + write are both pure functions over an McpEntry.
 */
export interface ClientFormat {
  id: ClientId;
  displayName: string;

  /** Where the user's config file lives. */
  configPaths: ConfigPaths;

  /** Syntax of the config file. Drives the rendered snippet. */
  configLanguage: 'json' | 'toml';

  /**
   * Render the copy-paste snippet shown in the Atlas Connect picker.
   * Returns the exact text the user should paste into their config file,
   * including indentation. Never includes surrounding file scaffolding —
   * the user is expected to merge this into their existing config.
   */
  render(entry: McpEntry): string;

  /**
   * Upsert the entry into a parsed config object and return the updated
   * object. For JSON clients only — TOML clients (codex) use a custom
   * string-based write because we don't ship a TOML library.
   */
  upsertInto?(existing: unknown, entry: McpEntry): unknown;

  /**
   * String-based upsert for TOML clients. Takes the current file contents
   * (empty string if new) and returns the updated contents with the entry
   * inserted or replaced in place. Only defined when configLanguage === 'toml'.
   */
  upsertToml?(existing: string, entry: McpEntry): string;

  /**
   * Remove an entry by name from a parsed JSON config. Returns the updated
   * object. No-op if the entry doesn't exist. JSON clients only.
   */
  removeFrom?(existing: unknown, name: string): unknown;

  /**
   * String-based remove for TOML clients. Returns the file contents with
   * the named entry's sections excised. No-op if the entry doesn't exist.
   * TOML clients only.
   */
  removeFromToml?(existing: string, name: string): string;
}
