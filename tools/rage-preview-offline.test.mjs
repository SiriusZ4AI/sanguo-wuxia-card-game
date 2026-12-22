import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const runner = new URL('./rage-preview-offline.mjs', import.meta.url);
const battle = new URL('../src/core/battle.ts', import.meta.url);
const balance = new URL('../config/balance.json', import.meta.url);
test('candidate patch checks its opening and does not write the source tree', () => {
  const engine = readFileSync(battle);
  const config = readFileSync(balance);
  const result = spawnSync(process.execPath, [fileURLToPath(runner), '--check'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readFileSync(battle), engine);
  assert.deepEqual(readFileSync(balance), config);
}, 15000);
test('rejects an unsupported mode', () => {
  const result = spawnSync(process.execPath, [fileURLToPath(runner), '--progress=100'], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Use --battle/);
});
