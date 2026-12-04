import { createHash } from 'node:crypto';
import { mkdir, open } from 'node:fs/promises';
import { join } from 'node:path';

function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

const notesSchema = `
  CREATE VIRTUAL TABLE IF NOT EXISTS notes USING fts5(
    search_path, search_body, path UNINDEXED, stamp UNINDEXED, markdown UNINDEXED,
    tokenize = 'trigram'
  );
`;

async function loadSqlite() {
  return import('node:sqlite').catch((error) => {
    if (error.code === 'ERR_UNKNOWN_BUILTIN_MODULE') {
      throw new Error('SQLite search requires Node.js 22.13 or later with FTS5.');
    }
    throw error;
  });
}

export async function probeFts5() {
  const { DatabaseSync } = await loadSqlite();
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(notesSchema);
  } finally {
    db.close();
  }
}

async function openIndex(directory, { backend, root }) {
  const { DatabaseSync } = await loadSqlite();
  const key = createHash('sha256').update(JSON.stringify([backend, root])).digest('hex');
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const path = join(directory, key + '.sqlite');
  const file = await open(path, 'a', 0o600);
  await file.close();
  const db = new DatabaseSync(path);
  try {
    db.exec(`
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS index_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        generation INTEGER NOT NULL
      );
      INSERT OR IGNORE INTO index_state VALUES (1, 0);
      ${notesSchema}
    `);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

async function collectChanges(db, wiki, force) {
  const existing = new Map(
    db.prepare('SELECT rowid, path, stamp FROM notes').all().map(row => [row.path, row]),
  );
  const entries = wiki.listIndexEntries
    ? await wiki.listIndexEntries()
    : (await wiki.list()).map(path => ({ path }));
  const remove = [];
  const upsert = [];

  for (const { path, stamp } of entries) {
    const current = existing.get(path);
    existing.delete(path);
    if (!force && stamp !== undefined && current?.stamp === stamp) continue;
    const note = await wiki.read(path);
    if (!note) {
      if (current) remove.push(current.rowid);
      continue;
    }
    const version = stamp ?? note.revision;
    if (!force && current?.stamp === version) continue;
    if (current) remove.push(current.rowid);
    upsert.push({ path, stamp: version, markdown: note.markdown });
  }
  for (const { rowid } of existing.values()) remove.push(rowid);
  return { remove, upsert };
}

async function synchronize(db, wiki, force) {
  const generation = db.prepare('SELECT generation FROM index_state WHERE id = 1');
  for (let attempt = 0; attempt < 5; attempt++) {
    const { generation: before } = generation.get();
    const { remove, upsert } = await collectChanges(db, wiki, force);
    if (!remove.length && !upsert.length) return;

    db.exec('BEGIN IMMEDIATE');
    try {
      if (generation.get().generation !== before) {
        db.exec('ROLLBACK');
        continue;
      }
      const deleteRow = db.prepare('DELETE FROM notes WHERE rowid = ?');
      const insert = db.prepare('INSERT INTO notes VALUES (?, ?, ?, ?, ?)');
      for (const rowid of remove) deleteRow.run(rowid);
      for (const { path, markdown, stamp } of upsert) {
        insert.run(normalize(path), normalize(markdown), path, stamp, markdown);
      }
      db.exec('UPDATE index_state SET generation = generation + 1 WHERE id = 1; COMMIT;');
      return;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  throw new Error('The wiki index changed repeatedly while syncing. Retry the request.');
}

export async function searchIndex(directory, config, wiki, { query, limit, rebuild = false }) {
  const db = await openIndex(directory, config);
  try {
    await synchronize(db, wiki, rebuild);
    if (rebuild) return { indexed: db.prepare('SELECT count(*) AS total FROM notes').get().total };

    const phrase = normalize(query);
    if (!phrase) return { results: [] };
    const rows = [...phrase].length >= 3 && !phrase.includes('\0')
      ? db.prepare('SELECT path, markdown FROM notes WHERE notes MATCH ? ORDER BY rank, path LIMIT ?')
          .all('"' + phrase.replaceAll('"', '""') + '"', limit)
      : db.prepare(`
          SELECT path, markdown FROM notes
          WHERE instr(search_path, ?) OR instr(search_body, ?)
          ORDER BY path LIMIT ?
        `).all(phrase, phrase, limit);
    return {
      results: rows.map(({ path, markdown }) => {
        const line = markdown.split(/\r?\n/).find(text => normalize(text).includes(phrase));
        return { path, excerpt: line?.trim().slice(0, 240) ?? '' };
      }),
    };
  } finally {
    db.close();
  }
}
