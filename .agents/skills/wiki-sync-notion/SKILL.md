---
name: wiki-sync-notion
description: Pull or push lossless Markdown copies under one Notion parent page for a docs-ingestion wiki configured with provider notion.
---

# Notion wiki sync

Use wiki-sync for direction, local context, conflicts and checkpoints. Expect provider notion and target.parent_page_id, an existing Notion page shared with the user's Notion MCP.

Represent each Markdown file as a direct child page titled with its wiki-relative path, such as History/Meetings/kickoff.md. The managed page body contains a plaintext code block with the first line docs-ingestion:markdown-base64:v1 followed by the UTF-8 file encoded as Base64. This keeps Markdown and its frontmatter intact through Notion's rich-text conversion. Split long Base64 into supported rich-text runs within that block or wrapped lines, and preserve their order.

- List direct child pages with pagination. A page is managed only when its path title and payload header both match. Flag a duplicate or unmanaged page with the same title as a conflict.
- On pull, decode the complete payload and compare the resulting Markdown bytes. Skip truncated or invalid payloads.
- On push, create a managed child or update the existing payload block by ID after checking the current content. If the connector only exposes page Markdown, use its Markdown write capability with a plaintext fenced code block and verify by reading and decoding it. Stop if the connector cannot preserve and verify the full payload. Leave native Notion pages and any extra blocks alone.
