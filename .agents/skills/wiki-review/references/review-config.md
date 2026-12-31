# review.config.md

The wiki owner controls automatic fixes with a plain-language file at the
wiki root named `review.config.md`. It is written for humans, not parsed
as code: the reviewing agent reads it and follows what it says, within the
hard rules in the skill. When the file is missing, everything is off and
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

Automatic fixes are proposed as one grouped pull request. Nothing is ever
merged automatically, and conflicts, stale decisions and duplicates always
wait for a human.

## Enabled

- Broken links to deleted notes: yes
- Define consistently used tags in labels.md: yes
- Fill missing frontmatter (type, tags, summary) when it can be derived
  from the note: no

## Limits

- At most 10 automatic fixes per pull request. Leave the rest for the
  next review.
- A decision counts as stale after 30 days in `proposed`.
- Save each review as a note in History/Records/: yes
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
- The file can tighten the skill's rules, never loosen them: it cannot
  enable auto-fixing conflicts, stale decisions or duplicates, cannot
  authorize merging, and cannot authorize writing outside the wiki.

## Why plain language

The owner should not need to learn a schema to say "fix broken links but
never touch the decisions folder". A Markdown file also versions with the
wiki, reviews in the same pull requests, and reads well in Obsidian next
to `labels.md`.
