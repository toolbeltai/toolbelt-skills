import open from 'open';
import { DEFAULT_SITE } from '../api/client.js';
import { load } from '../config/store.js';
import { print } from '../ui/print.js';

export async function runUpgrade(opts: { plan?: string }): Promise<void> {
  const stored = await load();
  const site = (stored.siteUrl ?? DEFAULT_SITE).replace(/\/$/, '');
  const url = `${site}/upgrade${opts.plan ? `?plan=${encodeURIComponent(opts.plan)}` : ''}`;
  print.info('Opening your browser to upgrade:');
  print.dim(url);
  try {
    await open(url);
  } catch {
    print.warn('Could not open a browser. Paste the address above.');
  }
}
