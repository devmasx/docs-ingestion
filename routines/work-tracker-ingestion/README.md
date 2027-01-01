# Work tracker ingestion

Keep the wiki up to date when work items enter a final state or a sprint,
cycle, or equivalent iteration closes. For Jira, use the [Jira routine and
configuration](../jira-ingestion/README.md). For another tracker, such as
Linear, Azure DevOps, or GitHub Projects, use the prompt below with the
connector available in your scheduled agent's environment.

Connect docs-ingestion MCP with write access to the wiki and an MCP connector
for your tracker. The tracker connector needs read access to the selected
projects, full work items, and status history. To enable the iteration trigger,
it also needs closure times and item membership for the selected iterations.
Tool coverage depends on the connector. Verify it in preview before enabling
writes.

Copy [config.example.json](config.example.json). Set the connector name, the
workspace or organization identifier, and the tracker-specific project IDs.
Set `terminalStatuses` per project to the final state IDs or names you want to
track. Use `closedIterations` only for projects where you want sprint or cycle
closures to trigger ingestion. Set the wiki, starting time, and durable state
path, then run in preview before choosing a cadence and enabling write mode.

> Run the work tracker ingestion routine. Read
> `routines/work-tracker-ingestion/README.md` and `routines/INGESTION.md`
> in the docs-ingestion checkout. Use my JSON config at
> `/path/to/work-tracker.json` and follow the agent instructions below.

## Agent instructions

1. Resolve the configured workspace, projects, and terminal status names to
   the tracker's stable identifiers. Confirm which tools can read the event
   history and iteration membership. Report unavailable triggers and keep
   their cursors unchanged. Process each supported trigger independently.
2. Enumerate status transitions into a configured terminal state and, where
   enabled, iteration closures in the scan window. Use the transition or
   closure timestamps, including transitions that were later reversed.
   Use stable IDs scoped to the tracker and workspace for events and work
   items. Retrieve the items in each closed iteration and deduplicate work
   items selected by multiple triggers while retaining their event evidence.
3. Pass verified decisions, changes, and procedures to docs-ingestion.
   Include source URLs, event dates, and stable references. Record a terminal
   transition as workflow evidence and use corroborating sources for claims
   about approval or deployment. Follow the shared instructions for previews,
   revision-checked writes, and retrying unresolved items.
