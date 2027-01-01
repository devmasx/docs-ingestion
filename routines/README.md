# Configurable routines

Routines are prompts and configuration examples that you give to a scheduler.
They live in this repository outside the plugin. Installing the plugin does
not install, enable, or schedule any routine.

| Routine | When it runs | Connections |
| --- | --- | --- |
| [Wiki review](wiki-review/README.md) | Weekly, or on your own schedule | docs-ingestion MCP and writable wiki files. GitHub MCP with write access if you publish reports or open fix PRs in GitHub. |
| [GitHub PR ingestion](github-pr-ingestion/README.md) | Polls for merged pull requests | GitHub MCP with read access to the selected repositories and PR details, plus docs-ingestion MCP with write access to the wiki. |
| [Work tracker ingestion](work-tracker-ingestion/README.md) | Polls for closed iterations and transitions into configured final states | Work tracker MCP with access to the selected items and event history, plus docs-ingestion MCP with write access to the wiki. Use the [Jira variant](jira-ingestion/README.md) for Jira Cloud. |
| [GitHub production deployment ingestion](github-production-deployments/README.md) | Polls for successful production deployments from GitHub Actions | GitHub MCP with access to Actions and deployment evidence in the selected repositories, plus docs-ingestion MCP with write access to the wiki. |

1. Pick a routine and copy its example configuration. Set the sources,
   destination wiki, and any filters or publishing options you want.
2. Connect the required MCP servers in the **scheduled agent's environment**.
   Give it access to this checkout and the destination wiki. If the wiki uses
   provider sync, connect that provider's MCP as well. Keep credentials in the
   connections rather than in the prompt or config.
3. Run the prompt once and check that the agent can read the selected sources
   and resolve the intended wiki. The ingestion examples start in preview mode.
4. Choose a cadence in your scheduler, then enable writes in the routine's
   config when ready. Each run summarizes what it found, what it changed, and
   any missing access or unresolved items.
