import { openFilesystem, resolveDirectory } from './filesystem.js';

// A storage adapter resolves its own locator and exposes list, read and write.
// Search can also use listIndexEntries for inexpensive change detection.
export const storageBackends = {
  filesystem: {
    resolveRoot: resolveDirectory,
    open: openFilesystem,
  },
};
