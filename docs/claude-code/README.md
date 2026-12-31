# Docs Ingestion for Claude Code

Give Claude Code persistent memory in a local Markdown wiki. Save decisions
with links to their sources and read the same notes in Obsidian or VS Code.

## Install from the devmasx marketplace

In Claude Code, run these commands:

```text
/plugin marketplace add devmasx/docs-ingestion
/plugin install docs-ingestion@devmasx
```

Open **Discover** in `/plugin` and search for `docs-ingestion` to see its
entry after adding the marketplace. The plugin gives Claude Code the
docs-ingestion skill. To register the local MCP server and select or
create your wiki, run:

```text
/docs-ingestion:docs-ingestion setup
```

Setup uses Node.js 22.13 or later and a stable checkout so the MCP server
and wiki configuration can persist across plugin updates. Follow the
skill's restart instructions if Claude Code needs to reload the MCP server.
Schedule [routines](../../routines/README.md) separately.

## Try it in two sessions

1. Open a project in Claude Code and pass a PR summary or decision to
   `/docs-ingestion:docs-ingestion`. Ask Claude to save the decision and link
   to its source.
2. Open a new session in the same project and ask Claude to find the
   decision in your wiki and show its source.

See the [setup workflow](../../.agents/skills/docs-ingestion/SKILL.md#setup)
and the [MCP configuration reference](../../mcp/README.md) for troubleshooting.
