# wiki-review routine

**A weekly health check for your wiki that runs itself.**

Ingestion is reactive: it only acts when you ask. But a wiki that agents
write to every day drifts — two notes end up claiming different truths, a
decision sits in `proposed` for months, links rot, tags multiply. Nobody
notices, because noticing would mean reading the whole wiki by hand.

`wiki-review` is the scheduled counterpart. Once a week, an agent wakes
up, reviews the whole wiki, and leaves you one report: what changed, how
the backlog of problems is trending, and every finding with a ready-made
prompt to fix it. The mechanical findings can even fix themselves.

![Example wiki-review report: summary cards, what changed and trend first in two columns, findings with copy-paste fix prompts, and auto-fixed items marked with their pull request](example-report.svg)

*Example with invented data. Open [example-report.html](example-report.html)
in a browser to see the real thing, copy buttons included.*

## This is a routine, not a skill

That distinction is the point of this module, so it lives here in
`routines/`, not with the skills:

- A **skill** is installed into your agent client and invoked while you
  chat: ingest this, search that.
- A **routine** is handed to a **scheduler** and forgotten. It runs when
  you are not there, on a cadence, and leaves its work behind for you to
  review when it suits you.

There is nothing to install. This folder is Markdown instructions
([REVIEW.md](REVIEW.md)) plus references. Any agent that can read files
and reach your wiki can run it — the scheduler is the only moving part,
and you already have several.

## Open source, no server, just an AI agent

Everything here is open source and runs with **no server of ours, no
account, no API key for this project, and nothing phoning home**. The
routine is plain Markdown in this repository. The only runtime is an AI
agent you already use — Claude, ChatGPT/Codex, Gemini, or any agent with
file access — plus the local docs-ingestion MCP server you already run
for ingestion. Your wiki stays in your folder or your Git repository,
the report is a static HTML file, and the schedule lives in whichever
scheduler you pick below. Fork it, adapt the instructions to your wiki,
and it is yours.

## What a run produces

1. **An HTML report**, saved by default to
   `History/Records/reports/wiki-review-<date>.html` inside your wiki
   (configurable, see below). One self-contained file: no external
   assets, opens offline in any browser.
2. **A report note** at `History/Records/wiki-review-<date>.md`, so the
   history of findings lives inside the wiki itself and feeds next
   week's trend.
3. **Optionally, one grouped pull request** with the mechanical fixes,
   if you enabled them.

The report leads with **what changed this week** and the **trend** of
open findings, in two columns, then groups findings by category:
conflicts between notes, stale decisions, broken links, orphans, and
classification drift against your own `labels.md`.

Every finding carries a **fix prompt**: a self-contained instruction you
copy and paste to whichever agent you have open. It names the exact
notes, says what to read first, and — for conflicts — includes the
question only a human can answer. You never have to write the prompt
yourself or remember where the problem was.

## Automatic fixes: two modes, your choice

Findings are classified `human` or `mechanical`. Mechanical means the
fix is unambiguous and reversible: a link to a deleted note, a tag used
consistently but never defined in `labels.md`, frontmatter that can be
derived from the note. Conflicts, stale decisions and duplicates are
**always human**, whatever the configuration says.

You control the rest in a plain-language file, `review.config.md`, at
your wiki root — copy [review.config.example.md](review.config.example.md)
and edit the switches. No schema to learn; conditions like "never touch
Decisions/" are honored as written. With no config file, the routine
only reports and changes nothing.

When you enable categories, pick an automation mode:

- **Pull request mode** — the mechanical fixes land as one grouped pull
  request. You review a single diff and merge when ready. The report
  marks those findings **Auto-fixed · awaiting your merge**.
- **Full automation mode** — the same grouped pull request is opened and
  merged automatically, provided every fix is mechanical and the
  repository's checks pass. The wiki heals itself; the weekly report and
  the merged PR are your audit trail, and reverting is one click. The
  report marks those findings **Auto-fixed · merged automatically**.

Either way, fixes always travel through a pull request, never a direct
push, so there is always a record of what changed and why.

## Schedule it

The routine prompt is one paragraph. Point your scheduler at this folder
and paste:

```text
Run the wiki-review routine. Read routines/wiki-review/REVIEW.md in the
docs-ingestion checkout and follow it exactly: review my configured
wiki, save the HTML report and report note where REVIEW.md says, apply
my review.config.md automation mode, and send me the summary counts and
the report path when you finish.
```

Then pick where it runs. The one requirement: **the scheduled agent must
be able to reach your wiki and the docs-ingestion MCP server**. For a
wiki on your computer, that means a local scheduler; for a wiki in a Git
repository, a cloud scheduler can clone it.

- **Claude Code** — a Desktop scheduled task for a local wiki, or a Cloud
  scheduled task (formerly Routines) when the cloud environment can
  reach the wiki repository. Weekly, e.g. Monday 09:00.
- **ChatGPT / Codex** — a ChatGPT scheduled task, or a Codex automation
  in the project environment, with the same prompt and cadence.
- **Gemini** — a Scheduled Action, or `/automation` in Antigravity,
  where the available tools can reach the wiki.
- **Cron + headless agent** — no vendor scheduler needed. On the machine
  that holds the wiki:

  ```cron
  # Mondays at 09:00 — adapt the agent command to your CLI
  0 9 * * 1  cd /path/to/docs-ingestion && claude -p "Run the wiki-review routine. Read routines/wiki-review/REVIEW.md and follow it exactly." >> ~/wiki-review.log 2>&1
  ```

Weekly is the sweet spot: frequent enough that conflicts surface while
people still remember the context, rare enough that the report stays
worth opening. The report notes accumulate in `History/Records/`, which
makes the monthly human review a matter of reading four reports instead
of the whole wiki.

## Files in this module

| File | What it is |
| --- | --- |
| [REVIEW.md](REVIEW.md) | The agent instructions each run follows. |
| [references/review-config.md](references/review-config.md) | How `review.config.md` is read: modes, switches, limits, hard rules. |
| [references/report-layout.md](references/report-layout.md) | The HTML report structure every run generates. |
| [review.config.example.md](review.config.example.md) | Copy to your wiki root as `review.config.md` and edit. |
| [example-report.html](example-report.html) | A full example report with invented data. |
| [example-report.svg](example-report.svg) | The illustration above. |
