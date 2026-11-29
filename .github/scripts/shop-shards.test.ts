import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { jobs } from './ci-workflow.ts';

const SHARD_LIST = jobs.shop?.strategy?.matrix?.shard as number[];
const SHARDS = SHARD_LIST.length;
const shop = new URL('../../apps/auto-service-shop/', import.meta.url).pathname;

const jestList = (args: string[], slow = false): string[] =>
  execFileSync('pnpm', ['exec', 'jest', '--listTests', ...args], {
    cwd: shop,
    encoding: 'utf8',
    env: { ...process.env, SHOP_SLOW: slow ? 'true' : '' },
  })
    .split('\n')
    .filter(Boolean)
    .map((path) => relative(shop, path))
    .toSorted();

const specs = execFileSync(
  'git',
  ['ls-files', 'src/*/__tests__/*.spec.[jt]s'],
  {
    cwd: shop,
    encoding: 'utf8',
  },
)
  .split('\n')
  .filter(Boolean)
  .toSorted();
const isSlow = (path: string) => /\.slow\.spec\.[jt]s$/.test(path);

test('the shards run every spec that is not slow exactly once', () => {
  const sharded = Array.from({ length: SHARDS }, (_, i) =>
    jestList([`--shard=${i + 1}/${SHARDS}`]),
  ).flat();
  assert.ok(sharded.length > 0);
  assert.deepEqual(
    sharded.toSorted(),
    specs.filter((path) => !isSlow(path)),
  );
});

test('shop-slow runs exactly the slow specs', () => {
  const slow = specs.filter(isSlow);
  assert.ok(slow.length > 0);
  assert.deepEqual(jestList([], true), slow);
});

test('the shop shards are numbered from 1 and the local test default runs the same split', () => {
  assert.ok(SHARDS > 1);
  assert.deepEqual(
    SHARD_LIST,
    Array.from({ length: SHARDS }, (_, i) => i + 1),
  );
  const testScript = JSON.parse(
    readFileSync(new URL('package.json', `file://${shop}`), 'utf8'),
  ).scripts.test as string;
  assert.ok(
    testScript.includes(
      `\${SHOP_SHARDS:-${SHARD_LIST.map((n) => `${n}/${SHARDS}`).join(' ')}}`,
    ),
    testScript,
  );
});

test('shop-slow runs the slow specs through the same test task, unsharded', () => {
  const step = jobs['shop-slow']?.steps?.find((candidate) =>
    candidate.run?.includes('turbo run test'),
  );
  assert.deepEqual(step?.env, { SHOP_SLOW: 'true', SHOP_SHARDS: '1/1' });
});
