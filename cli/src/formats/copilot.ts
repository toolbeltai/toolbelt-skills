import { bearer, jsonFormat } from './jsonFormat.js';

/**
 * GitHub Copilot CLI: ~/.copilot/mcp-config.json (or $COPILOT_HOME). VS Code's Copilot agent mode reads the same
 * file ("Copilot Global"), so one entry covers both.
 * https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
 */
export const copilot = jsonFormat({
  id: 'copilot',
  displayName: 'GitHub Copilot (CLI and VS Code)',
  configPaths: { darwin: '~/.copilot/mcp-config.json', linux: '~/.copilot/mcp-config.json', win32: '%USERPROFILE%\\.copilot\\mcp-config.json' },
  root: ['mcpServers'],
  build: (e) => ({ type: 'http', url: e.url, ...bearer(e), tools: ['*'] }),
});
