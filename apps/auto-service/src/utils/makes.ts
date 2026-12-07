import {
  makeListSchema,
  type CatalogueMake,
  type Make,
} from '@podbor/catalog-contract';
import makeList from '../content/makes.json';

export type { Make };

export const MAKES: CatalogueMake[] = makeListSchema.parse(makeList);

export const MAKE_SLUGS = MAKES.map(({ slug }) => slug);

export const makeName = (slug: string): string | undefined =>
  MAKES.find((make) => make.slug === slug)?.name;

export type MakeMention = { text: string; make?: Make };

const escaped = (name: string) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const mentionedMakes = (
  text: string,
  makes: readonly Make[],
): MakeMention[] => {
  if (makes.length === 0) return [{ text }];
  const names = makes.map(({ name }) => escaped(name)).join('|');
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])(${names})(?![\\p{L}\\p{N}])`,
    'u',
  );
  return text
    .split(pattern)
    .map((part, index) =>
      index % 2 === 1
        ? { text: part, make: makes.find(({ name }) => name === part) }
        : { text: part },
    )
    .filter(({ text: part }) => part !== '');
};
