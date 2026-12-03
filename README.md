# docs-ingestion

**Your first persistent memory for AI agents.** A personal Markdown wiki you can read, edit, and use with Obsidian. Save what you'll want to find in a future session, from a project decision to a procedure you use regularly.

## Set up docs-ingestion

### 1. Install the skill

From the root of the project where you use your agent, run the [skills.sh](https://skills.sh/) installer with `npx`:

```sh
npx skills add git@github.com:devmasx/docs-ingestion.git --skill docs-ingestion
```

### 2. Paste this prompt into your agent

```text
I've installed the docs-ingestion skill. Set up the MCP server and my
personal Markdown wiki using https://github.com/devmasx/docs-ingestion.

1. Reuse an existing checkout or clone the repository into a stable local
   folder. Run npm ci --prefix mcp from the checkout.
2. Register a local stdio MCP server named docs-ingestion. Use node with
   the absolute path to mcp/server.js and preserve my other settings.
3. Reuse my configured wiki if I have one. Otherwise, create a Memory
   folder in my home directory, or inside my Obsidian vault if I've given
   you its path. Copy the wiki/ template into a new or empty destination.
   Preserve any existing notes.
4. Use wiki_configure to set the wiki folder, then verify the active path
   and read index.md and labels.md through MCP.
5. Tell me where my wiki is and how to open it in Obsidian. If my client
   needs a restart to load the MCP server, finish the local setup first
   and give me the exact prompt to finish verification in a new session.
```

## Save your first memory

With the [local MCP server](mcp/README.md) connected, try this with a real decision:

1. **Save it.** Give the agent a note or conversation and ask, “Use the ingestion skill to record why we chose this tool and link to the source.” You can also write a Markdown file yourself or start with notes you already have.
2. **Read and edit it.** Open `index.md` in your wiki folder. Follow the link to the decision and edit the file in Obsidian or your preferred editor.
3. **Find it in a new session.** Ask, “Why did we choose this tool? Look up the decision in my wiki and show me the original file.” The agent can find and read your edited version through MCP.

The Markdown files are the source of truth. Use the wiki for decisions, learning notes, and personal procedures. Browse the documentation yourself and let your agent retrieve context from the same folder in future sessions.

![Animated demo showing how the ingestion skill organizes notes into folders](docs/ingesta-animada.gif)

From your local checkout, open [the interactive demo](docs/ingesta-animada.html) in a browser to follow each step.

- Browse the [wiki](wiki/index.md) and its [classification rules](wiki/labels.md).
- Use the [ingestion skill](.agents/skills/docs-ingestion/SKILL.md) to turn meetings, tickets, and documents into notes with sources. In Claude Code, open this repository and invoke `/docs-ingestion` with the source material. Codex discovers the skill in `.agents/skills/` when working in the clone.
- Connect the [local MCP server](mcp/README.md) to configure the wiki, search and read notes, and save new material from a compatible client.

Open the wiki in any Markdown editor. The MCP server runs locally over stdio. The ingestion skill saves to the clone's `wiki/` folder by default. Choose a different local folder with `wiki_configure`.

![Folder and document tree for the wiki](docs/wiki-tree.svg)

## Ingest from an external source

Source skills retrieve documents and pass them with their provenance to `docs-ingestion`. The shared skill classifies and reconciles the material, then saves Markdown notes through the docs-ingestion MCP.

To import GitHub release notes, install the [GitHub releases skill](.agents/skills/ingest-github-releases/SKILL.md) alongside `docs-ingestion`:

```sh
npx skills add git@github.com:devmasx/docs-ingestion.git --skill ingest-github-releases
```

With a GitHub connection or authenticated GitHub CLI, ask “Ingest all releases from `owner/repo` using docs-ingestion.” This includes published prereleases by default. You can also ask for specific versions.

## Use the wiki with Obsidian

- **Starting fresh?** Use [Open folder as vault](https://obsidian.md/help/vault) to open the wiki folder in Obsidian, then open `index.md`.
- **Already have a vault?** Create a folder such as `Memory/` inside it, copy the contents of [`wiki/`](wiki/) into that folder, and select it as the MCP server's wiki folder. Your wiki sits alongside your personal notes, and you can link between them in Obsidian.

Obsidian and your agent work with the same local files. When you edit a note in Obsidian, the agent can read the updated file on its next lookup.

## Search the wiki

The MCP server supports text search and lets the agent open the original note. Planned additions include a local web portal for browsing the wiki and a rebuildable SQLite FTS5 index so the portal and the agent can search the same Markdown files.

## Choose your wiki folder

Once the MCP server is connected, tell your agent, **“Use `/path/to/my-wiki` as my wiki folder.”** The agent calls `wiki_configure` with `action: "set"` and the absolute path to an existing local folder. If the folder is empty, copy the [`wiki/` template](wiki/) into it.

The next wiki operation uses the selected folder, and the selection persists across MCP server restarts. Use `action: "get"` to check the active folder or `action: "reset"` to return to the clone's `wiki/` folder.

If your client already had the MCP server running when you updated the repository, restart the server to load the updated tools.
