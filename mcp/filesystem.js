import { createHash, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { link, lstat, mkdir, open, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join } from 'node:path';

export async function resolveDirectory(path) {
  if (!isAbsolute(path)) throw new Error('Provide an absolute path to the wiki directory.');
  const root = await realpath(path);
  if (!(await stat(root)).isDirectory()) throw new Error('The wiki path must be a directory.');
  return root;
}

async function entryAt(path) {
  return lstat(path).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
}

function pathSegments(path) {
  const segments = path.split('/');
  if (!path.endsWith('.md') || segments.some((segment) =>
    !segment || segment.startsWith('.') || /[\\:\x00-\x1f]/u.test(segment))) {
    throw new Error('Use a visible Markdown path relative to the wiki, with forward slashes.');
  }
  return segments;
}

async function notePath(root, path, createParents = false) {
  const segments = pathSegments(path);
  const filename = segments.pop();
  let directory = root;
  for (const segment of segments) {
    directory = join(directory, segment);
    if (createParents) {
      await mkdir(directory).catch((error) => {
        if (error.code !== 'EEXIST') throw error;
      });
    }
    const entry = await entryAt(directory);
    if (!entry) return null;
    if (!entry.isDirectory()) throw new Error('Note directories must be real directories inside the wiki.');
  }
  return join(directory, filename);
}

function revision(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

async function readNote(path) {
  const entry = path && await entryAt(path);
  if (!entry) return null;
  if (!entry.isFile()) throw new Error('A wiki note must be a regular Markdown file.');
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const file = await handle.stat();
    if (!file.isFile()) throw new Error('A wiki note must be a regular Markdown file.');
    return { bytes: await handle.readFile(), mode: file.mode & 0o777 };
  } finally {
    await handle.close();
  }
}

async function listNotes(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(entries.map(async (entry) => {
    if (entry.name.startsWith('.') || /[\\:\x00-\x1f]/u.test(entry.name)) return [];
    const path = prefix + entry.name;
    if (entry.isDirectory()) return listNotes(join(directory, entry.name), path + '/');
    if (entry.isFile() && entry.name.endsWith('.md')) return [path];
    return [];
  }));
  return groups.flat().sort();
}

async function writeNote(root, { path, markdown, expectedRevision }) {
  const destination = await notePath(root, path, expectedRevision === null);
  if (!destination) throw new Error('The note disappeared. Read the wiki before retrying.');
  const directory = dirname(destination);
  const lockPath = join(directory, '.ingest-' + revision(path) + '.lock');
  const lock = await open(lockPath, 'wx', 0o600).catch((error) => {
    if (error.code === 'EEXIST') throw new Error('This note is locked by an ingestion. Retry after it completes.');
    throw error;
  });
  const temporary = join(directory, '.ingest-' + randomUUID() + '.tmp');
  try {
    const current = await readNote(destination);
    const next = Buffer.from(markdown, 'utf8');
    const nextRevision = revision(next);
    if (current?.bytes.equals(next)) return { path, revision: nextRevision, status: 'unchanged' };
    if ((current && revision(current.bytes)) !== expectedRevision) {
      throw new Error('The note changed. Read the latest version and reconcile the content before retrying.');
    }

    await writeFile(temporary, next, { flag: 'wx', mode: current?.mode ?? 0o600 });
    if (current) {
      await rename(temporary, destination);
    } else {
      await link(temporary, destination);
    }
    return { path, revision: nextRevision, status: current ? 'updated' : 'created' };
  } finally {
    try {
      await rm(temporary, { force: true });
    } finally {
      await lock.close();
      await rm(lockPath);
    }
  }
}

export function openFilesystem(root) {
  return {
    list: () => listNotes(root),
    async listIndexEntries() {
      const paths = await listNotes(root);
      const entries = [];
      for (const path of paths) {
        const file = await notePath(root, path);
        if (!file) continue;
        const entry = await lstat(file, { bigint: true }).catch((error) => {
          if (error.code !== 'ENOENT') throw error;
          return null;
        });
        if (!entry?.isFile()) continue;
        const stamp = [entry.dev, entry.ino, entry.size, entry.mtimeNs, entry.ctimeNs].join(':');
        entries.push({ path, stamp });
      }
      return entries;
    },
    async read(path) {
      const note = await readNote(await notePath(root, path));
      return note && { path, markdown: note.bytes.toString('utf8'), revision: revision(note.bytes) };
    },
    write: (note) => writeNote(root, note),
  };
}
