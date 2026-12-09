# Releasing

The skill installs straight from this repo, so merging to `main` is what users get:

- Claude Code users get the update through the plugin marketplace (this repo).
- `npx skills add toolbeltai/toolbelt-skills` reads `main`.

A release only adds a version number and lists it in two registries.

## Versions

One version, kept the same in five places (CI fails if they differ):

- `.claude-plugin/plugin.json` `version`
- `.claude-plugin/marketplace.json` `plugins[0].version`
- `cli/package.json` `version`
- `server.json` `version`
- `skills/toolbelt/SKILL.md` `metadata.version`

SemVer: patch for wording, minor for new guidance, major when the skill's advice or the plugin's setup
changes in a way users notice.

## Cutting a release

1. Bump the version in the five places, merge to `main` with CI green. `publish-cli.yml` publishes
   `@toolbeltai/cli` to npm (trusted publishing, no token) with the skill bundled.
2. Publish a GitHub Release tagged `vX.Y.Z`. `publish.yml` then:
   - publishes `server.json` to the official MCP Registry (GitHub OIDC, no secret);
   - publishes the skill to ClawHub under `@toolbeltai` (only when the `CLAWHUB_TOKEN` secret is set).

## Keeping tool names honest

CI fails if the skill names a `toolbelt_*` tool missing from `.github/known-tools.txt`. `sync-tools.yml`
refreshes that list daily from the live server's `tools/list`, using the `TOOLBELT_SYNC_TOKEN` secret (a
read-only token for a service account); without the secret it skips and stays green. When a tool is
renamed or dropped, the next sync turns CI red on any skill text that still names it.
