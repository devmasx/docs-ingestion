import { randomUUID } from 'node:crypto';
import { link, lstat, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { resolveDirectory } from './filesystem.js';
import { probeFts5, searchIndex } from './search-index.js';
import { storageBackends } from './storage.js';
import { readSyncConfig } from './sync-config.js';

const defaultRoot = fileURLToPath(new URL('../wiki/', import.meta.url));
const configPath = fileURLToPath(new URL('./.wiki-config.json', import.meta.url));
const indexDirectory = fileURLToPath(new URL('./.wiki-index/', import.meta.url));
const profilesDirectory = fileURLToPath(new URL('./.wiki-profiles/', import.meta.url));
const profileName = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,47}$/, 'Use 1–48 lowercase letters, digits, hyphens or underscores for the profile name.');
const backendType = z.enum(Object.keys(storageBackends));
const locationSchema = z.object({ backend: backendType, root: z.string().min(1) });
const configSchema = locationSchema.extend({ profile: profileName.optional() });
const contextSchema = {
  cwd: z.string().min(1).optional().describe('Absolute working directory of the agent, used to find the nearest project wiki.'),
  profile: profileName.optional().describe('Explicit wiki profile for this call, overriding project discovery.'),
};
const projectSchema = z.object({ root: z.string().min(1) });
const server = new McpServer({ name: 'docs-ingestion', version: '1.1.0' });

async function resolveLocation(location) {
  const root = await storageBackends[location.backend].resolveRoot(location.root);
  return { ...location, root };
}

