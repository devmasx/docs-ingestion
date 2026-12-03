import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const wiki = fileURLToPath(new URL('../wiki/', import.meta.url));
const server = new McpServer({ name: 'docs-ingestion', version: '1.0.0' });

async function listNotes(directory = wiki, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(entries.map(async (entry) => {
    if (entry.name.startsWith('.')) return [];
    const path = prefix + entry.name;
    if (entry.isDirectory()) return listNotes(join(directory, entry.name), path + '/');
    if (entry.isFile() && entry.name.endsWith('.md')) return [path];
    return [];
  }));
  return groups.flat().sort();
}

function response(value) {
  return { content: [{ type: 'text', text: JSON.stringify(value) }] };
}

function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

server.registerTool('wiki_list', {
  description: 'List the relative paths of Markdown notes in the wiki.',
  inputSchema: { prefix: z.string().optional() },
}, async ({ prefix = '' }) =>
  response({ paths: (await listNotes()).filter((path) => path.startsWith(prefix)) }));

server.registerTool('wiki_read', {
  description: 'Read a Markdown note by its exact relative path.',
  inputSchema: { path: z.string() },
}, async ({ path }) => {
  const paths = await listNotes();
  if (!paths.includes(path)) return response({ document: null });
  const markdown = await readFile(join(wiki, path), 'utf8');
  return response({ document: { path, markdown } });
});

server.registerTool('wiki_search', {
  description: 'Search wiki note paths and Markdown text for a phrase.',
  inputSchema: {
    query: z.string().trim().min(1),
    limit: z.number().int().min(1).max(50).optional(),
  },
}, async ({ query, limit = 10 }) => {
  const phrase = normalize(query);
  const results = [];
  for (const path of await listNotes()) {
    const markdown = await readFile(join(wiki, path), 'utf8');
    const line = markdown.split(/\r?\n/).find((text) => normalize(text).includes(phrase));
    if (line === undefined && !normalize(path).includes(phrase)) continue;
    results.push({ path, excerpt: line?.trim().slice(0, 240) ?? '' });
    if (results.length === limit) break;
  }
  return response({ results });
});

await server.connect(new StdioServerTransport());
