---
name: docs-architecture
description: Document changes to docs-ingestion architecture in docs/ with concise, source-backed Archify visuals. Use for changes to component boundaries, data flow, storage, indexing, agent tools, project contexts, or provider integration.
---

# Visual architecture documentation

For every architecture change, add or update an Archify diagram in `docs/architecture/` in the same PR as the code. Read the Archify skill before creating or updating the diagram.

- Inspect the implementation, tests, and existing diagrams. Update the diagram that owns the flow. Add a separate visual when a new flow needs its own entry.
- Show the changed behavior and the boundaries that explain it. Link diagram elements to repository-relative evidence. Use short labels and distinguish planned behavior from implemented behavior.
- Keep the Archify candidate JSON and an exported SVG together. Run Archify `finalize` with `--repo-root` and export the SVG from the validated HTML. Keep temporary viewer files and receipts outside tracked paths unless the user asks for an interactive artifact.
- Link the visual from `docs/architecture/README.md` and, when a PR is requested, from the PR description. Keep captions to one sentence. If Archify is unavailable, state which validation or export is pending.

Check that the visual agrees with the code and that its links resolve before publication.
