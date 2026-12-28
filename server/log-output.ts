/**
 * When whoever reads the logs goes away, each write to stdout or stderr emits an error. Unhandled, it reached the
 * `uncaughtException` handler, which logs, which failed again: an endless loop that took a whole CPU core and left
 * requests hanging. There is nowhere to report it, so it is ignored.
 */
export function ignoreClosedLogOutput() {
  for (const stream of [process.stdout, process.stderr]) stream.on('error', () => undefined);
}
