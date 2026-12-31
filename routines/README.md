# Routines

A **skill** helps an agent while you are talking to it. A **routine** works
when you are not there.

That difference is the whole point of this folder. Skills in
`.agents/skills/` are installed into a client and invoked on demand:
ingest this ticket, search my wiki, sync my notes. Routines are the
opposite shape: a self-contained module with its own README and agent
instructions, designed to be handed to a scheduler — a Claude Code
scheduled task, a ChatGPT scheduled task or Codex automation, a Gemini
scheduled action, or a plain cron job running a headless agent — and then
forgotten. The routine wakes up on its cadence, does its job, leaves a
report, and goes back to sleep.

Nothing here needs to be installed as a skill. Each routine is just
Markdown instructions plus references, so any agent that can read files
and reach your wiki can run it, whichever vendor's scheduler you use.
That is a design priority, not an accident: **open source, no server,
no account — just an AI agent you already use** and the local MCP server
from this repository.

## Available routines

| Routine | Cadence | What it does |
| --- | --- | --- |
| [wiki-review](wiki-review/README.md) | Weekly | Reviews the wiki for conflicts, stale decisions, broken links, orphans and classification drift. Leaves an HTML report with a copy-paste fix prompt per finding, and can auto-fix the mechanical findings as one grouped pull request — merged by you, or automatically if you enable full automation. |

## The pattern

Every routine follows the same contract, so adding the next one is easy:

1. **Its own folder and README**, explaining for humans what it does, why
   it runs on a schedule, and how to set it up in each scheduler.
2. **Agent instructions** in one file the scheduled prompt points at.
3. **Read-only by default.** A routine that changes things does so only
   when the owner opted in, in a plain-language config file, and its
   changes travel through a pull request so there is always an audit
   trail and a revert button.
4. **A report every run**, even a clean one, so silence never means "the
   routine stopped running".