async function readConfig() {
  const saved = await readFile(configPath, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (saved === null) return { backend: 'filesystem', root: await resolveDirectory(defaultRoot) };
  const config = configSchema.parse(JSON.parse(saved));
  return resolveLocation(config);
}

async function writeConfig(path, config, { createOnly = false } = {}) {
  const temporary = path + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, JSON.stringify(config, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    if (createOnly) await link(temporary, path);
    else await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}

function response(value) {
  return { content: [{ type: 'text', text: JSON.stringify(value) }] };
}

function profilePath(name) {
  return join(profilesDirectory, name + '.json');
}

async function readProfile(name) {
  const saved = await readFile(profilePath(name), 'utf8').catch((error) => {
    if (error.code === 'ENOENT') throw new Error(`Unknown wiki profile "${name}". Use action list to see saved profiles.`);
    throw error;
  });
  return { profile: name, ...locationSchema.parse(JSON.parse(saved)) };
}

async function saveProfile(name, location) {
  await mkdir(profilesDirectory, { recursive: true, mode: 0o700 });
  try {
    await writeConfig(profilePath(name), location, { createOnly: true });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const existing = await readProfile(name);
    if (existing.root !== location.root || existing.backend !== location.backend) {
      throw new Error(`Wiki profile "${name}" already points to a different folder. Choose a new profile name.`);
    }
  }
}

async function listProfiles() {
  const entries = await readdir(profilesDirectory, { withFileTypes: true }).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const names = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name.slice(0, -5))
    .filter((name) => profileName.safeParse(name).success)
    .sort();
  return Promise.all(names.map(readProfile));
}

async function exists(path) {
  return lstat(path).then(() => true, (error) => {
    if (error.code === 'ENOENT') return false;
    throw error;
  });
}

function within(directory, path) {
  const segment = relative(directory, path);
  return segment !== '..' && !segment.startsWith('..' + sep) && !isAbsolute(segment);
}

async function projectWiki(cwd) {
  let directory = await resolveDirectory(cwd);
  while (true) {
    const marker = join(directory, '.wiki.json');
    const conventional = join(directory, '.wiki');
    let wikiPath;
    if (await exists(marker)) {
      const { root } = projectSchema.parse(JSON.parse(await readFile(marker, 'utf8')));
      if (isAbsolute(root) || !within(directory, resolve(directory, root))) {
        throw new Error(`The wiki root in "${marker}" must be a relative path inside the project.`);
      }
      wikiPath = resolve(directory, root);
    } else if (await exists(conventional)) {
      wikiPath = conventional;
    }
    if (wikiPath) {
      const root = await resolveDirectory(wikiPath);
      if (!within(directory, root)) throw new Error(`The wiki "${wikiPath}" points outside the project.`);
      return { backend: 'filesystem', root, source: 'project', project: directory };
    }
    const parent = dirname(directory);
    if (parent === directory) return null;
    directory = parent;
  }
}

async function resolveContext({ cwd, profile }) {
  if (profile) {
    const location = await readProfile(profile);
    return { ...await resolveLocation(location), source: 'profile' };
  }
  if (cwd) {
    const project = await projectWiki(cwd);
    if (project) return project;
    return { ...await readConfig(), source: 'default' };
  }
  return readConfig();
}

async function activeBackend(context) {
  const config = await resolveContext(context);
  return { config, wiki: storageBackends[config.backend].open(config.root) };
}

server.registerTool('wiki_configure', {
  description: 'Resolve a project or profile wiki, save a named profile, manage the default wiki, or list saved profiles.',
  inputSchema: {
    action: z.enum(['get', 'set', 'save', 'list', 'use', 'reset']).optional(),
    backend: backendType.optional(),
    root: z.string().optional(),
    ...contextSchema,
  },
}, async ({ action = 'get', backend = 'filesystem', root, profile, cwd }) => {
  if (cwd !== undefined && action !== 'get') throw new Error('Use action get to resolve a project wiki from cwd.');
  if (root !== undefined && action !== 'set' && action !== 'save') {
    throw new Error('Use action set or save to supply a wiki directory.');
  }
  if (profile !== undefined && (action === 'list' || action === 'reset')) {
    throw new Error('This action does not take a profile name.');
  }
  if (action === 'get') return response(await resolveContext({ cwd, profile }));
  if (action === 'list') return response({ profiles: await listProfiles() });

  if (action === 'reset') {
    const config = await resolveLocation({ backend: 'filesystem', root: defaultRoot });
    await rm(configPath, { force: true });
    return response(config);
  }

  if ((action === 'use' || action === 'save') && profile === undefined) throw new Error('Provide the wiki profile name.');
  const location = action === 'use' ? await readProfile(profile) : { backend, root: root ?? '', profile };
  const config = await resolveLocation(location);
  if ((action === 'set' || action === 'save') && profile) {
    await saveProfile(profile, { backend: config.backend, root: config.root });
  }
  if (action !== 'save') await writeConfig(configPath, config);
  return response(config);
});

async function doctorNote(wiki, path) {
  try {
    if (await wiki.read(path)) return { status: 'ok' };
    return { status: 'missing', message: `Copy ${path} from the bundled wiki/ template into the resolved wiki folder.` };
  } catch (error) {
    return { status: 'error', message: `Make sure ${path} is a readable, regular Markdown file. ${error.message}` };
  }
}

server.registerTool('wiki_doctor', {
  description: 'Diagnose the MCP connection, wiki selection, required Markdown files, and SQLite FTS5 without writing files or syncing.',
  inputSchema: contextSchema,
  annotations: { readOnlyHint: true },
}, async (context) => {
  const fts5Check = probeFts5().then(
    () => ({ status: 'ok' }),
    (error) => ({
      status: 'error',
      message: `Use Node.js 22.13 or later with SQLite FTS5 and the trigram tokenizer for the MCP server, then restart it. ${error.message}`,
    }),
  );

  let active;
  try {
    active = await activeBackend(context);
  } catch (error) {
    return response({
      connected: true,
      wiki: {
        status: 'error',
        message: `Check the selected profile, project wiki marker, or default wiki settings and ensure the folder exists. ${error.message}`,
      },
      files: null,
      fts5: await fts5Check,
    });
  }

  const { config, wiki } = active;
  const [index, labels, fts5] = await Promise.all([
    doctorNote(wiki, 'index.md'),
    doctorNote(wiki, 'labels.md'),
    fts5Check,
  ]);
  return response({
    connected: true,
    wiki: { status: 'ok', ...config, source: config.source ?? 'default' },
    files: { 'index.md': index, 'labels.md': labels },
    fts5,
  });
});

server.registerTool('wiki_sync_config', {
  description: 'Read sync.yml for the selected local wiki and return the provider settings for the agent to execute.',
  inputSchema: contextSchema,
}, async (context) => {
  const config = await resolveContext(context);
  const sync = config.backend === 'filesystem' ? await readSyncConfig(config.root) : null;
  return response({ root: config.root, sync });
});

server.registerTool('wiki_list', {
  description: 'List the relative paths of Markdown notes in the active wiki.',
  inputSchema: { ...contextSchema, prefix: z.string().optional() },
}, async ({ prefix = '', ...context }) => {
  const { wiki } = await activeBackend(context);
  return response({ paths: (await wiki.list()).filter((path) => path.startsWith(prefix)) });
});

server.registerTool('wiki_read', {
  description: 'Read a Markdown note and its revision by its exact relative path.',
  inputSchema: { ...contextSchema, path: z.string() },
}, async ({ path, ...context }) => {
  const { wiki } = await activeBackend(context);
  return response({ document: await wiki.read(path) });
});

server.registerTool('wiki_search', {
  description: 'Search Markdown and note paths in the selected wiki using SQLite FTS5.',
  inputSchema: {
    ...contextSchema,
    query: z.string().trim().min(1),
    limit: z.number().int().min(1).max(50).optional(),
  },
}, async ({ query, limit = 10, ...context }) => {
  const { config, wiki } = await activeBackend(context);
  return response(await searchIndex(indexDirectory, config, wiki, { query, limit }));
});

server.registerTool('wiki_reindex', {
  description: 'Refresh the SQLite FTS5 index for the selected wiki by rereading every Markdown note.',
  inputSchema: contextSchema,
}, async (context) => {
  const { config, wiki } = await activeBackend(context);
  return response(await searchIndex(indexDirectory, config, wiki, { rebuild: true }));
});

server.registerTool('wiki_ingest', {
  description: 'Write one complete Markdown note to the active wiki after classifying the source. Use null to create or the revision returned by wiki_read to update.',
  inputSchema: {
    ...contextSchema,
    root: z.string().min(1).describe('The active root returned by wiki_configure before preparing the note.'),
    path: z.string().min(1),
    markdown: z.string(),
    expectedRevision: z.string().regex(/^[a-f0-9]{64}$/).nullable(),
  },
}, async ({ root, cwd, profile, ...note }) => {
  const { config, wiki } = await activeBackend({ cwd, profile });
  if (config.root !== root) throw new Error('The active wiki changed. Confirm the destination before retrying.');
  return response(await wiki.write(note));
});

await server.connect(new StdioServerTransport());
