# @toolbeltai/cli

Connect Toolbelt to the AI agents on your machine in one command.

```sh
npx @toolbeltai/cli
```

It finds the agents you have (Claude Code, Codex, Cursor, GitHub Copilot, Claude Desktop, Antigravity, Gemini CLI,
Devin, OpenClaw), adds the Toolbelt MCP server to each, and installs the Toolbelt skill where each one reads skills.
With no token it creates a trial account on the hosted service; keep it with `npx @toolbeltai/cli claim`.

```sh
TOOLBELT_TOKEN=tb_… npx @toolbeltai/cli                  # use your own token
npx @toolbeltai/cli --host https://toolbelt.example.com    # your own install (agents sign in with OAuth)
npx @toolbeltai/cli install cursor                         # one agent only
npx @toolbeltai/cli uninstall                              # remove it everywhere
```

Run it again to upgrade the skill. Source and the skill: <https://github.com/toolbeltai/toolbelt-skills>
