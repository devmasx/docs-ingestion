# Configurable routines

Pick a routine, then use the [provider table](PROVIDERS.md) to choose where to schedule it. You set up routines separately from the plugin.

Every routine needs the [docs-ingestion skill](../.agents/skills/docs-ingestion/SKILL.md) loaded and access to your wiki, either in a folder or in a GitHub repository. Give it permission to save notes or reports where you want them.

| Routine | When it runs | Connections to add |
| --- | --- | --- |
| [Wiki review](wiki-review/README.md) | Weekly, or on your own schedule | GitHub with write access if you publish reports or open fix PRs there. |
| [GitHub PR ingestion](github-pr-ingestion/README.md) | Checks for merged pull requests | GitHub with read access to the selected repositories and pull requests. |
| [Jira ingestion](jira-ingestion/README.md) | Checks for closed sprints and issues that reach a final status | Jira with access to the selected boards, sprints, issues, and status history. |
| [Production deployment ingestion](github-production-deployments/README.md) | Checks for successful production deployments | GitHub with access to Actions and deployment records in the selected repositories. |

1. Open a routine and copy its example configuration and prompt.
2. Connect the services it needs in the tool that will run it.
3. Run it once to check the results, then choose a schedule. The ingestion examples start in preview mode.
