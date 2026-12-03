# Architecture

## Wiki selection

![The MCP resolves an explicit profile or discovers a project wiki from the working directory.](wiki-contexts.svg)

## Local search

![SQLite FTS5 indexes changed Markdown files independently for each wiki.](sqlite-search.svg)

## Synchronization

![The agent reads the local configuration and transfers Markdown through the configured provider MCP.](wiki-sync.svg)
