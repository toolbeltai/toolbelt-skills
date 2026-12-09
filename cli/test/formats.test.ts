import { describe, expect, it } from 'vitest';
import { allClients, getClient, renderSnippet } from '../src/formats/index.js';
import type { McpEntry } from '../src/formats/types.js';

// Fixture: stable inputs so snapshots read cleanly.
const entry: McpEntry = {
  name: 'toolbelt',
  url: 'https://mcp.toolbelt.ai/mcp',
  token: 'tb_test123',
};

describe('client registry', () => {
  it('exposes exactly 10 clients', () => {
    expect(allClients).toHaveLength(10);
  });

  it('ids are unique', () => {
    const ids = allClients.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every client has all 3 OS config paths', () => {
    for (const c of allClients) {
      expect(c.configPaths.darwin).toBeTruthy();
      expect(c.configPaths.linux).toBeTruthy();
      expect(c.configPaths.win32).toBeTruthy();
    }
  });

  it('every client declares a config language', () => {
    for (const c of allClients) {
      expect(['json', 'toml']).toContain(c.configLanguage);
    }
  });

  it('JSON clients expose upsertInto + removeFrom, TOML clients expose upsertToml + removeFromToml', () => {
    for (const c of allClients) {
      if (c.configLanguage === 'json') {
        expect(typeof c.upsertInto).toBe('function');
        expect(typeof c.removeFrom).toBe('function');
        expect(c.upsertToml).toBeUndefined();
        expect(c.removeFromToml).toBeUndefined();
      } else {
        expect(typeof c.upsertToml).toBe('function');
        expect(typeof c.removeFromToml).toBe('function');
        expect(c.upsertInto).toBeUndefined();
        expect(c.removeFrom).toBeUndefined();
      }
    }
  });

  it('getClient throws on unknown id', () => {
    // @ts-expect-error — deliberately bad input to check runtime guard
    expect(() => getClient('nonexistent')).toThrow();
  });

  it('renderSnippet is identical to direct render', () => {
    for (const c of allClients) {
      expect(renderSnippet(c.id, entry)).toBe(c.render(entry));
    }
  });
});

describe('claude-code — render', () => {
  it('produces expected mcpServers block with type: http', () => {
    const expected = `{
  "mcpServers": {
    "toolbelt": {
      "type": "http",
      "url": "https://mcp.toolbelt.ai/mcp",
      "headers": {
        "Authorization": "Bearer tb_test123"
      }
    }
  }
}`;
    expect(renderSnippet('claude-code', entry)).toBe(expected);
  });
});

describe('claude-desktop — render', () => {
  // Claude Desktop's claude_desktop_config.json only supports stdio
  // command-based MCP servers natively. Remote HTTP MCP servers must be
  // wrapped via the `mcp-remote` shim. The `--header` flag passes the
  // bearer token directly so mcp-remote can skip OAuth (otherwise it
  // would try DCR against our auth server, which doesn't yet support
  // it). The `mcp-remote@<pinned-version>` is intentional — implicit
  // npm-latest bumps would mask breaking changes in mcp-remote's OAuth
  // logic.
  it('produces command/args block using pinned mcp-remote shim with bearer header', () => {
    const expected = `{
  "mcpServers": {
    "toolbelt": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote@0.18.1",
        "https://mcp.toolbelt.ai/mcp",
        "--header",
        "Authorization: Bearer tb_test123"
      ]
    }
  }
}`;
    expect(renderSnippet('claude-desktop', entry)).toBe(expected);
  });
});

describe('openclaw — render', () => {
  it('produces expected NESTED mcp.servers block', () => {
    const expected = `{
  "mcp": {
    "servers": {
      "toolbelt": {
        "url": "https://mcp.toolbelt.ai/mcp",
        "transport": "streamable-http",
        "headers": {
          "Authorization": "Bearer tb_test123"
        }
      }
    }
  }
}`;
    expect(renderSnippet('openclaw', entry)).toBe(expected);
  });
});

describe('cursor — render', () => {
  it('produces expected mcpServers block without type field', () => {
    const expected = `{
  "mcpServers": {
    "toolbelt": {
      "url": "https://mcp.toolbelt.ai/mcp",
      "headers": {
        "Authorization": "Bearer tb_test123"
      }
    }
  }
}`;
    expect(renderSnippet('cursor', entry)).toBe(expected);
  });
});

describe('windsurf — render', () => {
  it('produces expected mcpServers block with url (not serverUrl)', () => {
    const expected = `{
  "mcpServers": {
    "toolbelt": {
      "url": "https://mcp.toolbelt.ai/mcp",
      "headers": {
        "Authorization": "Bearer tb_test123"
      }
    }
  }
}`;
    expect(renderSnippet('windsurf', entry)).toBe(expected);
  });
});

