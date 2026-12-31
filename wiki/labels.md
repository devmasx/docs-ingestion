---
type: reference
tags: [documentation]
summary: Memory types, routes and tags for the wiki.
---

# Wiki classification

Every note has a `type`, one to six topical tags and a one-sentence `summary`. The folder organizes browsing; the type says what the note contains.

| Knowledge | Type | Folder | What it stores |
| --- | --- | --- | --- |
| Current | reference | `Knowledge/Architecture/`, `Knowledge/Repositories/` | Applications, domains, system runtime and repositories. Links to the service's canonical documentation. |
| Current | product | `Knowledge/Products/` | Product and catalog |
| Episodic | meeting | `History/Meetings/` | Conversation and agreements from a dated meeting |
| Episodic | record | `History/Records/` | Historical sources and claims pending confirmation |
| Episodic | sprint | `History/Sprints/` | Deliveries and changes from one iteration |
| Episodic | incident | `History/incidents/` | Impact, timeline and recovery |
| Episodic | security-patch | `History/security-patches/` | Applying and validating a patch |
| Procedural | runbook | `Processes/Runbooks/<area>/` | Steps, checks and recovery for a technical operation |
| Procedural | process | `Processes/` | Recurring activities, owners and how to verify the result |
| Opportunity | opportunity | `Opportunities/` | Observed need or friction, evidence and impact |
| Decision | decision | `Decisions/` | Alternatives, resolution and consequences when they affect several teams |

Cross-cutting proposals start as `type: decision` notes with `status: proposed`. Update the status to `accepted`, `rejected` or `superseded` when appropriate and keep the note's path. Record the implementation separately once it can be verified. Single-service ADRs can stay next to their code, linked from their wiki entry.

Start with the tags `documentation`, `architecture`, `operations`, `product`, `security` and `delivery`. If a recurring topic does not fit, add the tag here with its definition.
