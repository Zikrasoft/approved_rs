import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('robots.txt', () => {
  const lines = readFileSync('public/robots.txt', 'utf8').split('\n');
  const groupAfter = (header: string) => {
    const start = lines.indexOf(header);
    const end = lines.indexOf('', start);
    return lines.slice(start, end);
  };

  const disallowed = (path: string) =>
    lines
      .filter((line) => line.startsWith('Disallow: '))
      .map((line) => line.slice('Disallow: '.length))
      .some((rule) =>
        new RegExp(
          `^${rule.replaceAll(/[.?+]/g, '\\$&').replaceAll('*', '.*')}`,
        ).test(path),
      );

  it.each([
    '/ru/parts/search/?q=oil',
    '/en/parts/search/?category=brakes&facets=brand%3Abosch',
    '/sr/parts/search?q=oil',
    '/ru/parts/?facets=brand%3AElring',
    '/sr/parts/?offset=24',
  ])('keeps crawlers off the uncached query page %s', (path) => {
    expect(disallowed(path)).toBe(true);
  });

  it.each([
    '/ru/parts/',
    '/ru/parts/p/bmw-11428507683/',
    '/sr/parts/c/brakes/',
    '/ru/parts/bmw/3-series/oil-filters/',
    '/en/parts/bmw/3-series/oil-filters/2/',
    '/ru/parts/makes/',
    '/ru/cars/bmw/',
  ])('leaves the canonical page %s open', (path) => {
    expect(disallowed(path)).toBe(false);
  });

  it('slows the AI crawlers down and keeps the shared rules for them', () => {
    const shared = groupAfter('User-agent: *').slice(1);
    expect(groupAfter('User-agent: ClaudeBot')).toEqual([
      'User-agent: ClaudeBot',
      'User-agent: GPTBot',
      'User-agent: PerplexityBot',
      'Crawl-delay: 3',
      ...shared,
    ]);
  });
});