describe('gemini-cli — render', () => {
  it('uses httpUrl (not url) for HTTP streaming transport', () => {
    const expected = `{
  "mcpServers": {
    "toolbelt": {
      "httpUrl": "https://mcp.toolbelt.ai/mcp",
      "headers": {
        "Authorization": "Bearer tb_test123"
      }
    }
  }
}`;
    expect(renderSnippet('gemini-cli', entry)).toBe(expected);
  });
});

describe('codex — render', () => {
  it('produces TOML sections with http_headers (not headers)', () => {
    const expected = `[mcp_servers.toolbelt]
url = "https://mcp.toolbelt.ai/mcp"

[mcp_servers.toolbelt.http_headers]
Authorization = "Bearer tb_test123"`;
    expect(renderSnippet('codex', entry)).toBe(expected);
  });
});

describe('JSON upsertInto', () => {
  it('claude-code: adds entry to empty config', () => {
    const c = getClient('claude-code');
    const result = c.upsertInto!({}, entry) as {
      mcpServers: Record<string, { type: string; url: string }>;
    };
    expect(result.mcpServers.toolbelt.type).toBe('http');
    expect(result.mcpServers.toolbelt.url).toBe(entry.url);
  });

  it('claude-code: preserves unrelated mcpServers entries', () => {
    const c = getClient('claude-code');
    const existing = {
      mcpServers: {
        'other-server': { command: 'npx', args: ['x'] },
      },
    };
    const result = c.upsertInto!(existing, entry) as {
      mcpServers: Record<string, unknown>;
    };
    expect(result.mcpServers['other-server']).toEqual({
      command: 'npx',
      args: ['x'],
    });
    expect(result.mcpServers.toolbelt).toBeDefined();
  });

  it('claude-code: overwrites an existing same-name entry', () => {
    const c = getClient('claude-code');
    const existing = {
      mcpServers: { toolbelt: { url: 'https://old.example/mcp' } },
    };
    const result = c.upsertInto!(existing, entry) as {
      mcpServers: { toolbelt: { url: string } };
    };
    expect(result.mcpServers.toolbelt.url).toBe(entry.url);
  });

  it('openclaw: uses nested mcp.servers path', () => {
    const c = getClient('openclaw');
    const result = c.upsertInto!({}, entry) as {
      mcp: { servers: Record<string, { url: string }> };
    };
    expect(result.mcp.servers.toolbelt.url).toBe(entry.url);
  });

  it('openclaw: preserves other mcp.servers entries', () => {
    const c = getClient('openclaw');
    const existing = {
      mcp: { servers: { other: { url: 'https://other/mcp' } } },
    };
    const result = c.upsertInto!(existing, entry) as {
      mcp: { servers: Record<string, unknown> };
    };
    expect(result.mcp.servers.other).toEqual({ url: 'https://other/mcp' });
    expect(result.mcp.servers.toolbelt).toBeDefined();
  });

  it('openclaw: does NOT set flat mcpServers', () => {
    const c = getClient('openclaw');
    const result = c.upsertInto!({}, entry) as Record<string, unknown>;
    expect(result.mcpServers).toBeUndefined();
  });
});

describe('JSON removeFrom', () => {
  it('claude-code: removes the entry and returns config', () => {
    const c = getClient('claude-code');
    const existing = {
      mcpServers: {
        toolbelt: { url: 'https://x/mcp' },
        other: { url: 'https://y/mcp' },
      },
    };
    const result = c.removeFrom!(existing, 'toolbelt') as {
      mcpServers: Record<string, unknown>;
    };
    expect(result.mcpServers.toolbelt).toBeUndefined();
    expect(result.mcpServers.other).toEqual({ url: 'https://y/mcp' });
  });

  it('claude-code: no-op when entry not present', () => {
    const c = getClient('claude-code');
    const existing = { mcpServers: { other: { url: 'https://y/mcp' } } };
    const result = c.removeFrom!(existing, 'toolbelt') as {
      mcpServers: Record<string, unknown>;
    };
    expect(result.mcpServers.other).toEqual({ url: 'https://y/mcp' });
  });

  it('claude-code: handles empty/missing mcpServers', () => {
    const c = getClient('claude-code');
    expect(() => c.removeFrom!({}, 'toolbelt')).not.toThrow();
    expect(() => c.removeFrom!(null, 'toolbelt')).not.toThrow();
  });

  it('openclaw: removes from nested mcp.servers path', () => {
    const c = getClient('openclaw');
    const existing = {
      mcp: {
        servers: {
          toolbelt: { url: 'https://x/mcp' },
          other: { url: 'https://y/mcp' },
        },
      },
    };
    const result = c.removeFrom!(existing, 'toolbelt') as {
      mcp: { servers: Record<string, unknown> };
    };
    expect(result.mcp.servers.toolbelt).toBeUndefined();
    expect(result.mcp.servers.other).toEqual({ url: 'https://y/mcp' });
  });
});

