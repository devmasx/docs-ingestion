---
name: docs-ingestion
description: Ingest meetings, tickets, documents, or text into a Markdown wiki. Classify facts, events, procedures, and decisions, resolve duplicates, and choose the canonical note and folder.
---

# Documentation ingestion

## Choose a wiki

In clients with slash commands, use `/docs-ingestion` with the subcommands below. Accept the same requests in plain language. Run the requested subcommand and report the resolved path when applicable, without starting ingestion.

- `use <profile>` calls `wiki_configure` with `action: get` and `profile`. Use that profile for operations in this conversation until the user chooses another profile or changes working directories.
- `auto` redetects the wiki from the working directory and clears the conversation's profile selection.
- `where` shows the profile, if any, and the resolved path for the current context.
- `doctor` checks the current setup as described below.
- `pull` or `push` uses the `wiki-sync` skill to synchronize the wiki for this context.
- `list` shows saved profiles using `wiki_configure` with `action: list`.
- `save <profile> <absolute path>` saves the profile using `wiki_configure` with `action: save`. The folder must exist.

For automatic discovery, pass the absolute working directory as `cwd`, even when it is a subdirectory. Use the directory reported by the client or one the user asked to switch to. If unavailable, use `pwd` when the client can run commands in the workspace. Pass `profile` for an explicit profile. Use the same selector in `wiki_configure`, `wiki_list`, `wiki_read`, `wiki_search`, `wiki_ingest`, and `wiki_doctor`. Resolve the context again at the start of each task. If the configuration returns `source: default`, tell the user the default wiki will be used before saving. Use `action: set` only when the user asks to change the default.

On the first use of each wiki in a conversation, before reading or saving documentation, call `wiki_sync_config` with the same selector. If sync is configured, use the `wiki-sync` skill to attempt a pull according to `pull_on_open`. If the skill or connection is unavailable, explain what is missing and continue with the local notes. Inspection commands such as `where`, `list`, and `doctor` skip this first-use sync step.

## Diagnose setup

For `/docs-ingestion doctor` or a request such as “Check my docs-ingestion setup,” call `wiki_doctor` with the current selector. Report the MCP connection, absolute wiki path, selection source (`profile`, `project`, or `default`), and profile name or project directory when supplied. Report the status of `index.md`, `labels.md`, and SQLite FTS5 with the tool's suggested fixes. If resolution fails, report the error and say the file checks were skipped. A diagnostic response with failed checks still confirms the MCP connection.

If `wiki_doctor` is missing, try `wiki_configure` with `action: get` and the same selector to distinguish an older server from a disconnected one. If it responds, report the connection and any resolved path and source (a successful response without a source indicates the default), and ask the user to update the server checkout, run `npm ci --prefix mcp`, and reconnect. If the MCP is unavailable or the request fails at the transport, direct the user to register or check the local stdio server with `node` and the absolute path to `mcp/server.js`, verify dependencies were installed with `npm ci --prefix mcp`, and reconnect or restart the client. Mark any checks that could not run as unverified. For a tool error on a live connection, report the error and suggest checking the server log and reconnecting.

During doctor, only call the diagnostic or the read-only connection check above. Skip ingestion, setting changes, sync configuration, sync providers, search, and reindexing.

## Save documentation

1. Read the full source and resolve the wiki with `wiki_configure` and `action: get` using the context above. Keep the returned `root` for all writes. Read `index.md` and `labels.md` with `wiki_read`. If classification rules are missing, explain how to initialize the folder with the `wiki/` template. If the MCP is disconnected, explain how to connect it before saving.
2. Extract each claim separately. Record the source, content date, and whether the claim describes an event, current state, procedure, approved decision, or proposal. Leave unverified claims pending.
3. Identify the canonical note for each claim. Search by topic with `wiki_search` or `wiki_list` and read candidate notes with `wiki_read` before creating one. Link confirmed information. Add new information to the canonical note or create a note for a new subject. If two sources disagree about the current state, present both and retain the existing fact until the discrepancy is resolved.
4. Distribute material that covers several topics. Keep meeting records in `History/Meetings/`. Keep incident timelines in `History/incidents/` and link to their procedures in `Processes/Runbooks/`. Save the need and its evidence in `Opportunities/`. For a cross-cutting solution under consideration, create a note in `Decisions/` with `type: decision` and `status: proposed`, and link it to the opportunity. For a single service, link to its ADR when available. Update an architecture note only if the source supports it as current. Keep historical records in `History/Records/` until someone confirms what still applies.
5. Prepare one note per topic with `type`, `tags`, and `summary` in the frontmatter, a traceable source, and relative Markdown links. Follow the format of neighboring notes. Call `wiki_ingest` for each note with the initial `root`, the relative `path`, the complete Markdown, and `expectedRevision`. Use `null` for a new note or the revision returned by `wiki_read` for an existing note. If the content changed, read it again and reconcile before retrying. If the destination changed, confirm it before writing.
6. If the index needs new links, update it using `wiki_ingest` with its revision. Check the links and summarize confirmed writes, conflicts, and pending work.

See the [ingestion example](references/example.md) for a source that combines an incident, a procedure, and a proposal.
