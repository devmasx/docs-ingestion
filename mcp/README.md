# Local wiki MCP

The server runs on your machine as a stdio process and uses your local files. It needs no deployed service and no database setup. Each MCP client starts its own process.

From the clone, install dependencies with `npm ci --prefix mcp`. Register a stdio server with the `node` command and the absolute path to `mcp/server.js` as its argument.

```json
{
  "mcpServers": {
    "docs-ingestion": {
      "command": "node",
      "args": ["/path/to/clone/docs-ingestion/mcp/server.js"]
    }
  }
}
```

## Active folder

By default, the `filesystem` backend reads and writes in `wiki/` next to `mcp/` in the clone. To use another wiki, ask the client to call `wiki_configure` with an existing local folder and its absolute path.

```json
{
  "action": "set",
  "backend": "filesystem",
  "root": "/path/to/my-wiki"
}
```

The path points directly at the folder containing `index.md` and `labels.md`. If you start from an empty folder, copy the contents of `wiki/` there to keep the structure and classification rules. Switching folders selects another wiki and leaves notes in their original locations.

The selection persists in `mcp/.wiki-config.json`, a local file ignored by Git and shared by clients that start the same clone. `{"action":"get"}` reads the selection and `{"action":"reset"}` returns to the clone's wiki. The server applies changes on the next call. Every operation uses the active backend. The one available today is `filesystem`.

| Tool | Use |
| --- | --- |
| `wiki_configure` | Reads and changes the active destination, manages profiles, or resets to the clone's wiki |
| `wiki_list` | Lists note paths, with an optional prefix |
| `wiki_read` | Returns the Markdown and revision for an exact path |
| `wiki_doctor` | Checks wiki selection, required Markdown files, and SQLite FTS5 in memory without writes or sync |
| `wiki_search` | Updates the SQLite FTS5 index and searches note paths and text |
| `wiki_sync_config` | Reads the selected wiki's `sync.yml` so the skill can run synchronization |
| `wiki_reindex` | Rereads every Markdown file in the selected wiki to rebuild its index |
| `wiki_ingest` | Creates or updates a Markdown note in the active destination |

## Wiki contexts

The client can send `cwd` with the absolute path of its working folder. The MCP searches upward from there for the first `.wiki/` or `.wiki.json`. At the same level, `.wiki.json` takes priority. With `{"root":"docs"}` in that file, the wiki is `docs/` inside the project. The path must be relative and stay inside the marker's folder. If no project configuration exists, the default wiki is used. If the marker is invalid, the call fails so the agent can show the problem.

`wiki_configure` with `action: get` and `cwd` reports the path, the selection source and the project folder when a wiki is detected. Pass the same `cwd` to `wiki_list`, `wiki_read`, `wiki_search` and `wiki_ingest`. If the user picks an explicit profile, pass `profile` on all those calls. An explicit profile takes priority over `cwd`. Each client can resolve its own context with the same installed server.

| Operation | `wiki_configure` arguments |
| --- | --- |
| Detect the wiki from the project | `{"action":"get","cwd":"/absolute/path/client/app"}` |
| Save a profile | `{"action":"save","profile":"work","root":"/absolute/path/work"}` |
| Read a profile for a conversation | `{"action":"get","profile":"work"}` |
| List profiles and folders | `{"action":"list"}` |
| Set the default profile | `{"action":"use","profile":"work"}` |
| Reset to the clone's default wiki | `{"action":"reset"}` |

Names use up to 48 lowercase letters, digits, hyphens and underscores, starting with a letter or digit. Profiles are stored in `mcp/.wiki-profiles/`, ignored by Git. `reset` keeps saved profiles. Operations without `cwd` or `profile` keep the previous behavior and use the default destination.

## Writes

The skill prepares the Markdown and calls `wiki_ingest` once per note. It sends the `root` obtained from `wiki_configure`, a relative `path`, the full `markdown` and `expectedRevision`. Use `null` to create a note or the revision returned by `wiki_read` to update it. If the destination changed or the revision no longer matches, reread before retrying. Each call returns the path, the revision and whether the note was created, updated or already had that content.

Paths use `/` and end in `.md`. Writes create the needed subfolders inside the wiki and check that the path does not cross symbolic links. The MCP writes local files. Each team can review and version changes with its own Git flow.

## Storage and index

Local Markdown files are the source of truth. Search uses Node.js 22.13 or later with SQLite FTS5. Before searching, the MCP checks new, edited, deleted or moved files. It only rereads the contents of files that changed. `wiki_reindex` forces a full read and accepts the same `cwd` and `profile` selectors. Each backend-and-destination combination has its own index file in `mcp/.wiki-index/`, ignored by Git. The index contains note text and is recreated if deleted while the server is stopped.

`storage.js` registers the adapters. Each adapter resolves its destination identifier with `resolveRoot` and opens a store with `list`, `read` and `write`. The store keeps relative paths and the notes' revision contract. It can offer `listIndexEntries` with a per-file marker to avoid rereading unchanged content. Search uses this contract regardless of the adapter. Today the local-files adapter is included. [Synchronization](../README.md#sync-across-computers) runs in the agent through the provider skills. `wiki_sync_config` reads the selected local wiki's configuration. Provider MCPs connect separately and manage their own credentials.
