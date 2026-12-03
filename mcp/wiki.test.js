import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('one MCP routes searches, sync settings and writes to the selected wiki', async (t) => {
  const temp = await realpath(await mkdtemp(join(tmpdir(), 'docs-ingestion-test-')));
  const clients = [];
  t.after(async () => {
    await Promise.allSettled(clients.map(client => client.close()));
    await rm(temp, { recursive: true, force: true });
  });

  const mcp = join(temp, 'mcp');
  const personal = join(temp, 'wiki');
  const projectA = join(temp, 'company-a');
  const wikiA = join(projectA, '.wiki');
  const projectB = join(temp, 'company-b');
  const wikiB = join(projectB, 'docs');
  for (const dir of [mcp, personal, wikiA, wikiB]) await mkdir(dir, { recursive: true });
  for (const file of ['package.json', 'server.js', 'filesystem.js', 'search-index.js', 'storage.js', 'sync-config.js']) {
    await copyFile(new URL(file, import.meta.url), join(mcp, file));
  }
  await symlink(fileURLToPath(new URL('node_modules', import.meta.url)), join(mcp, 'node_modules'), 'junction');
  await writeFile(join(projectB, '.wiki.json'), '{"root":"docs"}');
  await writeFile(join(wikiA, 'sync.yml'), 'provider: google-drive\ntarget:\n  folder_id: folder-a\n');
  await writeFile(join(wikiB, 'sync.yml'), 'provider: custom\nskill: wiki-sync-custom\npull_on_open: false\ntarget:\n  folder: company-b\n');
  await writeFile(join(wikiA, 'note.md'), '# Migración A\n');
  await writeFile(join(wikiB, 'note.md'), '# Migración B\n');
  const client = new Client({ name: 'integration-test', version: '1.0.0' });
  clients.push(client);
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [join(mcp, 'server.js')],
    stderr: 'ignore',
  }));

  async function call(name, args, isError = false) {
    const result = await client.callTool({ name, arguments: args });
    assert.equal(Boolean(result.isError), isError, JSON.stringify(result.content));
    if (!isError) return JSON.parse(result.content[0].text);
  }

  const contextA = { cwd: projectA };
  const contextB = { cwd: projectB };
  assert.deepEqual(await call('wiki_sync_config', {}), { root: personal, sync: null });
  assert.deepEqual(await call('wiki_sync_config', contextA), {
    root: wikiA,
    sync: {
      version: 1,
      provider: 'google-drive',
      skill: 'wiki-sync-google-drive',
      pull_on_open: true,
      target: { folder_id: 'folder-a' },
    },
  });
  const resultB = await call('wiki_sync_config', contextB);
  assert.equal(resultB.root, wikiB);
  assert.equal(resultB.sync.skill, 'wiki-sync-custom');
  assert.equal(resultB.sync.pull_on_open, false);

  await call('wiki_configure', { action: 'save', profile: 'company-a', root: wikiA });
  assert.equal((await call('wiki_sync_config', { ...contextB, profile: 'company-a' })).root, wikiA);
  const a = await call('wiki_search', { ...contextA, query: 'migracion' });
  const b = await call('wiki_search', { ...contextB, query: 'migracion' });
  assert.deepEqual(a.results, [{ path: 'note.md', excerpt: '# Migración A' }]);
  assert.deepEqual(b.results, [{ path: 'note.md', excerpt: '# Migración B' }]);

  const incoming = { path: 'pulled.md', markdown: '# Pulled via a provider skill\n', expectedRevision: null };
  await call('wiki_ingest', { ...contextB, root: wikiA, ...incoming }, true);
  await call('wiki_ingest', { ...contextB, root: wikiB, ...incoming });
  assert.equal((await call('wiki_search', { ...contextB, query: 'provider skill' })).results.length, 1);
  assert.equal((await call('wiki_search', { ...contextA, query: 'provider skill' })).results.length, 0);
  await rename(join(wikiB, 'pulled.md'), join(wikiB, 'renamed.md'));
  assert.equal((await call('wiki_search', { ...contextB, query: 'provider skill' })).results[0].path, 'renamed.md');
  await rm(join(wikiB, 'renamed.md'));
  assert.equal((await call('wiki_search', { ...contextB, query: 'provider skill' })).results.length, 0);

  await writeFile(join(wikiA, 'sync.yml'), 'provider: google-drive\npull_on_open: yes\ntarget: {}\n');
  await call('wiki_sync_config', contextA, true);
  assert.equal((await call('wiki_sync_config', contextB)).sync.provider, 'custom');
});
