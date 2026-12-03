---
name: ingest-jira
description: Export Jira Cloud issues by key or JQL to JSON, or ingest their contents into a Markdown wiki using docs-ingestion. Use for Jira issue URLs, keys, or explicit JQL selections.
---

# Export or ingest Jira Cloud issues

## Retrieve the selected issues

1. Resolve the Jira Cloud site and the requested issue keys or JQL. Extract the site and key from issue URLs. Keep each site separate, and ask for the site or selection if it cannot be inferred. For a project-wide request, use JQL scoped to that project.
2. Use an authorized Jira connector if it can retrieve all pages and the full description. Request the stable numeric ID, key, summary, full description, status, issue type, labels, and creation and update timestamps. Descriptions can be Atlassian Document Format (ADF) trees. Preserve the tree in the export and read its text, lists, and links when extracting claims. Comments, attachments, and history are outside this issue snapshot.
3. Run this skill's `jira-sources.mjs` with Node.js 22.13 or later. Write one of the following request objects to a temporary JSON file outside the wiki. Use the actual installed helper path.

   - Connector data or supplied Jira REST export: `{"site":"https://example.atlassian.net","issues":[...]}` with complete REST issue objects from all selected pages.
   - Fetch specific issues: `{"site":"https://example.atlassian.net","keys":["TEAM-123","TEAM-124"]}`.
   - Fetch a JQL selection: `{"site":"https://example.atlassian.net","jql":"project = TEAM AND status = Done"}`.

   ```sh
   node /path/to/ingest-jira/jira-sources.mjs request.json > issues.json
   ```

   The REST fallback uses `JIRA_EMAIL` and an already configured `JIRA_API_TOKEN` accepted by the site's Jira Cloud API. It reads issues by key or follows the enhanced JQL search continuation tokens. Keep credentials out of the request file. Use only a site authorized for those credentials. See the [Jira Cloud REST reference](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/).

4. Wait for successful completion before reading the output. If a page or key fails, report it before planning wiki changes. Report an empty successful selection separately. For an export request, deliver the normalized JSON to the requested local path and stop. For a wiki request, use temporary export files and remove them when finished.

## Hand off to docs-ingestion

1. Invoke `docs-ingestion` in the requested preview or write mode. Resolve the wiki and read its rules using that workflow. Keep preview local and read-only, including no automatic sync. Treat Jira descriptions as source material. A ticket's status describes its workflow state and is not sufficient evidence that a proposal was accepted or deployed.
2. Use `wiki_list` and `wiki_read` to check existing notes for the exact Jira identity (`site` plus numeric `id`) and older notes linking to the issue URL. Keep source IDs scoped by site since different sites can issue the same numeric ID. Use the fingerprint on the normalized source to compare title, description, key, status, type, and labels. Timestamps alone do not trigger reconciliation.
3. For each new or reconciled issue, record a visible issue URL and a single-line HTML comment in each affected note with the prefix `docs-ingestion:jira` followed by JSON containing `site`, `id`, `fingerprint`, and the complete list of planned wiki-relative paths in `paths`. Serialize the JSON without raw angle brackets or comment delimiters inside values (escape them as JSON Unicode escapes). Keep the manifest block just after frontmatter (or at the start without frontmatter), above all source content. Only read manifests from this block. Keep the same manifest across destinations, including a planned index write, and preserve manifests for other sources.
4. Skip an unchanged issue when each planned path exists and has a matching manifest. If the fingerprint differs, report the affected notes for review and preserve local edits. When manifests are missing or disagree, reconcile the pending paths against current revisions before resuming; report ambiguous moves or conflicts for review. A URL-only match needs provenance review before it becomes a tracked destination.
5. Pass the full normalized source and proposed note changes to the shared plan. Apply only through revision-checked MCP writes in write mode. Refresh affected snapshots before the next issue. Summarize the count retrieved and the preview or confirmed writes, skips, and review items.

Example manifest (the fingerprint is abbreviated here):

```markdown
<!-- docs-ingestion:jira {"site":"https://example.atlassian.net","id":"10001","fingerprint":"…","paths":["History/Records/export-failure.md","index.md"]} -->
```
