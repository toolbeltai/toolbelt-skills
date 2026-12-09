/**
 * `toolbelt` / `toolbelt install [client]`: connect Toolbelt to the agents on this machine.
 *
 *   1. Host: --host, TOOLBELT_HOST, the stored host, or the hosted service.
 *   2. Token: --token, TOOLBELT_TOKEN, or the stored one, checked against the host. None, or ended: a new trial
 *      account on the hosted service. Self-hosted installs don't offer trials: the entry is written without a token
 *      and the client signs in with OAuth on first use.
 *   3. Clients: the one named, else every agent found here (asked which, when interactive).
 *   4. Each client: the MCP server entry, and the Toolbelt skill where the client reads skills.
 */
import { checkbox } from '@inquirer/prompts';
import ora from 'ora';
import { ApiError, DEFAULT_HOST, ToolbeltApi } from '../api/client.js';
import { CLIENTS, PRINT_ONLY, clientById, detectClients } from '../clients/index.js';
import type { McpClient } from '../clients/types.js';
import { load, save } from '../config/store.js';
import { installSkill } from '../skills/install.js';
import { print } from '../ui/print.js';
import { isInteractive } from '../utils/env.js';

export interface InstallOptions {
  token?: string;
  host?: string;
  client?: string;
  skills?: boolean;
  dryRun?: boolean;
}

const HOSTED_MCP = 'https://mcp.toolbelt.ai/mcp';

export async function runInstall(opts: InstallOptions): Promise<void> {
  const stored = await load();
  const host = (opts.host ?? process.env.TOOLBELT_HOST ?? stored.host ?? DEFAULT_HOST).replace(/\/$/, '');
  const hosted = host === DEFAULT_HOST;
  const api = new ToolbeltApi(host);
  // A token stored for another host never goes to this one.
  let token: string | undefined = opts.token ?? process.env.TOOLBELT_TOKEN ?? (stored.host === host ? stored.token : undefined);
  let siteUrl = stored.host === host ? stored.siteUrl : undefined;
  let mcpUrl = '';
  let trial = false;

  // ─── 1. The MCP address ────────────────────────────────────────────
  try {
    mcpUrl = (await api.publicEnv()).mcpUrl;
  } catch (e) {
    if (!hosted) throw new Error(`Can't read ${host}/api/public-env: is that the address of a Toolbelt console? (${(e as Error).message})`);
  }
  if (!mcpUrl) mcpUrl = hosted ? HOSTED_MCP : `${host}/mcp`;

  // ─── 2. The token ──────────────────────────────────────────────────
  if (token) {
    const spin = ora('Checking your token').start();
    try {
      await api.usage(token);
      spin.succeed('Token OK');
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        if (opts.token || process.env.TOOLBELT_TOKEN) {
          spin.fail('That token was refused (wrong, or it has ended). Make a new one under Tokens in the console.');
          process.exitCode = 1;
          return;
        }
        spin.warn('Your saved token has ended; getting a new one.');
        token = undefined;
      } else {
        spin.fail((e as Error).message);
        process.exitCode = 1;
        return;
      }
    }
  }

  if (!token && !opts.dryRun) {
    const spin = ora('Creating a trial account').start();
    try {
      const res = await api.onboard();
      token = res.token;
      mcpUrl = res.mcpUrl || mcpUrl;
      siteUrl = res.siteUrl ?? siteUrl;
      trial = true;
      spin.succeed(`Trial account ready (until ${res.expiresAt.slice(0, 10)})`);
    } catch (e) {
      if (hosted) {
        spin.fail(`Couldn't create a trial account: ${(e as Error).message}`);
        process.exitCode = 1;
        return;
      }
      spin.info('This install has no trial sign-up: each agent will sign you in when it first connects.');
    }
  }

  // ─── 3. Which clients ──────────────────────────────────────────────
  let targets: McpClient[];
  if (opts.client) {
    const one = clientById(opts.client);
    if (!one) {
      print.err(`Unknown client: ${opts.client}. Options: ${CLIENTS.map((c) => c.id).join(', ')}, print`);
      process.exitCode = 1;
      return;
    }
    targets = [one];
  } else {
    const found = await detectClients();
    if (!found.length) {
      print.warn('No supported agent found on this machine. Here is the entry to add by hand.');
      targets = [PRINT_ONLY];
    } else if (found.length > 1 && isInteractive() && !opts.dryRun) {
      targets = await checkbox({
        message: 'Connect Toolbelt to:',
        choices: found.map((c) => ({ name: c.displayName, value: c, checked: true })),
        required: true,
      });
    } else {
      targets = found;
    }
  }

  if (opts.dryRun) {
    print.section('Dry run: nothing written');
    print.kv('host', host);
    print.kv('mcp', mcpUrl);
    print.kv('token', token ? mask(token) : '(none: a trial account would be created, or OAuth on first use)');
    print.kv('clients', targets.map((c) => c.displayName).join(', '));
    return;
  }

  // ─── 4. Write ──────────────────────────────────────────────────────
  for (const client of targets) {
    const spin = ora(`Connecting ${client.displayName}`).start();
    try {
      const { configPath } = await client.install({ name: 'toolbelt', url: mcpUrl, token });
      spin.succeed(`${client.displayName}: MCP server added`);
      if (configPath !== '(not written)') print.dim(configPath);
    } catch (e) {
      spin.fail(`${client.displayName}: ${(e as Error).message}`);
      process.exitCode = 1;
      continue;
    }
    if ((opts.skills ?? true) && client.skillsDir) {
      try {
        const path = await installSkill(client.skillsDir);
        print.ok(`${client.displayName}: Toolbelt skill installed`);
        print.dim(path);
      } catch (e) {
        print.warn(`${client.displayName}: skill not installed (${(e as Error).message})`);
      }
    }
  }

  await save({ token, host, siteUrl });

  // ─── 5. Next ───────────────────────────────────────────────────────
  print.section('Ready');
  if (targets[0] !== PRINT_ONLY) print.info('Restart your agent (or open a new session) so it picks up Toolbelt.');
  print.info('Then ask it something like: "Using Toolbelt, create a workspace and load my sales.csv".');
  if (trial) {
    print.blank();
    print.info('This is a trial account. Keep it, and everything in it, with your email:');
    print.dim('npx @toolbeltai/cli claim');
  }
  print.blank();
}

function mask(token: string): string {
  return token.length <= 8 ? '***' : `${token.slice(0, 6)}…${token.slice(-4)}`;
}
