import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Same handler as server.ts. The child logs a few lines, spaced in time, after its output is closed
// (the console absorbs the first failure) and reports how many errors that caused.
const child = (protect: boolean) => `
  ${protect ? `(await import(${JSON.stringify(pathToFileURL('server/log-output.ts').href)})).ignoreClosedLogOutput();` : ''}
  let uncaught = 0;
  process.on('uncaughtException', (err) => { if (++uncaught < 50) console.error('Uncaught', err); });
  process.on('message', () => { for (let i = 0; i < 5; i++) setTimeout(() => console.error('log line', i), i * 20); setTimeout(() => process.send(uncaught, () => process.exit()), 500); });
  process.send('ready');
`;

function uncaughtAfterClosingLogs(protect: boolean): Promise<number> {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', child(protect)], {
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    });
    proc.on('error', reject);
    proc.on('message', (message) => {
      if (message !== 'ready') return resolve(message as number);
      proc.stdout!.destroy();
      proc.stderr!.destroy();
      setTimeout(() => proc.send('log'), 100);
    });
  });
}

test('a closed log output does not make the server log its own failures forever', async () => {
  assert.ok((await uncaughtAfterClosingLogs(false)) > 1, 'the loop no longer happens without the guard: review it');
  assert.equal(await uncaughtAfterClosingLogs(true), 0);
});
