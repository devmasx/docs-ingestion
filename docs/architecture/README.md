# Architecture

## Wiki selection

![The MCP resolves an explicit profile or discovers a project wiki from the working directory.](wiki-contexts.svg)

## Local search

![SQLite FTS5 indexes changed Markdown files independently for each wiki.](sqlite-search.svg)

## Synchronization

![The agent reads the local configuration and transfers Markdown through the configured provider MCP.](wiki-sync.svg)

## GitHub release ingestion

The source skill retrieves release notes and hands them to the shared ingestion workflow for classification and storage.

![GitHub release notes flow through the source skill, docs-ingestion, and the wiki MCP](github-release-ingestion.svg)

[Archify source](github-release-ingestion.json)

## Ingestion preview

Preview uses the shared ingestion plan with local wiki reads and reports the changes before any write.

![Preview reports the shared ingestion plan while write mode can sync and apply it.](ingestion-preview.svg)

[Archify source](ingestion-preview.json)
