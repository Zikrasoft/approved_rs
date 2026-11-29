import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const scripts = new URL('.', import.meta.url).pathname;

test('the shop is affected only by its own paths and its workspace dependencies, against the check base', () => {
  const work = mkdtempSync(join(tmpdir(), 'shop-affected-'));
  try {
    const git = (...args: string[]) =>
      execFileSync('git', args, { cwd: work, encoding: 'utf8' }).trim();
    const write = (path: string, content: string) => {
      mkdirSync(dirname(join(work, path)), { recursive: true });
      writeFileSync(join(work, path), content);
      git('add', path);
    };
    const commit = (path: string) => {
      write(path, `${Math.random()}`);
      git('commit', '-qm', path);
    };
    const manifest = (
      dir: string,
      name: string,
      deps: Record<string, Record<string, string>> = {},
    ) => write(`${dir}/package.json`, JSON.stringify({ name, ...deps }));
    const affected = () =>
      execFileSync('sh', ['.github/scripts/shop-affected.sh'], {
        cwd: work,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
    const deploy = () => {
      for (const app of ['auto-service', 'auto-service-shop'])
        git('tag', '-f', `deployed/${app}`, 'HEAD');
    };

    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 'ci@example.com');
    git('config', 'user.name', 'ci');
    for (const file of [
      'shop-affected.sh',
      'check-base.sh',
      'root-changed.sh',
    ]) {
      cpSync(join(scripts, file), join(work, '.github/scripts', file));
    }
    git('add', '.github');
    manifest('apps/auto-service-shop', '@podbor/auto-service-shop', {
      dependencies: { '@podbor/catalog-contract': 'workspace:*', zod: '4.0.0' },
      devDependencies: { '@podbor/lead-crm': 'workspace:*' },
    });
    manifest('apps/auto-service', '@podbor/auto-service', {
      dependencies: { '@podbor/site-kit': 'workspace:*' },
    });
    manifest('packages/catalog-contract', '@podbor/catalog-contract', {
      peerDependencies: { '@podbor/brands': 'workspace:*' },
    });
    manifest('packages/lead-crm', '@podbor/lead-crm');
    manifest('packages/brands', '@podbor/brands');
    manifest('packages/site-kit', '@podbor/site-kit');
    commit('apps/auto-service/index.ts');
    assert.equal(affected(), 'true', 'no deployed tag');

    deploy();
    commit('apps/auto-service/index.ts');
    commit('packages/site-kit/index.ts');
    assert.equal(affected(), 'false', 'a site-only push');

    for (const path of [
      'apps/auto-service-shop/src/index.ts',
      'infra/auto-service-shop/deploy.sh',
      'packages/catalog-contract/index.ts',
      'packages/lead-crm/index.ts',
      'packages/brands/index.ts',
      'pnpm-lock.yaml',
      '.github/workflows/ci.yml',
    ]) {
      const tip = git('rev-parse', 'HEAD');
      commit(path);
      assert.equal(affected(), 'true', path);
      git('reset', '-q', '--hard', tip);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
