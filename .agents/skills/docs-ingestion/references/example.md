# Ingestion example

A fictional transcript says an export failed on Tuesday. The team recovered by rerunning the job and verifying the row count, and will consider adding a retry button.

| Claim | Destination |
| --- | --- |
| The export failed on Tuesday and later recovered | `History/incidents/interrupted-export.md` with the date, known impact, and timeline |
| Rerun the job and compare row counts to verify recovery | `Processes/Runbooks/exports/rerun-export.md` if the procedure is verified |
| Manual retries take time and require intervention | `Opportunities/export-retries.md` with the impact supported by the source |
| Someone proposed a retry button | `Decisions/retry-button.md` with `status: proposed` and a link to the opportunity |

If the meeting needs a record, link to these notes from its minutes in `History/Meetings/`. Keep the service architecture note current by updating it after a change is approved and implemented.
