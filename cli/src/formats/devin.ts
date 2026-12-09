import { bearer, jsonFormat } from './jsonFormat.js';

/**
 * Devin Desktop (Windsurf's new name, 2026-06): ~/.config/devin/mcp_config.json with {url, transport, headers}.
 * Installs still on the Windsurf layout use windsurf.ts (~/.codeium/windsurf/mcp_config.json, serverUrl).
 * https://docs.devin.ai/cli/extensibility/mcp/configuration
 */
export const devin = jsonFormat({
  id: 'devin',
  displayName: 'Devin Desktop',
  configPaths: { darwin: '~/.config/devin/mcp_config.json', linux: '~/.config/devin/mcp_config.json', win32: '%APPDATA%\\devin\\mcp_config.json' },
  root: ['mcpServers'],
  build: (e) => ({ url: e.url, transport: 'http', ...bearer(e) }),
});
