# GitHub pull request ingestion

Ingest merged PRs from repositories you select. The GitHub MCP needs read
access to those repositories and enough PR data to retrieve the merge time,
target branch, description, linked context, and changed files or diff.
Load the [docs-ingestion skill](../../.agents/skills/docs-ingestion/SKILL.md)
and give the routine access to your wiki folder or GitHub repository.

Copy [config.example.json](config.example.json), set the wiki and repository
list, and place the config and state file where the scheduled agent can
reach them across runs. `baseBranches` limits ingestion to the listed
target branches. Omit it to include every target branch in that repository.
Set `startAt` to the earliest merge time you want to ingest. Start with
`preview`, then use `write` to save notes. Pick a cadence such as hourly.

Use this scheduled prompt with the absolute path to your copy:

> Run the GitHub PR ingestion routine. Read
> `routines/github-pr-ingestion/README.md` and `routines/INGESTION.md`
> in the docs-ingestion checkout. Use my config at `/path/to/github-prs.json`
> and run the agent instructions below.

## Agent instructions

1. Use the authorized GitHub MCP to enumerate merged PRs in the configured
   repositories and branches. Select by actual merge timestamp. Use the
   repository and PR number as the stable source identity.
2. Read the PR description, changed files or diff, and available linked
   decisions or documentation needed to verify the change. Record the PR
   URL, merge time, target branch, and merge commit if available. A merge
   establishes that the change landed on its target branch. A production
   release requires separate deployment evidence.
3. Pass verified decisions, behavior changes, and procedures to
   docs-ingestion. Preserve proposals and unresolved claims as such. Skip
   PRs without durable documentation value and report the reason.
