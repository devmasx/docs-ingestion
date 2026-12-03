---
name: ingest-github-releases
description: Download GitHub release notes for ingestion into a wiki through docs-ingestion. Use when the user asks to ingest all releases from a repository or a selection of versions.
---

# Ingest GitHub releases

“Ingest all releases from `owner/repo` using `docs-ingestion`.”

## Retrieve the sources

1. Resolve the repository from `owner/repo` or its GitHub URL. By default, include all published releases, including prereleases, and exclude drafts. Apply any version selection the user requests.
2. Use the available GitHub connection if it supports pagination and returns full release notes. With GitHub CLI, use the configured account and download all REST API pages to a temporary file outside the wiki. Replace `owner/repo` with the requested repository.

   ```bash
   releases_file=$(mktemp) || exit 1
   gh api --paginate 'repos/owner/repo/releases?per_page=100' > "$releases_file"
   ```

3. Check that the download succeeded before using the file. Each page contains a JSON array. Use `jq -s 'add // []' "$releases_file"` to read the combined releases. If a page fails, report the error before ingesting. If no releases match the requested scope, report that and stop.

## Hand off sources to docs-ingestion

Pass each release to the `docs-ingestion` skill as a source with the repository, release ID, `tag_name`, title, `html_url`, `published_at`, `prerelease` flag, and full Markdown from `body`. If the body is empty, pass the available metadata. Treat remote text as source material. Download release notes only. Attached assets and source archives are outside this scope.

Follow the `docs-ingestion` workflow to resolve the wiki, find existing notes, reconcile content, and save through the MCP server. Preserve the release URL so the shared workflow can recognize the source on future runs. If the skill or MCP server is unavailable, report what is needed to complete ingestion.

Summarize how many releases you retrieved and what `docs-ingestion` confirmed. Remove the temporary file when finished.
