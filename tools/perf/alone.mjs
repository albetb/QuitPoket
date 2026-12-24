// One run of the tests at a time on this computer: two together would disturb each other (it happened, with two sessions
// of Claude Code each playing its own). The second waits for its turn. The turn is a local port: the system gives it to
// one process only, and takes it back when that one ends, however it ends.
import { createServer } from 'node:net';

const PORT = 47811; // any free one, always the same

const take = port => new Promise((ok, no) => {
  const s = createServer(c => c.destroy());
  s.once('error', e => e.code === 'EADDRINUSE' ? ok(false) : no(e));
  s.listen({ port, host: '127.0.0.1', exclusive: true }, () => { s.unref(); ok(true); }); // unref: it does not keep the process alive
});

/** Wait for the turn, and keep it until this process ends. waiting(): called once if there is someone before. */
export async function alone(waiting = () => {}, { port = PORT, every = 1000 } = {}) {
  for (let told = false; !await take(port); await new Promise(r => setTimeout(r, every))) if (!told) { told = true; waiting(); }
}
