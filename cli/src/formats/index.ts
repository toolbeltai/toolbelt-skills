/**
 * MCP client config descriptors: where each client keeps its MCP servers and the entry shape it expects.
 *
 * Public API:
 *   - getClient(id)      — look up one descriptor
 *   - allClients         — iterate all supported clients
 *   - renderSnippet(id, entry) — convenience for UI callers
 *
 * Consumers that need to write to a client's config file go through the
 * descriptor's `upsertInto` (JSON) or `upsertToml` (TOML). See the CLI
 * adapters for the file-write flow.
 */
import { claudeCode } from './claudeCode.js';
import { claudeDesktop } from './claudeDesktop.js';
import { codex } from './codex.js';
import { cursor } from './cursor.js';
import { geminiCli } from './geminiCli.js';
import { openclaw } from './openclaw.js';
import { windsurf } from './windsurf.js';
import { antigravity } from './antigravity.js';
import { copilot } from './copilot.js';
import { devin } from './devin.js';
import type { ClientFormat, ClientId, McpEntry } from './types.js';

export type { ClientFormat, ClientId, McpEntry, ConfigPaths } from './types.js';

export {
  claudeCode,
  claudeDesktop,
  codex,
  cursor,
  geminiCli,
  openclaw,
  windsurf,
  antigravity,
  copilot,
  devin,
};

const CLIENTS_BY_ID: Record<ClientId, ClientFormat> = {
  'claude-code': claudeCode,
  'claude-desktop': claudeDesktop,
  openclaw,
  cursor,
  windsurf,
  codex,
  'gemini-cli': geminiCli,
  antigravity,
  copilot,
  devin,
};

/** All supported clients in a stable display order. */
export const allClients: ClientFormat[] = Object.values(CLIENTS_BY_ID);

/** Look up a descriptor by id. Throws if unknown. */
export function getClient(id: ClientId): ClientFormat {
  const c = CLIENTS_BY_ID[id];
  if (!c) throw new Error(`Unknown MCP client id: ${id}`);
  return c;
}

/** Render the copy-paste snippet for a given client + entry. */
export function renderSnippet(id: ClientId, entry: McpEntry): string {
  return getClient(id).render(entry);
}
