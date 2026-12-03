---
name: wiki-sync-github
description: Pull or push Markdown in a specific GitHub repository, branch, and folder for a docs-ingestion wiki configured with provider github.
---

# GitHub wiki sync

Use wiki-sync for direction, local context, conflicts and checkpoints. Expect provider github with target.repository as owner/repo, an existing target.branch, and optional repository-relative target.path for the wiki folder. Use the user's GitHub MCP.

- Resolve the configured branch and list its tree under the configured prefix. Read files from the same commit when the connector supports immutable refs. Include only regular Markdown blobs. Strip the configured prefix to get the wiki-relative path.
- Preserve exact Markdown bytes. Decode Base64 when returned by the connector. Compare Markdown SHA-256 for the shared checkpoint. Keep GitHub's blob SHA separately for conditional updates.
- On push, write under the configured prefix on the configured branch using the current file SHA or an expected-head operation. Confirm the repository visibility and branch before an authorized upload. Report branch protection or missing permission if it blocks the write. Keep the commit URL when available.
