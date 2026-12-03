import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { openFilesystem } from '../../../mcp/filesystem.js';
import { markerFor, planImports } from './release-sources.mjs';

const repository = 'Example/Project';
const release = {
  id: 401,
  html_url: 'https://github.com/example/project/releases/tag/v1',
  tag_name: 'v1',
  name: 'First release',
  body: 'Initial notes\r\n',
  published_at: '2026-01-01T00:00:00Z',
  prerelease: false,
};
const paths = ['History/release.md', 'Processes/procedure.md', 'index.md'];

function plan(notes = [], current = release, repo = repository) {
  return planImports({ repository: repo, releases: [current], notes })[0];
}

function snapshot(path, marker, body = 'Local edits') {
  return { path, markdown: '---\r\ntype: record\r\n---\r\n\r\n' + marker + '\r\n\r\n' + body };
}

test('skips unchanged releases across multiple notes with local edits and unrelated API changes', () => {
  const { source, status } = plan();
  assert.equal(status, 'new');
  assert.equal(source.repository, 'example/project');
  assert.equal(source.id, 401);
  assert.match(source.fingerprint, /^sha256:[a-f0-9]{64}$/);
  const marker = markerFor(source, paths);
  const notes = paths.map((path) => snapshot(path, marker));
  const result = plan(notes, { ...release, body: 'Initial notes\n', updated_at: 'later', assets: ['changed'] });
  assert.equal(result.status, 'unchanged');
  assert.deepEqual(result.paths, paths);
  assert.deepEqual(result.pending, []);
});

test('flags each meaningful source change and keeps identity across tag changes', () => {
  const notes = paths.map((path) => snapshot(path, markerFor(plan().source, paths)));
  for (const change of [
    { body: 'Revised notes' },
    { name: 'New title' },
    { prerelease: true },
    { published_at: '2026-02-01T00:00:00Z' },
    { tag_name: 'v2', html_url: 'https://github.com/example/project/releases/tag/v2' },
  ]) {
    const result = plan(notes, { ...release, ...change });
    assert.equal(result.status, 'changed');
    assert.deepEqual(result.paths, paths);
  }
  assert.equal(plan(notes, { ...release, id: 402 }).status, 'legacy');
});

test('reports pending notes even when the first written note is missing', () => {
  const marker = markerFor(plan().source, paths);
  const notes = [snapshot(paths[1], marker), { path: paths[2], markdown: 'Unstamped local index' }];
  const result = plan(notes);
  assert.equal(result.status, 'incomplete');
  assert.deepEqual(result.pending, [paths[0], paths[2]]);
  assert.equal(result.inconsistent, false);
  assert.equal(plan(notes, { ...release, body: 'New body' }).status, 'changed');
  assert.equal(plan(paths.map((path) => snapshot(path, marker))).status, 'unchanged');
});

test('treats conflicting manifests as incomplete even if every note is stamped', () => {
  const { source } = plan();
  const notes = paths.map((path) => snapshot(path, markerFor(source, [path])));
  const result = plan(notes);
  assert.equal(result.status, 'incomplete');
  assert.equal(result.inconsistent, true);
});

test('recognizes legacy URLs with exact tags, URL encoding, case and fragments', () => {
  const tag = 'feature/v1';
  const base = 'https://github.com/example/project/releases/tag/';
  const current = { ...release, tag_name: tag, html_url: base + tag };
  const notes = [
    { path: paths[0], markdown: '[Release](https://github.com/Example/Project/releases/tag/feature%2Fv1#body)' },
    { path: paths[1], markdown: base + tag + '0' },
    { path: paths[2], markdown: base.replace('/project/', '/other/') + tag },
  ];
  const result = plan(notes, current);
  assert.equal(result.status, 'legacy');
  assert.deepEqual(result.legacy, [paths[0]]);
  assert.deepEqual(result.paths, []);
});

test('supports several release markers on a shared note and ignores copied markers in the body', () => {
  const other = { ...release, id: 402, tag_name: 'v2', html_url: release.html_url.replace('v1', 'v2') };
  const marker = markerFor(plan().source, [paths[0]]);
  const next = markerFor(plan([], other).source, [paths[0]]);
  const notes = [snapshot(paths[0], marker + '\n' + next)];
  assert.equal(plan(notes).status, 'unchanged');
  assert.equal(plan(notes, other).status, 'unchanged');
  const copied = plan([{ path: paths[0], markdown: 'Example\n\n```markdown\n' + marker + '\n```' }]);
  assert.equal(copied.status, 'legacy');
  assert.deepEqual(copied.paths, []);
});

test('rejects invalid metadata rather than treating a stamped note as new', () => {
  const marker = markerFor(plan().source, [paths[0]]);
  assert.throws(() => plan([snapshot(paths[0], marker.replace('sha256:', 'unknown:'))]), /Invalid/);
  assert.throws(() => plan([], { ...release, html_url: 'https://github.com/another/project/releases/tag/v1' }), /Expected/);
});

test('recovers a partial manifest from stored Markdown and preserves an edited note', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'release-ingestion-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const wiki = openFilesystem(root);
  const marker = markerFor(plan().source, paths);
  const scan = async () => Promise.all((await wiki.list()).map((path) => wiki.read(path)));
  await wiki.write({ ...snapshot(paths[0], marker, 'Original note'), expectedRevision: null });
  const first = await wiki.read(paths[0]);
  await wiki.write({ ...first, markdown: first.markdown + '\nHand edit', expectedRevision: first.revision });
  const edited = await wiki.read(paths[0]);

  const partial = plan(await scan());
  assert.deepEqual(partial.pending, paths.slice(1));
  for (const path of partial.pending) {
    await wiki.write({ ...snapshot(path, marker), expectedRevision: null });
  }
  assert.equal(plan(await scan()).status, 'unchanged');
  assert.equal(plan(await scan(), { ...release, body: 'Remote edit' }).status, 'changed');
  assert.deepEqual(await wiki.read(paths[0]), edited);
});
