# GitHub Actions production deployment ingestion

Document successful production deployments from GitHub Actions in the
repositories you choose. The GitHub MCP connection needs read access to those
repositories, their workflow definitions, runs and jobs, and the deployment
records or other run evidence needed to verify the environment and outcome.
Load the [docs-ingestion skill](../../.agents/skills/docs-ingestion/SKILL.md)
and give the routine access to your wiki folder or GitHub repository.

Copy [config.example.json](config.example.json), select the wiki, set the
starting time and state file, and list the repositories to track. For each
repository, you can provide `workflows` (workflow IDs or file paths) and
`environments` (exact deployment environment names) to narrow detection.
Omit either field to have the agent discover it. Review the detection in
`preview`, then set `mode` to `write` and choose a cadence such as hourly.

> Run the GitHub Actions production deployment ingestion routine. Read
> `routines/github-production-deployments/README.md` and
> `routines/INGESTION.md` in the docs-ingestion checkout. Use my JSON config
> at `/path/to/deployments.json` and run the agent instructions below.

## Agent instructions

1. Work only in the repositories listed in the JSON config. Inspect workflow
   definitions, including referenced reusable workflows when accessible, and
   match deployment jobs to their environment and deployment history. Apply
   the configured workflow and environment filters. Report the detected
   workflow, job, and environment for each repository. If the target is
   ambiguous, ask for a workflow or environment setting and leave those events
   pending.
2. Select successful production deployments by actual completion time.
   Correlate deployment records and statuses with their Actions runs when
   available. Otherwise require run and job evidence showing that the
   deployment step completed successfully against production. A workflow name,
   a successful build, or an approval alone is insufficient. Prefer the
   deployment ID as the stable identity. When there is no deployment record,
   use the repository, workflow run ID, attempt, job, and target environment.
   Use run and job provenance to reconcile both forms if a deployment record
   becomes available later.
3. Hand the verified events to docs-ingestion. Include the repository, run
   URL, deployment URL if available, workflow and job, environment, commit or
   release identifier, completion time, and related changes when supported by
   the source. Save deployment history and update current-state notes only
   where the evidence supports it.