describe('TOML upsertToml (codex)', () => {
  const c = getClient('codex');

  it('appends to empty file', () => {
    const result = c.upsertToml!('', entry);
    expect(result).toContain('[mcp_servers.toolbelt]');
    expect(result).toContain('url = "https://mcp.toolbelt.ai/mcp"');
    expect(result).toContain('[mcp_servers.toolbelt.http_headers]');
    expect(result).toContain('Authorization = "Bearer tb_test123"');
  });

  it('appends after existing unrelated sections', () => {
    const existing = `[mcp_servers.context7]
command = "npx"
args = ["-y", "@upstash/context7-mcp"]
`;
    const result = c.upsertToml!(existing, entry);
    expect(result).toContain('[mcp_servers.context7]');
    expect(result).toContain('[mcp_servers.toolbelt]');
    expect(result).toContain('command = "npx"');
  });

  it('replaces existing same-name entry without touching others', () => {
    const existing = `[mcp_servers.context7]
command = "npx"

[mcp_servers.toolbelt]
url = "https://old.example/mcp"

[mcp_servers.toolbelt.http_headers]
Authorization = "Bearer old_token"

[mcp_servers.other]
url = "https://other/mcp"
`;
    const result = c.upsertToml!(existing, entry);
    // Old URL is gone
    expect(result).not.toContain('https://old.example/mcp');
    expect(result).not.toContain('Bearer old_token');
    // New URL is present
    expect(result).toContain('https://mcp.toolbelt.ai/mcp');
    expect(result).toContain('Bearer tb_test123');
    // Unrelated sections preserved
    expect(result).toContain('[mcp_servers.context7]');
    expect(result).toContain('[mcp_servers.other]');
    expect(result).toContain('https://other/mcp');
  });

  it('escapes special characters in token and url', () => {
    const tricky: McpEntry = {
      name: 'toolbelt',
      url: 'https://mcp.example.com/mcp',
      token: 'tb_with"quote',
    };
    const result = c.upsertToml!('', tricky);
    expect(result).toContain('Authorization = "Bearer tb_with\\"quote"');
  });
});

describe('TOML removeFromToml (codex)', () => {
  const c = getClient('codex');

  it('removes all sections for the named entry', () => {
    const existing = `[mcp_servers.other]
command = "npx"

[mcp_servers.toolbelt]
url = "https://x/mcp"

[mcp_servers.toolbelt.http_headers]
Authorization = "Bearer tb_old"
`;
    const result = c.removeFromToml!(existing, 'toolbelt');
    expect(result).not.toContain('toolbelt');
    expect(result).toContain('[mcp_servers.other]');
    expect(result).toContain('command = "npx"');
  });

  it('no-op when entry not present', () => {
    const existing = `[mcp_servers.other]
command = "npx"
`;
    const result = c.removeFromToml!(existing, 'toolbelt');
    expect(result).toBe(existing);
  });

  it('handles empty file', () => {
    expect(c.removeFromToml!('', 'toolbelt')).toBe('');
  });

  it('does not match similarly-named entries', () => {
    const existing = `[mcp_servers.toolbelt-other]
url = "https://x/mcp"
`;
    const result = c.removeFromToml!(existing, 'toolbelt');
    expect(result).toContain('toolbelt-other');
  });
});

describe('2026 clients', () => {
  const e = { name: 'toolbelt', url: 'https://mcp.toolbelt.ai/mcp', token: 'tb_x' };
  it('copilot writes type http with tools', () => {
    expect((getClient('copilot').upsertInto!({}, e) as any).mcpServers.toolbelt).toEqual({ type: 'http', url: e.url, headers: { Authorization: 'Bearer tb_x' }, tools: ['*'] });
  });
  it('antigravity uses serverUrl', () => {
    expect((getClient('antigravity').upsertInto!({}, e) as any).mcpServers.toolbelt).toEqual({ serverUrl: e.url, headers: { Authorization: 'Bearer tb_x' } });
  });
  it('devin uses url + transport http', () => {
    expect((getClient('devin').upsertInto!({}, e) as any).mcpServers.toolbelt).toEqual({ url: e.url, transport: 'http', headers: { Authorization: 'Bearer tb_x' } });
  });
  it('openclaw nests under mcp.servers with streamable-http', () => {
    expect((getClient('openclaw').upsertInto!({}, e) as any).mcp.servers.toolbelt).toEqual({ url: e.url, transport: 'streamable-http', headers: { Authorization: 'Bearer tb_x' } });
  });
  it('omits the header without a token', () => {
    const noTok = { name: 'toolbelt', url: e.url };
    expect((getClient('cursor').upsertInto!({}, noTok) as any).mcpServers.toolbelt).toEqual({ url: e.url });
    expect(getClient('codex').upsertToml!('', noTok)).not.toContain('Authorization');
    expect(JSON.stringify(getClient('claude-desktop').upsertInto!({}, noTok))).not.toContain('--header');
  });
  it('remove keeps other servers', () => {
    const cfg = getClient('copilot').upsertInto!({ mcpServers: { other: { url: 'x' } } }, e);
    expect((getClient('copilot').removeFrom!(cfg, 'toolbelt') as any).mcpServers).toEqual({ other: { url: 'x' } });
  });
});
