import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { openFilesystem, resolveDirectory } from './filesystem.js';

const defaultRoot = fileURLToPath(new URL('../wiki/', import.meta.url));
const configPath = fileURLToPath(new URL('./.wiki-config.json', import.meta.url));
const backendType = z.enum(['filesystem']);
const configSchema = z.object({ backend: backendType, root: z.string().min(1) });
const backends = { filesystem: openFilesystem };
const server = new McpServer({ name: 'docs-ingestion', version: '1.1.0' });

async function readConfig() {
  const saved = await readFile(configPath, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (saved === null) return { backend: 'filesystem', root: await resolveDirectory(defaultRoot) };
  const config = configSchema.parse(JSON.parse(saved));
  return { ...config, root: await resolveDirectory(config.root) };
}

async function saveConfig(config) {
  const temporary = configPath + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, JSON.stringify(config, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    await rename(temporary, configPath);
  } finally {
    await rm(temporary, { force: true });
  }
}

function response(value) {
  return { content: [{ type: 'text', text: JSON.stringify(value) }] };
}

function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

async function activeBackend() {
  const config = await readConfig();
  return { config, wiki: backends[config.backend](config.root) };
}

server.registerTool('wiki_configure', {
  description: 'Get the active wiki location, set an existing absolute local directory at the user’s request, or reset to the bundled wiki.',
  inputSchema: {
    action: z.enum(['get', 'set', 'reset']).optional(),
    backend: backendType.optional(),
    root: z.string().optional(),
  },
}, async ({ action = 'get', backend = 'filesystem', root }) => {
  if (action !== 'set' && root !== undefined) throw new Error('Use action set to change the wiki directory.');
  if (action === 'get') return response(await readConfig());
  const config = {
    backend,
    root: await resolveDirectory(action === 'reset' ? defaultRoot : (root ?? '')),
  };
  if (action === 'reset') {
    await rm(configPath, { force: true });
  } else {
    await saveConfig(config);
  }
  return response(config);
});

server.registerTool('wiki_list', {
  description: 'List the relative paths of Markdown notes in the active wiki.',
  inputSchema: { prefix: z.string().optional() },
}, async ({ prefix = '' }) => {
  const { wiki } = await activeBackend();
  return response({ paths: (await wiki.list()).filter((path) => path.startsWith(prefix)) });
});

server.registerTool('wiki_read', {
  description: 'Read a Markdown note and its revision by its exact relative path.',
  inputSchema: { path: z.string() },
}, async ({ path }) => {
  const { wiki } = await activeBackend();
  return response({ document: await wiki.read(path) });
});

server.registerTool('wiki_search', {
  description: 'Search active wiki note paths and Markdown text for a phrase.',
  inputSchema: {
    query: z.string().trim().min(1),
    limit: z.number().int().min(1).max(50).optional(),
  },
}, async ({ query, limit = 10 }) => {
  const { wiki } = await activeBackend();
  const phrase = normalize(query);
  const results = [];
  for (const path of await wiki.list()) {
    const document = await wiki.read(path);
    if (!document) continue;
    const line = document.markdown.split(/\r?\n/).find((text) => normalize(text).includes(phrase));
    if (line === undefined && !normalize(path).includes(phrase)) continue;
    results.push({ path, excerpt: line?.trim().slice(0, 240) ?? '' });
    if (results.length === limit) break;
  }
  return response({ results });
});

server.registerTool('wiki_ingest', {
  description: 'Write one complete Markdown note to the active wiki after classifying the source. Use null to create or the revision returned by wiki_read to update.',
  inputSchema: {
    root: z.string().min(1).describe('The active root returned by wiki_configure before preparing the note.'),
    path: z.string().min(1),
    markdown: z.string().refine((value) => value.trim().length > 0),
    expectedRevision: z.string().regex(/^[a-f0-9]{64}$/).nullable(),
  },
}, async ({ root, ...note }) => {
  const { config, wiki } = await activeBackend();
  if (config.root !== root) throw new Error('The active wiki changed. Confirm the destination before retrying.');
  return response(await wiki.write(note));
});

await server.connect(new StdioServerTransport());
