import { bearer, jsonFormat } from './jsonFormat.js';

/**
 * Antigravity CLI (agy), Gemini CLI's successor: ~/.gemini/config/mcp_config.json. Streamable HTTP via serverUrl;
 * it doesn't take Gemini CLI's httpUrl.
 * https://antigravity.google/docs/cli/mcp
 */
export const antigravity = jsonFormat({
  id: 'antigravity',
  displayName: 'Antigravity CLI',
  configPaths: { darwin: '~/.gemini/config/mcp_config.json', linux: '~/.gemini/config/mcp_config.json', win32: '%USERPROFILE%\\.gemini\\config\\mcp_config.json' },
  root: ['mcpServers'],
  build: (e) => ({ serverUrl: e.url, ...bearer(e) }),
});
