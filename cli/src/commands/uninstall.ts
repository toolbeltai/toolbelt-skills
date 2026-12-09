import { CLIENTS } from '../clients/index.js';
import { clear } from '../config/store.js';
import { removeSkill } from '../skills/install.js';
import { print } from '../ui/print.js';

export async function runUninstall(): Promise<void> {
  for (const c of CLIENTS) {
    if (!(await c.detect())) continue;
    await c.remove('toolbelt');
    print.ok(`${c.displayName}: Toolbelt MCP entry removed`);
    if (c.skillsDir && (await removeSkill(c.skillsDir))) print.ok(`${c.displayName}: Toolbelt skill removed`);
  }
  await clear();
  print.ok('Saved token removed (~/.toolbelt/config.json)');
}
