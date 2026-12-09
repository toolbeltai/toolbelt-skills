import type { ClientFormat, McpEntry } from './types.js';

/**
 * OpenAI Codex CLI — ~/.codex/config.toml. TOML format, sections per
 * server (`[mcp_servers.<name>]`) and a nested `http_headers` section.
 * Note the field name difference: Codex uses `http_headers`, not
 * `headers`. We intentionally don't ship a TOML library — the
 * dialect we need here is tiny, hand-written serialization is safer.
 * https://developers.openai.com/codex
 */
function escapeToml(value: string): string {
  // TOML basic strings: backslash escapes + double-quote delimiters.
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function renderSections(entry: McpEntry): string {
  const name = entry.name;
  const lines = [`[mcp_servers.${name}]`, `url = "${escapeToml(entry.url)}"`, ``];
  if (entry.token) lines.push(`[mcp_servers.${name}.http_headers]`, `Authorization = "Bearer ${escapeToml(entry.token)}"`, ``);
  return lines.join('\n');
}

/**
 * Replace or append the two `[mcp_servers.<name>...]` sections in an
 * existing TOML file. Preserves unrelated sections byte-for-byte.
 */
function upsertToml(existing: string, entry: McpEntry): string {
  const name = entry.name;
  // Match our two sections (and any nested subsections under mcp_servers.<name>.*).
  // Split on section headers to let us cleanly excise ours.
  const headerPattern = new RegExp(
    `^\\[mcp_servers\\.${name.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}(\\.[^\\]]+)?\\]`,
    'gm',
  );
  if (!headerPattern.test(existing)) {
    // Just append. Preserve trailing newline hygiene.
    const needsNewline = existing.length > 0 && !existing.endsWith('\n');
    return (
      existing + (needsNewline ? '\n\n' : existing.length ? '\n' : '') + renderSections(entry)
    );
  }
  // Walk the file, drop sections whose header matches our pattern.
  // Reset the regex before use since .test() advances lastIndex with /g.
  headerPattern.lastIndex = 0;
  const lines = existing.split('\n');
  const out: string[] = [];
  let skipping = false;
  for (const line of lines) {
    const isSectionHeader = /^\[[^\]]+\]/.test(line);
    if (isSectionHeader) {
      // Decide whether this new section belongs to us.
      skipping = new RegExp(
        `^\\[mcp_servers\\.${name.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}(\\.[^\\]]+)?\\]`,
      ).test(line);
      if (skipping) continue;
    }
    if (!skipping) out.push(line);
  }
  // Trim trailing empty lines before appending.
  while (out.length && out[out.length - 1] === '') out.pop();
  const base = out.join('\n');
  return (base.length ? base + '\n\n' : '') + renderSections(entry);
}

/**
 * Remove all `[mcp_servers.<name>...]` sections from an existing TOML file.
 * No-op if the entry doesn't exist. Preserves unrelated sections.
 */
function removeFromToml(existing: string, name: string): string {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const probe = new RegExp(
    `^\\[mcp_servers\\.${escapedName}(\\.[^\\]]+)?\\]`,
    'm',
  );
  if (!probe.test(existing)) return existing;
  const perLine = new RegExp(
    `^\\[mcp_servers\\.${escapedName}(\\.[^\\]]+)?\\]`,
  );
  const lines = existing.split('\n');
  const out: string[] = [];
  let skipping = false;
  for (const line of lines) {
    const isSectionHeader = /^\[[^\]]+\]/.test(line);
    if (isSectionHeader) {
      skipping = perLine.test(line);
      if (skipping) continue;
    }
    if (!skipping) out.push(line);
  }
  // Trim trailing empty lines we may have left behind.
  while (out.length && out[out.length - 1] === '') out.pop();
  return out.length ? out.join('\n') + '\n' : '';
}

export const codex: ClientFormat = {
  id: 'codex',
  displayName: 'Codex CLI',
  configPaths: {
    darwin: '~/.codex/config.toml',
    linux: '~/.codex/config.toml',
    win32: '%USERPROFILE%\\.codex\\config.toml',
  },
  configLanguage: 'toml',

  render(entry: McpEntry): string {
    // Trim trailing newline for the copy-snippet view — users will paste this
    // into an existing file and a lone trailing newline looks like noise.
    return renderSections(entry).replace(/\n$/, '');
  },

  upsertToml,
  removeFromToml,
};
