import chalk from 'chalk';
import type { McpClient, McpEntry } from './types.js';

/**
 * Fallback "client" used when we can't detect a real one, or the user
 * picked "print manual setup". Doesn't write any config — emits the
 * JSON block for the user to copy into whatever MCP host they're using.
 */
export const printOnly: McpClient = {
  id: 'print',
  displayName: 'Other / manual',

  async detect() {
    return true; // always "available" as a fallback
  },

  async install(entry: McpEntry) {
    const block = {
      mcpServers: {
        [entry.name]: {
          type: 'http',
          url: entry.url,
          ...(entry.token ? { headers: { Authorization: `Bearer ${entry.token}` } } : {}),
        },
      },
    };
    console.log('');
    console.log(chalk.dim('  Add this to your MCP client config:'));
    console.log('');
    console.log(
      JSON.stringify(block, null, 2)
        .split('\n')
        .map((l) => `    ${l}`)
        .join('\n'),
    );
    console.log('');
    return { configPath: '(not written)' };
  },

  async remove() {
    // nothing to remove
  },
};
