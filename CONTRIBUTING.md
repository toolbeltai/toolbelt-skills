# Contributing

This repo holds one skill, `toolbelt`, plus the Claude Code plugin that installs it with the Toolbelt MCP
server. The skill teaches agents *when* and *how* to use Toolbelt well; what each tool does lives in the
MCP server's own tool descriptions. If a change is about one tool's behaviour, it probably belongs there.

## Layout

```text
.claude-plugin/plugin.json        the Claude Code plugin (name, version, icon, hosts)
.claude-plugin/marketplace.json   lets this repo act as its own plugin marketplace
.mcp.json                         the MCP server the plugin adds
skills/toolbelt/SKILL.md          the skill: loaded when a task calls for it, keep it under 500 lines
skills/toolbelt/references/       detail the agent reads only when it needs it
skills/toolbelt/scripts/tb        curl wrapper for the owner REST API
cli/                              @toolbeltai/cli (npm): connects every agent on a machine, bundles the skill
server.json                       the official MCP Registry entry
```

## Writing for agents

- **The description decides whether the skill loads.** Name the situations and the words users say. Put
  the most common case first.
- **One way to do each thing.** Give the default and when to depart from it, not a menu.
- **Show the shape.** A real request body or a good-and-bad pair teaches more than a paragraph.
- **Only what's true today.** Every call, field and limit in the skill must work on the current release.
  If you're not sure, check the server code or run it.
- **No customer data or names**, real tokens or internal hosts in examples. Use invented, generic ones.

Frontmatter uses only the six [Agent Skills spec](https://agentskills.io/specification) fields (`name`,
`description`, `license`, `compatibility`, `metadata`, `allowed-tools`); claude.ai refuses any other key.

## Check locally

```bash
uv run --with pyyaml python .github/scripts/validate_skills.py   # spec, size, links
claude plugin validate .                                         # plugin and marketplace manifests
(cd cli && npm ci && npm run build && npm test)                  # the CLI, end to end against a stand-in
```

Try it for real: `/plugin marketplace add ./` from a checkout in Claude Code, then
`/plugin install toolbelt@toolbelt`.

## Reporting issues

Open an issue here for the skill. For Toolbelt itself, email <support@toolbelt.ai>.
