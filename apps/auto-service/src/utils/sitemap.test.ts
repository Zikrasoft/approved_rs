import { describe, expect, it } from 'vitest';
import { carsUrls, catalogueUrls, sitemapFilter } from './sitemap';

const SITE = 'https://carlab.rs';

describe('sitemapFilter', () => {
  it('keeps ordinary pages', () => {
    const keep = sitemapFilter(SITE);
    expect(keep(`${SITE}/sr/services/`)).toBe(true);
    expect(keep(`${SITE}/sr/parts/makes/`)).toBe(true);
    expect(keep(`${SITE}/sr/services/vin-parts-inquiry/`)).toBe(true);
  });

  it('lists /cars/, its later pages and the Make pages', () => {
    const keep = sitemapFilter(SITE);
    expect(keep(`${SITE}/ru/cars/`)).toBe(true);
    expect(keep(`${SITE}/ru/cars/2/`)).toBe(true);
    expect(keep(`${SITE}/sr/cars/bmw/`)).toBe(true);
    expect(keep(`${SITE}/en/cars/mercedes-benz/`)).toBe(true);
  });

  it('lists the blog, its later pages and every Article', () => {
    const keep = sitemapFilter(SITE);
    expect(keep(`${SITE}/sr/blog/`)).toBe(true);
    expect(keep(`${SITE}/sr/blog/2/`)).toBe(true);
    expect(keep(`${SITE}/sr/blog/oil-change/`)).toBe(true);
  });

  it('lists no blog page while the blog lists no Article', () => {
    const keep = sitemapFilter(SITE, false);
    expect(keep(`${SITE}/sr/blog/`)).toBe(false);
    expect(keep(`${SITE}/ru/blog/2/`)).toBe(false);
    expect(keep(`${SITE}/sr/cars/bmw/`)).toBe(true);
  });

  it('never lists the root redirect or the thank-you page', () => {
    const keep = sitemapFilter(SITE);
    expect(keep(`${SITE}/`)).toBe(false);
    expect(keep(`${SITE}/sr/thanks/`)).toBe(false);
  });
});

describe('catalogueUrls', () => {
  const urls = catalogueUrls(SITE, {
    parts: [
      { slug: 'bmw-1', indexable: true },
      { slug: 'bmw-2', indexable: false },
    ],
    makes: [
      { slug: 'bmw', name: 'BMW', hub: true, parts: 9 },
      { slug: 'tiny', name: 'Tiny', hub: false, parts: null },
    ],
    series: [
      {
        make: 'bmw',
        slug: '3-series',
        name: '3',
        categories: ['brakes', 'filters'],
        listed: { brakes: 30 },
      },
      {
        make: 'audi',
        slug: 'a6',
        name: 'A6',
        categories: ['brakes'],
        listed: null,
      },
    ],
    categories: [
      { slug: 'brakes', name: 'Brakes', listed: 100, demand: null },
      { slug: 'empty', name: 'Empty', listed: null, demand: null },
    ],
    catalogue_makes: null,
  });

  it('lists every list in every locale, Parts only when indexable', () => {
    expect(urls).toEqual(
      expect.arrayContaining([
        `${SITE}/sr/parts/makes/`,
        `${SITE}/sr/parts/bmw/`,
        `${SITE}/ru/parts/bmw/3-series/`,
        `${SITE}/en/parts/bmw/3-series/brakes/`,
        `${SITE}/sr/parts/p/bmw-1/`,
      ]),
    );
    expect(urls).not.toContain(`${SITE}/sr/parts/tiny/`);
    expect(urls).not.toContain(`${SITE}/sr/parts/p/bmw-2/`);
  });

  it('lists only the first page of every paged list', () => {
    expect(urls).toEqual(
      expect.arrayContaining([
        `${SITE}/sr/parts/bmw/3-series/brakes/`,
        `${SITE}/sr/parts/bmw/3-series/filters/`,
        `${SITE}/sr/parts/audi/a6/brakes/`,
        `${SITE}/sr/parts/c/brakes/`,
        `${SITE}/sr/parts/c/empty/`,
      ]),
    );
    expect(urls.filter((url) => /\/(page-)?\d+\/$/.test(url))).toEqual([]);
  });
});

describe('catalogueUrls for a long Make hub', () => {
  it('lists the Make hub once however many Series it has', () => {
    const urls = catalogueUrls(SITE, {
      parts: [],
      makes: [{ slug: 'vw', name: 'VW', hub: true, parts: 1 }],
      series: Array.from({ length: 97 }, (_, index) => ({
        make: 'vw',
        slug: `s-${index}`,
        name: `S ${index}`,
        categories: [],
        listed: null,
      })),
      categories: [],
      catalogue_makes: null,
    });

    expect(urls.filter((url) => url.includes('/sr/parts/vw/page-'))).toEqual(
      [],
    );
  });
});

describe('carsUrls', () => {
  it('lists /cars/ and each Make in every locale', () => {
    expect(
      carsUrls(SITE, ['audi', 'bmw']).filter((url) => url.includes('/sr/')),
    ).toEqual([
      `${SITE}/sr/cars/`,
      `${SITE}/sr/cars/audi/`,
      `${SITE}/sr/cars/bmw/`,
    ]);
    expect(carsUrls(SITE, [])).toContain(`${SITE}/en/cars/`);
  });

  it('lists no numbered page however many Makes there are', () => {
    const makes = Array.from({ length: 25 }, (_, index) => `make-${index}`);

    expect(carsUrls(SITE, makes)).not.toContain(`${SITE}/ru/cars/2/`);
  });
});
