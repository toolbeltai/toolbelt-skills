// End to end: the built CLI (dist/index.js) against a stand-in Toolbelt that answers like 0.3, in a throwaway HOME.
// Run `npm run build` first (CI does). No network beyond 127.0.0.1.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const run = promisify(execFile);
const CLI = join(__dirname, '..', 'dist', 'index.js');
const TOKEN = 'tb_test_token_123456';

let server: Server;
let host = '';
let onboardCalls = 0;
let trialOffered = true;
let home = '';

beforeAll(async () => {
  server = createServer((req, res) => {
    const send = (code: number, body: unknown) => {
      res.writeHead(code, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    const auth = req.headers.authorization;
    if (req.url === '/api/public-env') return send(200, { mcpUrl: `${host}/mcp`, signupEnabled: true });
    if (req.url === '/api/onboard' && req.method === 'POST') {
      onboardCalls++;
      if (!trialOffered) return send(404, { error: 'Sign-up is closed.' });
      return send(200, { success: true, user: { id: 'tb_trial_1' }, mcpUrl: `${host}/mcp`, token: TOKEN, expiresAt: '2027-01-08T00:00:00.000Z' });
    }
    if (req.url === '/api/usage/me') {
      if (auth !== `Bearer ${TOKEN}`) return send(401, { errors: ['Unauthorized'] });
      return send(200, { apiCalls: { used: 3, limit: null }, storage: { used: 1000, limit: null }, totalAssets: 2 });
    }
    send(404, { errors: ['not found'] });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  host = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  if (!existsSync(CLI)) throw new Error('build the CLI first: npm run build');
});

afterAll(() => server.close());

beforeEach(() => {
  onboardCalls = 0;
  trialOffered = true;
  if (home) rmSync(home, { recursive: true, force: true });
  home = mkdtempSync(join(tmpdir(), 'tb-cli-'));
});

const cli = (args: string[], env: Record<string, string> = {}) =>
  run('node', [CLI, ...args], { env: { PATH: process.env.PATH ?? '', HOME: home, USERPROFILE: home, CI: '1', ...env } });

const readJson = (p: string) => JSON.parse(readFileSync(join(home, p), 'utf8'));

describe('toolbelt (install)', () => {
  it('creates a trial account, connects Claude Code and installs the skill', async () => {
    mkdirSync(join(home, '.claude'));
    await cli(['--host', host]);
    expect(onboardCalls).toBe(1);
    expect(readJson('.claude.json').mcpServers.toolbelt).toEqual({ type: 'http', url: `${host}/mcp`, headers: { Authorization: `Bearer ${TOKEN}` } });
    expect(existsSync(join(home, '.claude/skills/toolbelt/SKILL.md'))).toBe(true);
    expect(existsSync(join(home, '.claude/skills/toolbelt/references/capture.md'))).toBe(true);
    expect(readJson('.toolbelt/config.json')).toMatchObject({ token: TOKEN, host });
  });

  it('reuses a saved token instead of creating another account', async () => {
    mkdirSync(join(home, '.claude'));
    await cli(['--host', host]);
    await cli(['--host', host]);
    expect(onboardCalls).toBe(1);
  });

  it('keeps unrelated entries in an existing config', async () => {
    mkdirSync(join(home, '.claude'));
    writeFileSync(join(home, '.claude.json'), JSON.stringify({ theme: 'dark', mcpServers: { other: { type: 'http', url: 'https://x' } } }));
    await cli(['--host', host]);
    const cfg = readJson('.claude.json');
    expect(cfg.theme).toBe('dark');
    expect(cfg.mcpServers.other).toEqual({ type: 'http', url: 'https://x' });
    expect(cfg.mcpServers.toolbelt.url).toBe(`${host}/mcp`);
  });

  it('replaces skill folders older releases installed', async () => {
    mkdirSync(join(home, '.claude/skills/toolbelt-start'), { recursive: true });
    await cli(['--host', host]);
    expect(existsSync(join(home, '.claude/skills/toolbelt-start'))).toBe(false);
  });

  it('refuses a wrong token given on the command line, without creating an account', async () => {
    mkdirSync(join(home, '.claude'));
    await expect(cli(['--host', host, '--token', 'tb_wrong'])).rejects.toThrow();
    expect(onboardCalls).toBe(0);
  });

  it('writes a token-less entry (OAuth) when the install offers no trial', async () => {
    trialOffered = false;
    mkdirSync(join(home, '.claude'));
    await cli(['--host', host]);
    expect(readJson('.claude.json').mcpServers.toolbelt).toEqual({ type: 'http', url: `${host}/mcp` });
  });

  it('dry run writes nothing', async () => {
    mkdirSync(join(home, '.claude'));
    await cli(['--host', host, '--dry-run']);
    expect(existsSync(join(home, '.claude.json'))).toBe(false);
    expect(onboardCalls).toBe(0);
  });

  it('uninstall removes the entry and the skill', async () => {
    mkdirSync(join(home, '.claude'));
    await cli(['--host', host]);
    await cli(['uninstall']);
    expect(readJson('.claude.json').mcpServers.toolbelt).toBeUndefined();
    expect(existsSync(join(home, '.claude/skills/toolbelt'))).toBe(false);
  });

  it('whoami reads the account', async () => {
    mkdirSync(join(home, '.claude'));
    await cli(['--host', host]);
    const { stdout } = await cli(['whoami']);
    expect(stdout).toContain('datasets');
  });
});

describe('several agents', () => {
  it('connects every agent found and puts the skill where each reads it', async () => {
    for (const d of ['.claude', '.codex', '.cursor', '.copilot']) mkdirSync(join(home, d));
    await cli(['--host', host]);
    expect(readJson('.claude.json').mcpServers.toolbelt.url).toBe(`${host}/mcp`);
    expect(readJson('.cursor/mcp.json').mcpServers.toolbelt.url).toBe(`${host}/mcp`);
    expect(readJson('.copilot/mcp-config.json').mcpServers.toolbelt.type).toBe('http');
    expect(readFileSync(join(home, '.codex/config.toml'), 'utf8')).toContain('[mcp_servers.toolbelt]');
    for (const d of ['.claude/skills', '.agents/skills', '.copilot/skills']) expect(existsSync(join(home, d, 'toolbelt/SKILL.md'))).toBe(true);
  });

  it('leaves a config it cannot read untouched', async () => {
    mkdirSync(join(home, '.cursor'));
    writeFileSync(join(home, '.cursor/mcp.json'), '{ // my servers\n "mcpServers": {} }');
    await expect(cli(['--host', host, '--client', 'cursor'])).rejects.toThrow();
    expect(readFileSync(join(home, '.cursor/mcp.json'), 'utf8')).toContain('// my servers');
  });
});
