// Serves the app as it is in the working folder, or as it was in a git commit: read with `git show`, so nothing is
// checked out and the working folder is not touched. Every file is read once and kept: an edit made while the tests
// run does not mix two versions of the app.
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
};

const git = (...args) => new Promise((ok, no) => execFile('git', args, { cwd: ROOT, encoding: 'buffer', maxBuffer: 1 << 26 },
  (e, out, err) => e ? no(new Error(String(err).trim())) : ok(out)));

/** The commit `ref` names: { id, title }. Throws if there is none. */
export async function commit(ref) {
  // Not taken as an option by git.
  if (ref.startsWith('-')) throw new Error(`Versione non valida: ${ref}`);
  const [id, title] = String(await git('log', '-1', '--format=%h%n%s', ref, '--')).trim().split('\n');
  return { id, title };
}

/** The app's files that differ from commit `id` in the working folder (new, untracked ones are not listed by git). */
export const changedSince = async id => String(await git('diff', '--name-only', id, '--')).trim().split('\n').filter(Boolean);

/** Serve the working folder (id null) or commit `id`. Returns { url, read(path), close() }. */
export async function serve(id = null) {
  const kept = new Map();
  const read = path => {
    if (!kept.has(path)) kept.set(path, id ? git('show', `${id}:${path}`) : readFile(join(ROOT, path)));
    return kept.get(path);
  };
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\\/g, '/').replace(/^\/+/, '') || 'index.html';
    try {
      if (path.startsWith('..')) throw new Error('fuori dalla cartella');
      const body = await read(path);
      res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}/`, read, close: () => server.close() };
}
