# Jira ingestion

Ingest the issues in a sprint when it closes, and ingest individual issues
when they transition into a terminal workflow state. A Jira MCP is required.
It needs read access to the selected Jira site and projects, board and
sprint data for the configured boards, full issues, and status history.
Load the [docs-ingestion skill](../../.agents/skills/docs-ingestion/SKILL.md)
and give the routine access to your wiki folder or GitHub repository. The scheduled
agent also needs Node.js 22.13 or later to run the Jira skill’s export helper.

Copy [config.example.json](config.example.json) and set your Jira site,
projects, board IDs, wiki, and starting time. Use an empty `boardIds` array
to run issue transitions only. Set `terminalStatuses` per project to your
actual final state names or IDs, including any discard state you want to
track. When the list is omitted, have the agent discover terminal statuses
from that project's workflows. Review that mapping in `preview` before
switching to `write`. Schedule it on a cadence such as hourly.

> Run the Jira ingestion routine. Read `routines/jira-ingestion/README.md`
> and `routines/INGESTION.md` in the docs-ingestion checkout. Use my config
> at `/path/to/jira.json` and run the agent instructions below.

## Agent instructions

1. Resolve each project's workflows, accounting for issue-type differences.
   Match configured statuses to their IDs. If no statuses are supplied, use
   final states supported by the workflow and surface the mapping. If the
   workflow or final states cannot be determined, report that scope and ask
   the owner to supply status IDs or names in the config.
2. Enumerate sprints on the configured boards by actual closure time and
   issues by actual transition time into a selected terminal status, including
   transitions that were later reversed. Fetch the closed sprint's issue
   membership where available and apply the configured project scope.
   Identify sprints by site and sprint ID and transitions by site, issue ID,
   and changelog entry ID. Report any gaps in history or sprint membership.
3. Combine both triggers by stable Jira issue identity (site and numeric ID)
   so that an issue selected twice is only handed off once per run. Retain the
   sprint and transition evidence with their timestamps. Use the
   [ingest-jira](../../.agents/skills/ingest-jira/SKILL.md) workflow with
   Jira MCP data, then apply its provenance and reconciliation rules through
   docs-ingestion. Record the historical event separately from the issue's
   current status. Treat closure or discard as workflow evidence.
