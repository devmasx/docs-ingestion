# docs-ingestion

**Your first persistent memory for AI agents.** A personal Markdown wiki you can read, edit, and use with Obsidian. Save what you'll want to find in a future session, from a project decision to a procedure you use regularly.

## Set up with one prompt

Paste this into your coding agent:

```text
Set up docs-ingestion as my personal Markdown wiki and persistent memory.
Use https://github.com/devmasx/docs-ingestion and carry out the setup for me.

1. Reuse an existing checkout or clone the repository into a stable local
   folder. Install the docs-ingestion skill for the agent I'm using.
2. Run npm ci --prefix mcp from the checkout. Register a local stdio MCP
   server named docs-ingestion in this client's configuration. Use node
   with the absolute path to mcp/server.js and preserve my other settings.
3. Reuse the wiki I've already configured, if any. Otherwise, create a
   Memory folder in my home directory. If I've provided an Obsidian vault
   path, use a Memory folder inside that vault instead. Copy the wiki/
   template into a new or empty destination without overwriting my notes.
4. Call wiki_configure with action set, backend filesystem, and the wiki's
   absolute path. Verify the active path and read index.md and labels.md
   through the MCP server.
5. Tell me where my wiki is and how to open it in Obsidian. If this client
   needs a restart before the MCP tools become available, finish the local
   setup first, then tell me what to ask in the new session to finish
   configuration and verify the wiki.

If the repository isn't accessible, tell me which GitHub access is needed.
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

## Install the skill in another project

From the target project's root, run the [skills.sh](https://skills.sh/) CLI:

```sh
npx skills add git@github.com:devmasx/docs-ingestion.git --skill docs-ingestion
```

This installs the skill and its example. Connect the [local MCP server](mcp/README.md) in your client to run the ingestion workflow. To save notes in the other project, copy the `wiki/` template there or use an existing wiki with `index.md` and `labels.md`, then select it with `wiki_configure`.
