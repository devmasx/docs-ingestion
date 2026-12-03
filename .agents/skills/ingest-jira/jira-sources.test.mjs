import assert from 'node:assert/strict';
import test from 'node:test';
import { collect } from './jira-sources.mjs';

const site = 'https://example.atlassian.net';
const credentials = { email: 'user@example.test', token: 'test-token' };
const issue = {
  id: '10001',
  key: 'DEMO-1',
  fields: {
    summary: 'Improve export reliability',
    description: { type: 'doc', version: 1, content: [{ type: 'paragraph' }] },
    status: { name: 'Open' },
    labels: ['export', 'retry'],
    updated: '2026-01-01',
  },
};

test('offline snapshots preserve ADF and fingerprint meaningful changes', async () => {
  const snapshot = await collect({ site, issues: [issue] });
  const [record] = snapshot.sources;
  assert.equal(record.url, site + '/browse/DEMO-1');
  assert.equal(record.id, '10001');
  assert.deepEqual(record.description, issue.fields.description);

  const changed = structuredClone(issue);
  changed.fields.updated = '2026-03-01';
  changed.fields.labels.reverse();
  changed.fields.description = { content: issue.fields.description.content, version: 1, type: 'doc' };
  const equivalent = await collect({ site, issues: [changed] });
  assert.equal(equivalent.sources[0].fingerprint, record.fingerprint);

  changed.fields.status.name = 'Done';
  const revised = await collect({ site, issues: [changed] });
  assert.notEqual(revised.sources[0].fingerprint, record.fingerprint);
});

test('key retrieval uses read-only requests and explicit fields', async () => {
  const result = await collect({ site, keys: ['DEMO-1', 'DEMO-1'] }, {
    ...credentials,
    fetcher: async (url, options) => {
      assert.match(url, /\/rest\/api\/3\/issue\/DEMO-1\?fields=summary,description/);
      assert.equal(options.method, undefined);
      assert.equal(options.redirect, 'error');
      return Response.json(issue);
    },
  });
  assert.equal(result.sources.length, 1);
});

test('JQL retrieval follows continuation tokens through the final page', async () => {
  const tokens = [];
  const result = await collect({ site, jql: 'project = DEMO' }, {
    ...credentials,
    fetcher: async (url, options) => {
      assert.equal(url, site + '/rest/api/3/search/jql');
      assert.equal(options.method, 'POST');
      const body = JSON.parse(options.body);
      assert.equal(body.jql, 'project = DEMO');
      tokens.push(body.nextPageToken);
      return Response.json(body.nextPageToken
        ? { isLast: true, issues: [{ ...issue, id: '10002', key: 'DEMO-2' }] }
        : { isLast: false, nextPageToken: 'next', issues: [issue] });
    },
  });
  assert.deepEqual(tokens, [undefined, 'next']);
  assert.deepEqual(result.sources.map(source => source.key), ['DEMO-1', 'DEMO-2']);
});

test('incomplete retrieval rejects partial exports', async () => {
  for (const failure of [
    new Response(null, { status: 403 }),
    Response.json({ isLast: false, nextPageToken: 'next', issues: [] }),
    Response.json({ issues: [] }),
  ]) {
    let calls = 0;
    await assert.rejects(collect({ site, jql: 'project = DEMO' }, {
      ...credentials,
      fetcher: async () => ++calls === 1
        ? Response.json({ isLast: false, nextPageToken: 'next', issues: [issue] })
        : failure,
    }), /HTTP 403|missing or repeated pagination/);
    assert.equal(calls, 2);
  }
});

test('invalid inputs never send credentials or produce incomplete records', async () => {
  await assert.rejects(collect({ site: 'https://example.invalid', keys: ['DEMO-1'] }, credentials), /Jira Cloud site/);
  const fields = { summary: issue.fields.summary };
  await assert.rejects(collect({ site, issues: [{ ...issue, fields }] }), /description/);
  await assert.rejects(collect({ site, issues: [issue], keys: [issue.key] }), /exactly one/);
});
