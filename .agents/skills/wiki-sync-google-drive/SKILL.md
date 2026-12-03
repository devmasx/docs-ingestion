---
name: wiki-sync-google-drive
description: Pull or push raw Markdown files in one Google Drive folder for a docs-ingestion wiki configured with provider google-drive.
---

# Google Drive wiki sync

Use wiki-sync for direction, local context, conflicts and checkpoints. Expect provider google-drive and target.folder_id, the existing Drive folder ID. Use the user's Google Drive MCP with access to that folder.

- Recursively list untrashed children by parent ID, including all pages. Map folders and raw .md files to relative paths. Skip shortcuts and Google Workspace documents. Duplicate folder or file names make the corresponding paths ambiguous.
- Download file media by ID. Preserve Markdown bytes and line endings. A metadata response or Google Docs export cannot provide the raw file.
- On push, reuse existing parent IDs, create missing subfolders under the configured root, and upload raw Markdown as file media. Update existing media by file ID. Recheck the parent and content version before upload. If the connected MCP only writes metadata or converts uploads to Google Docs, report the missing capability.
