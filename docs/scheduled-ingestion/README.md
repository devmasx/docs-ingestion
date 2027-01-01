# Schedule recurring ingestion

Use a [configurable routine](../../routines/README.md) for merged GitHub PRs,
work tracker iteration closures or status changes, and production deployments. Each routine
documents the MCP connections it needs and includes a prompt and a config
example for your scheduler.

For other sources, start with the [Jira](../../.agents/skills/ingest-jira/SKILL.md)
or [GitHub releases](../../.agents/skills/ingest-github-releases/SKILL.md)
skill, or [create a skill for your source](../../.agents/skills/create-ingestion-skills/SKILL.md).
Test it once with the source connection and destination wiki. Give your
recurring task the skill name, source scope, wiki, and cadence. For example:

> Every weekday at 9 a.m., use ingest-jira to ingest updated issues from the
> TEAM project into my engineering wiki. Reconcile with existing notes using
> the Jira issue identities.

## Choose a scheduler

- **Claude Code.** Use a Desktop scheduled task for a local wiki or a Cloud scheduled task when the cloud environment can reach the source and wiki. [Claude Code scheduling](https://code.claude.com/docs/en/overview#schedule-recurring-tasks)
- **Codex or ChatGPT.** Use a Codex automation in the project environment, or a ChatGPT scheduled task with access to the source and destination. [Codex Automations](https://openai.com/index/introducing-the-codex-app/) · [ChatGPT Scheduled Tasks](https://developers.openai.com/training/walkthroughs/scheduled-tasks)
- **Antigravity or Gemini.** Use `/automation` in Antigravity or a Gemini Scheduled Action with access to the tools the task needs. [Antigravity Automations](https://antigravity.google/docs/commands/automation) · [Gemini Scheduled Actions](https://support.google.com/gemini/answer/16316416)

For a local wiki, schedule the task in an environment that can run the
docs-ingestion MCP server and write to the wiki folder. Connect the source
MCP in that same environment and run the scheduled prompt once to check
access before enabling recurring writes.
