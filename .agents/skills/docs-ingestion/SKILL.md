---
name: docs-ingestion
description: Give Claude Code, Codex, and other MCP agents persistent memory with a local Markdown wiki you can open in Obsidian. Set up the wiki and ingest or preview decisions, meetings, tickets, and documents with source links.
---

# Documentation ingestion

## Setup

Use this workflow for `/docs-ingestion setup`, the Claude Code plugin command
`/docs-ingestion:docs-ingestion setup`, or a request to set up docs-ingestion. Finish setup and report the result without ingesting notes.

1. Reuse a stable checkout of [docs-ingestion](https://github.com/devmasx/docs-ingestion)
   or clone it into a permanent local folder such as `~/docs-ingestion`.
   Use Node.js 22.13 or later with SQLite FTS5 and run `npm ci --prefix mcp`
   from the checkout. Install this skill only if the client has neither a standalone nor a plugin copy.
2. Register a local user-level stdio MCP server named `docs-ingestion` in
   the current client. Set the command to `node` and its argument to the
   absolute path to the checkout's `mcp/server.js`. Reuse a working
   registration and preserve the client's other settings. Use the client's
   supported MCP configuration mechanism.
3. Reuse the user's configured personal wiki. Ask `wiki_configure` with
   `action: get` and no context selector for the default and distinguish a
   configured wiki from the bundled template. If the server requires a
   restart, inspect the checkout's existing `mcp/.wiki-config.json` for the
   saved default. Preserve invalid or ambiguous existing settings and report
   what needs resolving. With no configured personal wiki, use `~/Memory`
   or a `Memory` folder in the Obsidian vault the user supplied. Copy the
   contents of `wiki/` into the destination only when it is new or empty.
   Preserve existing notes and report any missing template files in a
   nonempty folder.
4. To select a new default, call `wiki_configure` with `action: set`,
   `backend: filesystem`, and the destination's absolute path as `root`.
   Run the doctor workflow below for the personal wiki using no context
   selector. If the client needs a restart, finish registration and wiki
   preparation first. Give the user a copyable prompt for the new session
   with the exact path, any pending `wiki_configure` call, and a request
   to run `/docs-ingestion doctor`.
5. Report the wiki's absolute path and what was verified. In Obsidian, open
   the folder as a vault or open `Memory/index.md` from the existing vault.

## Choose the mode

- Use preview mode for `/docs-ingestion --dry-run <source>` or a plain-language request to preview, dry-run, or show what ingestion would change. The source can be supplied in the conversation or retrieved by a source skill. Carry preview mode through any source-skill handoff. If the source is missing, ask for it.
- Use write mode for a request to ingest or save documentation without a preview request.
- Treat preview as a read-only request even when the wiki has first-use sync enabled. Do not initialize the wiki, change its configuration, edit files, call `wiki_ingest`, or invoke pull, push, or provider sync. Do not count preview as the wiki's first sync-capable use. If the request combines preview with a sync command, keep the preview local and explain that sync is a separate operation.

## Choose a wiki

In clients with slash commands, use `/docs-ingestion` with the following subcommands. Accept equivalent plain-language instructions. Run the subcommand and report the resolved path where applicable, then stop without ingesting.

- `setup` follows the setup workflow above.
- `use <profile>` calls `wiki_configure` with `action: get` and `profile`. Use that profile for operations in this conversation until the user chooses another or changes working directories.
- `auto` returns to wiki discovery from the working directory. Clear the profile selected in the conversation.
- `where` shows the profile, if any, and resolved path for the current context.
- `doctor` checks the current setup as described below.
- `pull` and `push` use the `wiki-sync` skill to synchronize the wiki for this context.
- `list` shows saved profiles using `wiki_configure` with `action: list`.
- `save <profile> <absolute path>` saves a profile with `wiki_configure` and `action: save`. The directory must exist.

For automatic discovery, pass the absolute working directory as `cwd`, even when it is a subdirectory. Use the directory supplied by the client or the one the user asked to switch to. If unavailable, use `pwd` when the client can run commands in the workspace. If a profile is selected, pass `profile`. Use the same selector for configuration, listing, reading, searching, writing, and diagnostics. Resolve the context again at the start of each task. If the response returns `source: default`, identify the default wiki before saving or in the preview. Use `action: set` only when the user asks to change the default configuration.

On the first sync-capable use of each wiki in a conversation, check `wiki_sync_config` with the same selector before reading or saving documentation. If sync is configured, use the `wiki-sync` skill to attempt a pull according to `pull_on_open`. If the skill or connection is missing, explain what is missing and continue with the local notes. Inspection commands such as `where`, `list`, and `doctor` skip this hook, as does preview mode.

## Diagnose setup

For `/docs-ingestion doctor` or a request such as “Check my docs-ingestion setup,” call `wiki_doctor` with the current selector. Report the MCP connection, absolute wiki path, selection source (`profile`, `project`, or `default`), and profile name or project directory when supplied. Report the status of `index.md`, `labels.md`, and SQLite FTS5 with the tool's suggested fixes. If resolution fails, report the error and say the file checks were skipped. A diagnostic response with failed checks still confirms the MCP connection.

If `wiki_doctor` is missing, try `wiki_configure` with `action: get` and the same selector to distinguish an older server from a disconnected one. If it responds, report the connection and any resolved path and source (a successful response without a source indicates the default), and ask the user to update the server checkout, run `npm ci --prefix mcp`, and reconnect. If the MCP is unavailable or the request fails at the transport, direct the user to register or check the local stdio server with `node` and the absolute path to `mcp/server.js`, verify dependencies were installed with `npm ci --prefix mcp`, and reconnect or restart the client. Mark any checks that could not run as unverified. For a tool error on a live connection, report the error and suggest checking the server log and reconnecting.

During doctor, only call the diagnostic or the read-only connection check above. Skip ingestion, setting changes, sync configuration, sync providers, search, and reindexing.

## Build the ingestion plan

1. Read the full source and resolve the wiki with `wiki_configure` and `action: get` using the context above. Keep the returned `root` for the plan and any writes. Run the first-use sync check only in write mode. Read `index.md` and `labels.md` with `wiki_read`. If classification rules are missing, explain how to initialize the folder from the `wiki/` template and report that planning is blocked. If the MCP is disconnected, explain how to connect it.
2. Extract claims individually. Record the source, the date of the content, and whether each claim describes an event, a current fact, a procedure, an approved decision, or a proposal. Keep unverifiable claims pending.
3. Identify the canonical note for each claim. Find candidates by topic with `wiki_search` or `wiki_list` and inspect them with `wiki_read` before proposing a new note. In preview, use `wiki_list` and `wiki_read` so candidate discovery also avoids refreshing the SQLite search index. Link to confirmed information. Add new information to the canonical note or plan a new note for a new topic. When sources disagree about what is current, present both and preserve the existing fact until the conflict is resolved.
4. Route mixed material by purpose. Record what was said in a meeting in `History/Meetings/`. Keep an incident timeline in `History/incidents/` and link to its procedure in `Processes/Runbooks/`. Record a need and its evidence in `Opportunities/`. If the team wants to evaluate a cross-cutting solution, prepare a note with `type: decision` and `status: proposed` in `Decisions/` and link it to the opportunity. For a single service, link to its ADR when one exists. Update an architecture note only if the source supports the current state. Keep historical files in `History/Records/` until someone confirms what remains current.
5. Prepare one note per topic with `type`, `tags`, and `summary` in the frontmatter, traceable sources, and relative Markdown links. Read nearby notes to match their format. Record the relative path, whether to create or update it, and its proposed content and expected revision. Record duplicate or unchanged notes as skips, with reasons. Flag unresolved conflicts or unverifiable claims for review and identify the affected note or topic and what needs confirming. Determine which links, if any, should change in `index.md` and check that their targets exist or are planned.

See the [ingestion example](references/example.md) when a source mixes an incident, a procedure, and a proposal.

## Preview the plan

Report the selected profile if present, the absolute wiki root, and that the preview uses the local wiki without syncing. List the note paths under **Create**, **Update**, **Skip**, and **Review**, with a short reason or description of the proposed change for each. Surface empty groups or an entirely unchanged plan. List proposed link changes in `index.md`, or say that no index edits are needed. Distinguish unresolved review items from proposed writes. End after reporting the plan. A later request to apply it starts write mode and rechecks the wiki and revisions against the current notes.

## Apply the plan

Call `wiki_ingest` for each planned creation or update with the original `root`, the relative `path`, the full Markdown, and `expectedRevision`. Use `null` for a new note or the revision returned by `wiki_read` for an existing note. If the content changed, reread and reconcile before retrying. If the destination changed, confirm it before writing.

Apply planned `index.md` edits with `wiki_ingest` and its revision, linking only to notes that exist after the write attempts. Check the links and summarize the writes confirmed by the MCP, conflicts, and pending items.
