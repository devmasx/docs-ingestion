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
