import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';

const skillName = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(64);
const configSchema = z.strictObject({
  version: z.literal(1).default(1),
  provider: skillName.max(54),
  skill: skillName.optional(),
  pull_on_open: z.boolean().default(true),
  target: z.record(z.string().min(1), z.string().min(1)),
});

export async function readSyncConfig(root) {
  const path = join(root, 'sync.yml');
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!file) return null;
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > 64 * 1024) {
      throw new Error('sync.yml must be a regular file no larger than 64 KiB.');
    }
    const settings = configSchema.parse(parse(await file.readFile('utf8'), { maxAliasCount: 0 }));
    return { ...settings, skill: settings.skill ?? 'wiki-sync-' + settings.provider };
  } finally {
    await file.close();
  }
}
