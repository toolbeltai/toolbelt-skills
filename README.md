# Toolbelt skill

The official [Agent Skill](https://agentskills.io) for [Toolbelt](https://toolbelt.ai), the governed data
layer AI agents share. With it, your agent can:

- **Answer** questions across your tables, documents and graphs, with the SQL and sources behind them.
- **Build** a workspace other agents can rely on: load the data, check it against real questions, fix only
  what fails.
- **Keep what it learns** in the right place: lessons, business definitions, metrics, verified answers,
  saved queries and scheduled recipes, with a person approving before anything goes live.

## Install

**Claude Code** (adds the skill and the Toolbelt MCP server in one step):

```text
/plugin install toolbelt --marketplace toolbeltai/toolbelt-skills
```

On older Claude Code: `/plugin marketplace add toolbeltai/toolbelt-skills`, then
`/plugin install toolbelt@toolbelt`. Run `/mcp` and choose **Authenticate** for `toolbelt` to sign in.

**Any agent on your machine** (Claude Code, Codex, Cursor, GitHub Copilot, Claude Desktop, Antigravity, Gemini
CLI, Devin, OpenClaw): adds the MCP server to each and the skill where each reads skills. With no token it creates a
trial account.

```bash
npx @toolbeltai/cli
```

**Skill only**, for any agent that reads Agent Skills:

```bash
npx skills add toolbeltai/toolbelt-skills
```

Then connect the MCP server yourself; [connect.md](skills/toolbelt/references/connect.md) has the line for each
client.

**Self-hosted Toolbelt:** point the plugin at your install before starting Claude Code:

```bash
export TOOLBELT_MCP_URL=https://toolbelt.example.com/mcp
```

## What's inside

```text
skills/toolbelt/
├── SKILL.md                      when to use Toolbelt, the answer → build → capture loop, ground rules
├── references/
│   ├── connect.md                connecting each client, hosted or self-hosted, API tokens
│   ├── capture.md                lessons, knowledge, semantic model, verified answers, saved queries, recipes
│   ├── build-a-workspace.md      the build playbook and its checklist
│   └── agents-together.md        timeline, shared state, task queue, results as tables
└── scripts/tb                    curl wrapper for the owner REST API
cli/                              @toolbeltai/cli: connects agents and installs the skill
```

The agent loads `SKILL.md` when a task calls for it and reads a reference only when it needs that part.
Tool details come from the MCP server itself, so the skill doesn't go stale when tools change.

## Links

- Site: <https://toolbelt.ai>
- Privacy: <https://toolbelt.ai/legal/privacy>
- Contributing: [CONTRIBUTING.md](CONTRIBUTING.md) · Releasing: [RELEASING.md](RELEASING.md)
- Support: <support@toolbelt.ai>

## License

Apache 2.0, see [LICENSE](LICENSE).
