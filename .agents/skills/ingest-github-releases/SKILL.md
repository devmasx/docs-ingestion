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

## Check for earlier imports

1. Use the `docs-ingestion` skill to resolve the wiki, complete its sync-on-open step, and read its classification rules. Keep the resolved root and context selector for the whole import. If the skill or MCP server is unavailable, state what is missing and stop before writing.
2. Use `wiki_list` and `wiki_read` to collect every Markdown path and its full Markdown in the selected wiki. Keep the read revisions for any planned writes. A search result limit could hide affected notes. Stop on an incomplete scan or a changed wiki context.
3. Run this skill's read-only helper, `node release-sources.mjs < "$input_file"`, using its actual installed path. Put the input in a temporary file outside the wiki. Supply this JSON object:

   - `repository` is the canonical GitHub `owner/repo` from the repository API. The helper lowercases it.
   - `releases` is the filtered array of complete GitHub REST release objects.
   - `notes` is the array of `{path, markdown}` snapshots from the wiki MCP.

   The result contains one entry per published release. The source fingerprint includes the full body with normalized line endings, tag, title, URL, publication date, and prerelease flag. It excludes volatile counters, edit timestamps, and asset metadata.

| Status | Action |
| --- | --- |
| `new` | Pass the source to the shared workflow for classification and planning. |
| `unchanged` | Skip the release, including any index writes. Existing local edits require no reconciliation. |
| `changed` | Report every path in `paths` and the URL-only candidates in `legacy` for review. Keep existing Markdown and fingerprints until the user approves a reconciliation. |
| `legacy` | Report exact release-URL candidates for review and suppress duplicate creation. A link alone gives no baseline for comparing the source. |
| `incomplete` | Report all known destinations and the `pending` paths. If manifests disagree (`inconsistent: true`), review the plan with the user before writing. Otherwise resume only pending destinations once reconciled with their current contents. |

Check legacy candidates against the note's actual provenance. After the user confirms an older note's relationship to the release and reviews the current source, include the confirmed destinations in the manifest and record the accepted fingerprint. A mention, an index link, or a link reused by a different release ID does not establish provenance. Keep the visible release URL in notes used as release sources.

## Save a new or reconciled release

1. Hand the full release body and source metadata to `docs-ingestion` as source material. Download release notes only. Attached assets and source archives are outside this scope. Plan the complete set of affected note paths before the first write, including `index.md` if the import needs an index update. When importing multiple releases, refresh affected snapshots and revisions after each release before planning writes for the next one.
2. Run `node release-sources.mjs marker < "$marker_input_file"` with `{source, paths}` using the result's `source` and the full planned path list. Decode the returned JSON string and insert that exact marker on its own line immediately after frontmatter (or at the start without frontmatter). Keep this release's marker identical on every planned destination. Keep other release markers in the same contiguous block and ahead of all source text. Preserve existing source markers when editing shared notes. The marker records the repository, release ID, URL, fingerprint, and planned paths in Markdown.
3. Write each note and its marker together using `wiki_ingest`, the pinned wiki root, and the expected revision. Write dependent index changes after the target notes. On a conflict or ambiguous write result, re-read and rerun the comparison before continuing. For a resumed import, use the saved path list and reconcile each pending path against its current content and revision. If a pending path may have been moved, or its intended content cannot be reconstructed, report it for review. A freshly edited or moved note needs reconciliation before changing the recorded path list.
4. Confirm the result by reading the saved notes and rerunning the helper. Any surviving marker remembers the full plan, so a stopped import with partial writes remains incomplete until all planned paths carry matching markers. If the remote release changed in the meantime, report all affected paths for review.

Summarize the number of releases retrieved, the skips and review candidates, and the writes confirmed by `docs-ingestion`. Remove the temporary files when finished.
