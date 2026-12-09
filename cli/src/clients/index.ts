/**
 * The agents this CLI connects. Each row: the config format (../formats), how to tell it's installed, and the
 * user-level folder it reads Agent Skills from. Facts checked against each vendor's docs, 2026-12.
 *
 * ~/.agents/skills is the shared folder Codex, Gemini CLI, Cursor, Copilot, OpenClaw and OpenCode read; clients with
 * their own folder get the skill there.
 */
import { homedir, platform } from 'node:os';
import { join } from 'node:path';
import * as f from '../formats/index.js';
import { makeAdapter } from './adapterFactory.js';
import { printOnly } from './printOnly.js';
import type { McpClient } from './types.js';

export * from './types.js';

const home = homedir();
const h = (...p: string[]) => join(home, ...p);
const appData = process.env.APPDATA ?? h('AppData', 'Roaming');
const SHARED_SKILLS = h('.agents', 'skills');
const claudeDesktopDir =
  platform() === 'darwin' ? h('Library', 'Application Support', 'Claude') : platform() === 'win32' ? join(appData, 'Claude') : h('.config', 'Claude');

export const CLIENTS: McpClient[] = [
  makeAdapter({ format: f.claudeCode, detectPaths: [h('.claude'), h('.claude.json')], skillsDir: h('.claude', 'skills') }),
  makeAdapter({ format: f.codex, detectPaths: [h('.codex')], skillsDir: SHARED_SKILLS }),
  makeAdapter({ format: f.cursor, detectPaths: [h('.cursor')], skillsDir: SHARED_SKILLS }),
  makeAdapter({ format: f.copilot, detectPaths: [process.env.COPILOT_HOME ?? h('.copilot')], skillsDir: h('.copilot', 'skills') }),
  makeAdapter({ format: f.claudeDesktop, detectPaths: [claudeDesktopDir] }),
  makeAdapter({ format: f.antigravity, detectPaths: [h('.gemini', 'config'), h('.gemini', 'antigravity-cli')], skillsDir: h('.gemini', 'config', 'skills') }),
  makeAdapter({ format: f.geminiCli, detectPaths: [h('.gemini', 'settings.json')], skillsDir: SHARED_SKILLS }),
  makeAdapter({ format: f.devin, detectPaths: [h('.config', 'devin'), join(appData, 'devin')] }),
  makeAdapter({ format: f.windsurf, detectPaths: [h('.codeium', 'windsurf')], skillsDir: h('.codeium', 'windsurf', 'skills') }),
  makeAdapter({ format: f.openclaw, detectPaths: [h('.openclaw')], skillsDir: h('.openclaw', 'skills') }),
];

export const PRINT_ONLY = printOnly;

/** Every supported agent that looks installed on this machine, in CLIENTS order. */
export async function detectClients(): Promise<McpClient[]> {
  const found: McpClient[] = [];
  for (const c of CLIENTS) if (await c.detect()) found.push(c);
  return found;
}

export function clientById(id: string): McpClient | undefined {
  if (id === 'print') return printOnly;
  return CLIENTS.find((c) => c.id === id);
}
