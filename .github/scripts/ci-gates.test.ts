import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jobs, needsOf, upstreamOf } from './ci-workflow.ts';

const DEPLOY_JOBS = Object.keys(jobs).filter((job) =>
  job.startsWith('deploy-'),
);
const TEST_JOBS = Object.keys(jobs).filter(
  (job) =>
    !['translate', 'tests', 'shop-slow'].includes(job) &&
    !upstreamOf(job).has('translate'),
);

test('tests needs every test job and fails when one failed or was cancelled', () => {
  assert.ok(TEST_JOBS.length > 1);
  assert.deepEqual(needsOf('tests').toSorted(), TEST_JOBS.toSorted());
  assert.match(jobs.tests?.if ?? '', /!cancelled\(\)/);
  const gate = jobs.tests?.steps?.at(-1);
  assert.match(gate?.if ?? '', /contains\(needs\.\*\.result, 'failure'\)/);
  assert.match(gate?.if ?? '', /contains\(needs\.\*\.result, 'cancelled'\)/);
  assert.match(gate?.run ?? '', /exit 1/);
});

test('each deploy needs tests and checks it succeeded', () => {
  assert.ok(DEPLOY_JOBS.length > 1);
  for (const deploy of DEPLOY_JOBS) {
    assert.ok(needsOf(deploy).includes('tests'), deploy);
    assert.match(
      jobs[deploy]?.if ?? '',
      /needs\.tests\.result == 'success'/,
      deploy,
    );
  }
});

test('deploy-site waits for deploy-shop', () => {
  assert.ok(needsOf('deploy-site').includes('deploy-shop'));
});

test('no deploy waits for shop-slow', () => {
  for (const deploy of DEPLOY_JOBS) {
    assert.ok(!upstreamOf(deploy).has('shop-slow'), deploy);
  }
});

test('translate starts without waiting for a test job', () => {
  const upstream = upstreamOf('translate');
  for (const job of [...TEST_JOBS, 'tests', 'shop-slow']) {
    assert.ok(!upstream.has(job), job);
  }
});

test('skip_check skips every test job, so tests passes with nothing to check', () => {
  for (const job of TEST_JOBS) {
    const gated = [job, ...upstreamOf(job)].some((name) =>
      /!inputs\.skip_check/.test(jobs[name]?.if ?? ''),
    );
    assert.ok(gated, job);
  }
});

test('the shop jobs wait for shop-affected instead of deciding per step', () => {
  for (const name of ['shop', 'shop-drift', 'shop-slow']) {
    assert.ok(needsOf(name).includes('shop-affected'), name);
    assert.match(
      jobs[name]?.if ?? '',
      /needs\.shop-affected\.outputs\.shop == 'true'/,
      name,
    );
    for (const step of jobs[name]?.steps ?? []) {
      assert.doesNotMatch(step.if ?? '', /affected/, name);
    }
  }
});
