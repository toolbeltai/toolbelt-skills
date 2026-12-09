import { cac } from 'cac';
import { runClaim } from './commands/claim.js';
import { runInstall } from './commands/install.js';
import { runUninstall } from './commands/uninstall.js';
import { runUpgrade } from './commands/upgrade.js';
import { runWhoami } from './commands/whoami.js';
import { CLIENTS } from './clients/index.js';
import { banner } from './ui/brand.js';
import { print } from './ui/print.js';

// Set from package.json at build time (tsup define).
declare const __VERSION__: string;
const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev';

const cli = cac('toolbelt');

// Shared action so bare `toolbelt` and `toolbelt install [client]` both
// run the same install flow. The positional `client` (if given) wins
// over `--client` — otherwise both fall through to auto-detection.
type InstallFlags = {
  token?: string;
  host?: string;
  client?: string;
  skills?: boolean;
  dryRun?: boolean;
};

async function doInstall(client: string | undefined, flags: InstallFlags) {
  console.log(banner(VERSION));
  await runInstall({
    token: flags.token,
    host: flags.host,
    client: client ?? flags.client,
    skills: flags.skills,
    dryRun: flags.dryRun,
  });
}

// Default command — `npx @toolbeltai/cli` with no subcommand runs install
// with auto-detection. Unchanged behavior from earlier versions.
cli
  .command('', 'Connect Toolbelt to the agents on this machine (default)')
  .option('--token <token>', 'Use an existing Toolbelt token')
  .option('--host <url>', 'Your Toolbelt console address, for a self-hosted install')
  .option('--client <id>', `One agent only: ${CLIENTS.map((c) => c.id).join(' | ')} | print`)
  .option('--no-skills', 'Skip installing the Toolbelt skill')
  .option('--dry-run', 'Print plan without writing anything')
  .action(async (flags: InstallFlags) => doInstall(undefined, flags));

// Explicit `install [client]` — accepts the client as a positional so
// `npx @toolbeltai/cli install openclaw` does what the user expects.
cli
  .command('install [client]', 'Connect Toolbelt to one agent')
  .option('--token <token>', 'Use an existing Toolbelt token')
  .option('--host <url>', 'Your Toolbelt console address, for a self-hosted install')
  .option('--client <id>', `One agent only: ${CLIENTS.map((c) => c.id).join(' | ')} | print`)
  .option('--no-skills', 'Skip installing the Toolbelt skill')
  .option('--dry-run', 'Print plan without writing anything')
  .action(async (client: string | undefined, flags: InstallFlags) =>
    doInstall(client, flags),
  );

cli
  .command('claim', 'Keep your trial account by verifying your email')
  .action(async () => {
    console.log(banner(VERSION));
    await runClaim();
  });

cli
  .command('upgrade', 'Open the upgrade page in your browser')
  .option('--plan <id>', 'Pre-select a plan: verified | pro | team')
  .action(async (flags: { plan?: string }) => {
    await runUpgrade({ plan: flags.plan });
  });

cli.command('whoami', 'Show the account this machine is connected to').action(async () => {
  await runWhoami();
});

cli
  .command('uninstall', 'Remove Toolbelt from every agent on this machine')
  .action(async () => {
    await runUninstall();
  });

cli.help();
cli.version(VERSION);

try {
  cli.parse(process.argv, { run: false });
  await cli.runMatchedCommand();
} catch (err) {
  print.err((err as Error).message);
  process.exit(1);
}
