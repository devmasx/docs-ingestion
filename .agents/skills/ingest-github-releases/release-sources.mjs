import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const markerPrefix = '<!-- docs-ingestion:github-release:v1 ';
const repositoryPattern = /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/;
const fingerprintPattern = /^sha256:[a-f0-9]{64}$/;

function releaseUrlKey(value) {
  try {
    const url = new URL(value);
    if (url.origin !== 'https://github.com' || url.username || url.password) return null;
    const match = /^\/([^/]+\/[^/]+)\/releases\/tag\/(.+)$/.exec(url.pathname);
    if (!match) return null;
    return match[1].toLowerCase() + '/releases/tag/' + decodeURIComponent(match[2]);
  } catch {
    return null;
  }
}

function describeRelease(repository, release) {
  const { id, tag_name, name, html_url, published_at, prerelease, body } = release;
  if (!Number.isSafeInteger(id) || id < 1 || typeof tag_name !== 'string' || !tag_name ||
      releaseUrlKey(html_url) !== repository + '/releases/tag/' + tag_name ||
      typeof published_at !== 'string' || typeof prerelease !== 'boolean') {
    throw new Error('Expected a published GitHub release from ' + repository);
  }
  const payload = JSON.stringify([
    tag_name, name ?? '', html_url, published_at, prerelease, (body ?? '').replace(/\r\n?/g, '\n'),
  ]);
  const fingerprint = 'sha256:' + createHash('sha256').update(payload).digest('hex');
  return { repository, id, url: html_url, fingerprint };
}

function validPaths(paths) {
  return Array.isArray(paths) && paths.length > 0 && paths.every((path) =>
    typeof path === 'string' && !/[\\:\x00-\x1f]/.test(path) && path.endsWith('.md') &&
    path.split('/').every((part) => part && !part.startsWith('.')));
}

function validateRecord(record) {
  if (!repositoryPattern.test(record.repository) || !Number.isSafeInteger(record.id) || record.id < 1 ||
      !releaseUrlKey(record.url)?.startsWith(record.repository + '/releases/tag/') ||
      !fingerprintPattern.test(record.fingerprint) || !validPaths(record.paths)) {
    throw new Error('Invalid GitHub release marker');
  }
  return record;
}

export function markerFor({ repository, id, url, fingerprint }, paths) {
  const record = validateRecord({ repository, id, url, fingerprint, paths });
  const canonical = { ...record, paths: [...new Set(paths)].sort() };
  return markerPrefix + JSON.stringify(canonical).replaceAll('--', '\\u002d\\u002d') + ' -->';
}

function recordsIn({ path, markdown }) {
  // Markers belong directly below frontmatter, before any imported content.
  const opening = /^\uFEFF?---\r?\n/.exec(markdown);
  let content = markdown;
  if (opening) {
    const rest = markdown.slice(opening[0].length);
    const closing = /^---(?:\r?\n|$)/m.exec(rest);
    if (closing) content = rest.slice(closing.index + closing[0].length);
  }
  const records = [];
  for (const line of content.trimStart().split(/\r?\n/)) {
    if (!line.startsWith('<!-- docs-ingestion:github-release:')) break;
    try {
      if (!line.startsWith(markerPrefix) || !line.endsWith(' -->')) throw new Error();
      const record = validateRecord(JSON.parse(line.slice(markerPrefix.length, -4)));
      if (records.some(({ repository, id }) => repository === record.repository && id === record.id)) {
        throw new Error();
      }
      records.push(record);
    } catch {
      throw new Error('Invalid or duplicate GitHub release marker in ' + path);
    }
  }
  return records;
}

function legacyUrls(markdown) {
  const urls = markdown.match(/https:\/\/github\.com\/[^\s<>"'\x60)\]]+/gi) ?? [];
  return new Set(urls.map(releaseUrlKey).filter(Boolean));
}

export function planImports({ repository, releases, notes }) {
  repository = repository.toLowerCase();
  if (!repositoryPattern.test(repository)) throw new Error('Expected an owner/repository');
  if (new Set(notes.map(({ path }) => path)).size !== notes.length) {
    throw new Error('Expected one snapshot per note path');
  }
  const wiki = notes.map((note) => ({ ...note, records: recordsIn(note), urls: legacyUrls(note.markdown) }));

  return releases.filter((release) => !release.draft).map((release) => {
    const source = describeRelease(repository, release);
    const matches = wiki.flatMap(({ path, records }) => records
      .filter((record) => record.repository === repository && record.id === source.id)
      .map((record) => ({ path, record })));
    const urls = new Set([source.url, ...matches.map(({ record }) => record.url)].map(releaseUrlKey));
    const stamped = new Set(matches.map(({ path }) => path));
    const legacy = wiki.filter(({ path, urls: links }) => !stamped.has(path) &&
      [...urls].some((url) => links.has(url))).map(({ path }) => path).sort();

    const paths = [...new Set(matches.flatMap(({ path, record }) => [path, ...record.paths]))].sort();
    const pending = paths.filter((path) => !stamped.has(path));
    const changed = matches.some(({ record }) => record.fingerprint !== source.fingerprint);
    const inconsistent = matches.some(({ record }) =>
      JSON.stringify([...new Set(record.paths)].sort()) !== JSON.stringify(paths));
    let status = 'new';
    if (changed) status = 'changed';
    else if (pending.length || inconsistent) status = 'incomplete';
    else if (matches.length) status = 'unchanged';
    else if (legacy.length) status = 'legacy';

    return { source, status, paths, pending, legacy, inconsistent };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.stdin.setEncoding('utf8');
    let json = '';
    for await (const chunk of process.stdin) json += chunk;
    const input = JSON.parse(json);
    const result = process.argv[2] === 'marker' ? markerFor(input.source, input.paths) : planImports(input);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
