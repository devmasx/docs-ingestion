# Advanced setup

## Use a local checkout

Open [the interactive demo](../ingesta-animada.html) in a browser from your
checkout to follow an ingestion from source to wiki.

- Browse the [wiki template](../../wiki/index.md) and its [classification rules](../../wiki/labels.md).
- To ingest meetings, tickets, or documents with sources, use the [ingestion skill](../../.agents/skills/docs-ingestion/SKILL.md). In Claude Code, open the repository and invoke `/docs-ingestion` with the source material. Codex discovers the skill in `.agents/skills/` when working in the checkout.
- Follow the [MCP configuration reference](../../mcp/README.md) to connect the local server from a compatible client. It supports wiki selection, search, reading, and saving notes.

## Choose your wiki folder

![Start locally with the stdio MCP or deploy it behind a Streamable HTTP gateway. The MCP selects a saved vault profile, discovers the nearest project vault, or falls back to the default folder.](../mcp-and-vaults.png)

For remote access, run the stdio MCP on your server behind a Streamable HTTP gateway such as [Supergateway](https://github.com/supercorp-ai/supergateway). Vault paths are resolved on the host running the MCP, so use paths accessible to that process.

Once the MCP server is connected, tell your agent, **“Use `/path/to/my-wiki` as my wiki folder.”** The agent calls `wiki_configure` with `action: "set"` and the absolute path to an existing local folder. If the folder is empty, copy the [`wiki/` template](../../wiki/) into it.

The next wiki operation uses the selected folder, and the selection persists across MCP server restarts. Use `action: "get"` to check the active folder or `action: "reset"` to return to the clone's `wiki/` folder.

### Switch between personal and client wikis

Install the MCP server once. For each client or project, copy the [wiki template](../../wiki/) into a `.wiki/` folder. Open your agent in that project or one of its subfolders. The agent passes its working directory to the MCP, which finds the nearest project wiki. Outside a configured project, it uses your default wiki.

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

Project discovery and conversation-level profile overrides both work with the same MCP installation. [Architecture diagrams](../architecture/README.md) · [MCP configuration reference](../../mcp/README.md#wiki-contexts).

If your client already had the MCP server running when you updated the repository, restart the server to load the updated tools.
