import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const fields = ['summary', 'description', 'status', 'issuetype', 'labels', 'created', 'updated'];

function siteOrigin(site) {
  const url = new URL(site);
  if (url.protocol !== 'https:' || !/^[a-z0-9][a-z0-9-]*\.atlassian\.net$/.test(url.hostname)
      || url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Provide the Jira Cloud site as https://<site>.atlassian.net.');
  }
  return url.origin;
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}

function normalize(site, issues) {
  const records = new Map();
  for (const { id, key, fields: data } of issues) {
    if (typeof id !== 'string' || !/^\d+$/.test(id)
        || typeof key !== 'string' || !/^[A-Z][A-Z0-9_]*-\d+$/.test(key)
        || typeof data?.summary !== 'string' || !Object.hasOwn(data, 'description')) {
      throw new Error('A Jira issue is missing its ID, key, summary, or description field.');
    }
    const content = {
      key,
      title: data.summary,
      description: data.description,
      status: data.status?.name ?? null,
      issueType: data.issuetype?.name ?? null,
      labels: [...new Set(data.labels ?? [])].sort(),
    };
    const fingerprint = createHash('sha256').update(JSON.stringify(canonical(content))).digest('hex');
    const source = {
      provider: 'jira',
      site,
      id,
      url: site + '/browse/' + key,
      fingerprint,
      created: data.created ?? null,
      updated: data.updated ?? null,
      ...content,
    };
    const prior = records.get(id);
    if (prior && prior.fingerprint !== fingerprint) {
      throw new Error('A Jira issue changed during retrieval. Run the export again.');
    }
    records.set(id, source);
  }
  return { site, sources: [...records.values()] };
}

export async function collect(input, { email, token, fetcher = fetch } = {}) {
  const site = siteOrigin(input.site);
  const modes = ['issues', 'keys', 'jql'].filter(name => Object.hasOwn(input, name));
  if (modes.length !== 1) throw new Error('Provide exactly one of issues, keys, or jql.');
  const [mode] = modes;
  if (mode === 'issues') {
    if (!Array.isArray(input.issues)) throw new Error('issues must be an array.');
    return normalize(site, input.issues);
  }
  if (mode === 'keys' && (!Array.isArray(input.keys) || !input.keys.length
      || input.keys.some(key => typeof key !== 'string' || !/^[A-Z][A-Z0-9_]*-\d+$/.test(key)))) {
    throw new Error('Provide one or more Jira issue keys, such as TEAM-123.');
  }
  if (mode === 'jql' && (typeof input.jql !== 'string' || !input.jql.trim())) {
    throw new Error('Provide a non-empty JQL query.');
  }
  if (!email || !token) throw new Error('Set JIRA_EMAIL and JIRA_API_TOKEN for the selected Jira site.');
  const headers = {
    Accept: 'application/json',
    Authorization: 'Basic ' + Buffer.from(email + ':' + token).toString('base64'),
  };

  async function request(path, options = {}) {
    const response = await fetcher(site + path, {
      ...options,
      headers: { ...headers, ...options.headers },
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      throw new Error('Jira returned HTTP ' + response.status + '. The export is incomplete.');
    }
    return response.json();
  }

  const issues = [];
  if (mode === 'keys') {
    for (const key of new Set(input.keys)) {
      issues.push(await request('/rest/api/3/issue/' + key + '?fields=' + fields.join(',')));
    }
  } else {
    let nextPageToken;
    const seen = new Set();
    do {
      const page = await request('/rest/api/3/search/jql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jql: input.jql, fields, maxResults: 100, nextPageToken }),
      });
      if (!Array.isArray(page.issues)) throw new Error('Jira returned an invalid issue page.');
      issues.push(...page.issues);
      if (page.isLast === true) break;
      nextPageToken = page.nextPageToken;
      if (typeof nextPageToken !== 'string' || !nextPageToken || seen.has(nextPageToken)) {
        throw new Error('Jira returned missing or repeated pagination data.');
      }
      seen.add(nextPageToken);
    } while (nextPageToken);
  }
  return normalize(site, issues);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const inputFile = process.argv[2];
    if (!inputFile) throw new Error('Usage: node jira-sources.mjs <request.json>');
    const input = JSON.parse(await readFile(inputFile, 'utf8'));
    const output = await collect(input, { email: process.env.JIRA_EMAIL, token: process.env.JIRA_API_TOKEN });
    process.stdout.write(JSON.stringify(output, null, 2) + '\n');
  } catch (error) {
    process.stderr.write('Jira export failed: ' + (error instanceof SyntaxError ? 'invalid JSON' : error.message) + '\n');
    process.exitCode = 1;
  }
}
