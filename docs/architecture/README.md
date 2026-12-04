# Architecture

## Wiki selection

![The MCP resolves an explicit profile or discovers a project wiki from the working directory.](wiki-contexts.svg)

## Local search

![SQLite FTS5 indexes changed Markdown files independently for each wiki.](sqlite-search.svg)

## Synchronization

![The agent reads the local configuration and transfers Markdown through the configured provider MCP.](wiki-sync.svg)

## GitHub release ingestion

The source skill compares release fingerprints and planned note paths before handing work to the shared ingestion workflow.

![GitHub release imports use Markdown source manifests to skip repeats, flag changes, and resume partial writes](github-release-ingestion.svg)

[Archify source](github-release-ingestion.json)

## Ingestion preview

Preview uses the shared ingestion plan with local wiki reads and reports the changes before any write.

![Preview reports the shared ingestion plan while write mode can sync and apply it.](ingestion-preview.svg)

[Archify source](ingestion-preview.json)

## Jira Cloud export and ingestion

The source skill produces a local JSON export or hands issue snapshots to the shared wiki planner.

![Jira issues become normalized snapshots for JSON export, wiki preview, or Markdown writes.](jira-ingestion.svg)

[Archify source](jira-ingestion.json)

## Setup diagnostics

![The MCP resolves the wiki, reads the required Markdown files, and probes SQLite FTS5 in memory.](wiki-doctor.svg)

[Archify source](wiki-doctor.json)
