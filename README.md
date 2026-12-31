# docs-ingestion

**Give your AI assistant a memory you can read and edit.** Save decisions, meeting notes, and useful documents in a wiki on your computer. Your assistant can look them up in a new chat.

## 1. Install

**Open your terminal and run this command** to add docs-ingestion to your assistant.

```sh
npx skills add https://github.com/devmasx/docs-ingestion --skill docs-ingestion --global
```

**Then paste this message into your assistant.**

> I installed docs-ingestion. Set it up on this computer so you can save and find notes in my wiki. Reuse my wiki if I already have one. Otherwise, create a Memory folder. Check that the setup works and tell me where to open my notes.

If your assistant asks you to restart it, reopen it and say **“Check my docs-ingestion setup.”** [Manual setup and troubleshooting](#technical-reference)

## 2. How it works

1. **Save a note.** Share a meeting note and ask, “Save what we decided in my wiki and link to the source.”
2. **Read or edit it.** Ask your assistant where it saved the note. Open it in Obsidian or any Markdown editor.
3. **Find it again.** In a new chat, ask, “Look in my wiki. What did we decide in that meeting?”

Your assistant reads and writes the same local files you can open yourself.

<a href="docs/wiki-tree.svg"><img src="docs/wiki-tree.svg" alt="Example wiki folder with an index and notes" width="420"></a>

## 3. Routines

Routines are ready-to-copy instructions you schedule separately. Make sure the routine can use the docs-ingestion skill and open your wiki.

**Self-review.** The [weekly wiki review](routines/wiki-review/README.md) checks your wiki and reports what needs attention. To publish the report on GitHub, give the routine a GitHub connection with write access.

**Automatic ingestion.** Pick what you want the assistant to save:

- [GitHub pull requests](routines/github-pr-ingestion/README.md) when they are merged.
- [Jira issues](routines/jira-ingestion/README.md) when a sprint ends or an issue moves to Done, Discarded, or another final status you choose.
- [Production deployments](routines/github-production-deployments/README.md) when GitHub Actions successfully deploys a repository you track.

See the [routine catalog](routines/README.md) for what to connect and the [provider table](routines/PROVIDERS.md) for where to schedule it.

## Technical reference

<details>
<summary>Manual setup and diagnostic checks</summary>

### Detailed setup prompt

```text
I've installed the docs-ingestion skill. Set up the MCP server and my
personal Markdown wiki using https://github.com/devmasx/docs-ingestion.

1. Reuse an existing checkout or clone the repository into a stable local
   folder. Run npm ci --prefix mcp from the checkout.
2. Register a local stdio MCP server named docs-ingestion in this client's
   user-level configuration. Use node with the absolute path to
   mcp/server.js and preserve my other settings.
3. Reuse my configured wiki if I have one. Otherwise, create a Memory
   folder in my home directory, or inside my Obsidian vault if I've given
   you its path. Copy the wiki/ template into a new or empty destination.
   Preserve any existing notes.
4. Use wiki_configure to set the wiki folder, then run /docs-ingestion doctor.
5. Tell me where my wiki is and how to open it in Obsidian. If my client
   needs a restart to load the MCP server, finish the local setup first
   and give me the exact prompt to finish verification in a new session.
```

### Check your setup

Run `/docs-ingestion doctor` or ask your agent **“Check my docs-ingestion setup.”**
The check reports the MCP connection, the resolved wiki path and how it was selected
(profile, project, or default), whether `index.md` and `labels.md` are readable,
and whether the MCP server runtime supports SQLite FTS5. It gives a fix for each
failed check and runs without changing notes or settings, refreshing the search
index, or triggering sync.

</details>

<details>
<summary>Preview an import or connect a source</summary>

### Preview an ingestion

Run `/docs-ingestion --dry-run <source>` or ask “Preview what ingesting this ticket would change in my wiki.” Attach the source or refer to material already in the conversation.

The preview shows the resolved wiki path and the notes it would create, update, skip, or flag for review, along with any proposed edits to `index.md`. It uses the same classification and reconciliation steps as ingestion against the local wiki. It leaves wiki files untouched and skips automatic sync, even when `pull_on_open` is enabled. Ask to ingest when you’re ready to apply the plan.

### Ingest from an external source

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

</details>

<details>
<summary>Obsidian, search, sync, and wiki folders</summary>

### Use the wiki with Obsidian

- **Starting fresh?** Use [Open folder as vault](https://obsidian.md/help/vault) to open the wiki folder in Obsidian, then open `index.md`.
- **Already have a vault?** Create a folder such as `Memory/` inside it, copy the contents of [`wiki/`](wiki/) into that folder, and select it as the MCP server's wiki folder. Your wiki sits alongside your personal notes, and you can link between them in Obsidian.

Obsidian and your agent work with the same local files. When you edit a note in Obsidian, the agent can read the updated file on its next lookup.

### Search the wiki

The MCP server uses a local SQLite FTS5 index to search note paths and Markdown text. It refreshes the index before searching, so edits made in Obsidian or another editor show up in the results. The agent can open the original note from any result. Search requires Node.js 22.13 or later with FTS5.

Your Markdown files remain the source of truth. SQLite can be rebuilt with `wiki_reindex`. The current storage adapter reads and writes local Markdown. You can point it at a folder managed by a desktop sync client if that client exposes the files on disk. Provider skills can synchronize the local wiki through the cloud MCP servers you connect.

### Sync across computers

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

### Choose your wiki folder

![Start locally with the stdio MCP or deploy it behind a Streamable HTTP gateway. The MCP selects a saved vault profile, discovers the nearest project vault, or falls back to the default folder.](docs/mcp-and-vaults.png)

For remote access, run the stdio MCP on your server behind a Streamable HTTP gateway such as [Supergateway](https://github.com/supercorp-ai/supergateway). Vault paths are resolved on the host running the MCP, so use paths accessible to that process.

Once the MCP server is connected, tell your agent, **“Use `/path/to/my-wiki` as my wiki folder.”** The agent calls `wiki_configure` with `action: "set"` and the absolute path to an existing local folder. If the folder is empty, copy the [`wiki/` template](wiki/) into it.

The next wiki operation uses the selected folder, and the selection persists across MCP server restarts. Use `action: "get"` to check the active folder or `action: "reset"` to return to the clone's `wiki/` folder.

#### Switch between personal and client wikis

Install the MCP server once. For each client or project, copy the [wiki template](wiki/) into a `.wiki/` folder. Open your agent in that project or one of its subfolders. The agent passes its working directory to the MCP, which finds the nearest project wiki. Outside a configured project, it uses your default wiki.

To share one vault across a company's repositories, put `.wiki/` at the company root. A session in `my_company/repo_1` uses `my_company/.wiki/`, while a session in `company_2/repo_1/src` uses `company_2/.wiki/`. The MCP walks up the directory tree, so a closer marker inside a repository takes priority.

Already keep documentation in `docs/`? Put a `.wiki.json` file at the project root with `{"root":"docs"}` and add `index.md` and `labels.md` there if needed. The relative path continues to work if you move the entire project folder.

Use these commands in clients that expose the installed skill as a slash command. You can also ask in plain language.

| Command | What it does |
| --- | --- |
| `/docs-ingestion where` | Shows the wiki and absolute path this conversation is using. |
| `/docs-ingestion save work /absolute/path/to/wiki` | Saves a folder as a named profile for quick access. |
| `/docs-ingestion use work` | Selects that profile for the current conversation. |
| `/docs-ingestion auto` | Returns to working-directory detection. |
| `/docs-ingestion list` | Lists saved profiles. |

In Claude Code, run `/docs-ingestion where` to see the active vault and its absolute path.

Project discovery and conversation-level profile overrides both work with the same MCP installation. [Architecture diagrams](docs/architecture/README.md) · [MCP configuration reference](mcp/README.md#contextos-de-wiki).

If your client already had the MCP server running when you updated the repository, restart the server to load the updated tools.

</details>

[Workflow diagram](docs/documentation-workflow.png) · [Animated demo](docs/docs-ingestion-demo-loop.gif) · [Interactive demo in your local checkout](docs/ingesta-animada.html) · [Wiki template](wiki/index.md) · [Classification rules](wiki/labels.md)
