import { describe, expect, it } from 'vitest';
import { orphanedProjects } from './orphanedProjects.ts';

const alive = (pids: number[]) => (pid: number) => pids.includes(pid);

describe('orphanedProjects', () => {
  it('names the test projects whose owning process is gone', () => {
    expect(
      orphanedProjects(
        ['crm-test-101-a1b2c3', 'crm-test-202-d4e5f6', 'crm-test-303-0a0b0c'],
        alive([202]),
      ),
    ).toEqual(['crm-test-101-a1b2c3', 'crm-test-303-0a0b0c']);
  });

  it('names each project once however many containers it has', () => {
    expect(
      orphanedProjects(
        ['crm-test-101-a1b2c3', 'crm-test-101-a1b2c3'],
        alive([]),
      ),
    ).toEqual(['crm-test-101-a1b2c3']);
  });

  it('leaves projects that are not test databases alone', () => {
    expect(
      orphanedProjects(
        [
          'carlab',
          'crm-test-abc-a1b2c3',
          'crm-test-101',
          'x-crm-test-101-a1b2c3',
          '',
        ],
        alive([]),
      ),
    ).toEqual([]);
  });
});
