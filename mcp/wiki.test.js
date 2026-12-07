import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises';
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
  const repoA = join(projectA, 'repo_1');
  const repoB = join(projectB, 'repo_1', 'src');
  for (const dir of [mcp, personal, wikiA, wikiB, repoA, repoB]) await mkdir(dir, { recursive: true });
  for (const file of ['package.json', 'server.js', 'filesystem.js', 'search-index.js', 'storage.js', 'sync-config.js']) {
    await copyFile(new URL(file, import.meta.url), join(mcp, file));
  }
  await symlink(fileURLToPath(new URL('node_modules', import.meta.url)), join(mcp, 'node_modules'), 'junction');
  await writeFile(join(projectB, '.wiki.json'), '{"root":"docs"}');
  const syncA = 'provider: google-drive\ntarget:\n  folder_id: folder-a\n';
  await writeFile(join(wikiA, 'sync.yml'), syncA);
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

  const contextA = { cwd: repoA };
  const contextB = { cwd: repoB };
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
  await t.test('doctor reports setup status without changing wiki or MCP files', async () => {
    await writeFile(join(wikiA, 'index.md'), '# Index');
    await writeFile(join(wikiA, 'labels.md'), '# Labels');
    await mkdir(join(wikiB, 'labels.md'));
    // Doctor should bypass sync configuration even when parsing it would fail.
    await writeFile(join(wikiA, 'sync.yml'), 'invalid: [');
    const before = await Promise.all([mcp, wikiA, wikiB, personal].map(dir => readdir(dir)));

    const project = await call('wiki_doctor', contextA);
    assert.deepEqual(project, {
      connected: true,
      wiki: { status: 'ok', backend: 'filesystem', root: wikiA, source: 'project', project: projectA },
      files: { 'index.md': { status: 'ok' }, 'labels.md': { status: 'ok' } },
      fts5: { status: 'ok' },
    });

    const profile = await call('wiki_doctor', { ...contextB, profile: 'company-a' });
    assert.equal(profile.wiki.root, wikiA);
    assert.equal(profile.wiki.source, 'profile');
    assert.equal(profile.wiki.profile, 'company-a');

    const fallback = await call('wiki_doctor', {});
    assert.equal(fallback.wiki.root, personal);
    assert.equal(fallback.wiki.source, 'default');

    const broken = await call('wiki_doctor', contextB);
    assert.equal(broken.files['index.md'].status, 'missing');
    assert.match(broken.files['index.md'].message, /template/);
    assert.equal(broken.files['labels.md'].status, 'error');
    assert.match(broken.files['labels.md'].message, /readable/);

    const unknown = await call('wiki_doctor', { profile: 'unknown' });
    assert.equal(unknown.connected, true);
    assert.equal(unknown.wiki.status, 'error');
    assert.match(unknown.wiki.message, /Unknown wiki profile/);
    assert.equal(unknown.files, null);
    assert.deepEqual(unknown.fts5, { status: 'ok' });

    const withoutSqlite = new Client({ name: 'doctor-no-sqlite', version: '1.0.0' });
    clients.push(withoutSqlite);
    await withoutSqlite.connect(new StdioClientTransport({
      command: process.execPath,
      args: ['--no-experimental-sqlite', join(mcp, 'server.js')],
      stderr: 'ignore',
    }));
    const result = await withoutSqlite.callTool({ name: 'wiki_doctor', arguments: contextA });
    assert.equal(Boolean(result.isError), false);
    const unavailable = JSON.parse(result.content[0].text);
    assert.deepEqual(unavailable.wiki, project.wiki);
    assert.deepEqual(unavailable.files, project.files);
    assert.equal(unavailable.fts5.status, 'error');
    assert.match(unavailable.fts5.message, /Use Node.js 22.13 or later/);

    assert.deepEqual(await Promise.all([mcp, wikiA, wikiB, personal].map(dir => readdir(dir))), before);
    assert.equal(await readFile(join(wikiA, 'index.md'), 'utf8'), '# Index');
    assert.equal(await readFile(join(wikiA, 'labels.md'), 'utf8'), '# Labels');
    assert.equal(await readFile(join(wikiA, 'sync.yml'), 'utf8'), 'invalid: [');
    assert.deepEqual(JSON.parse(await readFile(join(mcp, '.wiki-profiles', 'company-a.json'), 'utf8')), {
      backend: 'filesystem', root: wikiA,
    });
  });
  await writeFile(join(wikiA, 'sync.yml'), syncA);
  await rm(join(wikiA, 'index.md'));
  await rm(join(wikiA, 'labels.md'));
  await rm(join(wikiB, 'labels.md'), { recursive: true });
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
