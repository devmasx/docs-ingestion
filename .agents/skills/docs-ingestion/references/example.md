# Ingestion example

A fictional transcript says an export failed on Tuesday, that it recovered after rerunning the job and checking the row count, and that the team will explore a retry button.

| Claim | Destination |
| --- | --- |
| The export failed on Tuesday and later recovered | `History/incidents/export-interruption.md`, with date, known impact, and timeline |
| Rerun the job and compare row counts to verify recovery | `Processes/Runbooks/exports/rerun-export.md`, if the procedure is verified |
| Manual retries take time and require intervention | `Opportunities/export-retries.md`, with the impact supported by the source |
| Someone proposed a retry button | `Decisions/retry-button.md`, with `status: proposed` and a link to the opportunity |

If the meeting needs a record, its note in `History/Meetings/` links to these notes. Keep the service architecture note's current description until a change is approved and implemented.
