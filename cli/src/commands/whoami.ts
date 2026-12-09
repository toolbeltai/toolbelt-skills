import { DEFAULT_HOST, ToolbeltApi } from '../api/client.js';
import { load } from '../config/store.js';
import { print } from '../ui/print.js';

export async function runWhoami(): Promise<void> {
  const stored = await load();
  const token = process.env.TOOLBELT_TOKEN ?? stored.token;
  const host = process.env.TOOLBELT_HOST ?? stored.host ?? DEFAULT_HOST;
  if (!token) {
    print.warn('No token saved here. Run  npx @toolbeltai/cli  to connect.');
    return;
  }
  try {
    const u = await new ToolbeltApi(host).usage(token);
    print.section('Toolbelt');
    print.kv('host', host);
    print.kv('datasets', String(u.totalAssets));
    print.kv('storage', `${(u.storage.used / 1e6).toFixed(1)} MB`);
    print.kv('calls this month', u.apiCalls.used.toLocaleString());
    print.blank();
  } catch (e) {
    print.err(`The saved token was refused: ${(e as Error).message}. Run  npx @toolbeltai/cli  to get a new one.`);
    process.exitCode = 1;
  }
}
