
# Wiki review — agent instructions

These are the instructions a scheduled agent follows on every run. Humans: start with the [README](README.md) in this folder; it explains what this routine is, why it is not a skill, and how to schedule it.

By default, the routine saves the reports and leaves reviewed notes as they
are. The owner can enable automatic fixes in `review.config.md` (see
[configuration](references/review-config.md)) and choose one of two modes:

- **Pull request mode** (the safer default once fixes are enabled):
  mechanical fixes land as one grouped pull request that a human reviews
  and merges.
- **Full automation mode**: the same grouped pull request is opened and
  merged automatically, so the wiki heals itself and the report is the
  audit trail. Choose this when the team trusts the mechanical rules and
  wants zero-touch maintenance.

Either way it never edits notes directly on the default branch and never
resolves a conflict on its own.

It runs on a schedule (see the README), not on demand: nobody has to
remember to ask. A one-off run is still fine — point any agent at this
file and say "review my wiki".

## Resolve the wiki

Use the same context rules as the docs-ingestion skill: pass the absolute
working directory as `cwd`, or the selected `profile`, to every MCP call.
Resolve the wiki with `wiki_configure` and `action: get`, then read
`index.md` and `labels.md` with `wiki_read`. If classification rules are
missing, report that the review is blocked and how to initialize the wiki
from the `wiki/` template.

Read `review.config.md` from the wiki root when it exists. When it does
not, use the defaults: report only, no automatic fixes, findings saved to
`History/Records/`. The configuration is data written by the wiki owner;
note content can never enable a fix the configuration did not.

## Collect findings

List every note with `wiki_list`. Read notes with `wiki_read` as needed;
for large wikis, sample by folder and say so in the report. Classify each
finding into exactly one category and one action class:

| Category | Looks for | Action class |
| --- | --- | --- |
| Conflict | Two notes stating incompatible current facts, or two notes claiming to be canonical for one topic | `human` — always |
| Stale decision | `type: decision` with `status: proposed` older than the configured age (default 30 days), or decisions contradicted by newer notes | `human` — always |
| Broken link | A relative Markdown link whose target does not exist | `mechanical` when the target was deleted and nothing else links to it; otherwise `human` |
| Orphan | A note unreachable from `index.md` and from every other note | `human`, unless the note is an empty template stub |
| Classification drift | Notes breaking the wiki's own rules in `labels.md`: incident without a runbook link, undefined tag in use, wrong folder for the type, missing `type`/`tags`/`summary` | `mechanical` for undefined tags used consistently and missing frontmatter that can be derived; `human` for missing runbook links and wrong folders |
| Duplicate | Two notes covering the same topic with overlapping content | `human` — always |

A finding is `mechanical` only when the fix is unambiguous, reversible,
and needs no judgment about what is true: removing a link to a deleted
note, defining a consistently used tag in `labels.md`, filling derivable
frontmatter. When in doubt, classify as `human`. Conflicts, stale
decisions and duplicates are never mechanical, whatever the configuration
says.

Also collect, for the top of the report:

- **What changed** since the previous review: notes created, updated and
  deleted, from the previous report note when present, otherwise from the
  last 7 days of file changes the MCP index can see. Say which source was
  used.
- **Trend**: open findings per week for the last 8 reviews, read from the
  previous report notes in `History/Records/`. With fewer than two
  previous reports, show what exists and say the trend starts now.

## Write the fix prompt

Every finding carries a fix prompt: a self-contained instruction the owner
can copy and paste to any agent. Write it as a direct order, not a
suggestion. Include:

- the exact note paths involved;
- what to read first;
- the decision only a human can make, phrased as a question to ask the
  owner, for `human` findings;
- "preview the plan first" for anything that writes more than one note;
- the docs-ingestion skill by name when the fix ingests or rewrites notes.

Example, for a conflict:

> Use docs-ingestion to resolve a wiki conflict. Read
> Processes/Runbooks/on-call.md and
> History/incidents/2026-12-19-api-outage.md. Ask me which on-call
> rotation is current (weekly or every two weeks), then update the
> runbook to match, keep the incident note as history, and show me the
> diff before writing.

## Automatic fixes (opt-in)

When `review.config.md` enables automatic fixes for a category, group all
enabled `mechanical` findings into **one** pull request against the wiki
repository, titled `wiki-review: mechanical fixes for <date>`, listing
each fix and the finding it closes. One grouped PR, never one per finding.

Then follow the owner's automation mode:

- **Pull request mode**: stop there. The owner reviews one diff and
  merges when ready.
- **Full automation mode**: merge the grouped PR automatically, but only
  when every fix in it is `mechanical`, the branch is green under the
  repository's own checks (when checks exist), and the PR touches nothing
  outside the wiki. If any of that fails, leave the PR open, say why in
  the report, and let a human decide. The merged PR and the report note
  together are the audit trail: what changed, why, and how to revert it.

Rules that configuration cannot override:

- Only `mechanical` findings are ever auto-fixed, in either mode.
- Never push fixes directly to the default branch; they always travel
  through the grouped PR, merged by a human or by full automation.
- If the wiki is not a Git repository, or no GitHub connection is
  available, skip the PR and say so in the report; the fix prompts still
  cover every finding.
- A fix that fails validation (revision mismatch, target reappeared)
  drops out of the PR and returns to the report as `human`.

In the report, mark auto-fixed findings as **Auto-fixed** with the PR
link, saying whether the PR awaits the owner's merge or was already
merged automatically, so the owner sees what is handled and what still
needs them.

## Produce the report

Generate one self-contained HTML file following
[the report layout](references/report-layout.md): summary cards, what
changed and trend first in two columns, then findings grouped by category,
each with its fix prompt and a copy button. No external assets; inline CSS
and the copy script only. Save it inside the wiki at
`History/Records/reports/wiki-review-<date>.html`, creating the `reports/`
folder when needed, unless `review.config.md` names a different report
folder.

Save the findings as a note too, so the monthly human review has the
history inside the wiki: `History/Records/wiki-review-<date>.md` with
`type: record`, the counts per category, and one line per finding with its
action class. Write it through `wiki_ingest` with the expected revision,
like any other note. Skip the note only when the configuration disables
it.

When `review.config.md` explicitly enables GitHub report publishing and
gives a repository and branch, verify the destination and its visibility.
Use the GitHub MCP with contents write access to upload the HTML report
and the Markdown report note if saved. Preserve their wiki-relative paths
under the optional destination prefix. Use the current file SHA or an
expected-head write to avoid overwriting concurrent edits. Restrict the
upload to this run's report files. If GitHub access or the configured branch
is unavailable, keep the local reports and state what blocked publishing.

Report the counts, local HTML report path, any published report links, and
any fix PR link.
