import { runAll } from './suite.js';

const results = runAll();
for (const { name, error, ms } of results) {
  console.log(`${error ? 'FAIL' : 'ok  '} ${name} (${ms.toFixed(0)} ms)${error ? `\n       ${error}` : ''}`);
}
const failed = results.filter((r) => r.error).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
process.exit(failed ? 1 : 0);
