import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

export type Step = {
  uses?: string;
  run?: string;
  if?: string;
  env?: Record<string, string>;
};
export type Job = {
  needs?: string | string[];
  if?: string;
  outputs?: Record<string, string>;
  strategy?: { matrix?: Record<string, unknown> };
  steps?: Step[];
};

export const jobs = (
  parse(
    readFileSync(new URL('../workflows/ci.yml', import.meta.url), 'utf8'),
  ) as { jobs: Record<string, Job> }
).jobs;

export const needsOf = (name: string): string[] => {
  const needs = jobs[name]?.needs ?? [];
  return typeof needs === 'string' ? [needs] : needs;
};

export const upstreamOf = (name: string): Set<string> => {
  const seen = new Set<string>();
  const walk = (job: string) => {
    for (const need of needsOf(job)) {
      if (!seen.has(need)) {
        seen.add(need);
        walk(need);
      }
    }
  };
  walk(name);
  return seen;
};
