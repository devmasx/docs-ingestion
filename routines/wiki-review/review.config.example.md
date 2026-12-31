---
type: reference
tags: [documentation]
summary: What the weekly wiki review may fix on its own.
---

# Wiki review configuration

Copy this file to your wiki root as `review.config.md` and edit the
switches. Automatic fixes travel as one grouped pull request. Conflicts,
stale decisions and duplicates always wait for a human.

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
