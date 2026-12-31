# review.config.md

The wiki owner controls automatic fixes with a plain-language file at the
wiki root named `review.config.md`. It is written for humans, not parsed
as code: the reviewing agent reads it and follows what it says, within the
hard rules in [REVIEW.md](../REVIEW.md). When the file is missing, everything is off and
the review only reports.

## Template

Copy this into the wiki root and edit the switches:

```markdown
---
type: reference
tags: [documentation]
summary: What the weekly wiki review may fix on its own.
---

# Wiki review configuration

Automatic fixes travel as one grouped pull request. Conflicts, stale
decisions and duplicates always wait for a human.

## Automation mode

Pick one:

- Mode: pull request — open the grouped PR and wait for me to merge it.
<!-- - Mode: full automation — open the grouped PR and merge it
     automatically when every fix is mechanical and checks pass. The
     weekly report is my audit trail. -->

## Enabled

- Broken links to deleted notes: yes
- Define consistently used tags in labels.md: yes
- Fill missing frontmatter (type, tags, summary) when it can be derived
  from the note: no

## Report publishing

- Publish reports to GitHub: no
<!-- Example opt-in: Publish reports to GitHub: yes, repository example/wiki, branch review-reports, prefix docs/ -->

## Limits

- At most 10 automatic fixes per pull request. Leave the rest for the
  next review.
- A decision counts as stale after 30 days in `proposed`.
- Save each review as a note in History/Records/: yes
- HTML report folder: History/Records/reports/
```

## How the agent reads it

- A category is enabled only when the file says so in plain words
  (`yes`, `enabled`, "you may fix…"). Silence means off. Ambiguity means
  off, and the report says the line was unclear.
- Free-text conditions are honored as written: "only in Processes/",
  "never touch Decisions/", "ask me first if more than 5 fixes". When a
  condition cannot be checked, the finding stays human.
- Limits cap the grouped PR; findings beyond the cap stay in the report
  with their fix prompts.
- The automation mode is read the same way: only an explicit
  "full automation" (or equally plain words) enables auto-merging.
  Anything else, including silence, means pull request mode.
- The file can tighten the routine's rules, never loosen them: it cannot
  enable auto-fixing conflicts, stale decisions or duplicates, and
  cannot authorize writing outside the wiki or pushing fixes straight
  to the default branch. Auto-merging still goes through the grouped
  PR, and only when every fix is mechanical and checks pass.

GitHub report publishing is independent of the mechanical-fix mode. Enable it
explicitly and give an existing repository and branch. The optional prefix
places the files under a folder in that branch. The scheduled agent needs a
GitHub MCP connection with contents write access to the destination.

## Why plain language

The owner should not need to learn a schema to say "fix broken links but
never touch the decisions folder". A Markdown file also versions with the
wiki, reviews in the same pull requests, and reads well in Obsidian next
to `labels.md`.
