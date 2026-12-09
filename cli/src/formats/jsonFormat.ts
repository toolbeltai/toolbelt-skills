import type { ClientFormat, ClientId, ConfigPaths, McpEntry } from './types.js';

/** A client whose config is a JSON file holding servers under a key path (e.g. ["mcpServers"] or ["mcp","servers"]). */
export function jsonFormat(o: {
  id: ClientId;
  displayName: string;
  configPaths: ConfigPaths;
  root: string[];
  build: (entry: McpEntry) => Record<string, unknown>;
}): ClientFormat {
  const servers = (cfg: Record<string, unknown>, create: boolean): Record<string, unknown> | undefined => {
    let node: Record<string, unknown> = cfg;
    for (const key of o.root) {
      if (typeof node[key] !== 'object' || node[key] === null) {
        if (!create) return undefined;
        node[key] = {};
      }
      node = node[key] as Record<string, unknown>;
    }
    return node;
  };
  const wrap = (entry: McpEntry) => o.root.reduceRight<Record<string, unknown>>((inner, key) => ({ [key]: inner }), { [entry.name]: o.build(entry) });
  return {
    id: o.id,
    displayName: o.displayName,
    configPaths: o.configPaths,
    configLanguage: 'json',
    render: (entry) => JSON.stringify(wrap(entry), null, 2),
    upsertInto(existing, entry) {
      const cfg = (existing ?? {}) as Record<string, unknown>;
      servers(cfg, true)![entry.name] = o.build(entry);
      return cfg;
    },
    removeFrom(existing, name) {
      const cfg = (existing ?? {}) as Record<string, unknown>;
      const s = servers(cfg, false);
      if (s) delete s[name];
      return cfg;
    },
  };
}

export const bearer = (entry: McpEntry) => (entry.token ? { headers: { Authorization: `Bearer ${entry.token}` } } : {});
