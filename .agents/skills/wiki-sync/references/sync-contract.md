# Contract for sync skills

The router passes the direction, the local context selector, the resolved root and the parsed sync.yml to the provider skill. The provider skill lists notes under its configured remote target, reads their exact UTF-8 Markdown by relative path, and creates or updates notes on explicit push. Stop if a listing is incomplete, a path maps to multiple items, an existing item cannot be read, or transfer would change the Markdown.

## Compare versions

Use wiki_list and wiki_read for local notes. The local revision is the SHA-256 of the UTF-8 Markdown bytes. Compute the remote revision over those same bytes after transport decoding, without reformatting or changing line endings. Only transfer visible relative Markdown paths accepted by the local MCP. Exclude config, checkpoints, indexes, hidden files and symlinks.

Read the machine-local checkpoint at <root>/.wiki-sync-state.json using local filesystem access. Store an object with version 1, the provider, its complete target mapping, and revisions keyed by note path. Start with an empty checkpoint if absent or bound to a different target. Inspect malformed checkpoints before mutating. Keep the checkpoint local.

| Observed state | Action |
| --- | --- |
| Both copies have the same revision | Record that revision. |
| Only the source exists and there is no checkpoint for the path | Create the destination copy. |
| Both exist and the destination has the checkpoint revision | Copy the changed source. |
| Both exist and the source has the checkpoint revision | Keep the destination edit. |
| Both differ without a common checkpoint, or both changed from it | Report a conflict and keep both. |
| A previously synced copy is missing | Report the missing copy and keep any surviving file. Automatic sync never propagates deletions. |
| Only the destination exists and there is no checkpoint | Leave it alone. |

For a pull, use wiki_ingest with the original context and root, the relative path, exact remote Markdown, and the destination revision or null to create. For a push, use a conditional write if the provider MCP supports it. Otherwise reread the remote immediately before replacing and skip items whose observed revision changed. Disclose that concurrent remote writes are not guarded if the connector lacks conditional updates. Check uncertain writes by reading back before retrying.

Advance the checkpoint only for copies verified equal or transfers verified on the destination. Preserve checkpoints for conflicts, skipped items and failed transfers. Recheck the local context and provider target before writing, and replace the checkpoint atomically using a temporary file in the same directory. Coordinate with another sync of the same local wiki before concurrent writes. If the agent cannot safely persist the checkpoint, report that limitation before updating existing copies. Never upload the checkpoint or sync.yml.

A custom skill can use any installed connector. Declare its provider value, target fields, mapping to relative Markdown paths, how it checks or deduplicates writes, and what it needs to pull or push.
