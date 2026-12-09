import chalk from 'chalk';

/**
 * The Toolbelt wordmark for terminal output.
 *
 * Drawn small and monochrome on purpose — professional CLIs (gh, vercel,
 * wrangler) avoid loud ASCII art. This reads as a label, not a splash screen.
 */
export function banner(version: string): string {
  const bar = chalk.dim('━'.repeat(32));
  const name = chalk.bold('Toolbelt');
  const ver = chalk.dim(`v${version}`);
  const tag = chalk.dim('MCP + skills for your agent');
  return [
    '',
    `  ${bar}`,
    `   ${name}  ${ver}`,
    `   ${tag}`,
    `  ${bar}`,
    '',
  ].join('\n');
}

export const icons = {
  ok: chalk.green('✓'),
  info: chalk.cyan('→'),
  warn: chalk.yellow('!'),
  err: chalk.red('✗'),
  dim: chalk.dim('·'),
};
