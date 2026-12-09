/**
 * `toolbelt claim`: keep a trial account by verifying an email. The same token keeps working, with no end date.
 */
import { input } from '@inquirer/prompts';
import ora from 'ora';
import { DEFAULT_HOST, ToolbeltApi } from '../api/client.js';
import { load } from '../config/store.js';
import { print } from '../ui/print.js';

export async function runClaim(): Promise<void> {
  const stored = await load();
  const token = process.env.TOOLBELT_TOKEN ?? stored.token;
  if (!token) {
    print.warn('No trial account here yet. Run  npx @toolbeltai/cli  first.');
    return;
  }
  const api = new ToolbeltApi(process.env.TOOLBELT_HOST ?? stored.host ?? DEFAULT_HOST);

  const email = (
    await input({
      message: 'Your email:',
      validate: (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'enter a valid email',
    })
  ).trim();

  const send = ora('Sending a code').start();
  try {
    await api.claimSendOtp(token, email);
    send.succeed(`Code sent to ${email}`);
  } catch (err) {
    send.fail((err as Error).message);
    process.exitCode = 1;
    return;
  }

  const code = (
    await input({ message: '6-digit code:', validate: (v: string) => /^\d{6}$/.test(v.trim()) || 'enter the 6-digit code' })
  ).trim();

  const verify = ora('Verifying').start();
  try {
    await api.claimVerify(token, email, code);
    verify.succeed('Account kept. Your token no longer ends, and nothing needs reinstalling.');
  } catch (err) {
    verify.fail((err as Error).message);
    process.exitCode = 1;
  }
}
