# docs-ingestion

**Persistent Markdown memory for Claude Code and Codex.** A personal Markdown wiki you can read, edit, and use with Obsidian. Save what you'll want to find in a future session, from a project decision to a procedure you use regularly.

![docs-ingestion turns records from built-in or custom sources into a Markdown wiki and a local structured index. Any compatible AI agent can retrieve context via MCP. Export Markdown to GitHub, Google Drive, Notion, or a custom destination.](docs/documentation-workflow.png)

## Set up docs-ingestion

### CLI installation for developers

Install the skill with [skills.sh](https://skills.sh/) and install the local
MCP server dependencies from a permanent checkout. Reuse an existing checkout
if you have one.

```sh
npx skills add https://github.com/devmasx/docs-ingestion --skill docs-ingestion --global
git clone https://github.com/devmasx/docs-ingestion.git ~/docs-ingestion
npm ci --prefix ~/docs-ingestion/mcp
```

Follow the [MCP configuration guide](mcp/README.md) to register the server in
your client and select your wiki. Run `/docs-ingestion doctor` to verify it.

### Install with a prompt

Paste this into an agent that can set up local tools and files:

> Set up docs-ingestion on this computer. Follow the setup instructions in
> the [docs-ingestion skill](https://github.com/devmasx/docs-ingestion/blob/main/.agents/skills/docs-ingestion/SKILL.md#setup).
> Install the skill if needed.

### Install in Claude Code

```text
/plugin install docs-ingestion --marketplace devmasx/docs-ingestion
```

See the [Claude Code guide](docs/claude-code/README.md) to set up the local MCP
server and try the plugin.

## Create your first memory


The Markdown files are the source of truth. Use the wiki for decisions, learning notes, and personal procedures. Browse the documentation yourself and let your agent retrieve context from the same folder in future sessions.

Example in a project folder:

/docs-ingestion Ingest the documentation needed for this current project


![Animated demo showing how to invoke /docs-ingestion with a Jira issue URL, a GitHub pull request URL, or a PDF attachment and save the result in the wiki](docs/docs-ingestion-demo-loop.gif)


Open the wiki in any Markdown editor. The MCP server runs locally over stdio. The ingestion skill saves to the clone's `wiki/` folder by default. Choose a different local folder with `wiki_configure`.

[![Wiki folder overview](docs/wiki-tree-overview.svg)](docs/wiki-tree.svg)


## Configurable routines

Routines are prompts you schedule in your own agent environment. They live
in [`routines/`](routines/README.md) outside the plugin. Choose a routine,
edit its configuration, connect the required MCP servers in the scheduled
environment, then give your scheduler the prompt from the routine README.

| Routine | What it does | Connections |
| --- | --- | --- |
| [Wiki review](routines/wiki-review/README.md) | Produces a weekly wiki health report and can open a PR with mechanical fixes. | docs-ingestion MCP and writable wiki files. GitHub MCP with write access to publish reports or open fix PRs in GitHub. |
| [GitHub PR ingestion](routines/github-pr-ingestion/README.md) | Ingests merged PRs from selected repositories and target branches. | GitHub MCP and docs-ingestion MCP. |
| [Work tracker ingestion](routines/work-tracker-ingestion/README.md) | Ingests work items when a sprint or cycle closes or when items move to a configured final state. | Your tracker’s MCP, such as Jira, and docs-ingestion MCP. |
| [GitHub production deployment ingestion](routines/github-production-deployments/README.md) | Detects the Actions workflows that deploy to production and ingests successful deployments from repositories selected in JSON. | GitHub MCP with Actions and deployment access, plus docs-ingestion MCP. |

![Example wiki-review report](routines/wiki-review/example-report.svg)


## Preview an ingestion

Run `/docs-ingestion --dry-run <source>` or ask “Preview what ingesting this ticket would change in my wiki.” Attach the source or refer to material already in the conversation.

The preview shows the resolved wiki path and the notes it would create, update, skip, or flag for review, along with any proposed edits to `index.md`. It uses the same classification and reconciliation steps as ingestion against the local wiki. It leaves wiki files untouched and skips automatic sync, even when `pull_on_open` is enabled. Ask to ingest when you’re ready to apply the plan.

## Ingest from an external source


Source skills retrieve documents and pass them with their provenance to `docs-ingestion`. The shared skill classifies and reconciles the material, then saves Markdown notes through the docs-ingestion MCP.

To import GitHub release notes, install the [GitHub releases skill](.agents/skills/ingest-github-releases/SKILL.md) alongside `docs-ingestion`:

```sh
npx skills add git@github.com:devmasx/docs-ingestion.git --skill ingest-github-releases
```

With a GitHub connection or authenticated GitHub CLI, ask “Ingest all releases from `owner/repo` using docs-ingestion.” This includes published prereleases by default. You can also ask for specific versions.

For Jira Cloud, install [ingest-jira](.agents/skills/ingest-jira/SKILL.md) with the shared skill:

```sh
npx skills add https://github.com/devmasx/docs-ingestion --skill ingest-jira
```

Ask “Preview ingesting Jira issue https://example.atlassian.net/browse/TEAM-123” or pass a JQL selection. The same skill can export issue snapshots to local JSON. It uses an authorized Jira connector or Jira Cloud REST credentials configured in the environment.

To create your own workflow for meetings, email, or another source, use [create-ingestion-skills](.agents/skills/create-ingestion-skills/SKILL.md). For example, ask it to read weekly meeting transcripts, filter to the last seven days, and extract approved decisions with timestamps before ingestion.



## Documentation

- [Advanced setup](docs/advanced-setup/README.md) for running the demo from a checkout, connecting the MCP, and selecting personal or project wikis.
- [Scheduled ingestion](docs/scheduled-ingestion/README.md) for configuring a recurring task and choosing where it runs.
- [Markdown viewers](docs/markdown-viewers/README.md) for opening your wiki in Obsidian or VS Code.

## Search the wiki

The MCP server uses a local SQLite FTS5 index to search note paths and Markdown text. It refreshes the index before searching, so edits made in Obsidian or another editor show up in the results. The agent can open the original note from any result. Search requires Node.js 22.13 or later with FTS5.

Your Markdown files remain the source of truth. SQLite can be rebuilt with `wiki_reindex`. The current storage adapter reads and writes local Markdown. You can point it at a folder managed by a desktop sync client if that client exposes the files on disk. Provider skills can synchronize the local wiki through the cloud MCP servers you connect.

## Sync across computers

Install the router and the provider skills you want, then connect the provider's MCP in your agent:

```sh
npx skills add https://github.com/devmasx/docs-ingestion --global \
  --skill wiki-sync wiki-sync-google-drive wiki-sync-notion wiki-sync-github
```

Add `sync.yml` to each wiki root. For example, put this inside the client's `.wiki/`:

```yaml
provider: github
target:
  repository: your-org/private-docs
  branch: main
  path: client-a
```

For Drive, use `provider: google-drive` and `target.folder_id`. For Notion, use `provider: notion` and `target.parent_page_id`. Each wiki can point to a different target. On a new computer, bring the project marker and `sync.yml`, connect the same provider MCP, then open the wiki. The skill pulls on first use in the conversation. Use `/docs-ingestion pull` to refresh it or `/docs-ingestion push` to upload your changes. Set `pull_on_open: false` for manual pulls only.

To use your own sync skill, set `provider`, `skill`, and the target fields it expects. The [sync contract](.agents/skills/wiki-sync/references/sync-contract.md) explains how to preserve Markdown and handle conflicts.
