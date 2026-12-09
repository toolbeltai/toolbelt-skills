import chalk from 'chalk';
import { icons } from './brand.js';

export const print = {
  ok: (msg: string) => console.log(`  ${icons.ok} ${msg}`),
  info: (msg: string) => console.log(`  ${icons.info} ${msg}`),
  warn: (msg: string) => console.log(`  ${icons.warn} ${chalk.yellow(msg)}`),
  err: (msg: string) => console.error(`  ${icons.err} ${chalk.red(msg)}`),
  dim: (msg: string) => console.log(`  ${chalk.dim(msg)}`),
  section: (title: string) => {
    console.log('');
    console.log(`  ${chalk.bold(title)}`);
  },
  kv: (key: string, value: string) =>
    console.log(`  ${chalk.dim(key.padEnd(10))} ${value}`),
  blank: () => console.log(''),
};
