// On Windows, a lowercase drive letter in the working directory (c:\ instead of C:\)
// makes Vitest load itself twice and every suite fails with
// "Cannot read properties of undefined (reading 'config')".
// Run Vitest from the same directory with an uppercase drive letter.
import { spawnSync } from 'node:child_process';

const cwd =
  process.platform === 'win32'
    ? process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase())
    : process.cwd();

const result = spawnSync('npx', ['vitest', ...process.argv.slice(2)], {
  cwd,
  stdio: 'inherit',
  shell: true,
});
process.exit(result.status ?? 1);
